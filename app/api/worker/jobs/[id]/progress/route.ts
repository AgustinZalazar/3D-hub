import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";
import { validateWorkerAuth } from "@/lib/worker-auth";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!validateWorkerAuth(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await req.json();

  const data: Record<string, unknown> = {};
  if (body.progressPct !== undefined) data.progressPct = body.progressPct;
  if (body.pausado !== undefined) data.pausado = body.pausado;

  const job = await prisma.printJob.update({
    where: { id: parseInt(id) },
    data,
    select: { id: true, progressPct: true, pausado: true },
  });

  return NextResponse.json(job);
}
