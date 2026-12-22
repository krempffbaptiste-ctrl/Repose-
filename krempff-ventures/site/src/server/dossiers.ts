import "server-only";
import { method } from "@/content/method";
import type { Stage, Status } from "@/lib/labels";
import { db } from "./db";

export type Dossier = {
  id: string; ref: string; user_id: string | null; first_name: string; last_name: string; email: string; phone: string | null; location: string | null;
  project_name: string; pitch: string; sector: string; maturity: string; goals: string; difficulties: string; support: string[]; program_interest: string;
  status: Status; stage: Stage; offer_id: string | null; is_pilot: boolean; accompanied_since: Date | null; admin_notes: string; created_at: Date; updated_at: Date;
};
export type Appointment = { id: string; dossier_id: string; topic: string; mode: "visio" | "telephone" | "presentiel"; starts_at: Date | null; message: string; status: "demande" | "confirme" | "realise" | "annule"; requested_by: "admin" | "entrepreneur" };
export type Mission = { id: string; dossier_id: string; stage: Stage; title: string; status: "a_faire" | "en_cours" | "livree"; due_date: Date | null; delivered_at: Date | null };
export type Result = { id: string; dossier_id: string; indicator: string; unit: string; baseline: string; value: string; period: string; evidence: string; verified_at: Date | null; client_consent_at: Date | null; published: boolean };

export async function related(dossierId: string) {
  const sql = db();
  const [appointments, missions, results] = await Promise.all([
    sql<Appointment[]>`select * from appointments where dossier_id = ${dossierId} order by starts_at desc nulls first, created_at desc`,
    sql<Mission[]>`select * from missions where dossier_id = ${dossierId} order by created_at, title`,
    sql<Result[]>`select * from results where dossier_id = ${dossierId} order by created_at desc`,
  ]);
  return { appointments, missions, results };
}

// --- Espace entrepreneur : chaque requête est filtrée par le propriétaire, et les notes internes ne sont jamais lues.
export type OwnDossier = Pick<Dossier, "id" | "ref" | "project_name" | "status" | "stage" | "created_at">;
export const ownDossiers = (userId: string) =>
  db()<OwnDossier[]>`select id, ref, project_name, status, stage, created_at from dossiers where user_id = ${userId} order by created_at desc`;

export async function requestAppointment(userId: string, dossierId: string, a: { topic: string; mode: string; message: string }) {
  const r = await db()`insert into appointments (dossier_id, topic, mode, message, status, requested_by)
    select id, ${a.topic}, ${a.mode}, ${a.message}, 'demande', 'entrepreneur' from dossiers where id = ${dossierId} and user_id = ${userId} returning id`;
  if (r.length) await touch(dossierId);
  return r.length === 1;
}
export async function cancelOwnAppointment(userId: string, id: string) {
  const r = await db()`update appointments a set status = 'annule' from dossiers d
    where a.id = ${id} and d.id = a.dossier_id and d.user_id = ${userId} and a.status in ('demande','confirme') returning a.id`;
  return r.length === 1;
}
/** Retirer son accord dépublie immédiatement le résultat. */
export async function setPublicationConsent(userId: string, resultId: string, consent: boolean) {
  const r = await db()`update results r set client_consent_at = ${consent ? new Date() : null}, published = r.published and ${consent}
    from dossiers d where r.id = ${resultId} and d.id = r.dossier_id and d.user_id = ${userId} and r.verified_at is not null returning r.id`;
  return r.length === 1;
}

// --- Administration
export const touch = (id: string) => db()`update dossiers set updated_at = now(), last_contact_at = now() where id = ${id}`;

export async function dashboard() {
  const sql = db();
  const [counts, stages, [acc], upcoming, requests, late, [msg]] = await Promise.all([
    sql<{ status: Status; n: number }[]>`select status, count(*)::int n from dossiers group by status`,
    sql<{ stage: Stage; n: number }[]>`select stage, count(*)::int n from dossiers where status = 'accompagne' group by stage`,
    sql<{ n: number; pilots: number }[]>`select count(*)::int n, (count(*) filter (where is_pilot))::int pilots from dossiers where accompanied_since is not null`,
    sql<(Appointment & { project_name: string })[]>`select a.*, d.project_name from appointments a join dossiers d on d.id = a.dossier_id where a.status = 'confirme' and a.starts_at > now() - interval '2 hours' order by a.starts_at limit 8`,
    sql<(Appointment & { project_name: string })[]>`select a.*, d.project_name from appointments a join dossiers d on d.id = a.dossier_id where a.status = 'demande' order by a.created_at limit 8`,
    sql<(Mission & { project_name: string })[]>`select m.*, d.project_name from missions m join dossiers d on d.id = m.dossier_id where m.status <> 'livree' and m.due_date < current_date and d.status in ('diagnostic','accompagne') order by m.due_date limit 8`,
    sql<{ n: number }[]>`select count(*)::int n from messages where handled_at is null`,
  ]);
  return { counts, stages, accompanied: acc!.n, pilots: acc!.pilots, upcoming, requests, late, unread: msg!.n };
}
export type DossierFilter = { q?: string; status?: string; stage?: string };
export function listDossiers(f: DossierFilter) {
  const sql = db();
  const q = f.q ? `%${f.q.replace(/[\\%_]/g, "\\$&")}%` : null;
  return sql<Dossier[]>`select * from dossiers where true
    ${q ? sql`and (project_name ilike ${q} or first_name || ' ' || last_name ilike ${q} or email ilike ${q} or ref ilike ${q})` : sql``}
    ${f.status ? sql`and status = ${f.status}` : sql``} ${f.stage ? sql`and stage = ${f.stage}` : sql``}
    order by created_at desc limit 500`;
}
export async function getDossier(id: string) {
  const [d] = await db()<Dossier[]>`select * from dossiers where id = ${id}`;
  return d ?? null;
}
export async function updateDossier(id: string, v: { status: string; stage: string; offerId: string | null; isPilot: boolean; notes: string }) {
  // La date de début d'accompagnement est posée une fois : c'est elle qui compte pour les jalons 3, 10, 50, 100.
  await db()`update dossiers set status = ${v.status}, stage = ${v.stage}, offer_id = ${v.offerId}, is_pilot = ${v.isPilot}, admin_notes = ${v.notes},
    accompanied_since = coalesce(accompanied_since, case when ${v.status} = 'accompagne' then current_date end), updated_at = now() where id = ${id}`;
}
export async function addStageMissions(dossierId: string, stage: Stage) {
  const titles = method.find((m) => m.id === stage)!.deliverables.map((d) => d.title);
  await db()`insert into missions (dossier_id, stage, title) select ${dossierId}, ${stage}, t from unnest(${titles}::text[]) t on conflict do nothing`;
}
