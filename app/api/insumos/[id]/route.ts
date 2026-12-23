import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json();

  const data: Record<string, unknown> = {};
  if (body.name !== undefined) data.name = body.name;
  if (body.unitPrice !== undefined) data.unitPrice = parseFloat(body.unitPrice);
  if (body.unit !== undefined) data.unit = body.unit;
  if (body.notes !== undefined) data.notes = body.notes || null;

  const supply = await prisma.supply.update({
    where: { id: parseInt(id) },
    data,
  });
  return NextResponse.json(supply);
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  await prisma.supply.update({
    where: { id: parseInt(id) },
    data: { isActive: false },
  });
  return NextResponse.json({ ok: true });
}
