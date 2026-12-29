// The ?next= parameter after login must stay on this site. "//evil.com",
// "/\evil.com" and absolute URLs all leave it.
export function safeNextPath(next: unknown): string | null {
  if (typeof next !== "string" || !next.startsWith("/") || /^\/[/\\]|[\x00-\x1f]/.test(next)) return null;
  return next;
}
