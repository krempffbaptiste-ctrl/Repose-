import "server-only";
import { elevated, withUser } from "./db";
import type { CurrentUser } from "./auth";
import { hireTx } from "./employees";
import { DomainError } from "./errors";
import { integrations } from "./env";
import { norm } from "@/lib/csv";
import { readImport, type ImportIssue, type ImportRow } from "@/lib/import";
import { today } from "@/lib/time";

export type ImportReport = { total: number; valid: number; issues: ImportIssue[]; imported: number | null };
/**
 * All or nothing: with a single faulty line nothing is written, so a corrected file can simply be sent again.
 * `commit: false` only checks. RLS still applies to every row: HR cannot import into a unit they do not manage.
 */
export async function importEmployees(u: CurrentUser, text: string, o: { commit: boolean; accounts: boolean }): Promise<ImportReport> {
  if (!u.perms.has("employees.manage") || !u.perms.has("contracts.manage")) throw new DomainError("forbidden");
  if (o.accounts && !integrations.email) throw new DomainError("email_not_connected"); // links would be created and lost
  const { rows, issues, total } = readImport(text);
  return withUser(u.id, async (tx) => {
    const bad = (r: ImportRow, code: string, value?: string) => issues.push({ line: r.line, code, value });
    const units = await tx<{ id: string; name: string; full: string; hr: boolean; contracts: boolean }[]>`select o.id, o.name, (select string_agg(a.name, ' > ' order by nlevel(a.path)) from org_units a where a.path @> o.path) "full",
      app.has_perm('leave.hr', o.id) hr, app.has_perm('contracts.manage', o.id) contracts from org_units o where o.is_active and o.id = any((select app.perm_units('employees.manage'))::uuid[])`;
    const byName = new Map<string, typeof units[number][]>(); for (const x of units) byName.set(norm(x.name), [...(byName.get(norm(x.name)) ?? []), x]);
    const pick = (s: string) => { const k = norm(s); return s.includes(">") ? units.filter((x) => norm(x.full).endsWith(k)) : byName.get(k) ?? []; };
    const emails = rows.flatMap((r) => (r.email ? [r.email] : [])), numbers = rows.flatMap((r) => (r.number ? [r.number] : []));
    // existence only: tells HR that an address or a number is used, not by whom
    const taken = await elevated(tx, async (s) => new Set((await s<{ v: string }[]>`select lower(email) v from users where lower(email) = any(${emails}) union select lower(work_email) from employees where lower(work_email) = any(${emails}) union select employee_number from employees where employee_number = any(${numbers})`).map((x) => x.v)));
    const refs = rows.flatMap((r) => (r.manager ? [r.manager, r.manager.toLowerCase()] : []));
    const managers = await tx<{ id: string; employee_number: string; work_email: string | null }[]>`select id, employee_number, lower(work_email) work_email from employees where status = 'active' and (employee_number = any(${refs}) or lower(work_email) = any(${refs}))`;
    const known = new Map(managers.flatMap((m) => [[m.employee_number, m.id], ...(m.work_email ? [[m.work_email, m.id]] : [])] as [string, string][]));
    const inFile = new Map(rows.flatMap((r) => [...(r.number ? [[r.number, r]] : []), ...(r.email ? [[r.email, r]] : [])] as [string, ImportRow][]));
    const mgr = (r: ImportRow) => r.manager && (inFile.get(r.manager) ?? inFile.get(r.manager.toLowerCase()) ?? known.get(r.manager) ?? known.get(r.manager.toLowerCase()));
    const same = new Set((await tx<{ k: string }[]>`select lower(e.first_name || '|' || e.last_name) || '|' || e.hire_date k from employees e where e.hire_date = any(${[...new Set(rows.map((r) => r.hireDate))]}::date[])`).map((x) => x.k));
    const placed = new Map<ImportRow, { id: string }>();
    for (const r of rows) {
      const match = pick(r.unit);
      if (match.length === 0) bad(r, "unit", r.unit); else if (match.length > 1) bad(r, "unit_ambiguous", r.unit); else if (!match[0]!.contracts || (r.paidBalance !== null && !match[0]!.hr)) bad(r, "unit_rights", r.unit); else placed.set(r, match[0]!);
      if (r.email && taken.has(r.email)) bad(r, "taken", r.email); if (r.number && taken.has(r.number)) bad(r, "taken", r.number);
      if (same.has(`${r.firstName}|${r.lastName}`.toLowerCase() + `|${r.hireDate}`)) bad(r, "already_there", `${r.firstName} ${r.lastName}`);
      const m = mgr(r); if (r.manager && (!m || m === r)) bad(r, "manager", r.manager);
      for (let x: unknown = m, n = 0; x && typeof x === "object"; x = mgr(x as ImportRow), n++) if (x === r || n > rows.length) { if (m !== r) bad(r, "manager_loop", r.manager!); break; }
    }
    issues.sort((a, b) => a.line - b.line);
    const faulty = new Set(issues.map((x) => x.line)), report = { total, valid: rows.filter((r) => !faulty.has(r.line)).length, issues: issues.slice(0, 200), imported: null };
    if (!o.commit || issues.length) return report;
    const ids = new Map<ImportRow, string>();
    for (const r of rows) {
      const unit = placed.get(r)!.id;
      const { id } = await hireTx(tx, u, { firstName: r.firstName, lastName: r.lastName, workEmail: r.email, jobTitle: r.job, jobFamily: r.family, unitId: unit, managerId: null, hireDate: r.hireDate, contractType: r.contract, contractEnd: r.contractEnd, trialEnd: null, weeklyMinutes: r.weeklyMinutes, number: r.number },
        { account: o.accounts, onboarding: r.hireDate >= today(u.timezone) });
      ids.set(r, id);
      if (r.paidBalance) await tx`insert into leave_ledger (employee_id, org_unit_id, leave_type, delta, reason, actor_id) values (${id}, ${unit}, 'paid', ${r.paidBalance}, 'opening_balance', ${u.id})`;
    }
    for (const r of rows) { const m = mgr(r); if (m) await tx`update employees set manager_id = ${typeof m === "string" ? m : ids.get(m)!} where id = ${ids.get(r)!}`; }
    await tx`select app.audit('employees.import', 'employee', null, ${u.unitId}, ${tx.json({ count: rows.length, accounts: o.accounts })})`;
    return { ...report, imported: rows.length };
  });
}
