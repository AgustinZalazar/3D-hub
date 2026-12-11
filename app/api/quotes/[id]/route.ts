import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const quote = await prisma.productQuote.findUnique({
    where: { id: parseInt(id) },
    include: { printerProfile: true },
  });
  if (!quote) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(quote);
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json();

  const f = (v: unknown, def = 0) => { const n = parseFloat(String(v ?? def)); return isNaN(n) ? def : n; };
  const i = (v: unknown, def = 0) => { const n = parseInt(String(v ?? def)); return isNaN(n) ? def : n; };

  const quote = await prisma.productQuote.update({
    where: { id: parseInt(id) },
    data: {
      name:              body.name ?? "Sin nombre",
      modelFiles:        body.modelFiles        ? JSON.stringify(body.modelFiles) : null,
      filamentsData:     JSON.stringify(body.filamentsData     ?? []),
      printHours:        f(body.printHours,   0),
      printMinutes:      f(body.printMinutes, 0),
      printerProfile:    body.printerProfileId ? { connect: { id: i(body.printerProfileId) } } : { disconnect: true },
      wattage:           f(body.wattage,        65),
      kwHPrice:          f(body.kwHPrice,        0),
      lifeHours:         i(body.lifeHours,    5000),
      partsPrice:        f(body.partsPrice,      0),
      errorMarginPct:    f(body.errorMarginPct, 15),
      externalMaterials: JSON.stringify(body.externalMaterials ?? []),
      colorVariants:     body.colorVariants ? JSON.stringify(body.colorVariants) : null,
      fixedCosts:        f(body.fixedCosts,      0),
      profitMode:        body.profitMode  ?? "multiplier",
      profitValue:       f(body.profitValue,     4),
      commissionPct:     f(body.commissionPct,   0),
      productionCost:    body.productionCost   != null ? f(body.productionCost)   : null,
      totalCost:         body.totalCost        != null ? f(body.totalCost)        : null,
      salePrice:         body.salePrice        != null ? f(body.salePrice)        : null,
      salePriceWithFee:  body.salePriceWithFee != null ? f(body.salePriceWithFee) : null,
    },
  });

  return NextResponse.json(quote);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await prisma.productQuote.delete({ where: { id: parseInt(id) } });
  return NextResponse.json({ ok: true });
}
