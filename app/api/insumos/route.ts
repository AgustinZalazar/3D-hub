import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";

export async function GET() {
  const insumos = await prisma.filament.findMany({
    where: { isActive: true },
    orderBy: [{ category: "asc" }, { brand: "asc" }],
  });
  return NextResponse.json(insumos);
}
