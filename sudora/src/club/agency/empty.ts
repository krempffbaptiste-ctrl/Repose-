import type { Agency } from "./types";
export const VERSION = 1;
/** État de départ, utilisable dans le navigateur comme sur le serveur. */
export const empty = (today: string): Agency => ({ v: VERSION, today, me: null, settings: { name: "SUDORA Business Services", legal: "", siren: "", vatNumber: "", address: "", email: "", vat: 20, payDays: 30, depositPct: 30, targetMargin: 30, warranty: "SUDORA répond de la conformité au périmètre décrit. Toute réserve est signalée dans les 15 jours suivant la livraison et corrigée sans frais." }, companies: [], contacts: [], deals: [], meetings: [], providers: [], invites: [], quotes: [], missions: [], messages: [], invoices: [], reminders: [], audit: [], seq: { quote: 0, invoice: 0 } });
