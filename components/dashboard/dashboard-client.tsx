"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Clock, Printer, AlertTriangle, CheckCircle } from "lucide-react";
import ImpresoraAbierta from "@/components/impresoras/ImpresoraAbierta";
import ImpresoraCerrada from "@/components/impresoras/ImpresoraCerrada";

// ── Types ──────────────────────────────────────────────────────────────────────

type Filament = {
  id: number;
  brand: string;
  material: string;
  color: string;
  colorHex: string | null;
  currentWeight: number;
  initialWeight: number;
};

type Stats = {
  totalHours: number;
  completedJobs: number;
  successRate: number | null;
  totalClients: number;
  salesActive: number;
  salesDelivered: number;
  openIssues: number;
  filaments: Filament[];
  lowFilaments: Filament[];
};

type MonthlySale = { month: string; amount: number; index: number };

type ActiveSale = {
  id: number;
  client: { id: number; name: string };
  status: string;
  items: string;
  totalAmount: number;
  deliveryDate: string | null;
  createdAt: string;
};

type Product = {
  name: string;
  units: number;
  revenue: number;
  catalogItemId?: number;
  photo: string | null;
};

type DashboardData = {
  monthlySales: MonthlySale[];
  thisMonth: number;
  prevMonth: number;
  variation: number | null;
  activeSales: ActiveSale[];
  mostSold: Product | null;
  leastSold: Product | null;
};

type PrinterEntry = {
  id: number;
  serial: string;
  name: string;
  status: string;
  gcodeFile: string | null;
  progressPct: number | null;
  mcRemainingTime: number | null;
  lastSeenAt: string;
};

// ── Helpers ────────────────────────────────────────────────────────────────────

const LAYER_PATTERN =
  "repeating-linear-gradient(to bottom, transparent, transparent 2px, rgba(0,0,0,0.04) 2px, rgba(0,0,0,0.04) 3px)";

function formatARS(amount: number) {
  return "$" + Math.round(amount).toLocaleString("es-AR");
}

function formatRemaining(minutes: number | null | undefined) {
  if (!minutes) return null;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h > 0) return `${h} h ${m} min`;
  return `${m} min`;
}

function formatFinishTime(minutes: number | null | undefined): string | null {
  if (!minutes) return null;
  const finish = new Date(Date.now() + minutes * 60 * 1000);
  return finish.toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" });
}

function cleanFileName(name: string) {
  const basename = name.split(/[\\/]/).pop() ?? name;
  return basename.replace(/\.(gcode\.)?3mf$/i, "").replace(/\.gcode$/i, "").replace(/_/g, " ");
}

function getInitial(name: string) {
  return name.charAt(0).toUpperCase();
}

function printerSubtitle(printers: PrinterEntry[]) {
  if (printers.length === 0) return "Sin impresoras conectadas.";
  const printing = printers.filter((p) => p.status === "printing");
  const error = printers.filter((p) => p.status === "error");
  const idle = printers.filter((p) => p.status === "idle");

  if (error.length > 0) {
    const names = error.map((p) => p.name).join(" y ");
    return `${names} ${error.length === 1 ? "se frenó" : "se frenaron"} y ${error.length === 1 ? "necesita" : "necesitan"} que la revises.`;
  }
  if (printing.length === printers.length) {
    const first = printers.find((p) => p.mcRemainingTime);
    return `Las dos impresoras están trabajando.${first ? ` La primera termina a las ${formatFinishTime(first.mcRemainingTime)}.` : ""}`;
  }
  if (printing.length > 0) {
    const names = printing.map((p) => p.name).join(" y ");
    return `${names} ${printing.length === 1 ? "está imprimiendo" : "están imprimiendo"}.`;
  }
  if (idle.length === printers.length && printers.length > 0) {
    return printers.length === 2
      ? "Las dos impresoras están libres."
      : `${printers[0].name} está libre.`;
  }
  return "Sin actividad.";
}

// ── FilamentSpool ──────────────────────────────────────────────────────────────

function FilamentSpool({ grams, initialWeight, colorHex }: { grams: number; initialWeight: number; colorHex: string | null }) {
  const ratio = Math.min(1, Math.max(0, grams / (initialWeight || 1000)));
  const outerR = 13 + 19 * Math.sqrt(ratio);
  const color = colorHex ?? "#888888";
  return (
    <svg width="64" height="64" viewBox="0 0 80 80" style={{ flexShrink: 0 }}>
      <circle cx="40" cy="40" r={outerR} fill={color} />
      <circle cx="40" cy="40" r="14" fill="#1e2026" />
      <circle cx="40" cy="40" r="6" fill="#12131a" />
    </svg>
  );
}

// ── PrinterCard ────────────────────────────────────────────────────────────────

function PrinterCard({ printer }: { printer: PrinterEntry }) {
  const { status, name, gcodeFile, progressPct, mcRemainingTime, lastSeenAt } = printer;
  const isClosed = /^P\d/i.test(name);

  const isOffline = status === "offline";
  const isIdle = status === "idle";
  const isPrinting = status === "printing";
  const isPaused = status === "paused";
  const isError = status === "error";

  const pct = progressPct ?? 0;
  const remaining = formatRemaining(mcRemainingTime);
  const finishAt = formatFinishTime(mcRemainingTime);
  const fileName = gcodeFile ? cleanFileName(gcodeFile) : null;

  let panelBg = "#d9dde7";
  let fillColor = "transparent";
  let borderTopColor = "transparent";

  if (isPrinting || isPaused) {
    panelBg = "#f8e6e9";
    fillColor = "#ecb9c3";
    borderTopColor = "var(--accent)";
  } else if (isError) {
    panelBg = "#fde8e8";
    fillColor = "#f5b8b8";
    borderTopColor = "var(--danger)";
  }

  return (
    <div
      className="card"
      style={{
        display: "grid",
        gridTemplateColumns: "minmax(120px, 200px) minmax(0, 1fr)",
        overflow: "hidden",
        borderTop: `2px solid ${borderTopColor}`,
        opacity: isOffline ? 0.6 : 1,
      }}
    >
      {/* Left — printer image panel */}
      <div
        style={{
          position: "relative",
          overflow: "hidden",
          background: panelBg,
          backgroundImage: LAYER_PATTERN,
          minHeight: "200px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {/* Fill from bottom */}
        {(isPrinting || isPaused) && pct > 0 && (
          <div
            style={{
              position: "absolute",
              bottom: 0,
              left: 0,
              right: 0,
              height: `${pct}%`,
              background: fillColor,
              backgroundImage: LAYER_PATTERN,
              transition: "height 2s ease",
            }}
          />
        )}
        {/* % badge */}
        {(isPrinting || isPaused) && (
          <div
            style={{
              position: "absolute",
              top: "10px",
              right: "10px",
              fontSize: "12px",
              fontWeight: 700,
              color: "var(--accent)",
              background: "rgba(255,255,255,0.88)",
              borderRadius: "6px",
              padding: "2px 7px",
            }}
          >
            {Math.round(pct)}%
          </div>
        )}
        {/* 3D model */}
        <div style={{ position: "relative", zIndex: 1, padding: "16px" }}>
          {isClosed ? (
            <ImpresoraCerrada
              progreso={isPrinting ? pct : undefined}
              texto={isIdle || isOffline ? "" : undefined}
              pausado={isPaused}
              ancho={160}
            />
          ) : (
            <ImpresoraAbierta
              progreso={isPrinting ? pct : undefined}
              texto={isIdle || isOffline ? "" : undefined}
              pausado={isPaused}
              ancho={160}
            />
          )}
        </div>
      </div>

      {/* Right — info */}
      <div style={{ padding: "20px 22px", display: "flex", flexDirection: "column", gap: "4px" }}>
        <p style={{ fontSize: "13px", color: "var(--t3)", fontWeight: 500 }}>{name}</p>

        {isPrinting && (
          <>
            <h2 style={{ fontSize: "28px", fontWeight: 700, letterSpacing: "-0.02em", lineHeight: 1.1, color: "var(--t1)", marginTop: "2px" }}>
              {remaining ?? `${Math.round(pct)}%`}
            </h2>
            {finishAt && (
              <p style={{ fontSize: "13px", color: "var(--t2)" }}>Termina a las {finishAt}</p>
            )}
            <div style={{ height: "8px", borderRadius: "4px", background: "var(--border)", overflow: "hidden", margin: "10px 0 6px" }}>
              <div
                style={{
                  height: "100%",
                  width: `${pct}%`,
                  background: "var(--accent)",
                  borderRadius: "4px",
                  transition: "width 2s ease",
                }}
              />
            </div>
            {fileName && (
              <p style={{ fontSize: "14px", fontWeight: 600, color: "var(--t1)", marginTop: "4px" }}>{fileName}</p>
            )}
          </>
        )}

        {isIdle && (
          <>
            <h2 style={{ fontSize: "28px", fontWeight: 700, letterSpacing: "-0.02em", lineHeight: 1.15, color: "var(--t2)", marginTop: "2px" }}>
              En espera
            </h2>
            <p style={{ fontSize: "13px", color: "var(--t3)" }}>Sin trabajos en cola</p>
            <div style={{ marginTop: "auto", paddingTop: "16px" }}>
              <Link
                href="/calculator"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  height: "36px",
                  padding: "0 14px",
                  borderRadius: "8px",
                  border: "1px solid var(--border)",
                  background: "#fff",
                  fontSize: "13px",
                  fontWeight: 500,
                  color: "var(--t1)",
                  textDecoration: "none",
                }}
              >
                Abrir calculadora
              </Link>
            </div>
          </>
        )}

        {isPaused && (
          <>
            <h2 style={{ fontSize: "28px", fontWeight: 700, letterSpacing: "-0.02em", lineHeight: 1.15, color: "var(--warning)", marginTop: "2px" }}>
              Pausada
            </h2>
            {fileName && <p style={{ fontSize: "14px", fontWeight: 600, color: "var(--t1)" }}>{fileName}</p>}
          </>
        )}

        {isError && (
          <>
            <h2 style={{ fontSize: "28px", fontWeight: 700, letterSpacing: "-0.02em", lineHeight: 1.15, color: "var(--danger)", marginTop: "2px" }}>
              Se frenó
            </h2>
            {fileName && <p style={{ fontSize: "14px", fontWeight: 600, color: "var(--t1)" }}>{fileName}</p>}
            <div style={{ marginTop: "auto", paddingTop: "16px" }}>
              <Link
                href="/issues"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  height: "36px",
                  padding: "0 14px",
                  borderRadius: "8px",
                  background: "var(--danger)",
                  fontSize: "13px",
                  fontWeight: 600,
                  color: "#fff",
                  textDecoration: "none",
                }}
              >
                Registrar issue
              </Link>
            </div>
          </>
        )}

        {isOffline && (
          <>
            <h2 style={{ fontSize: "24px", fontWeight: 700, letterSpacing: "-0.02em", lineHeight: 1.15, color: "var(--t3)", marginTop: "2px" }}>
              Sin conexión
            </h2>
            <p style={{ fontSize: "12px", color: "var(--t3)" }}>
              Última vez:{" "}
              {new Date(lastSeenAt).toLocaleString("es-AR", {
                day: "2-digit",
                month: "2-digit",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </p>
          </>
        )}
      </div>
    </div>
  );
}

// ── SalesBarChart ──────────────────────────────────────────────────────────────

function SalesBarChart({ data }: { data: MonthlySale[] }) {
  const max = Math.max(...data.map((d) => d.amount), 1);
  const H = 110;
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: `repeat(${data.length}, 1fr)`,
        gap: "8px",
        marginTop: "18px",
        alignItems: "end",
      }}
    >
      {data.map((d, i) => {
        const isLast = i === data.length - 1;
        const barH = Math.max(4, Math.round((d.amount / max) * H));
        const label = d.amount >= 1000 ? `${Math.round(d.amount / 1000)} mil` : d.amount > 0 ? String(d.amount) : "";
        return (
          <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "5px" }}>
            {label && (
              <span style={{ fontSize: "10px", color: isLast ? "rgba(255,255,255,0.8)" : "rgba(255,255,255,0.5)", whiteSpace: "nowrap" }}>
                {label}
              </span>
            )}
            <div
              style={{
                width: "100%",
                height: `${barH}px`,
                background: isLast ? "rgba(255,255,255,0.9)" : "rgba(255,255,255,0.3)",
                backgroundImage: LAYER_PATTERN,
                borderRadius: "4px 4px 0 0",
              }}
            />
            <span style={{ fontSize: "12px", color: isLast ? "#fff" : "rgba(255,255,255,0.6)" }}>{d.month}</span>
          </div>
        );
      })}
    </div>
  );
}

// ── PedidosCard ────────────────────────────────────────────────────────────────

function PedidosCard({
  salesActive,
  salesDelivered,
  totalClients,
  activeSales,
}: {
  salesActive: number;
  salesDelivered: number;
  totalClients: number;
  activeSales: ActiveSale[];
}) {
  return (
    <div className="card" style={{ padding: "20px 24px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
        <h2 style={{ fontSize: "18px", fontWeight: 600, color: "var(--t1)" }}>Pedidos y clientes</h2>
        <Link href="/ventas" style={{ fontSize: "14px", color: "var(--accent)", fontWeight: 500, textDecoration: "none" }}>
          Ver pedidos
        </Link>
      </div>

      <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
        <div
          style={{
            padding: "12px 16px",
            borderRadius: "10px",
            background: salesActive > 0 ? "var(--accent-bg)" : "var(--page-bg)",
            minWidth: "80px",
          }}
        >
          <span
            style={{ fontSize: "28px", fontWeight: 700, color: salesActive > 0 ? "var(--accent)" : "var(--t1)", lineHeight: 1.1, display: "block" }}
            className="num-tabular"
          >
            {salesActive}
          </span>
          <span style={{ fontSize: "13px", color: salesActive > 0 ? "var(--accent-text)" : "var(--t3)" }}>en curso</span>
        </div>
        <div style={{ padding: "12px 16px", borderRadius: "10px", background: "var(--page-bg)", minWidth: "80px" }}>
          <span style={{ fontSize: "28px", fontWeight: 700, color: "var(--t1)", lineHeight: 1.1, display: "block" }} className="num-tabular">
            {salesDelivered}
          </span>
          <span style={{ fontSize: "13px", color: "var(--t3)" }}>entregados</span>
        </div>
        <div style={{ padding: "12px 16px", borderRadius: "10px", background: "var(--page-bg)", minWidth: "80px" }}>
          <span style={{ fontSize: "28px", fontWeight: 700, color: "var(--t1)", lineHeight: 1.1, display: "block" }} className="num-tabular">
            {totalClients}
          </span>
          <span style={{ fontSize: "13px", color: "var(--t3)" }}>clientes</span>
        </div>
      </div>

      {activeSales.length > 0 && (
        <ul style={{ marginTop: "16px", borderTop: "1px solid var(--border)" }}>
          {activeSales.map((sale) => {
            let items: Array<{ name: string; quantity: number; unitPrice: number }> = [];
            try {
              items = JSON.parse(sale.items);
            } catch {}
            const summary = items.map((i) => `${i.quantity} × ${i.name}`).join(", ");
            return (
              <li
                key={sale.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                  padding: "12px 0",
                  borderBottom: "1px solid var(--border)",
                }}
              >
                <div
                  style={{
                    width: "32px",
                    height: "32px",
                    borderRadius: "50%",
                    background: "var(--accent)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  <span style={{ fontSize: "14px", fontWeight: 700, color: "#fff" }}>{getInitial(sale.client.name)}</span>
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontWeight: 600, fontSize: "14px", color: "var(--t1)" }}>{sale.client.name}</p>
                  <p
                    style={{
                      fontSize: "13px",
                      color: "var(--t3)",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {summary || "Sin ítems"}
                  </p>
                </div>
                {sale.deliveryDate && (
                  <div style={{ textAlign: "right", flexShrink: 0 }}>
                    <p style={{ fontSize: "11px", color: "var(--t3)" }}>Entrega</p>
                    <p style={{ fontSize: "13px", fontWeight: 600, color: "var(--t1)" }}>
                      {new Date(sale.deliveryDate).toLocaleDateString("es-AR", { day: "numeric", month: "short" })}
                    </p>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {activeSales.length === 0 && salesActive === 0 && (
        <p style={{ marginTop: "16px", fontSize: "13px", color: "var(--t3)" }}>Sin pedidos en curso.</p>
      )}
    </div>
  );
}

// ── VentasCard ─────────────────────────────────────────────────────────────────

function VentasCard({
  monthlySales,
  thisMonth,
  variation,
}: {
  monthlySales: MonthlySale[];
  thisMonth: number;
  variation: number | null;
}) {
  return (
    <div
      style={{
        borderRadius: "14px",
        padding: "22px 24px",
        background: "linear-gradient(145deg, #a83552, #85203b 50%, #5f1429)",
        boxShadow: "0 1px 3px rgba(133,32,59,0.2), 0 4px 16px rgba(133,32,59,0.25)",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h2 style={{ fontSize: "18px", fontWeight: 600, color: "#fff" }}>Ventas del mes</h2>
        <Link href="/ventas" style={{ fontSize: "14px", color: "rgba(255,255,255,0.75)", fontWeight: 500, textDecoration: "none" }}>
          Ver ventas
        </Link>
      </div>
      <div
        style={{ fontSize: "36px", fontWeight: 700, letterSpacing: "-0.03em", lineHeight: 1.1, marginTop: "12px", color: "#fff" }}
        className="num-tabular"
      >
        {formatARS(thisMonth)}
      </div>
      {variation !== null && (
        <p style={{ fontSize: "13px", color: "rgba(255,255,255,0.65)", marginTop: "4px" }}>
          {variation > 0
            ? `${variation}% más que el mes anterior`
            : variation < 0
            ? `${Math.abs(variation)}% menos que el mes anterior`
            : "igual que el mes anterior"}
        </p>
      )}
      {monthlySales.length > 0 && <SalesBarChart data={monthlySales} />}
    </div>
  );
}

// ── StockCard ──────────────────────────────────────────────────────────────────

function StockCard({ filaments, lowFilaments }: { filaments: Filament[]; lowFilaments: Filament[] }) {
  return (
    <div className="card" style={{ padding: "20px 24px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
        <h2 style={{ fontSize: "18px", fontWeight: 600, color: "var(--t1)" }}>Stock de filamento</h2>
        <Link href="/filaments" style={{ fontSize: "14px", color: "var(--accent)", fontWeight: 500, textDecoration: "none" }}>
          Ver filamentos
        </Link>
      </div>

      <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginBottom: lowFilaments.length > 0 ? "16px" : 0 }}>
        <div style={{ padding: "10px 14px", borderRadius: "10px", background: "var(--page-bg)", flex: 1 }}>
          <span style={{ fontSize: "24px", fontWeight: 700, color: "var(--t1)", display: "block" }} className="num-tabular">
            {filaments.length}
          </span>
          <span style={{ fontSize: "12px", color: "var(--t3)" }}>filamentos</span>
        </div>
        {lowFilaments.length > 0 && (
          <div style={{ padding: "10px 14px", borderRadius: "10px", background: "var(--warning-bg)", flex: 1 }}>
            <span style={{ fontSize: "24px", fontWeight: 700, color: "var(--warning)", display: "block" }} className="num-tabular">
              {lowFilaments.length}
            </span>
            <span style={{ fontSize: "12px", color: "var(--warning)" }}>con stock bajo</span>
          </div>
        )}
      </div>

      {lowFilaments.length > 0 && (
        <ul style={{ display: "grid", gap: "14px" }}>
          {lowFilaments.map((f) => {
            const isCritical = f.currentWeight < 100;
            return (
              <li key={f.id} style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                <FilamentSpool grams={f.currentWeight} initialWeight={f.initialWeight} colorHex={f.colorHex} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontSize: "14px", fontWeight: 600, color: "var(--t1)" }}>
                    {f.brand} {f.material} {f.color}
                  </p>
                  <p style={{ fontSize: "16px", fontWeight: 700, color: isCritical ? "var(--danger)" : "var(--warning)", marginTop: "2px" }}
                     className="num-tabular">
                    {f.currentWeight} g
                  </p>
                  <p style={{ fontSize: "12px", color: "var(--t3)" }}>de {f.initialWeight} g</p>
                </div>
                <span
                  style={{
                    fontSize: "12px",
                    fontWeight: 600,
                    padding: "3px 10px",
                    borderRadius: "20px",
                    background: isCritical ? "var(--danger-bg)" : "var(--warning-bg)",
                    color: isCritical ? "var(--danger)" : "var(--warning)",
                    flexShrink: 0,
                  }}
                >
                  {isCritical ? "Crítico" : "Bajo"}
                </span>
              </li>
            );
          })}
        </ul>
      )}

      {lowFilaments.length === 0 && (
        <p style={{ fontSize: "13px", color: "var(--t3)" }}>Todo el stock en orden.</p>
      )}
    </div>
  );
}

// ── ProductosCard ──────────────────────────────────────────────────────────────

function ProductRow({
  label,
  product,
  maxUnits,
}: {
  label: string;
  product: Product;
  maxUnits: number;
}) {
  const barWidth = maxUnits > 0 ? `${Math.round((product.units / maxUnits) * 100)}%` : "0%";
  return (
    <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
      <div
        style={{
          width: "56px",
          height: "56px",
          borderRadius: "10px",
          background: "var(--page-bg)",
          backgroundImage: LAYER_PATTERN,
          overflow: "hidden",
          flexShrink: 0,
        }}
      >
        {product.photo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={product.photo} alt={product.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        )}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontSize: "12px", color: "var(--t3)" }}>{label}</p>
        <p style={{ fontSize: "15px", fontWeight: 700, color: "var(--t1)", lineHeight: 1.25 }}>{product.name}</p>
        <div
          style={{
            height: "4px",
            borderRadius: "2px",
            background: "var(--border)",
            margin: "6px 0 4px",
            overflow: "hidden",
          }}
        >
          <div style={{ height: "100%", background: "var(--accent)", borderRadius: "2px", width: barWidth }} />
        </div>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span style={{ fontSize: "12px", color: "var(--t3)" }}>{product.units} unidades</span>
          <span style={{ fontSize: "12px", color: "var(--t3)" }}>{formatARS(product.revenue)}</span>
        </div>
      </div>
    </div>
  );
}

function ProductosCard({ mostSold, leastSold }: { mostSold: Product | null; leastSold: Product | null }) {
  if (!mostSold && !leastSold) {
    return (
      <div className="card" style={{ padding: "20px 24px" }}>
        <h2 style={{ fontSize: "18px", fontWeight: 600, color: "var(--t1)", marginBottom: "12px" }}>Productos</h2>
        <p style={{ fontSize: "13px", color: "var(--t3)" }}>Sin ventas registradas.</p>
      </div>
    );
  }

  const maxUnits = mostSold?.units ?? 1;

  return (
    <div className="card" style={{ padding: "20px 24px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
        <h2 style={{ fontSize: "18px", fontWeight: 600, color: "var(--t1)" }}>Productos</h2>
        <Link href="/catalog" style={{ fontSize: "14px", color: "var(--accent)", fontWeight: 500, textDecoration: "none" }}>
          Ver catálogo
        </Link>
      </div>
      <div style={{ display: "grid", gap: "14px" }}>
        {mostSold && <ProductRow label="Más vendido" product={mostSold} maxUnits={maxUnits} />}
        {leastSold && <ProductRow label="Menos vendido" product={leastSold} maxUnits={maxUnits} />}
      </div>
    </div>
  );
}

// ── RendimientoStrip ───────────────────────────────────────────────────────────

function RendimientoStrip({
  totalHours,
  completedJobs,
  successRate,
  openIssues,
}: {
  totalHours: number;
  completedJobs: number;
  successRate: number | null;
  openIssues: number;
}) {
  return (
    <div className="card dash-rendimiento" style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)" }}>
      <div style={{ padding: "16px 24px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <Clock size={16} strokeWidth={1.6} style={{ color: "var(--t3)", flexShrink: 0 }} />
          <span style={{ fontSize: "22px", fontWeight: 700, color: "var(--t1)" }} className="num-tabular">
            {totalHours} h
          </span>
        </div>
        <p style={{ fontSize: "13px", color: "var(--t3)", marginTop: "2px" }}>de impresión</p>
      </div>
      <div style={{ padding: "16px 24px", borderLeft: "1px solid var(--border)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <Printer size={16} strokeWidth={1.6} style={{ color: "var(--t3)", flexShrink: 0 }} />
          <span style={{ fontSize: "22px", fontWeight: 700, color: "var(--t1)" }} className="num-tabular">
            {completedJobs}
          </span>
        </div>
        <p style={{ fontSize: "13px", color: "var(--t3)", marginTop: "2px" }}>prints completados</p>
      </div>
      <div style={{ padding: "16px 24px", borderLeft: "1px solid var(--border)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <CheckCircle
            size={16}
            strokeWidth={1.6}
            style={{ color: successRate !== null && successRate >= 90 ? "var(--success)" : "var(--t3)", flexShrink: 0 }}
          />
          <span style={{ fontSize: "22px", fontWeight: 700, color: "var(--t1)" }} className="num-tabular">
            {successRate !== null ? `${successRate}%` : "—"}
          </span>
        </div>
        <p style={{ fontSize: "13px", color: "var(--t3)", marginTop: "2px" }}>de éxito</p>
      </div>
      <div style={{ padding: "16px 24px", borderLeft: "1px solid var(--border)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <AlertTriangle
            size={16}
            strokeWidth={1.6}
            style={{ color: openIssues > 0 ? "var(--warning)" : "var(--t3)", flexShrink: 0 }}
          />
          <span
            style={{ fontSize: "22px", fontWeight: 700, color: openIssues > 0 ? "var(--warning)" : "var(--t1)" }}
            className="num-tabular"
          >
            {openIssues}
          </span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "6px", marginTop: "2px" }}>
          <span style={{ fontSize: "13px", color: "var(--t3)" }}>issues abiertos</span>
          {openIssues > 0 && (
            <Link href="/issues" style={{ fontSize: "13px", color: "var(--accent)", fontWeight: 500, textDecoration: "none" }}>
              revisar
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

// ── DashboardClient (main) ─────────────────────────────────────────────────────

export function DashboardClient({ stats, greeting }: { stats: Stats; greeting: string }) {
  const [printers, setPrinters] = useState<PrinterEntry[]>([]);
  const [dashData, setDashData] = useState<DashboardData | null>(null);

  useEffect(() => {
    const fetchAll = () =>
      Promise.all([
        fetch("/api/printer/current")
          .then((r) => r.json())
          .then(setPrinters)
          .catch(() => {}),
        fetch("/api/dashboard")
          .then((r) => r.json())
          .then(setDashData)
          .catch(() => {}),
      ]);
    fetchAll();
    const poll = setInterval(fetchAll, 10000);
    return () => clearInterval(poll);
  }, []);

  const subtitle = printerSubtitle(printers);

  return (
    <div style={{ display: "grid", gap: "20px", maxWidth: "100%" }}>
      {/* Header */}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-start", gap: "12px", justifyContent: "space-between" }}>
        <div>
          <h1 style={{ fontSize: "30px", fontWeight: 700, letterSpacing: "-0.02em", lineHeight: 1.15, color: "var(--t1)" }}>
            {greeting}
          </h1>
          <p style={{ fontSize: "15px", color: "var(--t2)", marginTop: "4px" }}>{subtitle}</p>
        </div>
        <div style={{ display: "flex", gap: "10px", flexShrink: 0, flexWrap: "wrap" }}>
          <Link
            href="/calculator"
            style={{
              display: "inline-flex",
              alignItems: "center",
              height: "44px",
              padding: "0 18px",
              borderRadius: "10px",
              border: "1px solid var(--border)",
              background: "#fff",
              fontSize: "14px",
              fontWeight: 600,
              color: "var(--t1)",
              textDecoration: "none",
            }}
          >
            Abrir calculadora
          </Link>
          <Link
            href="/ventas"
            style={{
              display: "inline-flex",
              alignItems: "center",
              height: "44px",
              padding: "0 18px",
              borderRadius: "10px",
              background: "var(--accent)",
              fontSize: "14px",
              fontWeight: 600,
              color: "#fff",
              textDecoration: "none",
            }}
          >
            Nueva cotización
          </Link>
        </div>
      </div>

      {/* Printer cards */}
      {printers.length > 0 && (
        <div
          className="dash-printers"
          style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))", gap: "20px" }}
        >
          {printers.map((p) => (
            <PrinterCard key={p.serial} printer={p} />
          ))}
        </div>
      )}

      {/* Two-column layout */}
      <div
        className="dash-two-col"
        style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.45fr) minmax(0, 1fr)", gap: "20px", alignItems: "start" }}
      >
        <div style={{ display: "grid", gap: "20px" }}>
          <PedidosCard
            salesActive={stats.salesActive}
            salesDelivered={stats.salesDelivered}
            totalClients={stats.totalClients}
            activeSales={dashData?.activeSales ?? []}
          />
          <VentasCard
            monthlySales={dashData?.monthlySales ?? []}
            thisMonth={dashData?.thisMonth ?? 0}
            variation={dashData?.variation ?? null}
          />
        </div>
        <div style={{ display: "grid", gap: "20px" }}>
          <StockCard filaments={stats.filaments} lowFilaments={stats.lowFilaments} />
          <ProductosCard mostSold={dashData?.mostSold ?? null} leastSold={dashData?.leastSold ?? null} />
        </div>
      </div>

      {/* Rendimiento strip */}
      <RendimientoStrip
        totalHours={stats.totalHours}
        completedJobs={stats.completedJobs}
        successRate={stats.successRate}
        openIssues={stats.openIssues}
      />
    </div>
  );
}
