"use client";

export default function StackedBar({
  segments,
}: {
  segments: { tone: "ok" | "warn" | "bad"; value: number; label: string }[];
}) {
  const total = segments.reduce((s, seg) => s + seg.value, 0);
  if (total === 0) return <div className="bar" />;

  return (
    <div>
      <div className="bar">
        {segments.map((seg) => {
          const pct = (seg.value / total) * 100;
          if (pct === 0) return null;
          return (
            <div
              key={seg.label}
              className={`seg-${seg.tone}`}
              style={{ width: `${pct}%` }}
            />
          );
        })}
      </div>
      <div style={{ display: "flex", gap: 12, marginTop: 8, flexWrap: "wrap" }}>
        {segments.map((seg) => {
          const pct = total > 0 ? Math.round((seg.value / total) * 100) : 0;
          return (
            <span key={seg.label} className={`pill ${seg.tone}`}>
              {seg.label} {pct}&thinsp;%
            </span>
          );
        })}
      </div>
    </div>
  );
}
