import { NextResponse, type NextRequest } from "next/server";

/** Per-request CSP nonce: only scripts emitted by this server run. No third-party origin is allowed at all. */
export function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const dev = process.env.NODE_ENV === "development";
  const csp = [
    "default-src 'self'", `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`, "style-src 'self' 'unsafe-inline'", "img-src 'self' data:", "font-src 'self'",
    `connect-src 'self'${dev ? " ws:" : ""}`, "manifest-src 'self'", "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'",
    ...(process.env.APP_URL?.startsWith("https://") ? ["upgrade-insecure-requests"] : []),
  ].join("; ");
  const h = new Headers(request.headers);
  h.set("x-nonce", nonce);
  h.set("x-pathname", request.nextUrl.pathname);
  h.set("Content-Security-Policy", csp);
  const res = NextResponse.next({ request: { headers: h } });
  res.headers.set("Content-Security-Policy", csp);
  res.headers.set("Cache-Control", "private, no-store"); // HR pages must not remain in shared caches
  return res;
}
export const config = { matcher: ["/((?!api|_next/static|_next/image|icon|manifest.webmanifest).*)"] };
