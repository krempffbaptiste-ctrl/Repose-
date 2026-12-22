import { z } from "zod";
import { LIVE } from "@/club/config";
import { HttpError, json, route } from "@/server/http";
import { requireAdmin } from "@/server/supabase";
/** Recherche dans l’Annuaire des entreprises (API publique de l’État). Aucune donnée du CRM n’est transmise. */
const Query = z.object({ q: z.string().trim().max(80), dep: z.string().regex(/^(\d{2,3}|2[AB])?$/), section: z.string().regex(/^[A-U]?$/) }).refine((v) => v.q.length >= 3 || v.section);
interface Raw { siren: string; nom_complet: string; tranche_effectif_salarie: string | null; section_activite_principale: string | null; statut_diffusion?: string; siege?: { libelle_commune?: string | null }; dirigeants?: { type_dirigeant?: string; nom?: string; prenoms?: string; qualite?: string }[] }
const SECTION: Record<string, string> = { A: "Agriculture", B: "Extraction", C: "Industrie", D: "Énergie", E: "Eau et déchets", F: "Construction", G: "Commerce", H: "Transport et logistique", I: "Hôtellerie et restauration", J: "Information et communication", K: "Finance et assurance", L: "Immobilier", M: "Conseil et activités spécialisées", N: "Services aux entreprises", O: "Administration", P: "Enseignement", Q: "Santé et action sociale", R: "Arts et loisirs", S: "Autres services" };
const size = (c: string | null) => !c || c === "NN" || c === "00" ? "Non précisée" : Number(c) <= 3 ? "1 à 9" : Number(c) <= 12 ? "10 à 49" : Number(c) <= 31 ? "50 à 249" : "250 et plus";
const title = (t = "") => t.toLowerCase().replace(/(^|[\s'-])\p{L}/gu, (x) => x.toUpperCase());
export const GET = route(async (req) => {
  if (LIVE) await requireAdmin();
  const p = Query.safeParse(Object.fromEntries(new URL(req.url).searchParams)); if (!p.success) throw new HttpError(422, "Saisissez au moins trois lettres, ou choisissez une activité.");
  const u = new URL("https://recherche-entreprises.api.gouv.fr/search"); if (p.data.q) u.searchParams.set("q", p.data.q); if (p.data.dep) u.searchParams.set("departement", p.data.dep); if (p.data.section) u.searchParams.set("section_activite_principale", p.data.section); u.searchParams.set("etat_administratif", "A"); u.searchParams.set("per_page", "15");
  let r: Response; try { r = await fetch(u, { headers: { accept: "application/json" }, signal: AbortSignal.timeout(8000) }); } catch { throw new HttpError(502, "Le registre ne répond pas. Réessayez dans un instant."); }
  if (r.status === 429) throw new HttpError(429, "Trop de recherches en peu de temps. Patientez une minute."); if (!r.ok) throw new HttpError(502, "Le registre ne répond pas. Réessayez dans un instant.");
  const d = await r.json() as { results: Raw[] };
  // Les entreprises qui ont limité la diffusion de leurs données ne sont pas proposées.
  return json({ results: d.results.filter((x) => (x.statut_diffusion ?? "O") === "O").map((x) => ({ siren: x.siren, name: x.nom_complet, city: title(x.siege?.libelle_commune ?? ""), activity: SECTION[x.section_activite_principale ?? ""] ?? "Activité non précisée", size: size(x.tranche_effectif_salarie), leaders: (x.dirigeants ?? []).filter((y) => y.type_dirigeant === "personne physique" && y.nom && !/commissaire/i.test(y.qualite ?? "")).slice(0, 3).map((y) => ({ name: title(`${(y.prenoms ?? "").split(" ")[0]} ${y.nom!.replace(/\s*\(.*\)/, "")}`), role: y.qualite ?? "Dirigeant" })) })) });
});
