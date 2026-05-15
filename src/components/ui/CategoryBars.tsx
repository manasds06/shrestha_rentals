export default function CategoryBars({
  items,
}: {
  items: { label: string; value: number; tone: "ink" | "accent" }[];
}) {
  const max = Math.max(...items.map((i) => i.value), 1);

  const fmt = (v: number) => {
    if (v >= 1000) return `$${(v / 1000).toFixed(1)}K`;
    return `$${v.toLocaleString()}`;
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {items.map((item) => (
        <div key={item.label} style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span
            className="mono"
            style={{ width: 90, flexShrink: 0, fontSize: 12, color: "var(--muted)", textAlign: "right" }}
          >
            {item.label}
          </span>
          <div style={{ flex: 1, height: 8, borderRadius: 4, background: "var(--rule)" }}>
            <div
              style={{
                width: `${(item.value / max) * 100}%`,
                height: "100%",
                borderRadius: 4,
                background: item.tone === "accent" ? "var(--accent)" : "var(--ink)",
              }}
            />
          </div>
          <span className="mono" style={{ width: 60, flexShrink: 0, fontSize: 12, textAlign: "right" }}>
            {fmt(item.value)}
          </span>
        </div>
      ))}
    </div>
  );
}
