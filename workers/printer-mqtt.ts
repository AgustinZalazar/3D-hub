/**
 * Standalone worker — runs on the local PC (LAN access to printers)
 * Start with: npm run worker
 *
 * Communicates with the 3D-HUB VPS via HTTPS API instead of direct DB access.
 * Required env vars:
 *   PRINTER_IP, PRINTER_SERIAL, PRINTER_ACCESS_CODE
 *   WORKER_API_URL   — e.g. https://hub.mi-dominio.com
 *   WORKER_SECRET    — shared secret with the VPS
 *   GCODE_FOLDER     — optional, local path to .3mf files
 */

import { config } from "dotenv";
import { resolve } from "path";
config({ path: resolve(process.cwd(), ".env") });
config({ path: resolve(process.cwd(), ".env.local"), override: true });

import { BambuMqttClient, type PrinterStatus } from "../lib/mqtt/bambu-client";
import { readFilamentUsageFrom3mf, readFilamentUsageFrom3mfRecent, type FilamentUsage } from "../lib/gcode/reader";
import { readFilamentUsageFromPrinter } from "../lib/ftp/bambu-ftp";

const PRINTER_IP        = process.env.PRINTER_IP        ?? "";
const PRINTER_SERIAL    = process.env.PRINTER_SERIAL    ?? "";
const PRINTER_ACCESS_CODE = process.env.PRINTER_ACCESS_CODE ?? "";
const WORKER_API_URL    = (process.env.WORKER_API_URL   ?? "").replace(/\/$/, "");
const WORKER_SECRET     = process.env.WORKER_SECRET     ?? "";

if (!PRINTER_IP || !PRINTER_SERIAL || !PRINTER_ACCESS_CODE) {
  console.error("Missing: PRINTER_IP, PRINTER_SERIAL, PRINTER_ACCESS_CODE");
  process.exit(1);
}
if (!WORKER_API_URL || !WORKER_SECRET) {
  console.error("Missing: WORKER_API_URL, WORKER_SECRET");
  process.exit(1);
}

// ── API helpers ────────────────────────────────────────────────────────────────

async function api<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${WORKER_API_URL}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${WORKER_SECRET}`,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`API ${method} ${path} → ${res.status}: ${text}`);
  }
  return res.json() as Promise<T>;
}

// ── State ──────────────────────────────────────────────────────────────────────

const client = new BambuMqttClient(PRINTER_IP, PRINTER_SERIAL, PRINTER_ACCESS_CODE);

let currentJob: { id: number; fileName: string; startedAt: Date } | null = null;
let lastState:  PrinterStatus["gcodeState"] | null = null;
let printerState: Partial<PrinterStatus> = {};
let filamentUsedAtStart: number | null = null;
let ftpFilamentUsage: FilamentUsage[] | null = null;
let ftpFileName: string | null = null;
let lastLoggedState: string | null = null;

// ── Raw MQTT log ───────────────────────────────────────────────────────────────

client.onRawPrint((print) => {
  const state = print.gcode_state as string | undefined;
  if (state && state !== lastLoggedState) {
    lastLoggedState = state;
    const known = new Set([
      "gcode_state", "gcode_file", "mc_percent", "mc_remaining_time",
      "layer_num", "total_layer_num", "nozzle_temper", "bed_temper",
      "print_error", "filament_used", "print_real_duration", "hms",
    ]);
    const extra: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(print)) {
      if (!known.has(k)) extra[k] = v;
    }
    if (Object.keys(extra).length > 0) {
      console.log(`[MQTT:raw] state=${state} unknown_fields=`, JSON.stringify(extra));
    }
    console.log(`[MQTT:raw] state=${state} filament_used=${print.filament_used ?? "-"}mm gcode_file=${print.gcode_file ?? "-"}`);
  }
});

// ── Main MQTT handler ──────────────────────────────────────────────────────────

client.onStatus(async (status) => {
  printerState = { ...printerState, ...status };

  if (status.gcodeState) {
    console.log(
      `[Worker] state=${status.gcodeState} file=${printerState.gcodeFile ?? "-"} ` +
      `filament=${printerState.filamentUsedG ?? "-"}g (${printerState.filamentUsedMm ?? "-"}mm raw)`
    );
  }

  // Update filename mid-print if it arrives after job creation
  if (status.gcodeFile && currentJob && currentJob.fileName === "unknown") {
    currentJob.fileName = status.gcodeFile;
    api("PATCH", `/api/worker/jobs/${currentJob.id}`, { fileName: status.gcodeFile })
      .catch((e) => console.error("[API] PATCH fileName:", e.message));
    console.log(`[Worker] Job name updated: ${status.gcodeFile}`);
  }

  if (!status.gcodeState) return;
  const state = status.gcodeState;

  // ── Job started ──────────────────────────────────────────────────────────────
  if (state === "RUNNING" && lastState !== "RUNNING" && lastState !== "PAUSE") {
    const prevGcodeFile = printerState.gcodeFile;
    printerState = { ...status };
    if (!printerState.gcodeFile && prevGcodeFile) printerState.gcodeFile = prevGcodeFile;
    filamentUsedAtStart = printerState.filamentUsedMm ?? null;

    // Check if a job is already running on the VPS (worker restart recovery)
    try {
      const existing = await api<{ id: number; fileName: string; startedAt: string } | null>(
        "GET", "/api/worker/jobs?status=running"
      );
      if (existing) {
        currentJob = { id: existing.id, fileName: existing.fileName, startedAt: new Date(existing.startedAt) };
        console.log(`[Worker] Resumed tracking job #${existing.id}: ${existing.fileName}`);
      } else {
        const fileName = printerState.gcodeFile ?? "unknown";
        const job = await api<{ id: number; fileName: string; startedAt: string }>(
          "POST", "/api/worker/jobs", { fileName, startedAt: new Date().toISOString() }
        );
        currentJob = { id: job.id, fileName: job.fileName, startedAt: new Date(job.startedAt) };
        console.log(`[Worker] Print started: ${job.fileName} (#${job.id})`);
      }
    } catch (e) {
      console.error("[API] Job create:", (e as Error).message);
    }

    // FTP: fetch per-color filament usage from printer in background
    ftpFilamentUsage = null;
    ftpFileName = null;
    readFilamentUsageFromPrinter(PRINTER_IP, PRINTER_ACCESS_CODE, printerState.gcodeFile)
      .then((result) => {
        if (result) {
          ftpFilamentUsage = result.filamentUsage;
          ftpFileName = result.fileName;
          if (currentJob && ftpFileName && ftpFileName !== "unknown") {
            api("PATCH", `/api/worker/jobs/${currentJob.id}`, { fileName: ftpFileName })
              .catch((e) => console.error("[API] PATCH FTP fileName:", e.message));
          }
          console.log(`[FTP] Per-color ready — ${ftpFileName}: ${ftpFilamentUsage?.map((f) => `${f.colorHex} ${f.grams}g`).join(", ") ?? "none"}`);
        }
      })
      .catch((err) => {
        console.log("[FTP] Background fetch error:", err instanceof Error ? err.message : String(err));
      });
  }

  // ── Job finished ─────────────────────────────────────────────────────────────
  if (currentJob && (state === "FINISH" || state === "FAILED" || state === "CANCEL")) {
    const finalStatus =
      state === "FINISH" ? "completed" : state === "FAILED" ? "failed" : "cancelled";

    const rawMm = printerState.filamentUsedMm;
    let filamentUsedGrams = printerState.filamentUsedG ?? null;
    if (rawMm !== undefined && filamentUsedAtStart !== null) {
      const deltaMm = rawMm - filamentUsedAtStart;
      filamentUsedGrams = Math.round((deltaMm / 1000) * 2.98);
      console.log(`[Worker] filament delta: ${deltaMm}mm → ${filamentUsedGrams}g`);
    }

    const finishedAt = new Date();
    const durationSeconds = printerState.printRealDuration
      ?? Math.round((finishedAt.getTime() - currentJob.startedAt.getTime()) / 1000);

    // Build local 3mf usage if FTP didn't return anything
    let localFtpUsage = ftpFilamentUsage;
    if (!localFtpUsage || localFtpUsage.length === 0) {
      const gcodeFolder = process.env.GCODE_FOLDER;
      if (gcodeFolder) {
        const usage = readFilamentUsageFrom3mf(gcodeFolder, printerState.gcodeFile ?? "") ??
                      readFilamentUsageFrom3mfRecent(gcodeFolder, 2);
        if (usage && usage.length > 0) {
          localFtpUsage = usage;
          console.log(`[Worker] Using local .3mf data`);
        }
      }
    }

    try {
      await api("POST", `/api/worker/jobs/${currentJob.id}/finish`, {
        status: finalStatus,
        filamentUsedGrams,
        durationSeconds,
        ftpUsage: localFtpUsage ?? null,
        vtTray: printerState.vtTray ?? null,
      });
      console.log(`[Worker] Print ${finalStatus}: ${currentJob.fileName} — ${filamentUsedGrams ?? "?"}g`);
    } catch (e) {
      console.error("[API] finish:", (e as Error).message);
    }

    currentJob = null;
    filamentUsedAtStart = null;
    ftpFilamentUsage = null;
    ftpFileName = null;
  }

  // ── HMS errors ───────────────────────────────────────────────────────────────
  if (status.hmsErrors?.length) {
    for (const err of status.hmsErrors) {
      api("POST", "/api/worker/issues", { code: err.code, printJobId: currentJob?.id })
        .catch((e) => console.error("[API] issue:", e.message));
      console.log(`[Worker] HMS issue: ${err.code}`);
    }
  }

  lastState = state;
});

client.connect();
console.log("[Worker] Started — reporting to", WORKER_API_URL);

process.on("SIGINT", async () => {
  client.disconnect();
  process.exit(0);
});
