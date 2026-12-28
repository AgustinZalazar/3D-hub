export default function Loading() {
  return (
    <div>
      <div className="mb-6">
        <div style={{ width: "120px", height: "28px", background: "var(--border)", borderRadius: "6px" }} className="animate-pulse" />
        <div style={{ width: "180px", height: "14px", background: "var(--border)", borderRadius: "4px", marginTop: "6px" }} className="animate-pulse" />
      </div>
      <div className="grid gap-4" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))" }}>
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="card animate-pulse" style={{ height: "280px" }} />
        ))}
      </div>
    </div>
  );
}
