import { describe, expect, it } from "vitest";
import { addDays, addMonths } from "../src/club/format";
import { advance, book, bookingOf, cancelBooking, cancelSub, canSee, csv, eraseMember, hasAccess, kpis, link, member, monthly, refund, send, startTrial, subOf } from "../src/club/domain";
import { known, PAGES, CITY_IDS } from "../src/club/routes";
import { ME, seed } from "../src/club/seed";
import { trialEnd, toStatus } from "../src/server/trial";
const S = (d = "2026-12-22") => { const s = seed(d); s.me = ME; return s; };

describe("dates de facturation", () => {
  it("ajoute un mois calendaire sans déborder", () => { expect(addMonths("2027-01-31", 1)).toBe("2027-02-28"); expect(addMonths("2026-12-22", 1)).toBe("2027-01-22"); expect(addMonths("2027-03-15", -13)).toBe("2026-02-15"); });
  it("donne la même échéance côté Stripe et côté écran", () => { for (const d of ["2027-01-31", "2028-01-30", "2026-12-22"]) expect(trialEnd(new Date(`${d}T10:00:00Z`), 30).toISOString().slice(0, 10)).toBe(addDays(d, 30)); });
  it("garde le jour anniversaire après un mois court", () => { const s = S("2027-01-01"); s.subs = s.subs.filter((x) => x.memberId !== ME); startTrial(s, ME); expect(subOf(s, ME)!.periodEnd).toBe("2027-01-31"); advance(s, ME, "paid"); expect(subOf(s, ME)!.periodEnd).toBe("2027-02-28"); advance(s, ME, "paid"); expect(subOf(s, ME)!.periodEnd).toBe("2027-03-31"); });
});
describe("abonnement", () => {
  it("n’émet aucune facture pendant l’essai, puis 49 €", () => { const s = S(); const n = () => s.payments.filter((p) => p.memberId === ME); expect(n()).toHaveLength(0); advance(s, ME, "paid"); expect(n()[0]!.amountCents).toBe(4900); expect(subOf(s, ME)!.status).toBe("active"); });
  it("une résiliation pendant l’essai ne facture rien et ferme l’accès à l’échéance", () => { const s = S(); cancelSub(s, ME); expect(hasAccess(s, ME)).toBe(true); advance(s, ME, "paid"); expect(s.payments.some((p) => p.memberId === ME)).toBe(false); expect(hasAccess(s, ME)).toBe(false); });
  it("un échec garde l’accès, puis se régularise", () => { const s = S(); advance(s, ME, "failed"); expect(subOf(s, ME)!.status).toBe("past_due"); expect(hasAccess(s, ME)).toBe(true); advance(s, ME, "paid"); expect(subOf(s, ME)!.status).toBe("active"); });
  it("n’offre pas un second mois gratuit", () => { const s = S(); cancelSub(s, ME); advance(s, ME, "paid"); startTrial(s, ME); expect(subOf(s, ME)!.status).toBe("active"); expect(s.payments.filter((p) => p.memberId === ME)).toHaveLength(1); });
  it("applique une remise pendant la durée prévue seulement", () => { const s = S(); s.subs = s.subs.filter((x) => x.memberId !== ME); startTrial(s, ME, "marseille50"); for (let i = 0; i < 4; i++) advance(s, ME, "paid"); expect(s.payments.filter((p) => p.memberId === ME).map((p) => p.amountCents)).toEqual([3920, 3920, 3920, 4900]); });
  it("traduit les statuts Stripe", () => { expect(toStatus("unpaid")).toBe("past_due"); expect(toStatus("incomplete_expired")).toBe("canceled"); expect(toStatus("inconnu")).toBe("incomplete"); });
});
describe("réservations", () => {
  const E = "petit-dejeuner-du-vieux-port";
  it("remplit, met en attente et promeut dans l’ordre", () => { const s = S(); const e = s.events.find((x) => x.id === E)!; e.seats = e.taken; expect(book(s, "event", E, "m-2")).toBe("waitlist"); expect(book(s, "event", E, "m-3")).toBe("waitlist"); cancelBooking(s, bookingOf(s, "event", E, ME)!.id); expect(bookingOf(s, "event", E, "m-2")!.status).toBe("confirmed"); expect(bookingOf(s, "event", E, "m-3")!.status).toBe("waitlist"); expect(e.taken).toBe(e.seats); });
  it("ne réserve pas deux fois, ni sans accès", () => { const s = S(); const e = s.events.find((x) => x.id === E)!; const n = e.taken; book(s, "event", E, ME); expect(e.taken).toBe(n); expect(book(s, "event", E, "m-11")).toBe("denied"); expect(book(s, "event", "breakfast-passe", "m-2")).toBe("denied"); });
});
describe("vie privée", () => {
  it("respecte la visibilité choisie", () => { const s = S(); expect(canSee(s, ME, member(s, "m-12")!)).toBe(false); expect(canSee(s, ME, member(s, "m-10")!)).toBe(false); s.connections.push({ id: "x", from: ME, to: "m-10", status: "accepted", note: "", at: s.today }); expect(canSee(s, ME, member(s, "m-10")!)).toBe(true); });
  it("refuse un message sans connexion acceptée", () => { const s = S(); expect(link(s, ME, "m-13")!.status).toBe("pending"); expect(send(s, ME, "m-13", "bonjour")).toBe(false); expect(send(s, ME, "m-1", "bonjour")).toBe(true); });
  it("efface toutes les traces personnelles d’un compte", () => { const s = S(); advance(s, ME, "paid"); eraseMember(s, ME); expect(s.payments.some((p) => p.memberId === ME)).toBe(true); const { payments: _p, ...rest } = s; expect(JSON.stringify(rest)).not.toContain(ME); });
  it("neutralise les formules dans les exports", () => { expect(csv([{ a: "=1+1", b: 'x"y' }])).toContain(`"'=1+1";"x""y"`); });
});
describe("indicateurs", () => {
  it("calcule le MRR sur les seuls abonnements actifs", () => { const s = S(); const k = kpis(s); expect(k.mrr).toBe(s.subs.filter((x) => x.status === "active").length * 4900); });
  it("retire un remboursement des encaissements", () => { const s = S(); const sum = () => monthly(s).reduce((a, m) => a + m.cents, 0); const a = sum(); refund(s, s.payments.find((p) => p.status === "paid" && p.date >= "2026-08-01")!.id); expect(sum()).toBe(a - 4900); });
  it("reste cohérent quelle que soit la date du jour", () => { for (const d of ["2027-01-31", "2028-02-29", "2027-08-31"]) { const s = S(d); for (const e of [...s.events, ...s.masterclasses]) expect(e.taken).toBeLessThanOrEqual(e.seats); expect(s.payments.every((p) => p.date <= d)).toBe(true); expect(s.subs.filter((x) => ["active", "trialing"].includes(x.status)).every((x) => x.periodEnd > d)).toBe(true); expect(kpis(s).churn).toBeGreaterThan(0); } });
});
it("connaît toutes les routes et refuse les autres", () => { for (const p of [...Object.keys(PAGES), ...CITY_IDS.map((c) => `/villes/${c}`), "/admin/crm/co-1", "/espace-membre/messages/m-1", "/business/op-1", "/media/six-divisions", "/espace-membre/accompagnement/a-1", "/admin/accompagnements/a-2", "/espace-partenaire/fiche"]) expect(known(p)).toBe(true); expect(known("/admin/inconnu")).toBe(false); expect(known("/x")).toBe(false); });
