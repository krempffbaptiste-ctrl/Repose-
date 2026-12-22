import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { need, siteUrl } from "./env";
import { HttpError } from "./http";
/** Client de service : contourne RLS. Réservé aux webhooks, aux formulaires publics validés et aux actions déjà autorisées. */
export const service = () => createClient(need("NEXT_PUBLIC_SUPABASE_URL"), need("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });
/** Client sous l’identité de la personne connectée. Le cookie de session n’est jamais lisible par le code de la page. */
export async function session() {
  const jar = await cookies(), secure = siteUrl().startsWith("https:");
  return createServerClient(need("NEXT_PUBLIC_SUPABASE_URL"), need("NEXT_PUBLIC_SUPABASE_ANON_KEY"), { cookies: { getAll: () => jar.getAll(), setAll: (l) => { for (const c of l) jar.set(c.name, c.value, { ...c.options, httpOnly: true, sameSite: "lax", secure }); } } });
}
export async function requireUser() {
  const db = await session();
  const { data } = await db.auth.getUser(); if (!data.user) throw new HttpError(401, "Connectez-vous pour continuer.");
  return { user: data.user, db };
}
export async function requireAdmin() {
  const s = await requireUser(); const { data } = await s.db.from("admin_users").select("role").eq("user_id", s.user.id).maybeSingle();
  if (!data || !["owner", "manager"].includes(data.role as string)) throw new HttpError(403, "Accès réservé à l’administration."); return s;
}
/** Lève une erreur au lieu d’ignorer un échec d’écriture. */
export function must<T>(r: { data: T; error: { message: string } | null }): T { if (r.error) throw new Error(r.error.message); return r.data; }
