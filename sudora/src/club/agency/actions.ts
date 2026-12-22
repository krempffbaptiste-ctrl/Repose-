/**
 * Toutes les actions de l’agence, au même endroit. En démonstration elles modifient l’état du navigateur.
 * Avec des comptes réels, le serveur les rejoue pour vérifier les règles, puis écrit en base sous l’identité de la personne connectée.
 * Une action renvoie un motif de refus (texte), rien, ou l’identifiant créé.
 */
import { uid } from "../domain";
import * as E from "./engine";
import type { Agency, CheckKind, Company, Contact, Control, Deal, Invite, Invoice, Meeting, Mission, Model, Provider, Quote, Reminder, Settings, Stage } from "./types";

type R = string | null | void | { id: string };
type CompanyInput = Omit<Company, "id" | "at" | "optOut" | "notes"> & { notes: string };
type DealInput = { companyId: string; contactId: string; contactName: string; contactEmail: string; dept: Deal["dept"]; origin: Deal["origin"]; title: string; problem: string; budgetCents: number; deadline: string };
const by = (s: Agency) => s.me?.role === "admin" ? "agence" as const : null;
const mission = (s: Agency, id: string) => s.missions.find((m) => m.id === id) as Mission;

export const ACTIONS = {
  /* Client */
  request: (s: Agency, r: E.Request): R => ({ id: E.request(s, r).deal.id }),
  accept: (s: Agency, id: string, name: string, proof: string): R => E.accept(s, id, name, by(s) ?? "client", proof),
  discuss: (s: Agency, id: string, text: string, refuse: boolean): R => E.discuss(s, id, text, refuse),
  validate: (s: Agency, id: string, ok: boolean, text: string): R => E.validate(s, id, ok, text, by(s) ?? "client"),
  review: (s: Agency, id: string, score: number, comment: string): R => E.review(s, id, score, comment),
  /* Prestataire */
  saveProvider(s: Agency, id: string, f: Omit<Provider, "id" | "at" | "controls" | "email" | "paused">): R {
    const x = s.providers.find((y) => y.id === id); if (!x) return "Prestataire introuvable."; if (f.name.trim().length < 2 || f.pitch.trim().length < 20 || !f.depts.length) return "Le nom, un pôle et une présentation de 20 caractères sont nécessaires.";
    if (f.siren !== x.siren && x.controls.entreprise.status === "ok") x.controls.entreprise = { status: "recu", proof: "Identifiant modifié : à contrôler de nouveau", at: s.today }; Object.assign(x, f);
  },
  submitProof: (s: Agency, id: string, kind: CheckKind, note: string): R => E.submitProof(s, id, kind, note),
  answerInvite: (s: Agency, id: string, ok: boolean, priceCents: number, days: number, note: string): R => E.answerInvite(s, id, ok, priceCents, days, note, by(s) ?? "prestataire"),
  deliver: (s: Agency, id: string, providerId: string, note: string, url: string): R => E.deliver(s, id, providerId, note, url),
  providerInvoice: (s: Agency, missionId: string, providerId: string, number: string, htCents: number, vat: number): R => E.providerInvoice(s, missionId, providerId, number, htCents, vat),
  setStep(s: Agency, missionId: string, stepId: string, done: boolean): R { const x = mission(s, missionId)?.steps.find((y) => y.id === stepId); if (!x) return "Étape introuvable."; x.done = done; },
  /* Conversation */
  post: (s: Agency, dealId: string, body: string, providerId: string): R => E.post(s, dealId, body, providerId || undefined),
  readThread: (s: Agency, dealId: string, providerId: string): R => { if (s.me) E.readThread(s, E.thread(dealId, providerId || undefined), s.me.role); },
  /* Équipe : ventes */
  addCompany(s: Agency, f: CompanyInput, leaders: { name: string; role: string }[]): R { const id = uid("co"); if (f.siren && s.companies.some((c) => c.siren === f.siren)) return "Une fiche existe déjà avec ce SIREN."; s.companies.unshift({ id, ...f, name: f.name.trim(), source: f.source.trim(), at: s.today }); for (const y of leaders) s.contacts.push({ id: uid("ct"), companyId: id, name: y.name, role: y.role, email: "", phone: "", decision: false }); return { id }; },
  saveCompany(s: Agency, id: string, f: CompanyInput): R { const c = s.companies.find((x) => x.id === id); if (!c) return "Entreprise introuvable."; Object.assign(c, f, { name: f.name.trim() }); },
  saveContact(s: Agency, c: Contact): R { const co = s.companies.find((x) => x.id === c.companyId); if (!co) return "Entreprise introuvable."; const v = { ...c, name: c.name.trim(), email: c.email.trim(), id: c.id || uid("ct"), ...(co.optOut ? { optOut: co.optOut } : {}) }, i = s.contacts.findIndex((x) => x.id === c.id); if (i >= 0) s.contacts[i] = v; else s.contacts.push(v); },
  opposeContact(s: Agency, id: string): R { const c = s.contacts.find((x) => x.id === id); if (!c) return "Contact introuvable."; c.optOut ??= s.today; E.audit(s, "Opposition d’un interlocuteur enregistrée"); },
  setPortal(s: Agency, id: string, on: boolean): R { const c = s.contacts.find((x) => x.id === id); if (!c) return "Contact introuvable."; if (on && !c.email) return "Ajoutez d’abord l’adresse e-mail de cette personne."; c.portal = on; },
  oppose: (s: Agency, id: string): R => { E.oppose(s, id); },
  eraseCompany: (s: Agency, id: string): R => E.eraseCompany(s, id),
  addDeal(s: Agency, f: DealInput): R {
    if (!s.companies.some((c) => c.id === f.companyId)) return "Choisissez une entreprise."; let contactId = f.contactId; if (!contactId) { contactId = uid("ct"); s.contacts.unshift({ id: contactId, companyId: f.companyId, name: f.contactName.trim(), role: "", email: f.contactEmail.trim(), phone: "", decision: false }); }
    const id = uid("d"); s.deals.unshift({ id, companyId: f.companyId, contactId, dept: f.dept, title: f.title.trim(), problem: f.problem.trim(), goal: "", budgetCents: f.budgetCents, deadline: f.deadline, docs: [], stage: "new", origin: f.origin, log: [{ at: s.today, body: "Opportunité créée." }], at: s.today }); return { id };
  },
  saveDeal(s: Agency, id: string, f: Pick<Deal, "title" | "problem" | "goal" | "budgetCents" | "deadline" | "dept" | "contactId">): R { const d = s.deals.find((x) => x.id === id); if (!d) return "Demande introuvable."; if (f.title.trim().length < 5) return "Résumez le besoin en quelques mots."; Object.assign(d, f, { title: f.title.trim(), problem: f.problem.trim(), goal: f.goal.trim() }); E.log(s, id, "Analyse du besoin mise à jour."); },
  move: (s: Agency, id: string, to: Stage, reason: string): R => E.move(s, id, to, reason),
  addMeeting(s: Agency, dealId: string, f: Pick<Meeting, "date" | "time" | "mode">): R { if (!f.date || !f.time) return "Indiquez la date et l’heure."; s.meetings.push({ id: uid("rv"), dealId, ...f, notes: "", done: false }); E.log(s, dealId, `Rendez-vous prévu le ${f.date.split("-").reverse().join("/")}.`); },
  closeMeeting(s: Agency, id: string, notes: string): R { const m = s.meetings.find((x) => x.id === id); if (!m) return "Rendez-vous introuvable."; m.done = true; m.notes = notes.trim(); E.log(s, m.dealId, "Compte rendu de rendez-vous ajouté."); },
  logMail(s: Agency, dealId: string, body: string): R { E.log(s, dealId, body); if (s.deals.find((d) => d.id === dealId)?.stage === "new") return E.move(s, dealId, "contacted"); },
  addReminder(s: Agency, title: string, due: string): R { if (!title.trim() || !due) return "Indiquez un rappel et une date."; s.reminders.push({ id: uid("r"), title: title.trim(), due, done: false } satisfies Reminder); },
  closeReminder(s: Agency, id: string): R { const r = s.reminders.find((x) => x.id === id); if (!r) return "Rappel introuvable."; r.done = true; },
  invite: (s: Agency, dealId: string, providerId: string, i: Pick<Invite, "model" | "brief" | "pct" | "trigger" | "until">): R => E.invite(s, dealId, providerId, i),
  withdraw: (s: Agency, id: string): R => E.withdraw(s, id),
  draft: (s: Agency, dealId: string, model: Model): R => ({ id: E.draft(s, dealId, model).id }),
  saveQuote(s: Agency, q: Quote): R { const i = s.quotes.findIndex((x) => x.id === q.id), old = s.quotes[i]; if (old?.status !== "brouillon") return "Ce devis n’est plus modifiable."; s.quotes[i] = { ...q, status: "brouillon", number: old.number, dealId: old.dealId, model: old.model }; },
  sendQuote(s: Agency, q: Quote): R { return ACTIONS.saveQuote(s, q) || (E.send(s, q.id)[0] ?? null); },
  /* Équipe : production */
  addProvider(s: Agency, f: Pick<Provider, "name" | "contact" | "email" | "country" | "pitch" | "depts">): R { if (f.email && s.providers.some((p) => p.email.toLowerCase() === f.email.trim().toLowerCase())) return "Un prestataire existe déjà avec cette adresse."; const id = uid("p"); s.providers.unshift({ id, ...f, name: f.name.trim(), email: f.email.trim(), phone: "", siren: "", city: "", skills: [], languages: ["Français"], rates: [], references: [], availability: "disponible", from: s.today, controls: E.blankControls(), at: s.today, paused: false }); E.audit(s, `Prestataire ajouté : ${f.name.trim()}`); return { id }; },
  pauseProvider(s: Agency, id: string, on: boolean): R { const p = s.providers.find((y) => y.id === id); if (!p) return "Prestataire introuvable."; p.paused = on; E.audit(s, `Prestataire ${on ? "suspendu" : "rétabli"} : ${p.name}`); },
  control: (s: Agency, id: string, kind: CheckKind, status: Control["status"], proof: string, expires: string): R => E.control(s, id, kind, status, proof, expires),
  addStep(s: Agency, id: string, f: { title: string; due: string; providerId: string }): R { const m = mission(s, id); if (!m || !f.title.trim() || !f.due) return "Indiquez une étape et une échéance."; m.steps.push({ id: uid("st"), ...f, title: f.title.trim(), done: false }); },
  removeStep(s: Agency, id: string, stepId: string): R { const m = mission(s, id); if (!m) return "Mission introuvable."; m.steps = m.steps.filter((x) => x.id !== stepId); },
  start: (s: Agency, id: string): R => E.start(s, id),
  present: (s: Agency, id: string): R => E.present(s, id),
  paidDirect(s: Agency, id: string): R { const m = mission(s, id); if (!m) return "Mission introuvable."; m.paidDirectAt = s.today; E.log(s, m.dealId, "Paiement du client au prestataire confirmé."); },
  issue: (s: Agency, quoteId: string, key: string): R => E.issue(s, quoteId, key),
  settle: (s: Agency, id: string, to: Invoice["status"]): R => E.settleInvoice(s, id, to),
  saveSettings(s: Agency, f: Settings): R { if (!f.name.trim() || !f.warranty.trim()) return "Le nom et le texte de garantie sont nécessaires."; s.settings = f; },
};
export type Actions = typeof ACTIONS; export type ActionName = keyof Actions;
export type Args<K extends ActionName> = Parameters<Actions[K]> extends [Agency, ...infer A] ? A : never;
export const CLIENT_ACTIONS: ActionName[] = ["request", "accept", "discuss", "validate", "review", "post", "readThread"], PROVIDER_ACTIONS: ActionName[] = ["saveProvider", "submitProof", "answerInvite", "deliver", "providerInvoice", "setStep", "post", "readThread"];
export function play<K extends ActionName>(s: Agency, name: K, args: Args<K>): { why: string | null; id: string } { const r = (ACTIONS[name] as (s: Agency, ...a: unknown[]) => R)(s, ...args); return typeof r === "string" ? { why: r, id: "" } : { why: null, id: r?.id ?? "" }; }
