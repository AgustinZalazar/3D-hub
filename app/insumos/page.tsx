import { prisma } from "@/lib/db/client";
import { InsumosList } from "@/components/insumos/insumos-list";

export default async function InsumosPage() {
  const insumos = await prisma.filament.findMany({
    where: { isActive: true },
    orderBy: [{ category: "asc" }, { brand: "asc" }],
  });

  const withPrice = insumos.filter((f) => f.pricePerKg != null).length;
  const withoutPrice = insumos.length - withPrice;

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
            {insumos.length} insumo{insumos.length !== 1 ? "s" : ""}
            {withoutPrice > 0 && (
              <span style={{ color: "var(--warning)", marginLeft: "8px" }}>
                · {withoutPrice} sin precio
              </span>
            )}
          </p>
        </div>
      </div>

      <InsumosList insumos={insumos} />
    </div>
  );
}
