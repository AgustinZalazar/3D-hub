import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";
import { validateWorkerAuth } from "@/lib/worker-auth";

const HMS_TITLES: Record<string, string> = {
  "07000000_07000000": "Filament jam detected",
  "05000000_05000000": "Nozzle temperature fault",
  "03000000_03000000": "Bed temperature fault",
  "0C000000_0C000000": "Fan error detected",
};

// POST /api/worker/issues — log an HMS issue (idempotent: skips if already open)
export async function POST(req: NextRequest) {
  if (!validateWorkerAuth(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { code, printJobId } = body as { code: string; printJobId?: number };

  const existing = await prisma.issue.findFirst({
    where: { code, status: { not: "resolved" } },
  });
  if (existing) return NextResponse.json(existing);

  const issue = await prisma.issue.create({
    data: {
      type: "hms",
      severity: "error",
      code,
      title: HMS_TITLES[code] ?? `HMS error: ${code}`,
      printJobId: printJobId ?? null,
    },
  });

  return NextResponse.json(issue, { status: 201 });
}
