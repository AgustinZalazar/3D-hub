import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";

export async function GET() {
  const supplies = await prisma.supply.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
  });
  return NextResponse.json(supplies);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const supply = await prisma.supply.create({
    data: {
      name: body.name,
      unitPrice: parseFloat(body.unitPrice),
      unit: body.unit ?? "unidad",
      notes: body.notes ?? null,
    },
  });
  return NextResponse.json(supply, { status: 201 });
}
