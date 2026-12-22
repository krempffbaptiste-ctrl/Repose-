"use client";
/** État de l’agence, distinct de la démonstration du club : aucune donnée de départ, aucune expiration, et la réinitialisation du club n’y touche pas. */
import { useSyncExternalStore } from "react";
import { iso } from "../format";
import type { Agency } from "./types";

const VERSION = 1, KEY = "sudora-agence";
export const empty = (today: string): Agency => ({ v: VERSION, today, me: null, settings: { name: "SUDORA Business Services", legal: "", siren: "", vatNumber: "", address: "", email: "", vat: 20, payDays: 30, depositPct: 30, targetMargin: 30, warranty: "SUDORA répond de la conformité au périmètre décrit. Toute réserve est signalée dans les 15 jours suivant la livraison et corrigée sans frais." }, companies: [], contacts: [], deals: [], meetings: [], providers: [], invites: [], quotes: [], missions: [], messages: [], invoices: [], reminders: [], audit: [], seq: { quote: 0, invoice: 0 } });
const server = empty("2027-01-04"); let state = server, ready = false; const subs = new Set<() => void>(); let failed = false;
const tell = () => subs.forEach((f) => f());
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); failed = false; } catch { failed = true; } };
function load() { if (ready) return; ready = true; const today = iso(new Date()); state = empty(today); try { const raw = localStorage.getItem(KEY); if (raw) { const o = JSON.parse(raw) as Agency; if (o.v === VERSION) state = { ...o, today }; } } catch { failed = true; } }
export const getAgency = () => { load(); return state; };
export function run<T>(fn: (s: Agency) => T): T { load(); const d = structuredClone(state); const r = fn(d); state = d; save(); tell(); return r; }
export const useAgency = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, getAgency, () => server);
/** Vrai si le navigateur a refusé l’enregistrement : l’écran doit le dire. */
export const useSaveFailed = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => failed, () => false);
export const backup = () => JSON.stringify({ ...getAgency(), me: null }, null, 1);
export function restore(text: string): boolean { try { const o = JSON.parse(text) as Agency, base = empty(iso(new Date())); if (o.v !== VERSION || Object.entries(base).some(([k, v]) => k !== "me" && (Array.isArray(v) ? !Array.isArray(o[k as keyof Agency]) : typeof v !== typeof o[k as keyof Agency]))) return false; state = { ...o, today: base.today, me: getAgency().me }; save(); tell(); return true; } catch { return false; } }
export function wipe() { const me = getAgency().me; state = { ...empty(iso(new Date())), me: me?.role === "admin" ? me : null }; save(); tell(); }
