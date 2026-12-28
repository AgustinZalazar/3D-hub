import { prisma } from "@/lib/db/client";
import { DashboardClient } from "@/components/dashboard/dashboard-client";

function greeting() {
  const h = new Date().getHours();
  if (h < 13) return "Buenos días";
  if (h < 20) return "Buenas tardes";
  return "Buenas noches";
}

async function getStats() {
  const [totalJobs, completedJobs, openIssues, durationAgg, totalClients, salesActive, salesDelivered, filaments] =
    await Promise.all([
      prisma.printJob.count(),
      prisma.printJob.count({ where: { status: "completed" } }),
      prisma.issue.count({ where: { status: "open" } }),
      prisma.printJob.aggregate({ _sum: { durationSeconds: true }, where: { status: "completed" } }),
      prisma.client.count(),
      prisma.sale.count({ where: { status: { notIn: ["entregado", "cancelado"] } } }),
      prisma.sale.count({ where: { status: "entregado" } }),
      prisma.filament.findMany({
        where: { isActive: true },
        select: { id: true, brand: true, material: true, color: true, colorHex: true, currentWeight: true, initialWeight: true },
      }),
    ]);

  const totalHours = Math.round((durationAgg._sum.durationSeconds ?? 0) / 3600);
  const successRate = totalJobs > 0 ? Math.round((completedJobs / totalJobs) * 100) : null;
  const lowFilaments = filaments.filter((f) => f.currentWeight < 200);

  return { totalHours, completedJobs, successRate, totalClients, salesActive, salesDelivered, openIssues, filaments, lowFilaments };
}

export default async function DashboardPage() {
  const stats = await getStats();
  return <DashboardClient stats={stats} greeting={greeting()} />;
}
