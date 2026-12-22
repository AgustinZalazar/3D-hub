import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const profile = await prisma.filamentProfile.findUnique({
    where: { filamentId: parseInt(id) },
  });
  return NextResponse.json(profile);
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json();

  const profile = await prisma.filamentProfile.upsert({
    where: { filamentId: parseInt(id) },
    create: {
      filamentId:     parseInt(id),
      nozzleTempMin:  body.nozzleTempMin  != null ? parseInt(body.nozzleTempMin)  : null,
      nozzleTempMax:  body.nozzleTempMax  != null ? parseInt(body.nozzleTempMax)  : null,
      bedTempMin:     body.bedTempMin     != null ? parseInt(body.bedTempMin)     : null,
      bedTempMax:     body.bedTempMax     != null ? parseInt(body.bedTempMax)     : null,
      printSpeedMms:  body.printSpeedMms  != null ? parseInt(body.printSpeedMms)  : null,
      fanSpeedPct:    body.fanSpeedPct    != null ? parseInt(body.fanSpeedPct)    : null,
      retractionMm:   body.retractionMm   != null ? parseFloat(body.retractionMm)   : null,
      retractionSpeed:body.retractionSpeed!= null ? parseInt(body.retractionSpeed): null,
      notes:          body.notes          ?? null,
    },
    update: {
      nozzleTempMin:  body.nozzleTempMin  != null ? parseInt(body.nozzleTempMin)  : null,
      nozzleTempMax:  body.nozzleTempMax  != null ? parseInt(body.nozzleTempMax)  : null,
      bedTempMin:     body.bedTempMin     != null ? parseInt(body.bedTempMin)     : null,
      bedTempMax:     body.bedTempMax     != null ? parseInt(body.bedTempMax)     : null,
      printSpeedMms:  body.printSpeedMms  != null ? parseInt(body.printSpeedMms)  : null,
      fanSpeedPct:    body.fanSpeedPct    != null ? parseInt(body.fanSpeedPct)    : null,
      retractionMm:   body.retractionMm   != null ? parseFloat(body.retractionMm)   : null,
      retractionSpeed:body.retractionSpeed!= null ? parseInt(body.retractionSpeed): null,
      notes:          body.notes          ?? null,
    },
  });

  return NextResponse.json(profile);
}
