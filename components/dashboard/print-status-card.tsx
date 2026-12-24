"use client";

import { useEffect, useState } from "react";
import { Clock } from "lucide-react";
import ImpresoraAbierta from "@/components/impresoras/ImpresoraAbierta";
import ImpresoraCerrada from "@/components/impresoras/ImpresoraCerrada";

type RunningJob = {
  id: number;
  fileName: string;
  startedAt: string;
  progressPct: number | null;
  pausado: boolean;
  printerSerial: string | null;
  filament: {
    color: string;
    colorHex: string | null;
    material: string;
    brand: string;
  } | null;
};

type PrinterEntry = {
  id: number;
  serial: string;
  name: string;
  status: string; // offline | idle | printing | paused | error
  gcodeFile: string | null;
  progressPct: number | null;
  lastSeenAt: string;
  job: RunningJob | null;
};

function formatElapsed(startedAt: string) {
  const diff = Math.floor((Date.now() - new Date(startedAt).getTime()) / 1000);
  const h = Math.floor(diff / 3600);
  const m = Math.floor((diff % 3600) / 60);
  const s = diff % 60;
  if (h > 0) return `${h}h ${String(m).padStart(2, "0")}m`;
  if (m > 0) return `${m}m ${String(s).padStart(2, "0")}s`;
  return `${s}s`;
}

function cleanFileName(name: string) {
  return name.replace(/\.(gcode\.)?3mf$/i, "").replace(/\.gcode$/i, "").replace(/_/g, " ");
}

function PrinterCard({ printer }: { printer: PrinterEntry }) {
  const [elapsed, setElapsed] = useState("");

  const startedAt = printer.job?.startedAt;

  useEffect(() => {
    if (!startedAt) return;
    const tick = () => setElapsed(formatElapsed(startedAt));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [startedAt]);

  const isClosed = printer.serial.startsWith("P");
  const Impresora = isClosed ? ImpresoraCerrada : ImpresoraAbierta;

  const { status, job, gcodeFile, progressPct } = printer;

  const isOffline  = status === "offline";
  const isIdle     = status === "idle";
  const isPrinting = status === "printing";
  const isPaused   = status === "paused";
  const isError    = status === "error";

  const filePct  = isPrinting || isPaused ? (job?.progressPct ?? progressPct ?? undefined) : undefined;
  const filamentColor = job?.filament?.colorHex ?? undefined;

  let statusLabel = "";
  if (isOffline)  statusLabel = "Desconectada";
  else if (isIdle) statusLabel = "En espera";
  else if (isPaused) statusLabel = "Pausada";
  else if (isError) statusLabel = "Error";
  else if (isPrinting && (gcodeFile || job?.fileName)) {
    statusLabel = cleanFileName(job?.fileName ?? gcodeFile ?? "");
  }

  return (
    <div
      className="card flex flex-col items-center gap-3 p-4 flex-shrink-0"
      style={{ minWidth: "220px", opacity: isOffline ? 0.5 : 1 }}
    >
      <Impresora
        progreso={filePct}
        color={filamentColor}
        pausado={isPaused}
        ancho={220}
      />

      <div className="w-full flex flex-col gap-1">
        <p
          className="font-semibold truncate"
          style={{ fontSize: "14px", color: isOffline ? "var(--t3)" : "var(--t1)", letterSpacing: "-0.015em", lineHeight: 1.2 }}
        >
          {statusLabel || printer.name}
        </p>

        {isPrinting && startedAt && (
          <div className="flex items-center gap-1.5">
            <Clock size={11} strokeWidth={2} style={{ color: "var(--t3)" }} />
            <span
              className="num-tabular font-semibold"
              style={{ fontSize: "13px", color: "var(--t2)", letterSpacing: "-0.01em" }}
            >
              {elapsed}
            </span>
            <span style={{ fontSize: "11px", color: "var(--t3)" }}>transcurrido</span>
          </div>
        )}

        {!isPrinting && (
          <span style={{ fontSize: "11px", color: "var(--t3)" }}>{printer.name}</span>
        )}
      </div>
    </div>
  );
}

export function PrintStatusCard() {
  const [printers, setPrinters] = useState<PrinterEntry[] | undefined>(undefined);

  useEffect(() => {
    const fetchPrinters = () =>
      fetch("/api/printer/current")
        .then((r) => r.json())
        .then(setPrinters)
        .catch(() => {});
    fetchPrinters();
    const poll = setInterval(fetchPrinters, 5000);
    return () => clearInterval(poll);
  }, []);

  // While loading, render nothing to avoid layout shift
  if (printers === undefined) return null;

  // No printers registered (worker never started)
  if (printers.length === 0) return null;

  return (
    <div className="flex overflow-x-auto gap-4">
      {printers.map((p) => (
        <PrinterCard key={p.serial} printer={p} />
      ))}
    </div>
  );
}
