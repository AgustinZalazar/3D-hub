import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";

export async function GET() {
  const printers = await prisma.printer.findMany({ orderBy: { serial: "asc" } });
  const runningJobs = await prisma.printJob.findMany({
    where: { status: "running" },
    select: {
      id: true,
      fileName: true,
      startedAt: true,
      printerSerial: true,
      progressPct: true,
      pausado: true,
      filament: { select: { color: true, colorHex: true, material: true, brand: true } },
    },
  });

  const result = printers.map((p) => {
    const job = runningJobs.find((j) => j.printerSerial === p.serial) ?? null;
    return { ...p, job };
  });

  return NextResponse.json(result);
}
