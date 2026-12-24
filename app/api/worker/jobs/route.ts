import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";
import { validateWorkerAuth } from "@/lib/worker-auth";

// GET /api/worker/jobs?status=running&serial=XXXX — check if a job is already running (worker restart recovery)
export async function GET(req: NextRequest) {
  if (!validateWorkerAuth(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const status = req.nextUrl.searchParams.get("status") ?? "running";
  const serial = req.nextUrl.searchParams.get("serial");

  const job = await prisma.printJob.findFirst({
    where: {
      status,
      ...(serial ? { printerSerial: serial } : {}),
    },
    orderBy: { startedAt: "desc" },
    select: { id: true, fileName: true, startedAt: true, status: true },
  });
  return NextResponse.json(job ?? null);
}

// POST /api/worker/jobs — create a new print job
export async function POST(req: NextRequest) {
  if (!validateWorkerAuth(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { fileName, startedAt, printerSerial } = body;

  const job = await prisma.printJob.create({
    data: {
      fileName: fileName ?? "unknown",
      status: "running",
      startedAt: startedAt ? new Date(startedAt) : new Date(),
      ...(printerSerial ? { printerSerial } : {}),
    },
    select: { id: true, fileName: true, startedAt: true },
  });

  return NextResponse.json(job, { status: 201 });
}
