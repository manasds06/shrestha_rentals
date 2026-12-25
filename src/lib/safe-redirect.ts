// Returns `next` only when it is a path on this site. Joining an unchecked
// value to the origin allows "@evil.com", which turns the real host into a
// username and sends the browser to evil.com.
export function safeRedirectPath(next: string | null, origin: string): string {
  const fallback = "/dashboard";
  if (!next || !next.startsWith("/")) return fallback;
  try {
    const url = new URL(next, origin);
    if (url.origin !== new URL(origin).origin) return fallback;
    return url.pathname + url.search + url.hash;
  } catch {
    return fallback;
  }
}
