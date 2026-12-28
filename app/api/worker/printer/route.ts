import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";
import { validateWorkerAuth } from "@/lib/worker-auth";

// PUT /api/worker/printer — upsert printer state (called by worker)
export async function PUT(req: NextRequest) {
  if (!validateWorkerAuth(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { serial, name, status, gcodeFile, progressPct, mcRemainingTime } = body as {
    serial: string;
    name: string;
    status?: string;
    gcodeFile?: string | null;
    progressPct?: number | null;
    mcRemainingTime?: number | null;
  };

  if (!serial || !name) {
    return NextResponse.json({ error: "serial and name are required" }, { status: 400 });
  }

  const data: Record<string, unknown> = {
    name,
    lastSeenAt: new Date(),
    updatedAt: new Date(),
  };
  if (status !== undefined) data.status = status;
  if (gcodeFile !== undefined) data.gcodeFile = gcodeFile;
  if (progressPct !== undefined) data.progressPct = progressPct;
  if (mcRemainingTime !== undefined) data.mcRemainingTime = mcRemainingTime;

  const printer = await prisma.printer.upsert({
    where: { serial },
    create: {
      serial,
      name,
      status: status ?? "idle",
      gcodeFile: gcodeFile ?? null,
      progressPct: progressPct ?? null,
      lastSeenAt: new Date(),
    },
    update: data,
  });

  return NextResponse.json(printer);
}
