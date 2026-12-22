import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  await prisma.filament.update({
    where: { id: parseInt(id) },
    data: { isActive: false },
  });
  return NextResponse.json({ ok: true });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const filamentId = parseInt(id);
  const body = await req.json();

  const newPrice =
    body.pricePerKg !== undefined
      ? body.pricePerKg
        ? parseFloat(body.pricePerKg)
        : null
      : undefined;

  const existing = await prisma.filament.findUnique({
    where: { id: filamentId },
    select: { pricePerKg: true },
  });

  const priceChanged =
    newPrice !== undefined && newPrice !== (existing?.pricePerKg ?? null);

  const updateData = {
    brand:         body.brand         ?? undefined,
    material:      body.material      ?? undefined,
    color:         body.color         ?? undefined,
    colorHex:      body.colorHex      ?? undefined,
    initialWeight: body.initialWeight !== undefined ? parseFloat(body.initialWeight) : undefined,
    currentWeight: body.currentWeight !== undefined ? parseFloat(body.currentWeight) : undefined,
    spoolWeight:   body.spoolWeight   !== undefined ? parseFloat(body.spoolWeight)   : undefined,
    pricePerKg:    newPrice,
    notes:         body.notes         !== undefined ? body.notes : undefined,
  };

  let filament;

  if (priceChanged && newPrice !== null) {
    [filament] = await prisma.$transaction([
      prisma.filament.update({ where: { id: filamentId }, data: updateData }),
      prisma.filamentPriceHistory.create({
        data: { filamentId, pricePerKg: newPrice },
      }),
    ]);
  } else {
    filament = await prisma.filament.update({
      where: { id: filamentId },
      data: updateData,
    });
  }

  return NextResponse.json(filament);
}
