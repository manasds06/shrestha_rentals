const PALETTE: [string, string][] = [
  ["#f1e4d4", "#7a4a1f"],
  ["#dfe7e1", "#3a5b46"],
  ["#e6dcec", "#503a64"],
  ["#e8d8d4", "#7a3a2c"],
];

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export default function AvatarPile({
  names,
  max = 4,
}: {
  names: string[];
  max?: number;
}) {
  const visible = names.slice(0, max);
  const overflow = names.length - max;

  return (
    <div className="avatars">
      {visible.map((name, i) => {
        const [bg, fg] = PALETTE[i % PALETTE.length];
        return (
          <span
            key={`${name}-${i}`}
            className="av"
            style={{ background: bg, color: fg }}
          >
            {initials(name)}
          </span>
        );
      })}
      {overflow > 0 && (
        <span className="av" style={{ background: "var(--rule)", color: "var(--ink-2)" }}>
          +{overflow}
        </span>
      )}
    </div>
  );
}
