import "server-only";
import { withUser } from "./db";
import type { CurrentUser } from "./auth";
import { DomainError } from "./errors";

/** People decide, the platform records. There is deliberately no score, ranking or automatic rejection anywhere here. */
export const STAGES = ["new", "interview", "offer", "hired", "rejected"] as const;
export type Job = { id: string; title: string; description: string; contract_type: string; status: string; unit_name: string; org_unit_id: string; candidates: number };
export type Applicant = { id: string; job_id: string; org_unit_id: string; job_title: string; first_name: string; last_name: string; email: string | null; phone: string | null; source: string | null; stage: string; delete_after: string };
export const listJobs = (u: CurrentUser) => withUser(u.id, (tx) => tx<Job[]>`select j.*, o.name unit_name, (select count(*)::int from candidates c where c.job_id = j.id and c.stage not in ('hired','rejected')) candidates from jobs j join org_units o on o.id = j.org_unit_id order by j.status = 'open' desc, j.created_at desc limit 200`);
export const getJob = (u: CurrentUser, id: string) => withUser(u.id, async (tx) => {
  const [job] = await tx<Job[]>`select j.*, o.name unit_name, 0 candidates from jobs j join org_units o on o.id = j.org_unit_id where j.id = ${id}`;
  if (!job) return null;
  return { job, candidates: await tx<Applicant[]>`select c.*, ${job.title} job_title from candidates c where c.job_id = ${id} order by c.created_at limit 500`,
    events: await tx<{ candidate_id: string; stage: string | null; note: string | null; at: Date }[]>`select v.candidate_id, v.stage, v.note, v.at from candidate_events v join candidates c on c.id = v.candidate_id where c.job_id = ${id} order by v.at desc limit 2000` };
});
export const getApplicant = (u: CurrentUser, id: string) => withUser(u.id, async (tx) => (await tx<Applicant[]>`select c.*, j.title job_title from candidates c join jobs j on j.id = c.job_id where c.id = ${id}`)[0] ?? null);
export async function createJob(u: CurrentUser, i: { unitId: string; title: string; description: string | null; contractType: string }) {
  await withUser(u.id, async (tx) => {
    const [j] = await tx<{ id: string }[]>`insert into jobs (org_unit_id, title, description, contract_type, created_by) values (${i.unitId}, ${i.title}, ${i.description ?? ""}, ${i.contractType}, ${u.id}) returning id`;
    await tx`select app.audit('job.open', 'job', ${j!.id}, ${i.unitId}, ${tx.json({ title: i.title })})`;
  });
}
export async function setJobStatus(u: CurrentUser, id: string, open: boolean) {
  await withUser(u.id, async (tx) => {
    const [j] = await tx<{ org_unit_id: string }[]>`update jobs set status = ${open ? "open" : "closed"} where id = ${id} returning org_unit_id`;
    if (!j) throw new DomainError("forbidden");
    await tx`select app.audit(${open ? "job.open" : "job.close"}, 'job', ${id}, ${j.org_unit_id})`;
  });
}
export async function addApplicant(u: CurrentUser, i: { jobId: string; firstName: string; lastName: string; email: string | null; phone: string | null; source: string | null; keepMonths: number }) {
  await withUser(u.id, async (tx) => {
    const [j] = await tx<{ org_unit_id: string }[]>`select org_unit_id from jobs where id = ${i.jobId} and status = 'open'`;
    if (!j) throw new DomainError("not_found");
    const [c] = await tx<{ id: string }[]>`insert into candidates (job_id, org_unit_id, first_name, last_name, email, phone, source, delete_after, created_by) values (${i.jobId}, ${j.org_unit_id}, ${i.firstName}, ${i.lastName}, ${i.email}, ${i.phone}, ${i.source}, (current_date + make_interval(months => ${i.keepMonths}))::date, ${u.id}) returning id`;
    await tx`insert into candidate_events (candidate_id, stage, actor_id) values (${c!.id}, 'new', ${u.id})`;
  });
}
export async function moveApplicant(u: CurrentUser, id: string, stage: string, note: string | null) {
  await withUser(u.id, async (tx) => {
    const [c] = await tx<{ stage: string; org_unit_id: string }[]>`select stage, org_unit_id from candidates where id = ${id} for update`;
    if (!c) throw new DomainError("not_found");
    if (c.stage === stage && !note) throw new DomainError("invalid");
    if (stage === "rejected" && c.stage !== stage && !note) throw new DomainError("reason_required"); // a refusal always carries a human reason
    if (c.stage !== stage) await tx`update candidates set stage = ${stage} where id = ${id}`;
    await tx`insert into candidate_events (candidate_id, stage, note, actor_id) values (${id}, ${c.stage === stage ? null : stage}, ${note}, ${u.id})`;
    if (c.stage !== stage) await tx`select app.audit('candidate.stage', 'candidate', ${id}, ${c.org_unit_id}, ${tx.json({ from: c.stage, to: stage })})`;
  });
}
/** Right to erasure: the file and its notes disappear; the audit log keeps the act, without the name. */
export async function eraseApplicant(u: CurrentUser, id: string) {
  await withUser(u.id, async (tx) => {
    const [c] = await tx<{ org_unit_id: string }[]>`delete from candidates where id = ${id} returning org_unit_id`;
    if (!c) throw new DomainError("forbidden");
    await tx`select app.audit('candidate.erase', 'candidate', ${id}, ${c.org_unit_id})`;
  });
}
