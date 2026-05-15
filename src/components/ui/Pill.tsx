export default function Pill({
  tone = "default",
  children,
}: {
  tone?: "default" | "ok" | "warn" | "bad" | "info";
  children: React.ReactNode;
}) {
  const cls = tone === "default" ? "pill" : `pill ${tone}`;
  return <span className={cls}>{children}</span>;
}
