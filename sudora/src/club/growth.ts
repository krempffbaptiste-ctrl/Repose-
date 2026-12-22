/** Règles de développement : candidatures, projets, opportunités, accompagnements. Fonctions pures sur le brouillon d’état. */
import { audit, cancelSub, hasAccess, link, member, notify, subOf, uid, validated } from "./domain";
import type { Contract, PartnerProposal, State, Support } from "./types";

/* ——— Candidatures des membres ——— */
export function decide(s: State, id: string, ok: boolean) {
  const m = member(s, id); if (!m || m.role !== "member" || m.approval !== "pending") return;
  m.approval = ok ? "approved" : "refused"; audit(s, `Candidature ${ok ? "validée" : "refusée"} : ${m.firstName} ${m.lastName}`);
  if (ok) notify(s, id, "Candidature validée", "L’annuaire et la messagerie vous sont ouverts.", "/communaute");
  else { // Un refus arrête l’abonnement : personne n’est facturé sans être admis.
    cancelSub(s, id); const x = subOf(s, id); if (x?.status === "trialing") { x.status = "canceled"; x.canceledAt = s.today; }
    notify(s, id, "Candidature non retenue", "Votre période découverte est arrêtée. Rien ne sera facturé.");
  }
}

/* ——— Opportunités ——— */
export function reply(s: State, oppId: string, memberId: string, body: string): "ok" | "denied" {
  const o = s.opportunities.find((x) => x.id === oppId);
  if (!o || o.status !== "publie" || o.until < s.today || o.memberId === memberId || !validated(s, memberId) || body.trim().length < 10) return "denied";
  if (s.replies.some((r) => r.oppId === oppId && r.memberId === memberId)) return "denied";
  s.replies.unshift({ id: uid("r"), oppId, memberId, body: body.trim(), at: s.today, status: "envoyee" });
  if (o.memberId) notify(s, o.memberId, "Nouvelle réponse", o.title, "/espace-membre/opportunites"); return "ok";
}
/** Retenir une réponse vaut accord des deux côtés : la messagerie s’ouvre. */
export function settle(s: State, replyId: string, by: string, keep: boolean) {
  const r = s.replies.find((x) => x.id === replyId), o = s.opportunities.find((x) => x.id === r?.oppId); const club = member(s, by)?.role === "admin";
  if (!r || !o || r.status !== "envoyee" || !(o.memberId === by || (club && o.memberId === null))) return false;
  r.status = keep ? "retenue" : "ecartee";
  if (keep && o.memberId) { const l = link(s, by, r.memberId); if (l) l.status = "accepted"; else s.connections.push({ id: uid("c"), from: r.memberId, to: by, status: "accepted", note: o.title, at: s.today }); }
  notify(s, r.memberId, keep ? "Votre réponse est retenue" : "Réponse non retenue", o.title, keep && o.memberId ? `/espace-membre/messages/${by}` : "/espace-membre/opportunites"); return true;
}

/* ——— Accompagnements ——— */
export const signed = (c: Contract | null): c is Contract => !!c?.memberSignedAt && !!c.clubSignedAt;
export interface Fee { cents: number; why: string }
/**
 * Commission au succès, résultat par résultat. Elle vaut zéro sauf si TOUTES les conditions sont réunies :
 * contrat au succès, signé des deux parties, résultat dans la période, validé par la partie qui ne l’a pas déclaré. Le plafond est global.
 */
export function fees(x: Pick<Support, "contract" | "results">): Map<string, Fee> {
  const out = new Map<string, Fee>(), c = x.contract; let sum = 0;
  for (const r of [...x.results].sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id))) {
    const no = !c || c.mode !== "succes" ? "Aucune commission prévue au contrat" : !signed(c) ? "Contrat non signé des deux parties" : r.date < c.from || r.date > c.until ? "Hors de la période du contrat" : r.status === "conteste" ? "Résultat contesté" : r.status !== "valide" ? "En attente de validation" : "";
    if (no) { out.set(r.id, { cents: 0, why: no }); continue; }
    const full = Math.round(r.baseCents * c!.pct / 100), cents = c!.capCents ? Math.min(full, Math.max(0, c!.capCents - sum)) : full; sum += cents;
    out.set(r.id, { cents, why: cents < full ? "Plafond du contrat atteint" : `${c!.pct} % du résultat validé` });
  }
  return out;
}
export const feeTotal = (x: Pick<Support, "contract" | "results">) => [...fees(x).values()].reduce((a, f) => a + f.cents, 0);
const find = (s: State, id: string) => s.supports.find((x) => x.id === id);
const note = (s: State, x: Support, body: string) => { x.log.unshift({ at: s.today, body }); };
const TO = (x: Support) => `/espace-membre/accompagnement/${x.id}`;

export function study(s: State, id: string, advisor: string) { const x = find(s, id); if (!x || x.status !== "demande") return; x.status = "etude"; x.advisor = advisor; note(s, x, "Demande prise en charge."); notify(s, x.memberId, "Votre demande est à l’étude", "Un référent prépare un premier échange.", TO(x)); }
/** Toute nouvelle proposition efface les signatures précédentes. Un contrat déjà signé des deux côtés ne se modifie plus. */
export function propose(s: State, id: string, c: Omit<Contract, "memberSignedAt" | "clubSignedAt">) {
  const x = find(s, id); if (!x || !["etude", "proposition"].includes(x.status) || signed(x.contract)) return "denied" as const;
  if (c.until <= c.from || (c.mode === "succes" && (!(c.pct > 0 && c.pct <= 100) || !c.trigger.trim())) || (c.mode === "forfait" && !(c.flatCents > 0))) return "invalid" as const;
  x.contract = { ...c, flatCents: c.mode === "forfait" ? c.flatCents : 0, pct: c.mode === "succes" ? c.pct : 0, capCents: c.mode === "succes" ? c.capCents : 0, trigger: c.mode === "succes" ? c.trigger.trim() : "" };
  x.status = "proposition"; note(s, x, "Proposition transmise au membre."); notify(s, x.memberId, "Une proposition vous attend", "Lisez-la avant de décider : rien n’est dû sans votre signature.", TO(x)); return "ok" as const;
}
export function sign(s: State, id: string, who: "member" | "club") {
  const x = find(s, id); if (!x?.contract || x.status !== "proposition") return;
  if (who === "member") x.contract.memberSignedAt = s.today; else { if (!x.contract.memberSignedAt) return; x.contract.clubSignedAt = s.today; }
  note(s, x, who === "member" ? "Accord du membre enregistré." : "Contrat signé par SUDORA.");
  if (signed(x.contract)) { x.status = "encours"; notify(s, x.memberId, "Votre accompagnement commence", "Le contrat est signé des deux côtés.", TO(x)); audit(s, `Accompagnement signé : ${x.id}`); }
}
export function closeSupport(s: State, id: string, status: "termine" | "refuse", why: string) {
  const x = find(s, id); if (!x || ["termine", "refuse"].includes(x.status) || (status === "refuse") === (x.status === "encours")) return;
  x.status = status; note(s, x, why); notify(s, x.memberId, status === "termine" ? "Accompagnement terminé" : "Demande sans suite", why, TO(x));
}
export function declareResult(s: State, id: string, by: "member" | "club", label: string, baseCents: number, date: string) {
  const x = find(s, id); if (!x || x.status !== "encours" || !label.trim() || !(baseCents > 0) || date > s.today) return false;
  x.results.push({ id: uid("s"), label: label.trim(), baseCents: Math.round(baseCents), date, by, status: "declare" }); note(s, x, `Résultat déclaré : ${label.trim()}`);
  if (by === "club") notify(s, x.memberId, "Un résultat est à vérifier", label.trim(), TO(x)); return true;
}
/** Seule la partie qui n’a pas déclaré le résultat peut le valider ou le contester. */
export function judge(s: State, id: string, resultId: string, by: "member" | "club", ok: boolean) {
  const x = find(s, id), r = x?.results.find((y) => y.id === resultId); if (!x || !r || r.by === by || r.status !== "declare") return false;
  r.status = ok ? "valide" : "conteste"; note(s, x, `${ok ? "Résultat validé" : "Résultat contesté"} : ${r.label}`); return true;
}

/* ——— Partenaires ——— */
export function answer(s: State, id: string, ok: boolean) {
  const p = s.proposals.find((x) => x.id === id); if (!p || p.status !== "attente") return; p.status = ok ? "acceptee" : "refusee"; audit(s, `Proposition partenaire ${ok ? "acceptée" : "refusée"} : ${p.title}`);
  const co = s.companies.find((c) => c.id === p.companyId), v = s.venues.find((x) => x.id === co?.venueId); if (ok && p.kind === "avantage" && v) v.perks.push(p.title);
  for (const m of s.members) if (m.companyId === p.companyId) notify(s, m.id, ok ? "Proposition acceptée" : "Proposition non retenue", p.title, "/espace-partenaire/propositions");
}
export const suggest = (s: State, companyId: string, kind: PartnerProposal["kind"], title: string, body: string) => { s.proposals.unshift({ id: uid("pp"), companyId, kind, title: title.trim(), body: body.trim(), status: "attente", at: s.today }); };

/* ——— Revenus et statistiques ——— */
export function revenue(s: State) {
  const items = [...s.events, ...s.masterclasses]; const sum = (l: number[]) => l.reduce((a, b) => a + b, 0);
  return {
    subscriptions: sum(s.payments.filter((p) => p.status === "paid").map((p) => p.amountCents)),
    events: sum(s.bookings.filter((b) => b.status === "confirmed" || b.status === "attended").map((b) => items.find((e) => e.id === b.eventId)?.priceCents ?? 0)),
    partners: sum(s.companies.filter((c) => c.stage === "confirme").map((c) => c.valueCents)),
    flat: sum(s.supports.filter((x) => signed(x.contract)).map((x) => x.contract!.flatCents)), success: sum(s.supports.map(feeTotal)),
  };
}
export function tally<T>(l: T[], key: (x: T) => string): [string, number][] { const m = new Map<string, number>(); for (const x of l) m.set(key(x), (m.get(key(x)) ?? 0) + 1); return [...m].sort((a, b) => b[1] - a[1]); }
export const funnel = (s: State): [string, number][] => { const l = s.members.filter((m) => m.role === "member"); return [["Comptes créés", l.length], ["Candidatures validées", l.filter((m) => m.approval === "approved").length], ["Accès en cours", l.filter((m) => hasAccess(s, m.id)).length], ["Membres payants", s.subs.filter((x) => x.status === "active").length]]; };
