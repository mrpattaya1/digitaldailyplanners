/** Only allow same-site relative paths as post-login redirects (prevents open redirects). */
export function safeNext(next: string | null | undefined, fallback = "/") {
  if (!next) return fallback;
  if (!next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\") || /[\t\n\r]/.test(next)) return fallback;
  return next;
}
