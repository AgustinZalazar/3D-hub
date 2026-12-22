"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Filament } from "@prisma/client";
import { InsumoRow } from "./insumo-row";

const CATEGORY_LABELS: Record<string, string> = {
  filament: "Filamentos",
  resin:    "Resinas",
  material: "Materiales",
};

export function InsumosList({ insumos }: { insumos: Filament[] }) {
  const router = useRouter();
  const [saving, setSaving] = useState<number | null>(null);

  async function handlePriceUpdate(id: number, pricePerKg: number | null) {
    setSaving(id);
    await fetch(`/api/insumos/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pricePerKg }),
    });
    router.refresh();
    setSaving(null);
  }

  if (insumos.length === 0) {
    return (
      <div
        className="card flex flex-col items-center justify-center py-16 text-center"
        style={{ color: "var(--t3)" }}
      >
        <p style={{ fontWeight: 500, color: "var(--t2)", marginBottom: "4px" }}>
          Sin insumos cargados
        </p>
        <p style={{ fontSize: "13px" }}>
          Agregá filamentos desde la sección Filamentos.
        </p>
      </div>
    );
  }

  const grouped = insumos.reduce<Record<string, Filament[]>>((acc, f) => {
    const cat = f.category ?? "filament";
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(f);
    return acc;
  }, {});

  const categoryOrder = ["filament", "resin", "material"];
  const categories = [
    ...categoryOrder.filter((c) => grouped[c]),
    ...Object.keys(grouped).filter((c) => !categoryOrder.includes(c)),
  ];

  return (
    <div className="space-y-8">
      {categories.map((cat) => (
        <div key={cat}>
          <p
            style={{
              fontSize: "11px",
              fontWeight: 600,
              letterSpacing: "0.07em",
              textTransform: "uppercase",
              color: "var(--t3)",
              marginBottom: "8px",
            }}
          >
            {CATEGORY_LABELS[cat] ?? cat}
          </p>

          <div className="card overflow-hidden">
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid var(--border-subtle)" }}>
                  <th style={thStyle}>Insumo</th>
                  <th style={thStyle}>Material</th>
                  <th style={thStyle}>Stock</th>
                  <th style={{ ...thStyle, textAlign: "right" }}>Precio / kg</th>
                  <th style={{ ...thStyle, width: "40px" }} />
                </tr>
              </thead>
              <tbody>
                {grouped[cat].map((f, i) => (
                  <InsumoRow
                    key={f.id}
                    insumo={f}
                    isLast={i === grouped[cat].length - 1}
                    saving={saving === f.id}
                    onPriceUpdate={handlePriceUpdate}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </div>
  );
}

const thStyle: React.CSSProperties = {
  padding: "10px 16px",
  textAlign: "left",
  fontSize: "11px",
  fontWeight: 600,
  color: "var(--t3)",
  letterSpacing: "0.03em",
};
