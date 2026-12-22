import "server-only";
import { z } from "zod";
import { siteUrl, Unconfigured } from "./env";
export class HttpError extends Error { constructor(public status: number, message: string) { super(message); } }
export const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "cache-control": "no-store" } });
/** Lecture bornée et validée d’un corps JSON envoyé par notre propre site. */
export async function body<T extends z.ZodType>(req: Request, schema: T, max = 10_000): Promise<z.infer<T>> {
  if (req.headers.get("origin") !== new URL(siteUrl()).origin) throw new HttpError(403, "Origine refusée.");
  const text = await req.text(); if (text.length > max) throw new HttpError(413, "Demande trop volumineuse.");
  let data: unknown; try { data = JSON.parse(text); } catch { throw new HttpError(400, "Format invalide."); }
  const r = schema.safeParse(data); if (!r.success) throw new HttpError(422, "Certains champs sont incorrects."); return r.data;
}
export const route = (fn: (req: Request) => Promise<Response>) => async (req: Request) => {
  try { return await fn(req); } catch (e) {
    if (e instanceof HttpError) return json({ error: e.message }, e.status);
    if (e instanceof Unconfigured) { console.error(e.message); return json({ error: "Ce service n’est pas encore ouvert." }, 503); }
    console.error(e); return json({ error: "Une erreur est survenue. Réessayez plus tard." }, 500);
  }
};
