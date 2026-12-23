"use client";

import { useState, useRef, useEffect } from "react";
import { Check, Pencil, Trash2, X } from "lucide-react";
import type { Supply } from "./insumos-list";

interface Props {
  supply: Supply;
  isLast: boolean;
  onUpdate: (id: number, patch: Partial<Omit<Supply, "id">>) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}

export function InsumoRow({ supply, isLast, onUpdate, onDelete }: Props) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(supply.name);
  const [unitPrice, setUnitPrice] = useState(String(supply.unitPrice));
  const [unit, setUnit] = useState(supply.unit);
  const [saving, setSaving] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) nameRef.current?.focus();
  }, [editing]);

  async function handleSave() {
    if (!name.trim()) return;
    setSaving(true);
    await onUpdate(supply.id, {
      name: name.trim(),
      unitPrice: parseFloat(unitPrice) || 0,
      unit,
    });
    setSaving(false);
    setEditing(false);
  }

  function handleCancel() {
    setName(supply.name);
    setUnitPrice(String(supply.unitPrice));
    setUnit(supply.unit);
    setEditing(false);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter") handleSave();
    if (e.key === "Escape") handleCancel();
  }

  if (editing) {
    return (
      <tr style={{ borderBottom: isLast ? "none" : "1px solid var(--border-subtle)", background: "var(--page-bg)" }}>
        <td style={{ padding: "10px 16px" }}>
          <input
            ref={nameRef}
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={handleKeyDown}
            className="field-input"
            style={{ width: "100%", fontSize: "13px" }}
          />
        </td>
        <td style={{ padding: "10px 16px" }}>
          <select
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            className="field-input"
            style={{ fontSize: "13px" }}
          >
            {["unidad", "metro", "cm", "ml", "gr", "par", "juego"].map((u) => (
              <option key={u} value={u}>{u}</option>
            ))}
          </select>
        </td>
        <td style={{ padding: "10px 16px", textAlign: "right" }}>
          <div className="flex items-center justify-end gap-1.5">
            <div className="relative">
              <input
                type="number"
                value={unitPrice}
                onChange={(e) => setUnitPrice(e.target.value)}
                onKeyDown={handleKeyDown}
                min="0"
                step="any"
                className="field-input"
                style={{ width: "100px", paddingRight: "24px", fontSize: "13px", textAlign: "right" }}
              />
              <span style={{ position: "absolute", right: "8px", top: "50%", transform: "translateY(-50%)", fontSize: "11px", color: "var(--t3)", pointerEvents: "none" }}>$</span>
            </div>
          </div>
        </td>
        <td style={{ padding: "10px 8px", textAlign: "center" }}>
          <div className="flex items-center justify-center gap-1">
            <button
              onClick={handleSave}
              disabled={saving}
              style={{ padding: "5px", borderRadius: "var(--r-sm)", background: "var(--accent-bg)", color: "var(--accent)", border: "none", cursor: "pointer", display: "flex" }}
            >
              <Check size={13} strokeWidth={2.2} />
            </button>
            <button
              onClick={handleCancel}
              style={{ padding: "5px", borderRadius: "var(--r-sm)", background: "transparent", color: "var(--t3)", border: "none", cursor: "pointer", display: "flex" }}
            >
              <X size={13} />
            </button>
          </div>
        </td>
      </tr>
    );
  }

  return (
    <tr
      style={{ borderBottom: isLast ? "none" : "1px solid var(--border-subtle)", transition: "background 120ms" }}
      onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.background = "var(--page-bg)")}
      onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.background = "transparent")}
    >
      <td style={{ padding: "12px 16px" }}>
        <div>
          <p style={{ fontWeight: 500, fontSize: "13px", color: "var(--t1)" }}>{supply.name}</p>
          {supply.notes && <p style={{ fontSize: "12px", color: "var(--t3)" }}>{supply.notes}</p>}
        </div>
      </td>
      <td style={{ padding: "12px 16px" }}>
        <span
          className="px-2 py-px rounded-full"
          style={{ fontSize: "11px", fontWeight: 500, background: "var(--page-bg)", color: "var(--t3)", border: "1px solid var(--border-subtle)" }}
        >
          {supply.unit}
        </span>
      </td>
      <td style={{ padding: "12px 16px", textAlign: "right" }}>
        <span style={{ fontSize: "13px", fontWeight: 600, color: "var(--t1)", fontVariantNumeric: "tabular-nums" }}>
          ${supply.unitPrice.toLocaleString("es-AR")}
        </span>
      </td>
      <td style={{ padding: "12px 8px", textAlign: "center" }}>
        <div className="flex items-center justify-center gap-0.5">
          <button
            onClick={() => setEditing(true)}
            className="p-1.5 rounded-md transition-colors"
            style={{ color: "var(--t3)" }}
            onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.background = "var(--page-bg)")}
            onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.background = "transparent")}
            title="Editar"
          >
            <Pencil size={13} />
          </button>
          <button
            onClick={() => onDelete(supply.id)}
            className="p-1.5 rounded-md transition-colors"
            style={{ color: "var(--t3)" }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = "var(--page-bg)"; (e.currentTarget as HTMLElement).style.color = "var(--danger)"; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = "transparent"; (e.currentTarget as HTMLElement).style.color = "var(--t3)"; }}
            title="Eliminar"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </td>
    </tr>
  );
}
