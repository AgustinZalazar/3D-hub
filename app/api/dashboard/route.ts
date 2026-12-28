import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";

export async function GET() {
  const now = new Date();
  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

  const [salesLast6Months, activeSales, allTimeSales] = await Promise.all([
    prisma.sale.findMany({
      where: { createdAt: { gte: sixMonthsAgo }, status: { not: "cancelado" } },
      select: { totalAmount: true, createdAt: true },
    }),
    prisma.sale.findMany({
      where: { status: { notIn: ["entregado", "cancelado"] } },
      include: { client: { select: { id: true, name: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.sale.findMany({
      where: { status: { notIn: ["cancelado"] } },
      select: { items: true },
    }),
  ]);

  // Monthly sales breakdown (last 6 months)
  const monthLabels = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  const monthlySales: { month: string; amount: number; index: number }[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const month = d.getMonth();
    const year = d.getFullYear();
    const total = salesLast6Months
      .filter((s) => {
        const sd = new Date(s.createdAt);
        return sd.getMonth() === month && sd.getFullYear() === year;
      })
      .reduce((sum, s) => sum + s.totalAmount, 0);
    monthlySales.push({ month: monthLabels[month], amount: total, index: 5 - i });
  }

  const thisMonth = monthlySales[5].amount;
  const prevMonth = monthlySales[4].amount;
  const variation = prevMonth > 0 ? Math.round(((thisMonth - prevMonth) / prevMonth) * 100) : null;

  // Product sales aggregation
  const productSales: Record<string, { name: string; units: number; revenue: number; catalogItemId?: number }> = {};
  for (const sale of allTimeSales) {
    try {
      const items = JSON.parse(sale.items) as Array<{ name: string; quantity: number; unitPrice: number; catalogItemId?: number }>;
      for (const item of items) {
        const key = item.catalogItemId ? `cat_${item.catalogItemId}` : item.name;
        if (!productSales[key]) {
          productSales[key] = { name: item.name, units: 0, revenue: 0, catalogItemId: item.catalogItemId };
        }
        productSales[key].units += item.quantity;
        productSales[key].revenue += item.quantity * item.unitPrice;
      }
    } catch {}
  }

  const sortedProducts = Object.values(productSales).sort((a, b) => b.units - a.units);
  const mostSoldRaw = sortedProducts[0] ?? null;
  const leastSoldRaw = sortedProducts.length > 1 ? sortedProducts[sortedProducts.length - 1] : null;

  async function getCatalogPhoto(catalogItemId?: number, name?: string): Promise<string | null> {
    if (catalogItemId) {
      const item = await prisma.catalogItem.findUnique({
        where: { id: catalogItemId },
        select: { photos: true, photo: true },
      });
      if (item) {
        try {
          const photos = JSON.parse(item.photos ?? "[]") as string[];
          if (photos[0]) return photos[0];
        } catch {}
        return item.photo ?? null;
      }
    }
    if (name) {
      const item = await prisma.catalogItem.findFirst({
        where: { name: { contains: name } },
        select: { photos: true, photo: true },
      });
      if (item) {
        try {
          const photos = JSON.parse(item.photos ?? "[]") as string[];
          if (photos[0]) return photos[0];
        } catch {}
        return item.photo ?? null;
      }
    }
    return null;
  }

  const [mostSoldPhoto, leastSoldPhoto] = await Promise.all([
    getCatalogPhoto(mostSoldRaw?.catalogItemId, mostSoldRaw?.name),
    getCatalogPhoto(leastSoldRaw?.catalogItemId, leastSoldRaw?.name),
  ]);

  return NextResponse.json({
    monthlySales,
    thisMonth,
    prevMonth,
    variation,
    activeSales: activeSales.map((s) => ({
      id: s.id,
      client: s.client,
      status: s.status,
      items: s.items,
      totalAmount: s.totalAmount,
      deliveryDate: s.deliveryDate,
      createdAt: s.createdAt,
    })),
    mostSold: mostSoldRaw ? { ...mostSoldRaw, photo: mostSoldPhoto } : null,
    leastSold: leastSoldRaw ? { ...leastSoldRaw, photo: leastSoldPhoto } : null,
  });
}
