import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";
import { validateWorkerAuth } from "@/lib/worker-auth";

interface FilamentUsage {
  colorHex: string;
  grams: number;
}

interface VtTray {
  colorHex: string;
  trayType: string;
}

// POST /api/worker/jobs/:id/finish — finalize job and build pending deduction
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!validateWorkerAuth(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const jobId = parseInt(id);
  const body = await req.json();

  const {
    status,                // "completed" | "failed" | "cancelled"
    filamentUsedGrams,     // number | null — total grams from MQTT delta
    durationSeconds,       // number | null
    ftpUsage,              // FilamentUsage[] | null — per-color from printer FTP or local 3mf
    vtTray,                // VtTray | null — currently loaded spool from MQTT
  }: {
    status: string;
    filamentUsedGrams: number | null;
    durationSeconds: number | null;
    ftpUsage: FilamentUsage[] | null;
    vtTray: VtTray | null;
  } = body;

  const finishedAt = new Date();

  // Build pending deduction (same logic as the old local deductFilamentStock)
  const filaments = await prisma.filament.findMany({ where: { isActive: true } });

  type PendingItem = {
    colorHex: string;
    grams: number;
    filamentId: number | null;
    filamentLabel: string;
    editable: boolean;
  };

  const toItems = (usage: FilamentUsage[]): PendingItem[] =>
    usage
      .filter((u) => u.grams > 0)
      .map((u) => {
        const match = filaments.find(
          (f) => (f.colorHex ?? "").replace("#", "").toLowerCase() === u.colorHex.replace("#", "").toLowerCase()
        );
        return {
          colorHex: u.colorHex,
          grams: u.grams,
          filamentId: match?.id ?? null,
          filamentLabel: match ? `${match.brand} ${match.material} — ${match.color}` : "Sin coincidencia",
          editable: false,
        };
      });

  let pending: PendingItem[] = [];

  // Source 1: FTP per-color (most accurate)
  if (ftpUsage && ftpUsage.length > 0) {
    pending = toItems(ftpUsage);
  }

  // Source 2: MQTT total matched by vt_tray color or most recent filament
  if (pending.length === 0 && filamentUsedGrams && filamentUsedGrams > 0) {
    let active = vtTray
      ? filaments.find(
          (f) => (f.colorHex ?? "").replace("#", "").toLowerCase() === vtTray.colorHex.replace("#", "").toLowerCase()
        ) ?? null
      : null;

    if (!active) {
      active = await prisma.filament.findFirst({ where: { isActive: true }, orderBy: { updatedAt: "desc" } });
    }

    if (active) {
      pending = [{
        colorHex: vtTray?.colorHex ?? active.colorHex ?? "#888888",
        grams: filamentUsedGrams,
        filamentId: active.id,
        filamentLabel: `${active.brand} ${active.material} — ${active.color}`,
        editable: false,
      }];
    }
  }

  // Source 3: manual fallback
  if (pending.length === 0 && filaments.length > 0) {
    pending = filaments.slice(0, 3).map((f) => ({
      colorHex: f.colorHex ?? "#888888",
      grams: 0,
      filamentId: f.id,
      filamentLabel: `${f.brand} ${f.material} — ${f.color}`,
      editable: true,
    }));
  }

  const job = await prisma.printJob.update({
    where: { id: jobId },
    data: {
      status,
      finishedAt,
      filamentUsedGrams: filamentUsedGrams ?? null,
      durationSeconds: durationSeconds ?? null,
      pendingDeduction: pending.length > 0 ? JSON.stringify(pending) : null,
    },
    select: { id: true, status: true, filamentUsedGrams: true },
  });

  return NextResponse.json(job);
}
