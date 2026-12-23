import { prisma } from "@/lib/db/client";
import { InsumosList } from "@/components/insumos/insumos-list";

export default async function InsumosPage() {
  const supplies = await prisma.supply.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1
            className="font-semibold tracking-tight"
            style={{ fontSize: "24px", letterSpacing: "-0.02em", color: "var(--t1)" }}
          >
            Insumos
          </h1>
          <p style={{ fontSize: "13px", color: "var(--t3)", marginTop: "2px" }}>
            {supplies.length} insumo{supplies.length !== 1 ? "s" : ""}
          </p>
        </div>
      </div>

      <InsumosList initialSupplies={supplies} />
    </div>
  );
}
