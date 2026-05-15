export default function Stat({
  label,
  value,
  foot,
  delta,
  card = false,
}: {
  label: string;
  value: string;
  foot?: string;
  delta?: { dir: "up" | "down"; text: string };
  card?: boolean;
}) {
  return (
    <div className={card ? "stat stat-card" : "stat"}>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      {delta && (
        <div className={`stat-delta ${delta.dir}`}>
          {delta.dir === "up" ? "▲" : "▼"} {delta.text}
        </div>
      )}
      {foot && <div className="stat-foot">{foot}</div>}
    </div>
  );
}
