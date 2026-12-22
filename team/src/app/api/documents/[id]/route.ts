import { getCurrentUser } from "@/server/auth";
import { readDocument } from "@/server/documents";
import { json } from "@/server/api";
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await getCurrentUser(); if (!u || u.mustEnrolMfa) return json({ error: { code: "unauthorized" } }, 401);
  const { id } = await params; const d = /^[0-9a-f-]{36}$/.test(id) ? await readDocument(u, id) : null;
  if (!d) return json({ error: { code: "not_found" } }, 404); // same answer whether it does not exist or is not yours
  return new Response(new Uint8Array(d.bytes), { headers: { "Content-Type": d.mime, "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(d.filename)}`, "Cache-Control": "private, no-store", "Content-Security-Policy": "sandbox; default-src 'none'" } });
}
