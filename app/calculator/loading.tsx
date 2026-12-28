export default function Loading() {
  return (
    <div className="animate-pulse">
      <div style={{ width: "140px", height: "28px", background: "var(--border)", borderRadius: "6px", marginBottom: "24px" }} />
      <div className="card" style={{ height: "400px" }} />
    </div>
  );
}
