"use client";

import { useState, useRef, useEffect } from "react";
import { Check, Pencil, X } from "lucide-react";
import type { Filament } from "@prisma/client";

interface Props {
  insumo: Filament;
  isLast: boolean;
  saving: boolean;
  onPriceUpdate: (id: number, price: number | null) => Promise<void>;
}

export function InsumoRow({ insumo, isLast, saving, onPriceUpdate }: Props) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(
    insumo.pricePerKg != null ? String(insumo.pricePerKg) : ""
  );
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) inputRef.current?.select();
  }, [editing]);

  async function handleSave() {
    const price = draft === "" ? null : parseFloat(draft);
    await onPriceUpdate(insumo.id, price);
    setEditing(false);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter") handleSave();
    if (e.key === "Escape") {
      setDraft(insumo.pricePerKg != null ? String(insumo.pricePerKg) : "");
      setEditing(false);
    }
  }

  const usableWeight = insumo.currentWeight - insumo.spoolWeight;
  const pct = Math.round((insumo.currentWeight / insumo.initialWeight) * 100);
  const isCritical = usableWeight < 100;
  const isLow = usableWeight < 200;

  return (
    <tr
      style={{
        borderBottom: isLast ? "none" : "1px solid var(--border-subtle)",
        transition: "background 120ms",
      }}
      onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.background = "var(--page-bg)")}
      onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.background = "transparent")}
    >
      {/* Name */}
      <td style={{ padding: "12px 16px" }}>
        <div className="flex items-center gap-2.5">
          {insumo.colorHex && (
            <span
              className="flex-shrink-0 rounded-full"
              style={{
                width: "10px",
                height: "10px",
                background: insumo.colorHex,
                border: "1.5px solid var(--border)",
              }}
            />
          )}
          <div>
            <p style={{ fontWeight: 500, fontSize: "13px", color: "var(--t1)" }}>
              {insumo.brand}
            </p>
            <p style={{ fontSize: "12px", color: "var(--t3)" }}>{insumo.color}</p>
          </div>
        </div>
      </td>

      {/* Material */}
      <td style={{ padding: "12px 16px" }}>
        <span
          className="px-2 py-px rounded-full"
          style={{
            fontSize: "11px",
            fontWeight: 500,
            background: "var(--page-bg)",
            color: "var(--t3)",
            border: "1px solid var(--border-subtle)",
          }}
        >
          {insumo.material}
        </span>
      </td>

      {/* Stock */}
      <td style={{ padding: "12px 16px" }}>
        <div className="flex items-center gap-2">
          <div
            className="rounded-full overflow-hidden"
            style={{ width: "48px", height: "4px", background: "var(--border-subtle)", flexShrink: 0 }}
          >
            <div
              className="h-full rounded-full"
              style={{
                width: `${pct}%`,
                background: isCritical ? "var(--danger)" : isLow ? "var(--warning)" : "var(--success)",
              }}
            />
          </div>
          <span
            className="num-tabular"
            style={{
              fontSize: "12px",
              color: isCritical ? "var(--danger)" : isLow ? "var(--warning)" : "var(--t3)",
            }}
          >
            {usableWeight}g
          </span>
        </div>
      </td>

      {/* Price */}
      <td style={{ padding: "12px 16px", textAlign: "right" }}>
        {editing ? (
          <div className="flex items-center justify-end gap-1.5">
            <div className="relative">
              <input
                ref={inputRef}
                type="number"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={handleKeyDown}
                min="0"
                step="any"
                placeholder="0"
                style={{
                  width: "100px",
                  background: "var(--card-bg)",
                  border: "1px solid var(--accent-border)",
                  borderRadius: "var(--r-sm)",
                  padding: "5px 32px 5px 8px",
                  fontSize: "13px",
                  color: "var(--t1)",
                  outline: "none",
                  textAlign: "right",
                }}
              />
              <span
                style={{
                  position: "absolute",
                  right: "8px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  fontSize: "11px",
                  color: "var(--t3)",
                  pointerEvents: "none",
                }}
              >
                $/kg
              </span>
            </div>
            <button
              onClick={handleSave}
              disabled={saving}
              style={{
                padding: "5px",
                borderRadius: "var(--r-sm)",
                background: "var(--accent-bg)",
                color: "var(--accent)",
                border: "none",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
              }}
            >
              <Check size={13} strokeWidth={2.2} />
            </button>
            <button
              onClick={() => {
                setDraft(insumo.pricePerKg != null ? String(insumo.pricePerKg) : "");
                setEditing(false);
              }}
              style={{
                padding: "5px",
                borderRadius: "var(--r-sm)",
                background: "transparent",
                color: "var(--t3)",
                border: "none",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
              }}
            >
              <X size={13} />
            </button>
          </div>
        ) : (
          <span
            style={{
              fontSize: "13px",
              fontWeight: insumo.pricePerKg != null ? 600 : 400,
              color: insumo.pricePerKg != null ? "var(--t1)" : "var(--t3)",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {insumo.pricePerKg != null
              ? `$${insumo.pricePerKg.toLocaleString("es-AR")}`
              : "—"}
          </span>
        )}
      </td>

      {/* Edit button */}
      <td style={{ padding: "12px 8px", textAlign: "center" }}>
        {!editing && (
          <button
            onClick={() => setEditing(true)}
            className="p-1.5 rounded-md transition-colors"
            style={{ color: "var(--t3)" }}
            onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.background = "var(--page-bg)")}
            onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.background = "transparent")}
            title="Editar precio"
          >
            <Pencil size={13} />
          </button>
        )}
      </td>
    </tr>
  );
}
