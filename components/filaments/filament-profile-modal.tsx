"use client";

import { useState, useEffect } from "react";
import { X, SlidersHorizontal } from "lucide-react";
type FilamentProfile = {
  nozzleTempMin:   number | null;
  nozzleTempMax:   number | null;
  bedTempMin:      number | null;
  bedTempMax:      number | null;
  printSpeedMms:   number | null;
  fanSpeedPct:     number | null;
  retractionMm:    number | null;
  retractionSpeed: number | null;
  notes:           string | null;
};

type ProfileForm = {
  nozzleTempMin:   string;
  nozzleTempMax:   string;
  bedTempMin:      string;
  bedTempMax:      string;
  printSpeedMms:   string;
  fanSpeedPct:     string;
  retractionMm:    string;
  retractionSpeed: string;
  notes:           string;
};

const EMPTY_FORM: ProfileForm = {
  nozzleTempMin:   "",
  nozzleTempMax:   "",
  bedTempMin:      "",
  bedTempMax:      "",
  printSpeedMms:   "",
  fanSpeedPct:     "",
  retractionMm:    "",
  retractionSpeed: "",
  notes:           "",
};

function profileToForm(p: FilamentProfile): ProfileForm {
  return {
    nozzleTempMin:   p.nozzleTempMin   != null ? String(p.nozzleTempMin)   : "",
    nozzleTempMax:   p.nozzleTempMax   != null ? String(p.nozzleTempMax)   : "",
    bedTempMin:      p.bedTempMin      != null ? String(p.bedTempMin)      : "",
    bedTempMax:      p.bedTempMax      != null ? String(p.bedTempMax)      : "",
    printSpeedMms:   p.printSpeedMms   != null ? String(p.printSpeedMms)   : "",
    fanSpeedPct:     p.fanSpeedPct     != null ? String(p.fanSpeedPct)     : "",
    retractionMm:    p.retractionMm    != null ? String(p.retractionMm)    : "",
    retractionSpeed: p.retractionSpeed != null ? String(p.retractionSpeed) : "",
    notes:           p.notes           ?? "",
  };
}

function formToPayload(f: ProfileForm) {
  return {
    nozzleTempMin:   f.nozzleTempMin   !== "" ? f.nozzleTempMin   : null,
    nozzleTempMax:   f.nozzleTempMax   !== "" ? f.nozzleTempMax   : null,
    bedTempMin:      f.bedTempMin      !== "" ? f.bedTempMin      : null,
    bedTempMax:      f.bedTempMax      !== "" ? f.bedTempMax      : null,
    printSpeedMms:   f.printSpeedMms   !== "" ? f.printSpeedMms   : null,
    fanSpeedPct:     f.fanSpeedPct     !== "" ? f.fanSpeedPct     : null,
    retractionMm:    f.retractionMm    !== "" ? f.retractionMm    : null,
    retractionSpeed: f.retractionSpeed !== "" ? f.retractionSpeed : null,
    notes:           f.notes           !== "" ? f.notes           : null,
  };
}

export function FilamentProfileModal({ filamentId }: { filamentId: number }) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [form, setForm] = useState<ProfileForm>(EMPTY_FORM);

  useEffect(() => {
    if (!isOpen) return;

    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setIsOpen(false); };
    document.addEventListener("keydown", onKey);

    setFetching(true);
    fetch(`/api/filaments/${filamentId}/profile`)
      .then((r) => r.json())
      .then((profile: FilamentProfile | null) => {
        setForm(profile ? profileToForm(profile) : EMPTY_FORM);
      })
      .finally(() => setFetching(false));

    return () => document.removeEventListener("keydown", onKey);
  }, [isOpen, filamentId]);

  function set(field: keyof ProfileForm, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    await fetch(`/api/filaments/${filamentId}/profile`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(formToPayload(form)),
    });
    setLoading(false);
    setIsOpen(false);
  }

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="p-1.5 rounded-md transition-colors"
        style={{ color: "var(--t3)" }}
        onMouseEnter={(e) => (e.currentTarget.style.background = "var(--page-bg)")}
        onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
        title="Perfil de impresión"
      >
        <SlidersHorizontal size={14} />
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
                <p style={{ fontWeight: 600, fontSize: "14px", color: "var(--t1)", letterSpacing: "-0.01em" }}>
                  Perfil de impresión
                </p>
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

              {fetching ? (
                <p style={{ fontSize: "13px", color: "var(--t3)", textAlign: "center", padding: "24px 0" }}>
                  Cargando...
                </p>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <SectionLabel label="Temperatura" />

                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Nozzle mín." unit="°C">
                      <input
                        type="number"
                        value={form.nozzleTempMin}
                        onChange={(e) => set("nozzleTempMin", e.target.value)}
                        placeholder="—"
                        min="0"
                        className="field-input"
                      />
                    </Field>
                    <Field label="Nozzle máx." unit="°C">
                      <input
                        type="number"
                        value={form.nozzleTempMax}
                        onChange={(e) => set("nozzleTempMax", e.target.value)}
                        placeholder="—"
                        min="0"
                        className="field-input"
                      />
                    </Field>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Cama mín." unit="°C">
                      <input
                        type="number"
                        value={form.bedTempMin}
                        onChange={(e) => set("bedTempMin", e.target.value)}
                        placeholder="—"
                        min="0"
                        className="field-input"
                      />
                    </Field>
                    <Field label="Cama máx." unit="°C">
                      <input
                        type="number"
                        value={form.bedTempMax}
                        onChange={(e) => set("bedTempMax", e.target.value)}
                        placeholder="—"
                        min="0"
                        className="field-input"
                      />
                    </Field>
                  </div>

                  <SectionLabel label="Velocidad" />

                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Velocidad impresión" unit="mm/s">
                      <input
                        type="number"
                        value={form.printSpeedMms}
                        onChange={(e) => set("printSpeedMms", e.target.value)}
                        placeholder="—"
                        min="0"
                        className="field-input"
                      />
                    </Field>
                    <Field label="Fan" unit="%">
                      <input
                        type="number"
                        value={form.fanSpeedPct}
                        onChange={(e) => set("fanSpeedPct", e.target.value)}
                        placeholder="—"
                        min="0"
                        max="100"
                        className="field-input"
                      />
                    </Field>
                  </div>

                  <SectionLabel label="Retracción" />

                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Distancia" unit="mm">
                      <input
                        type="number"
                        value={form.retractionMm}
                        onChange={(e) => set("retractionMm", e.target.value)}
                        placeholder="—"
                        min="0"
                        step="0.1"
                        className="field-input"
                      />
                    </Field>
                    <Field label="Velocidad retracción" unit="mm/s">
                      <input
                        type="number"
                        value={form.retractionSpeed}
                        onChange={(e) => set("retractionSpeed", e.target.value)}
                        placeholder="—"
                        min="0"
                        className="field-input"
                      />
                    </Field>
                  </div>

                  <Field label="Notas" hint="opcional">
                    <input
                      type="text"
                      value={form.notes}
                      onChange={(e) => set("notes", e.target.value)}
                      placeholder="Ej: primera capa 215°C"
                      className="field-input"
                    />
                  </Field>

                  <button
                    type="submit"
                    disabled={loading}
                    className="btn-primary w-full"
                    style={{ marginTop: "4px" }}
                  >
                    {loading ? "Guardando..." : "Guardar perfil"}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function SectionLabel({ label }: { label: string }) {
  return (
    <p style={{ fontSize: "11px", fontWeight: 600, color: "var(--t3)", textTransform: "uppercase", letterSpacing: "0.06em" }}>
      {label}
    </p>
  );
}

function Field({
  label,
  unit,
  hint,
  children,
}: {
  label: string;
  unit?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between" style={{ marginBottom: "6px" }}>
        <label style={{ fontSize: "12px", fontWeight: 500, color: "var(--t2)" }}>
          {label}
          {unit && (
            <span style={{ color: "var(--t3)", fontWeight: 400, marginLeft: "4px" }}>
              ({unit})
            </span>
          )}
        </label>
        {hint && <span style={{ fontSize: "11px", color: "var(--t3)" }}>{hint}</span>}
      </div>
      {children}
    </div>
  );
}
