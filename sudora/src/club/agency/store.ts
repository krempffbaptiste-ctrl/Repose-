"use client";
/** État de l’agence, distinct de la démonstration du club : aucune donnée de départ, aucune expiration, et la réinitialisation du club n’y touche pas. */
import { useEffect, useSyncExternalStore } from "react";
import { ACCOUNTS } from "../config";
import { iso } from "../format";
import { empty, VERSION } from "./empty";
import { play, type ActionName, type Args } from "./actions";
import type { Agency } from "./types";

const KEY = "sudora-agence";
const server = empty("2027-01-04"); let state = server, ready = false; const subs = new Set<() => void>(); let failed = false;
const tell = () => subs.forEach((f) => f());
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); failed = false; } catch { failed = true; } };
function load() { if (ready || ACCOUNTS) return; ready = true; const today = iso(new Date()); state = empty(today); try { const raw = localStorage.getItem(KEY); if (raw) { const o = JSON.parse(raw) as Agency; if (o.v === VERSION) state = { ...o, today }; } } catch { failed = true; } }
export const getAgency = () => { load(); return state; };
export function run<T>(fn: (s: Agency) => T): T { load(); const d = structuredClone(state); const r = fn(d); state = d; save(); tell(); return r; }
/* ——— Comptes réels : l’état vient du serveur et chaque action y retourne ——— */
export type Phase = "attente" | "pret" | "erreur"; let phase: Phase = ACCOUNTS ? "attente" : "pret", busy = new Set<string>(), asked = false;
const adopt = (s: Agency | null) => { state = s ?? empty(iso(new Date())); phase = "pret"; tell(); };
export async function refresh(): Promise<void> { if (!ACCOUNTS) return; asked = true; try { const r = await fetch("/api/agency", { cache: "no-store" }); if (r.status === 403) return adopt(null); if (!r.ok) throw 0; const j = await r.json() as { state: Agency | null }; if (!busy.size) adopt(j.state); } catch { if (phase === "attente") { phase = "erreur"; tell(); } } }
export async function act<K extends ActionName>(name: K, ...args: Args<K>): Promise<{ why: string | null; id: string }> {
  if (!ACCOUNTS) return run((s) => play(s, name, args));
  const key = JSON.stringify([name, args]); if (busy.has(key)) return { why: "Enregistrement en cours.", id: "" }; busy.add(key);
  try { const r = await fetch("/api/agency", { method: "POST", headers: { "content-type": "application/json" }, body: key }), j = await r.json().catch(() => ({})) as { why?: string | null; id?: string; state?: Agency; error?: string }; busy.delete(key); if (r.status === 401) { adopt(null); return { why: "Votre session a expiré. Reconnectez-vous.", id: "" }; } if (j.state && !busy.size) adopt(j.state); return { why: r.ok ? j.why ?? null : j.error ?? "L’enregistrement a échoué. Réessayez.", id: j.id ?? "" }; }
  catch { return { why: "Connexion impossible. Rien n’a été enregistré.", id: "" }; } finally { busy.delete(key); }
}
export async function logout() { if (!ACCOUNTS) { run((d) => { d.me = null; }); return; } await fetch("/api/agency/session", { method: "DELETE" }).catch(() => null); adopt(null); }
export const usePhase = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => phase, () => ACCOUNTS ? "attente" as const : "pret" as const);
/** Chargement initial, puis mise à jour au retour sur la page et toutes les 45 secondes. */
export function useSync(on: boolean) { useEffect(() => { if (!ACCOUNTS || !on) return; if (!asked) void refresh(); const f = () => { if (document.visibilityState === "visible" && getAgency().me) void refresh(); }; const t = setInterval(f, 45_000); addEventListener("focus", f); return () => { clearInterval(t); removeEventListener("focus", f); }; }, [on]); }
export const useAgency = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, getAgency, () => server);
/** Vrai si le navigateur a refusé l’enregistrement : l’écran doit le dire. */
export const useSaveFailed = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => failed, () => false);
export const backup = () => JSON.stringify({ ...getAgency(), me: null }, null, 1);
export function restore(text: string): boolean { try { const o = JSON.parse(text) as Agency, base = empty(iso(new Date())); if (o.v !== VERSION || Object.entries(base).some(([k, v]) => k !== "me" && (Array.isArray(v) ? !Array.isArray(o[k as keyof Agency]) : typeof v !== typeof o[k as keyof Agency]))) return false; state = { ...o, today: base.today, me: getAgency().me }; save(); tell(); return true; } catch { return false; } }
export function wipe() { const me = getAgency().me; state = { ...empty(iso(new Date())), me: me?.role === "admin" ? me : null }; save(); tell(); }
