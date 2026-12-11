import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";
import { validateWorkerAuth } from "@/lib/worker-auth";

// PATCH /api/worker/jobs/:id — update filename or other mid-print fields
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!validateWorkerAuth(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await req.json();

  const data: Record<string, unknown> = {};
  if (body.fileName  !== undefined) data.fileName  = body.fileName;
  if (body.status    !== undefined) data.status    = body.status;

  const job = await prisma.printJob.update({
    where: { id: parseInt(id) },
    data,
    select: { id: true, fileName: true, status: true },
  });

  return NextResponse.json(job);
}
