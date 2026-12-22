import { HttpError, json, route } from "@/server/http";
import { must, requireUser } from "@/server/supabase";
/** Toujours en téléchargement, jamais affiché dans la page : un document reçu n’est pas digne de confiance. */
export const GET = route(async (req) => {
  const id = new URL(req.url).pathname.split("/").at(-1)!; if (!/^[0-9a-f-]{36}$/.test(id)) return json({ error: "Document introuvable." }, 404);
  const { db } = await requireUser(), d = must(await db.from("agency_documents").select("name, data").eq("id", id).maybeSingle()) as { name: string; data: string } | null; if (!d) throw new HttpError(404, "Document introuvable.");
  return new Response(Buffer.from(d.data.split(",")[1]!, "base64"), { headers: { "content-type": "application/octet-stream", "content-disposition": `attachment; filename*=UTF-8''${encodeURIComponent(d.name)}`, "x-content-type-options": "nosniff", "cache-control": "private, no-store" } });
});
