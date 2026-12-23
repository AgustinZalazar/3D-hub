"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { InsumoRow } from "./insumo-row";

export interface Supply {
  id: number;
  name: string;
  unitPrice: number;
  unit: string;
  notes: string | null;
}

const UNITS = ["unidad", "metro", "cm", "ml", "gr", "par", "juego"];

export function InsumosList({ initialSupplies }: { initialSupplies: Supply[] }) {
  const [supplies, setSupplies] = useState<Supply[]>(initialSupplies);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: "", unitPrice: "", unit: "unidad", notes: "" });
  const [saving, setSaving] = useState(false);

  async function handleCreate() {
    if (!form.name.trim() || !form.unitPrice) return;
    setSaving(true);
    const res = await fetch("/api/insumos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.name.trim(),
        unitPrice: form.unitPrice,
        unit: form.unit,
        notes: form.notes || null,
      }),
    });
    const created = await res.json();
    setSupplies((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)));
    setForm({ name: "", unitPrice: "", unit: "unidad", notes: "" });
    setShowModal(false);
    setSaving(false);
  }

  async function handleUpdate(id: number, patch: Partial<Omit<Supply, "id">>) {
    const res = await fetch(`/api/insumos/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const updated = await res.json();
    setSupplies((prev) => prev.map((s) => (s.id === id ? updated : s)));
  }

  async function handleDelete(id: number) {
    await fetch(`/api/insumos/${id}`, { method: "DELETE" });
    setSupplies((prev) => prev.filter((s) => s.id !== id));
  }

  return (
    <>
      {showModal && (
        <div
          style={{ position: "fixed", inset: 0, zIndex: 50, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", padding: "16px" }}
          onClick={() => setShowModal(false)}
        >
          <div
            className="card"
            style={{ width: "100%", maxWidth: "420px" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <p style={{ fontWeight: 600, fontSize: "15px", color: "var(--t1)" }}>Nuevo insumo</p>
              <button onClick={() => setShowModal(false)} style={{ color: "var(--t3)", background: "none", border: "none", cursor: "pointer", display: "flex" }}>
                <X size={16} />
              </button>
            </div>
            <div style={{ padding: "20px", display: "flex", flexDirection: "column", gap: "14px" }}>
              <div>
                <label style={{ fontSize: "12px", color: "var(--t3)", display: "block", marginBottom: "4px" }}>Nombre</label>
                <input
                  autoFocus
                  type="text"
                  className="field-input"
                  style={{ width: "100%", fontSize: "13px" }}
                  placeholder="Ej: Llavero acrílico, Caja kraft..."
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  onKeyDown={(e) => { if (e.key === "Enter") handleCreate(); }}
                />
              </div>
              <div className="flex gap-3">
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: "12px", color: "var(--t3)", display: "block", marginBottom: "4px" }}>Precio unitario</label>
                  <div className="relative">
                    <input
                      type="number"
                      className="field-input"
                      style={{ width: "100%", paddingRight: "24px", fontSize: "13px" }}
                      placeholder="0"
                      min="0"
                      step="any"
                      value={form.unitPrice}
                      onChange={(e) => setForm((f) => ({ ...f, unitPrice: e.target.value }))}
                    />
                    <span style={{ position: "absolute", right: "8px", top: "50%", transform: "translateY(-50%)", fontSize: "11px", color: "var(--t3)", pointerEvents: "none" }}>$</span>
                  </div>
                </div>
                <div style={{ width: "120px" }}>
                  <label style={{ fontSize: "12px", color: "var(--t3)", display: "block", marginBottom: "4px" }}>Unidad</label>
                  <select
                    className="field-input"
                    style={{ width: "100%", fontSize: "13px" }}
                    value={form.unit}
                    onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))}
                  >
                    {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label style={{ fontSize: "12px", color: "var(--t3)", display: "block", marginBottom: "4px" }}>Notas <span style={{ opacity: 0.6 }}>(opcional)</span></label>
                <input
                  type="text"
                  className="field-input"
                  style={{ width: "100%", fontSize: "13px" }}
                  placeholder="Proveedor, descripción..."
                  value={form.notes}
                  onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                />
              </div>
              <div className="flex gap-2 justify-end" style={{ marginTop: "4px" }}>
                <button onClick={() => setShowModal(false)} style={{ padding: "8px 14px", fontSize: "13px", borderRadius: "var(--r-sm)", border: "1px solid var(--border)", background: "transparent", color: "var(--t2)", cursor: "pointer" }}>
                  Cancelar
                </button>
                <button
                  onClick={handleCreate}
                  disabled={saving || !form.name.trim() || !form.unitPrice}
                  style={{ padding: "8px 16px", fontSize: "13px", borderRadius: "var(--r-sm)", border: "none", background: "var(--accent)", color: "#fff", cursor: "pointer", opacity: (saving || !form.name.trim() || !form.unitPrice) ? 0.5 : 1 }}
                >
                  {saving ? "Guardando..." : "Crear"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: "16px" }}>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-1.5"
          style={{ padding: "8px 14px", fontSize: "13px", fontWeight: 500, borderRadius: "var(--r-sm)", border: "1px solid var(--border)", background: "var(--card-bg)", color: "var(--t1)", cursor: "pointer" }}
        >
          <Plus size={14} /> Agregar insumo
        </button>
      </div>

      {supplies.length === 0 ? (
        <div
          className="card flex flex-col items-center justify-center py-16 text-center"
          style={{ color: "var(--t3)" }}
        >
          <p style={{ fontWeight: 500, color: "var(--t2)", marginBottom: "4px" }}>Sin insumos cargados</p>
          <p style={{ fontSize: "13px" }}>
            Agregá llaveros, cajas, bolsas y otros suministros.
          </p>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid var(--border-subtle)" }}>
                <th style={thStyle}>Nombre</th>
                <th style={thStyle}>Unidad</th>
                <th style={{ ...thStyle, textAlign: "right" }}>Precio</th>
                <th style={{ ...thStyle, width: "80px" }} />
              </tr>
            </thead>
            <tbody>
              {supplies.map((s, i) => (
                <InsumoRow
                  key={s.id}
                  supply={s}
                  isLast={i === supplies.length - 1}
                  onUpdate={handleUpdate}
                  onDelete={handleDelete}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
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
