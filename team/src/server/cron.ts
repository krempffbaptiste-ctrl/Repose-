import "server-only";
import { asSystem, sql } from "./db";
import { processDepartures, processExpiringContracts } from "./employees";
import { deliverEmails } from "./email";
import { notify } from "./notify";
import { accrueLeave } from "./leave";
import { alertCertifications } from "./academy";

/** Idempotent maintenance: safe to run every few minutes and to retry. */
export async function tick() {
  // one runner at a time, even if two schedulers overlap
  return asSystem(async (tx) => {
    const [l] = await tx<{ ok: boolean }[]>`select pg_try_advisory_xact_lock(782233) ok`;
    if (!l!.ok) return { skipped: true };
    const departures = await processDepartures(tx);
    const contracts = await processExpiringContracts(tx);
    const stale = await tx<{ user_id: string | null; work_date: string }[]>`update work_sessions s set status = 'incomplete' from employees e where e.id = s.employee_id and s.status = 'open' and s.started_at < now() - interval '16 hours' returning e.user_id, s.work_date`;
    for (const s of stale) await notify(tx, s.user_id, "clock_out_missing", { date: s.work_date }, "/clock");
    await tx`delete from role_assignments where expires_at < now()`;
    await tx`delete from sessions where expires_at < now() - interval '30 days' or revoked_at < now() - interval '30 days'`;
    await tx`delete from one_time_tokens where expires_at < now() - interval '30 days'`;
    await tx`delete from rate_limits where window_start < now() - interval '1 day'`;
    await tx`delete from auth_events where at < now() - interval '12 months'`;
    await tx`delete from notifications where created_at < now() - interval '12 months'`;
    const erasedCandidates = (await tx`delete from candidates where delete_after < current_date`).count;
    const daily = (await tx`insert into job_runs (key, ran_on) values ('daily', current_date) on conflict (key) do update set ran_on = excluded.ran_on where job_runs.ran_on < excluded.ran_on`).count === 1;
    const accruals = daily ? await accrueLeave(tx) : 0;
    const certifications = daily ? await alertCertifications(tx) : 0;
    return { departures, contracts, staleSessions: stale.length, erasedCandidates, accruals, certifications };
  }).then(async (r) => ({ ...r, email: await deliverEmails() }));
}
export const dbReady = async () => Boolean((await sql`select 1 from schema_migrations limit 1`).length);
