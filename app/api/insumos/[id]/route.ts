import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json();

  const data: Record<string, unknown> = {};

  if (body.pricePerKg !== undefined) {
    data.pricePerKg = body.pricePerKg !== null && body.pricePerKg !== ""
      ? parseFloat(body.pricePerKg)
      : null;
  }

  if (body.category !== undefined) {
    data.category = body.category;
  }

  const insumo = await prisma.filament.update({
    where: { id: parseInt(id) },
    data,
  });

  return NextResponse.json(insumo);
}
