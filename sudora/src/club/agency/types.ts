/** SUDORA Business Services : modèle de données. Montants en centimes hors taxes, dates locales AAAA-MM-JJ. */
export type DeptId = "digital" | "marketing" | "media" | "ai" | "sales" | "branding" | "hr" | "events" | "consulting" | "international" | "operations" | "procurement";
export type Stage = "new" | "contacted" | "qualified" | "meeting" | "proposal" | "negotiation" | "won" | "lost";
export type Model = "soustraitance" | "apport" | "mandat";
/** Fait qui rend la rémunération de SUDORA exigible, pour l’apport d’affaires et le mandat. */
export type Trigger = "signature" | "livraison" | "encaissement";
export type Role = "client" | "provider" | "admin";

/** `id` : document conservé sur le serveur, `data` est alors vide. */
export interface Doc { name: string; size: number; data: string; id?: string }
export interface Log { at: string; body: string }
export interface Company { id: string; name: string; siren: string; sector: string; city: string; country: string; size: string; website: string; source: string; notes: string; at: string; optOut?: string }
export interface Contact { id: string; companyId: string; name: string; role: string; email: string; phone: string; decision: boolean; optOut?: string; portal?: boolean }
export interface Deal {
  id: string; companyId: string; contactId: string; dept: DeptId; title: string; problem: string; goal: string; budgetCents: number; deadline: string; docs: Doc[];
  stage: Stage; origin: "demande" | "prospection" | "recommandation" | "evenement"; lost?: string; closedAt?: string; log: Log[]; at: string;
}
export interface Meeting { id: string; dealId: string; date: string; time: string; mode: "visio" | "telephone" | "surplace"; notes: string; done: boolean }

export type CheckKind = "entreprise" | "vigilance" | "references" | "assurance";
/** « ok » exige une preuve écrite et une date. « nonrequis » exige une justification. */
export interface Control { status: "absent" | "recu" | "ok" | "nonrequis" | "refuse"; proof: string; at?: string; expires?: string }
export interface Rate { id: string; label: string; unit: string; cents: number }
export interface Reference { id: string; client: string; what: string; url: string }
export interface Provider {
  id: string; name: string; contact: string; email: string; phone: string; siren: string; city: string; country: string; depts: DeptId[]; skills: string[]; languages: string[]; pitch: string;
  rates: Rate[]; references: Reference[]; availability: "disponible" | "partiel" | "indisponible"; from: string; controls: Record<CheckKind, Control>; at: string; paused: boolean;
}
export interface Invite {
  id: string; dealId: string; providerId: string; model: Model; brief: string; pct: number; trigger: Trigger; until: string; status: "envoyee" | "acceptee" | "refusee" | "retiree";
  priceCents: number; days: number; note: string; by?: "prestataire" | "agence"; at: string; answeredAt?: string;
}
export interface Line { id: string; label: string; providerId: string; costCents: number; priceCents: number }
export interface Quote {
  id: string; number: string; dealId: string; model: Model; status: "brouillon" | "envoye" | "accepte" | "refuse" | "remplace"; lines: Line[]; pct: number; trigger: Trigger; feesCents: number; vat: number; depositPct: number; payDays: number;
  scope: string; excluded: string; warranty: string; days: number; until: string; at: string; sentAt?: string; acceptedAt?: string; acceptedBy?: string; proof?: string; answer?: string;
}
export interface Task { id: string; title: string; due: string; done: boolean; providerId: string }
export interface Delivery { id: string; at: string; providerId: string; note: string; url: string }
export interface Review { score: number; comment: string; at: string }
export interface Mission {
  id: string; dealId: string; quoteId: string; status: "preparation" | "encours" | "livree" | "litige" | "validee"; start: string; end: string; steps: Task[]; deliveries: Delivery[];
  deliveredAt?: string; validatedAt?: string; validatedBy?: string; paidDirectAt?: string; dispute?: string; review?: Review;
}
/** Un fil par client (`c:deal`) et par prestataire (`p:deal:prestataire`). Ils ne se mélangent jamais. */
export interface Msg { id: string; thread: string; from: Role; body: string; at: string; read: boolean }
/** « client » et « commission » : émises par SUDORA. « prestataire » : reçues. */
export interface Invoice { id: string; number: string; kind: "client" | "commission" | "prestataire"; key: string; label: string; dealId: string; quoteId: string; providerId?: string; htCents: number; vat: number; at: string; due: string; status: "emise" | "recue" | "validee" | "payee" | "refusee"; paidAt?: string }
export interface Reminder { id: string; title: string; due: string; done: boolean; dealId?: string }
export interface Settings { name: string; legal: string; siren: string; vatNumber: string; address: string; email: string; vat: number; payDays: number; depositPct: number; targetMargin: number; warranty: string }
export interface Agency {
  v: number; today: string; me: { role: Role; id: string } | null; settings: Settings; companies: Company[]; contacts: Contact[]; deals: Deal[]; meetings: Meeting[]; providers: Provider[]; invites: Invite[];
  quotes: Quote[]; missions: Mission[]; messages: Msg[]; invoices: Invoice[]; reminders: Reminder[]; audit: Log[]; seq: { quote: number; invoice: number };
}
