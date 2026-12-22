import "server-only";
import { elevated, withUser, type Tx } from "./db";
import type { CurrentUser } from "./auth";
import { approversOf, notify, userOf } from "./notify";
import { DomainError } from "./errors";

export type WorkflowKey = "hired" | "departure" | "contract_expiry";
export type Step = { id: string; type: "task" | "notify"; to: "hr" | "manager" | "employee"; dueDays?: number; enabled: boolean };

/**
 * Runs an automation. `tx` must be privileged (elevated/system). `dedupeKey` makes it idempotent: the same event
 * never runs twice. Every step is written to the run log, whether executed or skipped, with the reason.
 */
export async function runWorkflow(tx: Tx, key: WorkflowKey, employeeId: string, opts: { dedupeKey: string; baseDate: string; actorId: string | null }) {
  const [def] = await tx<{ enabled: boolean; steps: Step[] }[]>`select enabled, steps from workflow_definitions where key = ${key}`;
  const [e] = await tx<{ first_name: string; last_name: string; user_id: string | null; manager_id: string | null }[]>`select first_name, last_name, user_id, manager_id from employees where id = ${employeeId}`;
  if (!def?.enabled || !e) return null;
  const [run] = await tx<{ id: string }[]>`insert into workflow_runs (workflow_key, employee_id, dedupe_key, actor_id) values (${key}, ${employeeId}, ${opts.dedupeKey}, ${opts.actorId}) on conflict (dedupe_key) do nothing returning id`;
  if (!run) return null;
  const managerUser = e.manager_id ? await userOf(tx, e.manager_id) : null;
  const name = `${e.first_name} ${e.last_name}`;
  const log: { step: string; result: string }[] = [];
  for (const s of def.steps) {
    if (!s.enabled) { log.push({ step: s.id, result: "disabled" }); continue; }
    const target = s.to === "employee" ? e.user_id : s.to === "manager" ? managerUser : null;
    if (s.type === "notify") {
      if (!target) { log.push({ step: s.id, result: "no_recipient" }); continue; }
      await notify(tx, target, `${key}_${s.id}`, { name, date: opts.baseDate }, s.to === "employee" ? "/" : null);
    } else {
      // a task without a line manager or account falls back to HR rather than being lost
      const assignee = target || s.to === "hr" ? s.to : "hr";
      await tx`insert into tasks (run_id, step_id, employee_id, assignee, assignee_user_id, due_on) values (${run.id}, ${s.id}, ${employeeId}, ${assignee}, ${target}, ${opts.baseDate}::date + ${s.dueDays ?? 0}::int)`;
      if (target) await notify(tx, target, "task_assigned", { name }, "/tasks");
      else for (const hr of await approversOf(tx, employeeId, "employees.manage")) if (hr !== opts.actorId) await notify(tx, hr, "task_assigned", { name }, "/tasks");
    }
    log.push({ step: s.id, result: target || s.to === "hr" ? "done" : "reassigned_to_hr" });
  }
  await tx`update workflow_runs set log = ${tx.json(log)} where id = ${run.id}`;
  return run.id;
}

export const listTasks = (u: CurrentUser, status: "open" | "done") => withUser(u.id, (tx) => tx<{ id: string; step_id: string; due_on: string; status: string; name: string; employee_id: string; assignee: string; mine: boolean }[]>`
  select t.id, t.step_id, t.due_on, t.status, coalesce(e.first_name || ' ' || e.last_name, '') name, t.employee_id, t.assignee, t.employee_id = app.eid() mine
  from tasks t left join employees e on e.id = t.employee_id where t.status = ${status} order by t.due_on, t.created_at limit 200`);
export async function completeTask(u: CurrentUser, id: string, done: boolean) {
  await withUser(u.id, async (tx) => {
    const r = await tx`update tasks set status = ${done ? "done" : "open"}, done_by = ${done ? u.id : null}, done_at = ${done ? new Date() : null} where id = ${id} and status = ${done ? "open" : "done"}`;
    if (r.count !== 1) throw new DomainError("not_found");
    await tx`select app.audit(${done ? "task.done" : "task.reopen"}, 'task', ${id})`;
  });
}
export const workflowAdmin = (u: CurrentUser) => withUser(u.id, async (tx) => ({
  definitions: await tx<{ key: WorkflowKey; enabled: boolean; steps: Step[] }[]>`select key, enabled, steps from workflow_definitions order by key`,
  runs: await tx<{ id: string; workflow_key: WorkflowKey; name: string | null; log: { step: string; result: string }[]; created_at: Date; cancelled_at: Date | null }[]>`
    select r.id, r.workflow_key, e.first_name || ' ' || e.last_name "name", r.log, r.created_at, r.cancelled_at from workflow_runs r left join employees e on e.id = r.employee_id order by r.created_at desc limit 50`,
}));
export async function saveWorkflow(u: CurrentUser, key: WorkflowKey, enabled: boolean, enabledSteps: Set<string>, due: Record<string, number>) {
  await withUser(u.id, async (tx) => {
    const [d] = await tx<{ steps: Step[] }[]>`select steps from workflow_definitions where key = ${key}`;
    if (!d) throw new DomainError("not_found");
    const steps = d.steps.map((s) => ({ ...s, enabled: enabledSteps.has(s.id), ...(s.type === "task" ? { dueDays: Math.min(365, Math.max(0, due[s.id] ?? s.dueDays ?? 0)) } : {}) }));
    const r = await tx`update workflow_definitions set enabled = ${enabled}, steps = ${tx.json(steps)}, updated_at = now() where key = ${key}`;
    if (r.count !== 1) throw new DomainError("forbidden");
    await tx`select app.audit('workflow.update', 'workflow', ${key}, null, ${tx.json({ enabled, steps })})`;
  });
}
/** Undo what can be undone: open tasks are cancelled. Notifications already sent cannot be recalled. */
export async function cancelRun(u: CurrentUser, runId: string) {
  await withUser(u.id, async (tx) => {
    const [run] = await tx<{ id: string; org_unit_id: string }[]>`select id, org_unit_id from workflow_runs where id = ${runId} and cancelled_at is null`;
    if (!run) throw new DomainError("not_found");
    await tx`select app.audit('workflow.cancel', 'workflow_run', ${runId}, ${run.org_unit_id})`;
    await elevated(tx, async (s) => {
      await s`update tasks set status = 'cancelled' where run_id = ${runId} and status = 'open'`;
      await s`update workflow_runs set cancelled_at = now() where id = ${runId}`;
    });
  });
}
