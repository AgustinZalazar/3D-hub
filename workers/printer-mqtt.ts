/**
 * Standalone worker — runs on the local PC (LAN access to printers)
 * Start with: npm run worker
 *
 * Communicates with the 3D-HUB VPS via HTTPS API instead of direct DB access.
 * Required env vars (printer 1):
 *   PRINTER_IP, PRINTER_SERIAL, PRINTER_ACCESS_CODE
 * Optional env vars (printer 2):
 *   PRINTER_2_IP, PRINTER_2_SERIAL, PRINTER_2_ACCESS_CODE
 * Common:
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

const WORKER_API_URL = (process.env.WORKER_API_URL ?? "").replace(/\/$/, "");
const WORKER_SECRET  = process.env.WORKER_SECRET ?? "";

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

// ── Per-printer config ─────────────────────────────────────────────────────────

interface PrinterConfig {
  ip: string;
  serial: string;
  accessCode: string;
  label: string; // e.g. "A1 mini" or "P2S" for logs
}

// ── Per-printer handler factory ────────────────────────────────────────────────

function createPrinterHandler(config: PrinterConfig) {
  const { ip, serial, accessCode, label } = config;
  const prefix = `[${label}]`;

  const client = new BambuMqttClient(ip, serial, accessCode);

  // Report printer presence/state to the API
  async function reportPrinter(update: Partial<{ status: string; gcodeFile: string | null; progressPct: number | null; mcRemainingTime: number | null }>) {
    api("PUT", "/api/worker/printer", { serial: config.serial, name: config.label, ...update })
      .catch((e: Error) => console.error(`${prefix}[API] printer report:`, e.message));
  }

  let currentJob: { id: number; fileName: string; startedAt: Date } | null = null;
  let lastState:  PrinterStatus["gcodeState"] | null = null;
  let printerState: Partial<PrinterStatus> = {};
  let filamentUsedAtStart: number | null = null;
  let ftpFilamentUsage: FilamentUsage[] | null = null;
  let ftpFileName: string | null = null;
  let lastLoggedState: string | null = null;

  // Raw MQTT log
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
        console.log(`${prefix}[MQTT:raw] state=${state} unknown_fields=`, JSON.stringify(extra));
      }
      console.log(`${prefix}[MQTT:raw] state=${state} filament_used=${print.filament_used ?? "-"}mm gcode_file=${print.gcode_file ?? "-"}`);
    }
  });

  // Main MQTT handler
  client.onStatus(async (status) => {
    printerState = { ...printerState, ...status };

    if (status.gcodeState) {
      console.log(
        `${prefix}[Worker] state=${status.gcodeState} file=${printerState.gcodeFile ?? "-"} ` +
        `filament=${printerState.filamentUsedG ?? "-"}g (${printerState.filamentUsedMm ?? "-"}mm raw)`
      );
    }

    // Update filename mid-print if it arrives after job creation
    if (status.gcodeFile && currentJob && currentJob.fileName === "unknown") {
      currentJob.fileName = status.gcodeFile;
      api("PATCH", `/api/worker/jobs/${currentJob.id}`, { fileName: status.gcodeFile, printerSerial: serial })
        .catch((e) => console.error(`${prefix}[API] PATCH fileName:`, (e as Error).message));
      console.log(`${prefix}[Worker] Job name updated: ${status.gcodeFile}`);
    }

    if (!status.gcodeState) return;
    const state = status.gcodeState;

    // Job started
    if (state === "RUNNING" && lastState !== "RUNNING" && lastState !== "PAUSE") {
      const prevGcodeFile = printerState.gcodeFile;
      printerState = { ...status };
      if (!printerState.gcodeFile && prevGcodeFile) printerState.gcodeFile = prevGcodeFile;
      filamentUsedAtStart = printerState.filamentUsedMm ?? null;
      reportPrinter({ status: "printing", gcodeFile: printerState.gcodeFile ?? null, progressPct: status.mcPercent ?? null, mcRemainingTime: status.mcRemainingTime ?? null });

      // Check if a job is already running on the VPS for this printer (worker restart recovery)
      try {
        const existing = await api<{ id: number; fileName: string; startedAt: string } | null>(
          "GET", `/api/worker/jobs?status=running&serial=${encodeURIComponent(serial)}`
        );
        if (existing) {
          currentJob = { id: existing.id, fileName: existing.fileName, startedAt: new Date(existing.startedAt) };
          console.log(`${prefix}[Worker] Resumed tracking job #${existing.id}: ${existing.fileName}`);
        } else {
          const fileName = printerState.gcodeFile ?? "unknown";
          const job = await api<{ id: number; fileName: string; startedAt: string }>(
            "POST", "/api/worker/jobs", { fileName, startedAt: new Date().toISOString(), printerSerial: serial }
          );
          currentJob = { id: job.id, fileName: job.fileName, startedAt: new Date(job.startedAt) };
          console.log(`${prefix}[Worker] Print started: ${job.fileName} (#${job.id})`);
        }
      } catch (e) {
        console.error(`${prefix}[API] Job create:`, (e as Error).message);
      }

      // FTP: fetch per-color filament usage from printer in background
      ftpFilamentUsage = null;
      ftpFileName = null;
      readFilamentUsageFromPrinter(ip, accessCode, printerState.gcodeFile)
        .then((result) => {
          if (result) {
            ftpFilamentUsage = result.filamentUsage;
            ftpFileName = result.fileName;
            if (currentJob && ftpFileName && ftpFileName !== "unknown") {
              api("PATCH", `/api/worker/jobs/${currentJob.id}`, { fileName: ftpFileName, printerSerial: serial })
                .catch((e) => console.error(`${prefix}[API] PATCH FTP fileName:`, (e as Error).message));
            }
            console.log(`${prefix}[FTP] Per-color ready — ${ftpFileName}: ${ftpFilamentUsage?.map((f) => `${f.colorHex} ${f.grams}g`).join(", ") ?? "none"}`);
          }
        })
        .catch((err) => {
          console.log(`${prefix}[FTP] Background fetch error:`, err instanceof Error ? err.message : String(err));
        });
    }

    // Job finished
    if (currentJob && (state === "FINISH" || state === "FAILED" || state === "CANCEL")) {
      const finalStatus =
        state === "FINISH" ? "completed" : state === "FAILED" ? "failed" : "cancelled";

      const rawMm = printerState.filamentUsedMm;
      let filamentUsedGrams = printerState.filamentUsedG ?? null;
      if (rawMm !== undefined && filamentUsedAtStart !== null) {
        const deltaMm = rawMm - filamentUsedAtStart;
        filamentUsedGrams = Math.round((deltaMm / 1000) * 2.98);
        console.log(`${prefix}[Worker] filament delta: ${deltaMm}mm → ${filamentUsedGrams}g`);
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
            console.log(`${prefix}[Worker] Using local .3mf data`);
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
        console.log(`${prefix}[Worker] Print ${finalStatus}: ${currentJob.fileName} — ${filamentUsedGrams ?? "?"}g`);
      } catch (e) {
        console.error(`${prefix}[API] finish:`, (e as Error).message);
      }

      currentJob = null;
      filamentUsedAtStart = null;
      ftpFilamentUsage = null;
      ftpFileName = null;
      reportPrinter({ status: "idle", gcodeFile: null, progressPct: null, mcRemainingTime: null });
    }

    // Paused
    if (state === "PAUSE" && lastState !== "PAUSE") {
      reportPrinter({ status: "paused", mcRemainingTime: null });
    }

    // Resumed from pause
    if (state === "RUNNING" && lastState === "PAUSE") {
      reportPrinter({ status: "printing", gcodeFile: printerState.gcodeFile ?? null, progressPct: status.mcPercent ?? null, mcRemainingTime: status.mcRemainingTime ?? null });
    }

    // Progress update during ongoing print
    if (state === "RUNNING" && lastState === "RUNNING" && status.mcPercent !== undefined) {
      reportPrinter({ progressPct: status.mcPercent, mcRemainingTime: status.mcRemainingTime ?? null });
    }

    // HMS errors
    if (status.hmsErrors?.length) {
      for (const err of status.hmsErrors) {
        api("POST", "/api/worker/issues", { code: err.code, printJobId: currentJob?.id })
          .catch((e) => console.error(`${prefix}[API] issue:`, (e as Error).message));
        console.log(`${prefix}[Worker] HMS issue: ${err.code}`);
      }
    }

    lastState = state;
  });

  client.connect();
  console.log(`${prefix}[Worker] Connected — reporting to`, WORKER_API_URL);
  reportPrinter({ status: "idle" });

  return {
    disconnect: () => client.disconnect(),
  };
}

// ── Bootstrap ──────────────────────────────────────────────────────────────────

const PRINTER_IP          = process.env.PRINTER_IP          ?? "";
const PRINTER_SERIAL      = process.env.PRINTER_SERIAL      ?? "";
const PRINTER_ACCESS_CODE = process.env.PRINTER_ACCESS_CODE ?? "";

if (!PRINTER_IP || !PRINTER_SERIAL || !PRINTER_ACCESS_CODE) {
  console.error("Missing: PRINTER_IP, PRINTER_SERIAL, PRINTER_ACCESS_CODE");
  process.exit(1);
}

const handlers: Array<{ disconnect: () => void }> = [];

handlers.push(
  createPrinterHandler({
    ip: PRINTER_IP,
    serial: PRINTER_SERIAL,
    accessCode: PRINTER_ACCESS_CODE,
    label: process.env.PRINTER_NAME ?? "A1 mini",
  })
);

// Optional second printer
const PRINTER_2_IP          = process.env.PRINTER_2_IP          ?? "";
const PRINTER_2_SERIAL      = process.env.PRINTER_2_SERIAL      ?? "";
const PRINTER_2_ACCESS_CODE = process.env.PRINTER_2_ACCESS_CODE ?? "";

if (PRINTER_2_IP && PRINTER_2_SERIAL && PRINTER_2_ACCESS_CODE) {
  handlers.push(
    createPrinterHandler({
      ip: PRINTER_2_IP,
      serial: PRINTER_2_SERIAL,
      accessCode: PRINTER_2_ACCESS_CODE,
      label: process.env.PRINTER_2_NAME ?? "P2S",
    })
  );
  console.log("[Worker] Second printer configured:", PRINTER_2_SERIAL);
}

console.log(`[Worker] Started — ${handlers.length} printer(s) active`);

process.on("SIGINT", async () => {
  for (const h of handlers) h.disconnect();
  process.exit(0);
});
