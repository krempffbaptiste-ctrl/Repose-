"use client";
import { useSyncExternalStore } from "react";
import { addDays, iso } from "./format";
import { LIVE } from "./config";
import { seed as demo, VERSION } from "./seed";
import type { State } from "./types";

/** En mode réel, aucun contenu de démonstration n’est affiché : les listes sont vides tant que Supabase n’est pas lu. */
const seed = (today: string): State => { const s = demo(today); return LIVE ? { ...s, events: [], venues: [], masterclasses: [], bookings: [], members: [], subs: [], payments: [], companies: [], leads: [], announcements: [], projects: [], opportunities: [], replies: [], supports: [], articles: [], testimonials: [], proposals: [] } : s; };
const KEY = "sudora-demo";
const server = seed("2027-01-04"); // rendu serveur déterministe ; remplacé par la date du jour après hydratation
let state: State = server;
let ready = false;
const subs = new Set<() => void>();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* stockage indisponible : la démo reste en mémoire */ } };

function load() {
  if (ready) return; ready = true;
  const today = iso(new Date()); state = seed(today);
  try { const raw = localStorage.getItem(KEY); if (raw) { const old = JSON.parse(raw) as State; if (old.v === VERSION && addDays(old.today, 14) >= today) state = { ...old, today }; } } catch { /* données illisibles : on repart du jeu initial */ }
}
export const getState = () => { load(); return state; };
/** Applique une action métier sur une copie, puis notifie l’interface. */
export function act<T>(fn: (s: State) => T): T { load(); const draft = structuredClone(state); const r = fn(draft); state = draft; save(); subs.forEach((f) => f()); return r; }
export function reset() { state = seed(iso(new Date())); save(); subs.forEach((f) => f()); }
export const useClub = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, getState, () => server);
