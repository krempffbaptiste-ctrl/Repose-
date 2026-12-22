/** Règles métier pures : elles modifient le brouillon d’état reçu. Aucune dépendance à React ni au navigateur. */
import { addDays, addMonths } from "./format";
import type { Booking, Member, State, Subscription } from "./types";

let n = 0;
export const uid = (p: string) => `${p}-${Date.now().toString(36)}${(n++).toString(36)}`;
export const stamp = (s: State) => `${s.today}T${new Date().toTimeString().slice(0, 5)}`;

export const subOf = (s: State, id: string | null) => s.subs.find((x) => x.memberId === id);
export const member = (s: State, id: string) => s.members.find((m) => m.id === id);
export const current = (s: State) => (s.me ? member(s, s.me) : undefined);
/** Un impayé garde l’accès pendant les relances ; une inscription incomplète ou résiliée n’en a pas. */
export const hasAccess = (s: State, id: string | null) => {
  const m = id ? member(s, id) : undefined; if (!m || m.suspended) return false;
  return m.role === "admin" || ["trialing", "active", "past_due"].includes(subOf(s, id)?.status ?? "");
};

/** Annuaire et messagerie s’ouvrent après validation de la candidature par l’équipe. */
export const validated = (s: State, id: string | null) => { const m = id ? member(s, id) : undefined; return !!m && (m.role === "admin" || (m.approval === "approved" && hasAccess(s, id))); };

export function notify(s: State, memberId: string, title: string, body: string, to?: string) { s.notices.unshift({ id: uid("n"), memberId, title, body, at: s.today, read: false, ...(to ? { to } : {}) }); }
export function audit(s: State, action: string) { s.audit.unshift({ id: uid("j"), at: stamp(s), action }); }
const hook = (s: State, action: string) => { s.webhooks.unshift({ id: uid("w"), at: stamp(s), action }); };

/* ——— Réservations ——— */
const target = (s: State, kind: Booking["kind"], id: string) => (kind === "event" ? s.events : s.masterclasses).find((e) => e.id === id);
/** `taken` compte toutes les places occupées, réservations nominatives comprises. */
export const seatsLeft = (e: { seats: number; taken: number }) => Math.max(0, e.seats - e.taken);
export const bookingOf = (s: State, kind: Booking["kind"], id: string, m: string | null) => s.bookings.find((b) => b.kind === kind && b.eventId === id && b.memberId === m && b.status !== "cancelled");

export function book(s: State, kind: Booking["kind"], id: string, m: string): "confirmed" | "waitlist" | "denied" {
  const e = target(s, kind, id);
  if (!e || e.date < s.today || ("status" in e && e.status === "annule") || !hasAccess(s, m)) return "denied";
  const old = bookingOf(s, kind, id, m); if (old) return old.status === "waitlist" ? "waitlist" : "confirmed";
  const status = seatsLeft(e) > 0 ? "confirmed" : "waitlist";
  if (status === "confirmed") e.taken++;
  s.bookings.push({ id: uid("b"), kind, eventId: id, memberId: m, status, at: s.today });
  notify(s, m, status === "confirmed" ? "Réservation confirmée" : "Vous êtes en liste d’attente", e.title);
  return status;
}
export function cancelBooking(s: State, bookingId: string) {
  const b = s.bookings.find((x) => x.id === bookingId); if (!b || !["confirmed", "waitlist"].includes(b.status)) return;
  const e = target(s, b.kind, b.eventId); const freed = b.status === "confirmed"; b.status = "cancelled";
  if (!freed || !e) return;
  e.taken--; promote(s, b.kind, b.eventId);
}
/** Attribue les places libres aux premiers inscrits de la liste d’attente. */
export function promote(s: State, kind: Booking["kind"], id: string) {
  const e = target(s, kind, id); if (!e || ("status" in e && e.status === "annule")) return;
  for (const w of s.bookings.filter((x) => x.kind === kind && x.eventId === id && x.status === "waitlist")) {
    if (seatsLeft(e) === 0) return;
    if (!hasAccess(s, w.memberId)) continue;
    w.status = "confirmed"; e.taken++; notify(s, w.memberId, "Une place s’est libérée", `${e.title} : votre réservation est confirmée.`);
  }
}
export function cancelEvent(s: State, id: string) {
  const e = s.events.find((x) => x.id === id); if (!e) return; e.status = "annule";
  for (const b of s.bookings) if (b.kind === "event" && b.eventId === id && ["confirmed", "waitlist"].includes(b.status)) { b.status = "cancelled"; notify(s, b.memberId, "Rencontre annulée", e.title); }
}

/* ——— Abonnement ——— */
export const firstCharge = (today: string, trialDays: number) => addDays(today, trialDays);
export function priceFor(s: State, code?: string) {
  const p = code ? s.promos.find((x) => x.code === code.trim().toUpperCase() && x.active) : undefined;
  return { promo: p, cents: p ? Math.round(s.plan.priceCents * (100 - p.discountPct) / 100) : s.plan.priceCents };
}
export function startTrial(s: State, memberId: string, code?: string) {
  const trialEnd = firstCharge(s.today, s.plan.trialDays); const { promo } = priceFor(s, code);
  const old = subOf(s, memberId);
  // Un seul mois offert par personne : une réinscription démarre directement en abonnement payant.
  if (old && old.status !== "incomplete") {
    Object.assign(old, { status: "active", trialEnd: s.today, periodEnd: addMonths(s.today, 1), cancelAtPeriodEnd: false, canceledAt: undefined }); charge(s, old, "paid"); hook(s, "customer.subscription.created"); return old;
  }
  const sub: Subscription = { memberId, status: "trialing", startedAt: s.today, trialEnd, periodEnd: trialEnd, cancelAtPeriodEnd: false, ...(promo ? { promo: promo.code } : {}) };
  s.subs = [...s.subs.filter((x) => x.memberId !== memberId), sub]; if (promo) promo.uses++;
  hook(s, "checkout.session.completed"); return sub;
}
function charge(s: State, sub: Subscription, status: "paid" | "failed", date = s.today) {
  const promo = s.promos.find((p) => p.code === sub.promo);
  const paid = s.payments.filter((p) => p.memberId === sub.memberId && p.status !== "failed").length;
  const amountCents = promo && paid < promo.months ? Math.round(s.plan.priceCents * (100 - promo.discountPct) / 100) : s.plan.priceCents;
  s.payments.push({ id: uid("p"), memberId: sub.memberId, amountCents, date, status, number: `DEMO-${date.slice(0, 4)}-${String(s.payments.length + 1).padStart(4, "0")}` });
}
/** Passe à l’échéance suivante, comme le ferait un webhook Stripe. */
export function advance(s: State, memberId: string, outcome: "paid" | "failed") {
  const sub = subOf(s, memberId); if (!sub || ["canceled", "incomplete"].includes(sub.status)) return;
  if (sub.cancelAtPeriodEnd) { sub.status = "canceled"; sub.canceledAt = sub.periodEnd; hook(s, "customer.subscription.deleted"); notify(s, memberId, "Abonnement terminé", "Votre accès au club est clos."); return; }
  charge(s, sub, outcome, sub.periodEnd);
  if (outcome === "failed") { sub.status = "past_due"; hook(s, "invoice.payment_failed"); notify(s, memberId, "Paiement refusé", "Mettez à jour votre moyen de paiement pour conserver votre accès."); return; }
  // Échéances ancrées sur la fin de la période découverte, comme chez Stripe, pour qu’un 31 janvier ne dérive pas au 28 de chaque mois.
  const [y0, m0] = sub.trialEnd.split("-").map(Number), [y1, m1] = sub.periodEnd.split("-").map(Number);
  const k = (y1! - y0!) * 12 + (m1! - m0!) + 1;
  sub.status = "active"; sub.periodEnd = addMonths(sub.trialEnd, k); hook(s, "invoice.paid");
}
export function cancelSub(s: State, memberId: string) { const x = subOf(s, memberId); if (x && x.status !== "canceled") { x.cancelAtPeriodEnd = true; hook(s, "customer.subscription.updated"); notify(s, memberId, "Résiliation enregistrée", "Votre accès reste ouvert jusqu’à la fin de la période en cours."); } }
export function resumeSub(s: State, memberId: string) { const x = subOf(s, memberId); if (x && x.status !== "canceled") { x.cancelAtPeriodEnd = false; hook(s, "customer.subscription.updated"); } }
export function refund(s: State, paymentId: string) { const p = s.payments.find((x) => x.id === paymentId); if (p?.status === "paid") { p.status = "refunded"; hook(s, "charge.refunded"); audit(s, `Remboursement de la facture ${p.number}`); } }

/* ——— Communauté ——— */
export const link = (s: State, a: string, b: string) => s.connections.find((c) => c.status !== "declined" && ((c.from === a && c.to === b) || (c.from === b && c.to === a)));
export function canSee(s: State, viewer: string, m: Member) {
  if (viewer === m.id) return true;
  if (m.role !== "member" || !validated(s, viewer) || !validated(s, m.id)) return false;
  return m.visibility === "members" || (m.visibility === "connections" && link(s, viewer, m.id)?.status === "accepted");
}
export function suggestions(s: State, me: Member) {
  const score = (m: Member) => m.skills.filter((x) => !me.skills.includes(x)).length + m.goals.filter((x) => me.goals.includes(x)).length * 2 + (m.cityId === me.cityId ? 2 : 0) + (m.sector === me.sector ? 1 : 0);
  return s.members.filter((m) => m.id !== me.id && canSee(s, me.id, m) && !link(s, me.id, m.id)).sort((a, b) => score(b) - score(a));
}
export function send(s: State, from: string, to: string, body: string) {
  if (!body.trim() || link(s, from, to)?.status !== "accepted") return false;
  s.messages.push({ id: uid("g"), from, to, body: body.trim(), at: stamp(s), read: false }); return true;
}
/** Suppression du compte : données personnelles effacées, pièces comptables conservées sans identité. */
export function eraseMember(s: State, id: string) {
  for (const b of s.bookings.filter((x) => x.memberId === id)) cancelBooking(s, b.id);
  s.members = s.members.filter((m) => m.id !== id); s.subs = s.subs.filter((x) => x.memberId !== id); s.bookings = s.bookings.filter((b) => b.memberId !== id);
  s.connections = s.connections.filter((c) => c.from !== id && c.to !== id); s.messages = s.messages.filter((m) => m.from !== id && m.to !== id); s.notices = s.notices.filter((x) => x.memberId !== id);
  s.projects = s.projects.filter((x) => x.memberId !== id); s.testimonials = s.testimonials.filter((x) => x.memberId !== id);
  const mine = new Set(s.opportunities.filter((x) => x.memberId === id).map((x) => x.id)); s.opportunities = s.opportunities.filter((x) => !mine.has(x.id)); s.replies = s.replies.filter((x) => x.memberId !== id && !mine.has(x.oppId));
  // Un contrat signé est une pièce à conserver : on garde les montants, sans identité ni texte libre.
  s.supports = s.supports.filter((x) => x.memberId !== id || (x.contract?.memberSignedAt && x.contract.clubSignedAt)).map((x) => x.memberId === id ? { ...x, memberId: "supprime", projectId: null, need: "", goal: "", log: [], steps: [], results: x.results.map((r) => ({ ...r, label: "Résultat" })) } : x);
  if (s.me === id) s.me = null;
}

/* ——— Indicateurs ——— */
export function kpis(s: State) {
  const month = addMonths(s.today, -1); const st = (x: string) => s.subs.filter((b) => b.status === x).length;
  const active = st("active"), churned = s.subs.filter((x) => x.status === "canceled" && (x.canceledAt ?? "") >= month).length;
  const done = s.bookings.filter((b) => ["attended", "noshow"].includes(b.status));
  return {
    members: s.members.filter((m) => m.role === "member").length, pending: s.members.filter((m) => m.role === "member" && m.approval === "pending" && hasAccess(s, m.id)).length, paying: active, trialing: st("trialing"), pastDue: st("past_due"),
    fresh: s.subs.filter((x) => x.status !== "incomplete" && x.startedAt >= month).length, mrr: active * s.plan.priceCents,
    churn: active + churned ? churned / (active + churned) : 0, events: s.events.filter((e) => e.date >= s.today && e.status === "ouvert").length,
    attendance: done.length ? done.filter((b) => b.status === "attended").length / done.length : 0, partners: s.venues.filter((v) => v.stage === "confirme").length,
  };
}
export function monthly(s: State, count = 6) {
  return Array.from({ length: count }, (_, i) => { const key = addMonths(`${s.today.slice(0, 7)}-01`, i - count + 1).slice(0, 7); return { key, cents: s.payments.filter((p) => p.status === "paid" && p.date.startsWith(key)).reduce((a, p) => a + p.amountCents, 0) }; });
}
export const csv = (rows: Record<string, string | number>[]) => {
  if (!rows.length) return "";
  // Neutralise les formules de tableur injectées par une saisie utilisateur.
  const q = (v: string | number) => { const t = String(v); return `"${(/^[=+\-@\t\r]/.test(t) ? `'${t}` : t).replace(/"/g, '""')}"`; };
  const k = Object.keys(rows[0]!); return "\uFEFF" + [k.map(q).join(";"), ...rows.map((r) => k.map((c) => q(r[c] ?? "")).join(";"))].join("\r\n");
};
