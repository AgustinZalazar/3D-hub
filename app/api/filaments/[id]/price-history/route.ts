import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const history = await prisma.filamentPriceHistory.findMany({
    where: { filamentId: parseInt(id) },
    orderBy: { recordedAt: "desc" },
  });
  return NextResponse.json(history);
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const filamentId = parseInt(id);
  const body = await req.json();
  const pricePerKg = parseFloat(body.pricePerKg);
  const note: string | undefined = body.note ?? undefined;

  const [entry] = await prisma.$transaction([
    prisma.filamentPriceHistory.create({
      data: { filamentId, pricePerKg, note },
    }),
    prisma.filament.update({
      where: { id: filamentId },
      data: { pricePerKg },
    }),
  ]);

  return NextResponse.json(entry, { status: 201 });
}
