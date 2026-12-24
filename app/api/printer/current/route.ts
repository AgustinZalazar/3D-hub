import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";

export async function GET() {
  const jobs = await prisma.printJob.findMany({
    where: { status: "running" },
    orderBy: { startedAt: "desc" },
    select: {
      id: true,
      fileName: true,
      startedAt: true,
      progressPct: true,
      pausado: true,
      printerSerial: true,
      filament: {
        select: { color: true, colorHex: true, material: true, brand: true },
      },
    },
  });
  return NextResponse.json(jobs);
}
