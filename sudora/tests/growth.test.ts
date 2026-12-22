import { describe, expect, it } from "vitest";
import { canSee, eraseMember, hasAccess, link, member, subOf, validated } from "../src/club/domain";
import { answer, closeSupport, decide, declareResult, feeTotal, fees, judge, propose, reply, revenue, settle, sign, study } from "../src/club/growth";
import { ADMIN, ME, seed } from "../src/club/seed";
import type { Support } from "../src/club/types";
const S = () => { const s = seed("2026-12-22"); s.me = ME; return s; };
const T = { mode: "succes" as const, flatCents: 0, pct: 10, trigger: "Vente encaissée", capCents: 0, from: "2026-12-01", until: "2027-06-01" };
/** Accompagnement neuf, signé ou non, avec un résultat de 1 000 € déclaré par le club. */
const deal = (s: ReturnType<typeof S>, c = T) => { const x = s.supports.find((y) => y.id === "a-3")!; study(s, x.id, "R"); expect(propose(s, x.id, c)).toBe("ok"); sign(s, x.id, "member"); sign(s, x.id, "club"); return s.supports.find((y) => y.id === "a-3")! as Support; };

describe("commission au succès", () => {
  it("n’existe pas sans contrat, ni avec une seule signature", () => { const s = S(); const x = s.supports.find((y) => y.id === "a-1")!; x.results.push({ id: "r", label: "x", baseCents: 100000, date: "2026-12-22", by: "club", status: "valide" }); expect(feeTotal(x)).toBe(0); sign(s, x.id, "member"); expect(feeTotal(x)).toBe(0); expect(fees(x).get("r")!.why).toContain("non signé"); sign(s, x.id, "club"); expect(feeTotal(x)).toBe(8000); x.contract = null; expect(feeTotal(x)).toBe(0); });
  it("attend la validation de l’autre partie", () => { const s = S(); const x = deal(s); expect(declareResult(s, x.id, "club", "Vente", 100000, "2026-12-20")).toBe(true); const r = x.results[0]!; expect(feeTotal(x)).toBe(0); expect(judge(s, x.id, r.id, "club", true)).toBe(false); expect(judge(s, x.id, r.id, "member", true)).toBe(true); expect(feeTotal(x)).toBe(10000); });
  it("est nulle si contestée ou hors période", () => { const s = S(); const x = deal(s); declareResult(s, x.id, "club", "A", 100000, "2026-12-20"); judge(s, x.id, x.results[0]!.id, "member", false); expect(feeTotal(x)).toBe(0); x.results = [{ id: "z", label: "B", baseCents: 100000, date: "2026-11-01", by: "club", status: "valide" }]; expect(feeTotal(x)).toBe(0); });
  it("respecte le plafond global", () => { const s = S(); const x = deal(s, { ...T, capCents: 15000 }); for (const d of ["2026-12-10", "2026-12-20"]) { declareResult(s, x.id, "club", d, 100000, d); judge(s, x.id, x.results.at(-1)!.id, "member", true); } expect([...fees(x).values()].map((f) => f.cents)).toEqual([10000, 5000]); });
  it("refuse un contrat incomplet et fige un contrat signé", () => { const s = S(); study(s, "a-3", "R"); expect(propose(s, "a-3", { ...T, trigger: "" })).toBe("invalid"); expect(propose(s, "a-3", { ...T, pct: 0 })).toBe("invalid"); deal(s); expect(propose(s, "a-3", { ...T, pct: 50 })).toBe("denied"); });
  it("efface l’accord du membre si la proposition change ; le club ne signe pas en premier", () => { const s = S(); sign(s, "a-1", "club"); const x = s.supports.find((y) => y.id === "a-1")!; expect(x.contract!.clubSignedAt).toBeUndefined(); sign(s, "a-1", "member"); propose(s, "a-1", T); expect(x.contract!.memberSignedAt).toBeUndefined(); expect(x.status).toBe("proposition"); });
  it("n’accepte plus de résultat après la fin", () => { const s = S(); const x = deal(s); closeSupport(s, x.id, "termine", "Fin"); expect(declareResult(s, x.id, "member", "x", 100, "2026-12-20")).toBe(false); });
});
describe("candidatures", () => {
  it("ouvre l’annuaire à la validation seulement", () => { const s = S(); expect(hasAccess(s, "m-8")).toBe(true); expect(validated(s, "m-8")).toBe(false); expect(canSee(s, "m-8", member(s, "m-1")!)).toBe(false); expect(canSee(s, ME, member(s, "m-8")!)).toBe(false); decide(s, "m-8", true); expect(canSee(s, "m-8", member(s, "m-1")!)).toBe(true); });
  it("un refus arrête l’essai sans facture", () => { const s = S(); decide(s, "m-8", false); expect(subOf(s, "m-8")!.status).toBe("canceled"); expect(s.payments.some((p) => p.memberId === "m-8")).toBe(false); });
});
describe("opportunités et partenaires", () => {
  it("réserve les réponses aux membres validés, une seule fois", () => { const s = S(); expect(reply(s, "op-1", "m-8", "Je suis intéressé.")).toBe("denied"); expect(reply(s, "op-5", ME, "Je suis intéressé.")).toBe("denied"); expect(reply(s, "op-6", ME, "Je suis intéressé.")).toBe("denied"); expect(reply(s, "op-1", ME, "Je suis intéressé.")).toBe("ok"); expect(reply(s, "op-1", ME, "Je suis intéressé.")).toBe("denied"); });
  it("retenir une réponse ouvre la messagerie, et seul l’auteur peut le faire", () => { const s = S(); expect(settle(s, "r-1", "m-4", true)).toBe(false); expect(settle(s, "r-1", ADMIN, true)).toBe(false); expect(settle(s, "r-1", ME, true)).toBe(true); expect(link(s, ME, "m-4")!.status).toBe("accepted"); });
  it("un avantage accepté rejoint la fiche du lieu", () => { const s = S(); s.proposals[0]!.kind = "avantage"; answer(s, "pp-1", true); expect(s.venues.find((v) => v.id === "v-quai")!.perks).toContain(s.proposals[0]!.title); });
});
it("sépare la commission due des revenus encaissés", () => { const s = S(); expect(revenue(s).success).toBe(42000); });
it("conserve un contrat signé sans identité après suppression du compte", () => { const s = S(); eraseMember(s, "m-4"); const x = s.supports.find((y) => y.id === "a-2")!; expect(x.memberId).toBe("supprime"); expect(x.need).toBe(""); expect(feeTotal(x)).toBe(42000); eraseMember(s, ME); expect(s.supports.some((y) => y.id === "a-1")).toBe(false); });
