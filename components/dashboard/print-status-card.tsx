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

function JobCard({ job }: { job: RunningJob }) {
  const [elapsed, setElapsed] = useState("");

  useEffect(() => {
    if (!job.startedAt) return;
    const tick = () => setElapsed(formatElapsed(job.startedAt));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [job.startedAt]);

  const EsPCerrada = job.printerSerial?.startsWith("P");
  const Impresora = EsPCerrada ? ImpresoraCerrada : ImpresoraAbierta;

  return (
    <div className="card flex flex-col items-center gap-3 p-4 flex-shrink-0" style={{ minWidth: "220px" }}>
      <Impresora
        progreso={job.progressPct ?? undefined}
        color={job.filament?.colorHex ?? undefined}
        pausado={job.pausado}
        ancho={220}
      />

      <div className="w-full flex flex-col gap-1">
        <p
          className="font-semibold truncate"
          style={{ fontSize: "14px", color: "var(--t1)", letterSpacing: "-0.015em", lineHeight: 1.2 }}
        >
          {cleanFileName(job.fileName)}
        </p>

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
      </div>
    </div>
  );
}

export function PrintStatusCard() {
  const [jobs, setJobs] = useState<RunningJob[] | undefined>(undefined);

  useEffect(() => {
    const fetchJobs = () =>
      fetch("/api/printer/current")
        .then((r) => r.json())
        .then(setJobs)
        .catch(() => {});
    fetchJobs();
    const poll = setInterval(fetchJobs, 5000);
    return () => clearInterval(poll);
  }, []);

  // While loading, render nothing to avoid layout shift
  if (jobs === undefined) return null;

  // No active jobs: show a single idle printer so the component is visible
  if (jobs.length === 0) {
    return (
      <div className="flex overflow-x-auto gap-4">
        <div className="card flex flex-col items-center gap-3 p-4 flex-shrink-0" style={{ minWidth: "220px" }}>
          <ImpresoraAbierta
            progreso={undefined}
            texto="Sin impresión activa"
            ancho={220}
          />
          <div className="w-full flex flex-col gap-1">
            <p
              className="font-semibold"
              style={{ fontSize: "14px", color: "var(--t2)", letterSpacing: "-0.015em", lineHeight: 1.2 }}
            >
              Sin impresión activa
            </p>
            <span style={{ fontSize: "11px", color: "var(--t3)" }}>Impresora inactiva</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex overflow-x-auto gap-4">
      {jobs.map((job) => (
        <JobCard key={job.id} job={job} />
      ))}
    </div>
  );
}
