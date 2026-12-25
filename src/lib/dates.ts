// Dates in this app are calendar days ("2026-06-01") for a portfolio in
// Ontario. Parsing them with new Date() shifts them a day in some time zones,
// and the server clock is UTC, so both are handled here.
export const TIME_ZONE = "America/Toronto";

export function todayInOntario(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(now);
}

export function addDays(day: string, days: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

export function formatDay(day: string): string {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "short", day: "2-digit", year: "numeric", timeZone: "UTC",
  });
}

export function formatMonth(day: string): string {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "long", year: "numeric", timeZone: "UTC",
  });
}

// For timestamps such as created_at
export function formatTimestampDay(timestamp: string): string {
  return new Date(timestamp).toLocaleDateString("en-CA", { timeZone: TIME_ZONE });
}

export function formatTimestamp(timestamp: string): string {
  return new Date(timestamp).toLocaleString("en-CA", {
    month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: TIME_ZONE,
  });
}
