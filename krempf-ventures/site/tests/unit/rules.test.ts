import { describe, expect, it } from "vitest";
import { method } from "@/content/method";
import { csvCell } from "@/lib/labels";
import { applicationSchema, SERVICE_NAMES } from "@/lib/validation";
import { quarterlyInvoices, variableFee } from "@/lib/variable-fee";

const terms = { attributionBp: 6000, rateBp: 1000, capCents: 1_500_000 };
describe("part variable", () => {
  it("applique part attribuable puis taux", () => expect(variableFee({ baselineCents: 10_000_000, measuredCents: 14_000_000, ...terms })).toMatchObject({ upliftCents: 4_000_000, feeCents: 240_000, capped: false, clientKeepsCents: 3_760_000 }));
  it("vaut zéro sans gain ou en cas de baisse", () => { for (const m of [10_000_000, 8_000_000]) expect(variableFee({ baselineCents: 10_000_000, measuredCents: m, ...terms }).feeCents).toBe(0); });
  it("ne dépasse jamais le plafond", () => expect(variableFee({ baselineCents: 0, measuredCents: 100_000_000, ...terms })).toMatchObject({ feeCents: 1_500_000, capped: true }));
  it("émet un avoir quand le cumul recule", () => {
    const q = [[25, 35], [50, 70], [75, 80], [100, 95]].map(([b, m]) => ({ baselineCents: b! * 100_000, measuredCents: m! * 100_000 }));
    const inv = quarterlyInvoices(q, terms);
    expect(inv).toEqual([60_000, 60_000, -90_000, -30_000]);
    expect(inv.reduce((a, b) => a + b)).toBe(0);
  });
  it("refuse les paramètres absurdes", () => expect(() => variableFee({ baselineCents: 0, measuredCents: NaN, ...terms })).toThrow());
});
const valid = { firstName: "Test", lastName: "Fictif", email: " Test@Example.org ", projectName: "Projet fictif", pitch: "x".repeat(40), sector: "Autre", maturity: "idee", goals: "y".repeat(20), difficulties: "z".repeat(20), programInterest: "START", consent: "on" };
describe("candidature", () => {
  it("accepte un dossier valide et normalise l'e-mail", () => expect(applicationSchema.parse(valid).email).toBe("test@example.org"));
  it("exige le consentement", () => expect(applicationSchema.safeParse({ ...valid, consent: undefined }).success).toBe(false));
  it("rejette un service inconnu", () => expect(applicationSchema.safeParse({ ...valid, support: ["Inventé"] }).success).toBe(false));
  it("propose les douze services", () => expect(new Set(SERVICE_NAMES).size).toBe(12));
});
it("chaque étape a livrables, indicateurs, outils et calendrier", () => { for (const m of method) for (const k of ["deliverables", "indicators", "tools", "calendar"] as const) expect(m[k].length).toBeGreaterThanOrEqual(3); });
it("neutralise les formules dans le CSV", () => expect(csvCell('=1+"1"')).toBe(`"'=1+""1"""`));
