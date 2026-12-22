import "server-only";
import { randomInt } from "node:crypto";
import type { z } from "zod";
import type { applicationSchema, contactSchema } from "@/lib/validation";
import { db } from "./db";

export type Offer = { id: string; program: "START" | "GROW" | "SCALE"; name: string; price_cents: number; billing: "free" | "monthly"; variable_rate_bp: number; summary: string; is_hypothesis: boolean };
/** null = base indisponible : la page affiche alors l'offre sans tarif plutôt qu'un prix périmé. */
export async function getOffers(): Promise<Offer[] | null> {
  try { return await db()<Offer[]>`select id, program, name, price_cents, billing, variable_rate_bp, summary, is_hypothesis from offers order by position`; }
  catch (e) { console.error("offres indisponibles", e); return null; }
}
export type PublicResult = { id: string; project_name: string; sector: string; indicator: string; unit: string; baseline: string; value: string; period: string; verified_at: Date };
export async function getPublishedResults(): Promise<PublicResult[] | null> {
  try {
    return await db()<PublicResult[]>`select r.id, d.project_name, d.sector, r.indicator, r.unit, r.baseline, r.value, r.period, r.verified_at
      from results r join dossiers d on d.id = r.dossier_id where r.published order by r.verified_at desc`;
  } catch (e) { console.error("résultats indisponibles", e); return null; }
}

const ALPHABET = "23456789ABCDEFGHJKMNPQRSTVWXYZ";
export async function createDossier(d: z.infer<typeof applicationSchema>) {
  const ref = `KV-${Array.from({ length: 8 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("")}`;
  await db()`insert into dossiers ${db()({
    ref, first_name: d.firstName, last_name: d.lastName, email: d.email, phone: d.phone || null, location: d.location || null,
    project_name: d.projectName, pitch: d.pitch, sector: d.sector, maturity: d.maturity, goals: d.goals, difficulties: d.difficulties,
    support: d.support, program_interest: d.programInterest, consent_at: new Date(),
  })}`;
  return ref;
}
export async function createMessage(m: z.infer<typeof contactSchema>) {
  await db()`insert into messages (name, email, subject, body, consent_at) values (${m.name}, ${m.email}, ${m.subject}, ${m.body}, now())`;
}
