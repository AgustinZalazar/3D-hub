"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { X, TrendingUp, TrendingDown, Minus } from "lucide-react";
import type { Filament } from "@prisma/client";

type PriceEntry = {
  id: number;
  filamentId: number;
  pricePerKg: number;
  recordedAt: string;
  note: string | null;
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("es-AR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function PriceVariation({ current, previous }: { current: number; previous: number }) {
  const pct = ((current - previous) / previous) * 100;
  const isUp = pct > 0;
  const isFlat = pct === 0;

  if (isFlat) {
    return (
      <span className="flex items-center gap-0.5" style={{ color: "var(--t3)", fontSize: "11px" }}>
        <Minus size={10} />
        0%
      </span>
    );
  }

  return (
    <span
      className="flex items-center gap-0.5"
      style={{
        color: isUp ? "var(--danger)" : "var(--success)",
        fontSize: "11px",
        fontWeight: 500,
      }}
    >
      {isUp ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
      {isUp ? "+" : ""}{pct.toFixed(1)}%
    </span>
  );
}

export function FilamentPriceHistoryModal({ filament }: { filament: Filament }) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [history, setHistory] = useState<PriceEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [newPrice, setNewPrice] = useState("");
  const [newNote, setNewNote] = useState("");

  const fetchHistory = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/filaments/${filament.id}/price-history`);
    const data = await res.json();
    setHistory(data);
    setLoading(false);
  }, [filament.id]);

  useEffect(() => {
    if (!isOpen) return;
    fetchHistory();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setIsOpen(false); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isOpen, fetchHistory]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!newPrice) return;
    setSubmitting(true);
    await fetch(`/api/filaments/${filament.id}/price-history`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pricePerKg: parseFloat(newPrice), note: newNote || undefined }),
    });
    setNewPrice("");
    setNewNote("");
    await fetchHistory();
    router.refresh();
    setSubmitting(false);
  }

  const label = `${filament.brand} ${filament.material} ${filament.color}`;

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="p-1.5 rounded-md transition-colors"
        style={{ color: "var(--t3)", fontSize: "11px", fontWeight: 600 }}
        onMouseEnter={(e) => (e.currentTarget.style.background = "var(--page-bg)")}
        onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
        title="Historial de precios"
      >
        $
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-6"
          style={{ animation: "backdrop-in 150ms var(--ease-out)" }}
          onClick={(e) => { if (e.target === e.currentTarget) setIsOpen(false); }}
        >
          <div
            className="absolute inset-0"
            style={{ background: "oklch(0.145 0.015 265 / 0.30)", backdropFilter: "blur(2px)" }}
          />
          <div
            className="relative w-full"
            style={{ maxWidth: "480px", animation: "modal-in 200ms var(--ease-out)" }}
          >
            <div className="card p-5">
              <div className="flex items-center justify-between" style={{ marginBottom: "16px" }}>
                <div>
                  <p style={{ fontWeight: 600, fontSize: "14px", color: "var(--t1)", letterSpacing: "-0.01em" }}>
                    Historial de precios
                  </p>
                  <p style={{ fontSize: "12px", color: "var(--t3)", marginTop: "2px" }}>{label}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="p-1 rounded-md transition-colors"
                  style={{ color: "var(--t3)" }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = "var(--page-bg)")}
                  onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                >
                  <X size={16} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="flex gap-2 items-end" style={{ marginBottom: "16px" }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: "12px", fontWeight: 500, color: "var(--t2)", display: "block", marginBottom: "6px" }}>
                    Nuevo precio
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      value={newPrice}
                      onChange={(e) => setNewPrice(e.target.value)}
                      placeholder="0"
                      min="0"
                      step="any"
                      required
                      className="field-input"
                      style={{ paddingRight: "42px" }}
                    />
                    <span
                      className="absolute right-3 top-1/2 -translate-y-1/2"
                      style={{ fontSize: "12px", color: "var(--t3)", pointerEvents: "none" }}
                    >
                      $/kg
                    </span>
                  </div>
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: "12px", fontWeight: 500, color: "var(--t2)", display: "block", marginBottom: "6px" }}>
                    Nota <span style={{ color: "var(--t3)", fontWeight: 400 }}>(opcional)</span>
                  </label>
                  <input
                    type="text"
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                    placeholder="ej. nueva bobina"
                    className="field-input"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting || !newPrice}
                  className="btn-primary"
                  style={{ flexShrink: 0 }}
                >
                  {submitting ? "..." : "Agregar"}
                </button>
              </form>

              <div
                style={{
                  borderTop: "1px solid var(--border-subtle)",
                  paddingTop: "12px",
                  maxHeight: "280px",
                  overflowY: "auto",
                }}
              >
                {loading ? (
                  <p style={{ fontSize: "13px", color: "var(--t3)", textAlign: "center", padding: "16px 0" }}>
                    Cargando...
                  </p>
                ) : history.length === 0 ? (
                  <p style={{ fontSize: "13px", color: "var(--t3)", textAlign: "center", padding: "16px 0" }}>
                    Sin historial registrado
                  </p>
                ) : (
                  <div className="flex flex-col gap-1">
                    {history.map((entry, i) => {
                      const prev = history[i + 1];
                      return (
                        <div
                          key={entry.id}
                          className="flex items-center justify-between py-2 px-3 rounded-md"
                          style={{ background: i === 0 ? "var(--page-bg)" : "transparent" }}
                        >
                          <div className="flex flex-col gap-0.5">
                            <div className="flex items-center gap-2">
                              <span
                                className="num-tabular"
                                style={{ fontSize: "13px", fontWeight: i === 0 ? 600 : 400, color: "var(--t1)" }}
                              >
                                ${entry.pricePerKg.toLocaleString("es-AR")}/kg
                              </span>
                              {prev && (
                                <PriceVariation current={entry.pricePerKg} previous={prev.pricePerKg} />
                              )}
                              {i === 0 && (
                                <span
                                  className="px-1.5 py-px rounded-full"
                                  style={{
                                    fontSize: "10px",
                                    fontWeight: 500,
                                    background: "var(--accent-bg, var(--page-bg))",
                                    color: "var(--accent, var(--t2))",
                                    border: "1px solid var(--border-subtle)",
                                  }}
                                >
                                  actual
                                </span>
                              )}
                            </div>
                            {entry.note && (
                              <span style={{ fontSize: "11px", color: "var(--t3)" }}>{entry.note}</span>
                            )}
                          </div>
                          <span style={{ fontSize: "11px", color: "var(--t3)" }}>
                            {formatDate(entry.recordedAt)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
