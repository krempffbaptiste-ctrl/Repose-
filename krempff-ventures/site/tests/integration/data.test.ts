import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createInvitation, hashPassword, redeemInvitation, verifyPassword } from "@/server/auth";
import { db } from "@/server/db";
import { addStageMissions, cancelOwnAppointment, listDossiers, ownDossiers, related, requestAppointment, setPublicationConsent, updateDossier } from "@/server/dossiers";
import { rateLimit } from "@/server/guard";
import { createDossier, getOffers, getPublishedResults } from "@/server/public";

// Nécessite DATABASE_URL vers une base migrée. Données entièrement fictives.
const tag = `it${Date.now()}`;
let alice: string, bob: string, dossier: string;
const user = async (n: string) => (await db()<{ id: string }[]>`insert into users (email, name, role) values (${`${n}-${tag}@example.org`}, ${n}, 'entrepreneur') returning id`)[0]!.id;
beforeAll(async () => {
  alice = await user("alice"); bob = await user("bob");
  const ref = await createDossier({ firstName: "Alice", lastName: "Fictive", email: `alice-${tag}@example.org`, phone: "", location: "", projectName: `Projet 100%_${tag}`, pitch: "p".repeat(40), sector: "Autre", maturity: "idee", goals: "g".repeat(20), difficulties: "d".repeat(20), support: ["Branding"], programInterest: "START", consent: "on" });
  dossier = (await db()<{ id: string }[]>`update dossiers set user_id = ${alice} where ref = ${ref} returning id`)[0]!.id;
});
afterAll(async () => { await db()`delete from dossiers where id = ${dossier}`; await db()`delete from users where id in ${db()([alice, bob])}`; await db().end(); });

describe("cloisonnement entre entrepreneurs", () => {
  it("un autre compte ne voit ni ne modifie le dossier", async () => {
    expect(await ownDossiers(alice)).toHaveLength(1);
    expect(await ownDossiers(bob)).toHaveLength(0);
    expect(await requestAppointment(bob, dossier, { topic: "Intrusion", mode: "visio", message: "" })).toBe(false);
    expect(await requestAppointment(alice, dossier, { topic: "Point", mode: "visio", message: "" })).toBe(true);
    const a = (await related(dossier)).appointments[0]!;
    expect(await cancelOwnAppointment(bob, a.id)).toBe(false);
    expect(await cancelOwnAppointment(alice, a.id)).toBe(true);
  });
  it("les notes internes ne sortent pas dans l'espace entrepreneur", async () => expect(Object.keys((await ownDossiers(alice))[0]!)).not.toContain("admin_notes"));
});
describe("publication d'un résultat", () => {
  it("exige vérification et accord, et le retrait de l'accord dépublie", async () => {
    const sql = db();
    const [r] = await sql<{ id: string }[]>`insert into results (dossier_id, indicator, unit, baseline, value, period, evidence) values (${dossier}, 'Ventes', 'u', 1, 2, 'T1', 'pièce fictive') returning id`;
    await expect(sql`update results set published = true where id = ${r!.id}`).rejects.toThrow(/results_publication/);
    expect(await setPublicationConsent(alice, r!.id, true)).toBe(false); // pas encore vérifié
    await sql`update results set verified_at = now() where id = ${r!.id}`;
    expect(await setPublicationConsent(bob, r!.id, true)).toBe(false);
    expect(await setPublicationConsent(alice, r!.id, true)).toBe(true);
    await sql`update results set published = true where id = ${r!.id}`;
    expect((await getPublishedResults())!.some((x) => x.id === r!.id)).toBe(true);
    await setPublicationConsent(alice, r!.id, false);
    expect((await getPublishedResults())!.some((x) => x.id === r!.id)).toBe(false);
  });
});
describe("comptes", () => {
  it("un lien d'activation ne sert qu'une fois", async () => {
    const t = await createInvitation(alice);
    expect(await redeemInvitation(t, "phrase de passe fictive")).toBe(alice);
    expect(await redeemInvitation(t, "autre phrase fictive")).toBeNull();
  });
  it("un nouveau lien annule le précédent", async () => { const old = await createInvitation(alice); await createInvitation(alice); expect(await redeemInvitation(old, "phrase de passe fictive")).toBeNull(); });
  it("vérifie les mots de passe", async () => { const h = await hashPassword("bon mot de passe"); expect(await verifyPassword("bon mot de passe", h)).toBe(true); expect(await verifyPassword("mauvais", h)).toBe(false); expect(await verifyPassword("x", null)).toBe(false); });
});
it("limite la fréquence", async () => { const k = `t:${tag}`; expect([await rateLimit(k, 2, 60), await rateLimit(k, 2, 60), await rateLimit(k, 2, 60)]).toEqual([true, true, false]); });
it("crée les livrables d'étape sans doublon", async () => { await addStageMissions(dossier, "discover"); await addStageMissions(dossier, "discover"); expect((await related(dossier)).missions).toHaveLength(3); });
it("fige la date de début d'accompagnement", async () => {
  const v = { stage: "build", offerId: null, isPilot: true, notes: "note" };
  await updateDossier(dossier, { ...v, status: "accompagne" }); await updateDossier(dossier, { ...v, status: "termine" });
  const [d] = await listDossiers({ q: `100%_${tag}` }); expect(d!.accompanied_since).not.toBeNull();
  expect(await listDossiers({ q: `100__${tag}` })).toHaveLength(0);
});
it("fournit les quatre offres, signalées comme hypothèses", async () => { const o = await getOffers(); expect(o).toHaveLength(4); expect(o![0]!.price_cents).toBe(0); });
