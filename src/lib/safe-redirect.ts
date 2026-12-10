/**
 * Returns `next` only if it is a same-origin relative path; otherwise `fallback`.
 * Rejects protocol-relative (`//x`), backslash tricks (`/\x`, browsers treat `\` as `/`),
 * control characters and anything that resolves to another origin.
 */
export function safeNext(next: unknown, fallback = "/account"): string {
  if (typeof next !== "string" || next.length > 2000) return fallback;
  if (!next.startsWith("/") || next.startsWith("//") || /[\\\u0000-\u001f\u007f]/.test(next)) return fallback;
  try {
    const base = "http://ripose.invalid";
    const u = new URL(next, base);
    if (u.origin !== base) return fallback;
    return u.pathname + u.search + u.hash;
  } catch {
    return fallback;
  }
}
