import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";

export async function GET() {
  const items = await prisma.catalogItem.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    include: {
      entries: {
        include: {
          quote: {
            select: {
              id: true,
              name: true,
              salePrice: true,
              salePriceWithFee: true,
              filamentsData: true,
            },
          },
        },
      },
    },
  });
  return NextResponse.json(items);
}

export async function POST(req: NextRequest) {
  const body = await req.json();

  const photosArr: string[] = body.photos ?? (body.photo ? [body.photo] : []);
  const item = await prisma.catalogItem.create({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    data: {
      name:           body.name ?? "Sin nombre",
      description:    body.description ?? null,
      photo:          photosArr[0] ?? null,
      photos:         photosArr.length > 0 ? JSON.stringify(photosArr) : null,
      price:          body.price != null ? parseFloat(body.price) : null,
      colorVariants:  body.colorVariants != null ? JSON.stringify(body.colorVariants) : null,
      isPublished:    body.isPublished ?? true,
      sortOrder:      body.sortOrder ?? 0,
      wholesalePrice:  body.wholesalePrice != null ? parseFloat(body.wholesalePrice) : null,
      wholesaleMinQty: body.wholesaleMinQty != null ? parseInt(body.wholesaleMinQty) : null,
      entries: body.quoteIds?.length
        ? {
            create: (body.quoteIds as number[]).map((qid: number) => ({
              quoteId: qid,
              quantity: 1,
            })),
          }
        : undefined,
    },
    include: {
      entries: { include: { quote: true } },
    },
  });

  return NextResponse.json(item, { status: 201 });
}
