import "server-only";
import { withUser, type Tx } from "./db";
import type { CurrentUser } from "./auth";
import { DomainError } from "./errors";
import { approversOf, notify } from "./notify";
import { parseQuiz } from "@/lib/quiz";

export type Course = { id: string; title: string; body: string; is_required: boolean; validity_months: number | null; questions: { q: string; options: string[] }[]; is_active: boolean; unit_name: string; completed_on: string | null; expires_on: string | null; up_to_date: boolean };
const cols = (tx: Tx) => tx`select c.id, c.title, c.body, c.is_required, c.validity_months, c.questions, c.is_active, o.name unit_name, p.completed_on, p.expires_on, coalesce(p.completed_on is not null and (p.expires_on is null or p.expires_on >= current_date), false) up_to_date
  from courses c join org_units o on o.id = c.org_unit_id left join lateral (select completed_on, expires_on from course_completions p where p.course_id = c.id and p.employee_id = app.eid() order by completed_on desc limit 1) p on true`;
export type Certification = { id: string; employee_id: string; name: string; title: string; number: string | null; issued_on: string | null; expires_on: string | null };
export const myAcademy = (u: CurrentUser) => withUser(u.id, async (tx) => ({
  courses: await tx<Course[]>`${cols(tx)} where c.is_active and c.org_unit_id = any((select app.my_ancestors())::uuid[]) order by c.is_required desc, c.title limit 200`,
  certifications: await tx<Certification[]>`select id, employee_id, '' "name", title, number, issued_on, expires_on from certifications where employee_id = app.eid() and revoked_at is null order by expires_on nulls last`,
}));
export const getCourse = (u: CurrentUser, id: string) => withUser(u.id, async (tx) => (await tx<Course[]>`${cols(tx)} where c.id = ${id} and c.is_active and c.org_unit_id = any((select app.my_ancestors())::uuid[])`)[0] ?? null);
/** Graded in SQL: the answer key never reaches the application role, let alone the browser. */
export const submitCourse = (u: CurrentUser, id: string, answers: number[]) => withUser(u.id, async (tx) => (await tx<{ s: number }[]>`select app.submit_course(${id}, ${answers}::int[]) s`)[0]!.s);

export async function createCourse(u: CurrentUser, i: { unitId: string; title: string; body: string; required: boolean; validityMonths: number | null; quiz: string | null }) {
  const quiz = parseQuiz(i.quiz ?? ""); if (!quiz) throw new DomainError("quiz_format");
  await withUser(u.id, async (tx) => {
    // no RETURNING *: answer_key is not readable by this role
    await tx`insert into courses (org_unit_id, title, body, is_required, validity_months, questions, answer_key, created_by) values (${i.unitId}, ${i.title}, ${i.body}, ${i.required}, ${i.validityMonths}, ${tx.json(quiz.questions)}, ${quiz.key}::int[], ${u.id})`;
    await tx`select app.audit('course.create', 'org_unit', ${i.unitId}, ${i.unitId}, ${tx.json({ title: i.title })})`;
  });
}
export async function closeCourse(u: CurrentUser, id: string) {
  await withUser(u.id, async (tx) => {
    const [c] = await tx<{ org_unit_id: string; title: string }[]>`update courses set is_active = false where id = ${id} and is_active returning org_unit_id, title`;
    if (!c) throw new DomainError("forbidden");
    await tx`select app.audit('course.close', 'course', ${id}, ${c.org_unit_id}, ${tx.json({ title: c.title })})`;
  });
}
export const trainingBoard = (u: CurrentUser) => withUser(u.id, async (tx) => ({
  courses: await tx<{ id: string; title: string; unit_name: string; is_required: boolean; up_to_date: number; audience: number; mine: boolean }[]>`
    select c.id, c.title, o.name unit_name, c.is_required, app.has_perm('training.manage', c.org_unit_id) mine, count(e.id)::int audience, count(e.id) filter (where exists (select 1 from course_completions p where p.course_id = c.id and p.employee_id = e.id and (p.expires_on is null or p.expires_on >= current_date)))::int up_to_date
    from courses c join org_units o on o.id = c.org_unit_id left join (employees e join org_units eo on eo.id = e.org_unit_id) on eo.path <@ o.path and e.status = 'active' and e.org_unit_id = any((select app.perm_units('training.read'))::uuid[])
    where c.is_active group by c.id, o.name, c.title, c.is_required, c.org_unit_id order by c.title limit 100`,
  late: await tx<{ course_id: string; title: string; employee_id: string; name: string; unit_name: string }[]>`
    select c.id course_id, c.title, e.id employee_id, e.first_name || ' ' || e.last_name "name", eo.name unit_name from courses c join org_units o on o.id = c.org_unit_id join org_units eo on eo.path <@ o.path join employees e on e.org_unit_id = eo.id and e.status = 'active'
    where c.is_active and c.is_required and e.org_unit_id = any((select app.perm_units('training.read'))::uuid[]) and not exists (select 1 from course_completions p where p.course_id = c.id and p.employee_id = e.id and (p.expires_on is null or p.expires_on >= current_date)) order by e.last_name, c.title limit 200`,
  certifications: await tx<(Certification & { mine: boolean })[]>`select c.id, c.employee_id, e.first_name || ' ' || e.last_name "name", c.title, c.number, c.issued_on, c.expires_on, app.has_perm('training.manage', c.org_unit_id) and c.employee_id is distinct from app.eid() mine
    from certifications c join employees e on e.id = c.employee_id where c.revoked_at is null and e.status = 'active' and c.org_unit_id = any((select app.perm_units('training.read'))::uuid[]) order by c.expires_on nulls last limit 200`,
}));
async function employeeByNumber(tx: Tx, number: string) {
  const [e] = await tx<{ id: string }[]>`select id from employees where employee_number = ${number} and status = 'active'`;
  if (!e) throw new DomainError("employee_unknown");
  return e.id;
}
/** A session held in person, attested by HR. */
export async function attestCourse(u: CurrentUser, courseId: string, number: string, on: string) {
  await withUser(u.id, async (tx) => {
    const e = await employeeByNumber(tx, number); if (e === u.employeeId) throw new DomainError("own_request");
    const r = await tx`insert into course_completions (course_id, employee_id, org_unit_id, completed_on, expires_on, source, actor_id) select c.id, ${e}, c.org_unit_id, ${on}, (${on}::date + make_interval(months => c.validity_months))::date, 'attested', ${u.id} from courses c where c.id = ${courseId}`;
    if (r.count !== 1) throw new DomainError("not_found");
    await tx`select app.audit('course.attest', 'employee', ${e}, (select org_unit_id from employees where id = ${e}), ${tx.json({ course: courseId, on })})`;
  });
}
export async function addCertification(u: CurrentUser, i: { number: string; title: string; reference: string | null; issuedOn: string | null; expiresOn: string | null }) {
  await withUser(u.id, async (tx) => {
    const e = await employeeByNumber(tx, i.number); if (e === u.employeeId) throw new DomainError("own_request");
    await tx`insert into certifications (employee_id, org_unit_id, title, number, issued_on, expires_on, created_by) select ${e}, org_unit_id, ${i.title}, ${i.reference}, ${i.issuedOn}, ${i.expiresOn}, ${u.id} from employees where id = ${e}`;
    await tx`select app.audit('certification.add', 'employee', ${e}, (select org_unit_id from employees where id = ${e}), ${tx.json({ title: i.title })})`;
  });
}
export async function revokeCertification(u: CurrentUser, id: string) {
  await withUser(u.id, async (tx) => {
    const [c] = await tx<{ employee_id: string; org_unit_id: string; title: string }[]>`update certifications set revoked_at = now() where id = ${id} and revoked_at is null returning employee_id, org_unit_id, title`;
    if (!c) throw new DomainError("forbidden");
    await tx`select app.audit('certification.remove', 'employee', ${c.employee_id}, ${c.org_unit_id}, ${tx.json({ title: c.title })})`;
  });
}
/** Daily, `tx` privileged: one alert per certification, 60 days before it expires. */
export async function alertCertifications(tx: Tx): Promise<number> {
  const rows = await tx<{ employee_id: string; user_id: string | null; name: string; title: string; expires_on: string }[]>`update certifications c set alerted_on = current_date from employees e where e.id = c.employee_id and e.status = 'active' and c.revoked_at is null and c.alerted_on is null and c.expires_on <= current_date + 60 returning c.employee_id, e.user_id, e.first_name || ' ' || e.last_name "name", c.title, c.expires_on`;
  for (const c of rows) {
    await notify(tx, c.user_id, "certification_expiring", { title: c.title, date: c.expires_on }, "/academy");
    for (const a of await approversOf(tx, c.employee_id, "training.read")) await notify(tx, a, "certification_expiring_team", { name: c.name, title: c.title, date: c.expires_on }, "/manage/academy");
  }
  return rows.length;
}
