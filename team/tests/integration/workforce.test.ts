import { describe, expect, it } from "vitest";
import { asSystem, sql, withUser } from "@/server/db";
import { approveWeek, authenticateKiosk, clockState, decideCorrection, employeeWeek, exportTime, kioskPunch, punch, requestCorrection, setPin, teamWeek } from "@/server/clock";
import { createKiosk, revokeKiosk } from "@/server/admin";
import { addContract, hire, processDepartures, processExpiringContracts, recordDeparture, updateEmployee } from "@/server/employees";
import { cancelLeave, decideLeave, leaveBoard, requestLeave, revokeLeave, balances, savePolicy } from "@/server/leave";
import { assignShift, copyWeek, decideReplacement, myShifts, proposeWeek, publishWeek, requestReplacement, saveShift, shiftDetail, weekPlan } from "@/server/planning";
import { cancelRun, completeTask, listTasks } from "@/server/workflows";
import { ackAnnouncement, listAnnouncements, publishAnnouncement } from "@/server/messages";
import { tick } from "@/server/cron";
import { createUnit, updateUnit } from "@/server/org";
import { addDays, today, weekStart } from "@/lib/time";
import { as, code, kinds, person, site, unitId } from "./helpers";

const day = today("Europe/Paris"), next = addDays(weekStart(day), 14), past = addDays(weekStart(day), -14);
const S = (unitIdValue: string, employeeId: string | null, date: string, start = "09:00", end = "17:00", o: object = {}) => ({ id: null, unitId: unitIdValue, employeeId, jobFamily: null, date, start, end, breakMinutes: 60, note: null, ...o });

describe("planning", () => {
  it("drafts are invisible, publishing notifies, overlaps are impossible even concurrently", async () => {
    const s = await site(), boss = await person(s, { role: "department_head" }), a = await person(s);
    const r = await Promise.all([code(saveShift(boss, S(s, a.employeeId, next))), code(saveShift(boss, S(s, a.employeeId, next, "10:00", "18:00")))]);
    expect(r.sort()).toEqual(["ok", "shift_overlap"]); expect(await myShifts(a, next, next)).toHaveLength(0);
    expect(await publishWeek(boss, s, next, null)).toEqual({ published: 1, overridden: 0 }); expect(await myShifts(a, next, next)).toHaveLength(1); expect(await kinds(a.id)).toContain("planning_published");
    expect(await code(publishWeek(boss, s, next, null))).toBe("nothing_to_publish");
  });
  it("blocks illegal rest; only an authorised justification passes, and it is recorded", async () => {
    const s = await site(), head = await person(s, { role: "department_head" }), dir = await person(s, { role: "site_director" }), a = await person(s);
    await saveShift(head, S(s, a.employeeId, next, "14:00", "23:00")); await saveShift(head, S(s, a.employeeId, addDays(next, 1), "07:00", "14:00"));
    expect(await code(publishWeek(head, s, next, null))).toBe("rules_blocking"); expect(await code(publishWeek(head, s, next, "Urgence sur le site"))).toBe("override_forbidden");
    expect(await publishWeek(dir, s, next, "Urgence sur le site")).toEqual({ published: 2, overridden: 1 }); expect((await sql`select 1 from planning_overrides where org_unit_id = ${s}`).length).toBe(1);
  });
  it("counts hours worked for another unit in the rules", async () => {
    const s1 = await site(), s2 = await site(), b1 = await person(s1, { role: "department_head" }), a = await person(s1);
    await sql`insert into shifts (org_unit_id, employee_id, starts_at, ends_at) values (${s2}, ${a.employeeId}, ${`${addDays(next, 1)}T05:00:00Z`}, ${`${addDays(next, 1)}T10:00:00Z`})`;
    await saveShift(b1, S(s1, a.employeeId, next, "14:00", "23:00")); const p = await weekPlan(b1, s1, next); expect(p.shifts).toHaveLength(1); expect(p.violations.get(a.employeeId)!.map((v) => v.code)).toContain("daily_rest");
  });
  it("a published shift cannot be moved into a breach", async () => {
    const s = await site(), b = await person(s, { role: "department_head" }), a = await person(s); await saveShift(b, S(s, a.employeeId, next, "09:00", "17:00")); const id = await saveShift(b, S(s, a.employeeId, addDays(next, 1), "09:00", "17:00")); await publishWeek(b, s, next, null);
    expect(await code(saveShift(b, S(s, a.employeeId, addDays(next, 1), "02:00", "08:00", { id })))).toBe("rules_blocking_published"); await saveShift(b, S(s, a.employeeId, addDays(next, 1), "10:00", "18:00", { id })); expect(await kinds(a.id)).toContain("shift_changed");
  });
  it("replacement: request, approval, then assignment to an eligible colleague", async () => {
    const s = await site(), b = await person(s, { role: "department_head" }), a = await person(s, { family: "security", manager: b.employeeId }), ok = await person(s, { family: "security" }), away = await person(s, { family: "security", paid: 10 }), seller = await person(s, { family: "sales" });
    const id = await saveShift(b, S(s, a.employeeId, next, "09:00", "17:00", { jobFamily: "security" })); await publishWeek(b, s, next, null);
    const l = await requestLeave(away, { type: "paid", start: next, end: next, halfDay: false, note: null }).catch(() => null); if (l) await decideLeave(b, l.id, true, null);
    await requestReplacement(a, id, "Rendez-vous important"); expect(await kinds(b.id)).toContain("replacement_requested"); const [r] = await sql<{ id: string }[]>`select id from shift_requests where shift_id = ${id}`;
    expect(await code(decideReplacement(a, r!.id, true))).toBe("not_found"); await decideReplacement(b, r!.id, true);
    const names = (await shiftDetail(b, id, s))!.candidates.map((c) => c.id); expect(names).toContain(ok.employeeId); expect(names).not.toContain(seller.employeeId); if (l) expect(names).not.toContain(away.employeeId);
    await assignShift(b, id, ok.employeeId); expect(await myShifts(ok, next, next)).toHaveLength(1); expect(await myShifts(a, next, next)).toHaveLength(0); expect(await kinds(ok.id)).toContain("shift_assigned");
  });
  it("suggestions fill drafts only, copy keeps local time", async () => {
    const s = await site(), b = await person(s, { role: "department_head" }); await person(s); await person(s); for (let i = 0; i < 4; i++) await saveShift(b, S(s, null, next));
    expect(await proposeWeek(b, s, next)).toEqual({ filled: 3, open: 1 }); expect((await sql`select 1 from shifts where org_unit_id = ${s} and status = 'published'`).length).toBe(0); expect(await copyWeek(b, s, next)).toEqual({ copied: 4, skipped: 0 }); expect((await copyWeek(b, s, next)).copied).toBe(1);
  });
  it("a planner cannot touch another unit", async () => { const b = await person(await site(), { role: "department_head" }), s2 = await site(), x = await person(s2); expect(await code(saveShift(b, S(s2, null, next)))).toBe("forbidden"); expect(await code(saveShift(b, S(b.unitId!, x.employeeId, next)))).toBe("not_active"); expect(await code(weekPlan(b, s2, next))).toBe("forbidden"); });
});

describe("time clock", () => {
  it("is a strict state machine, safe under double clicks", async () => {
    const a = await person(await site()); expect(await code(punch(a, "out", "web"))).toBe("not_in"); expect((await Promise.all([code(punch(a, "in", "web")), code(punch(a, "in", "web"))])).sort()).toEqual(["already_in", "ok"]);
    await punch(a, "break_start", "web"); expect((await clockState(a)).state).toBe("break"); expect(await code(punch(a, "break_start", "web"))).toBe("on_break"); await punch(a, "out", "web"); expect((await clockState(a)).state).toBe("off");
    expect((await sql`select 1 from work_breaks b join work_sessions s on s.id = b.session_id where s.employee_id = ${a.employeeId} and b.ended_at is null`).length).toBe(0); expect((await sql`select 1 from clock_events where employee_id = ${a.employeeId}`).length).toBe(3);
  });
  it("a forgotten clock-out becomes incomplete, never invented hours", async () => {
    const a = await person(await site()); await punch(a, "in", "web"); await sql`update work_sessions set started_at = now() - interval '20 hours' where employee_id = ${a.employeeId}`; expect((await clockState(a)).state).toBe("off"); await punch(a, "in", "web");
    expect((await sql`select status, ended_at from work_sessions where employee_id = ${a.employeeId} order by started_at`).map((x) => [x.status, x.ended_at])).toEqual([["incomplete", null], ["open", null]]);
  });
  it("employees cannot edit their hours directly", async () => { const a = await person(await site()); await punch(a, "in", "web"); await punch(a, "out", "web"); expect((await withUser(a.id, (tx) => tx`update work_sessions set started_at = now() - interval '5 hours' where employee_id = app.eid()`)).count).toBe(0); expect(await code(withUser(a.id, (tx) => tx`insert into work_sessions (employee_id, work_date, started_at, ended_at, status, source) values (app.eid(), current_date, now() - interval '9 hours', now() - interval '1 hour', 'closed', 'correction')`))).toBe("forbidden"); });
  it("correction, approval of the week, lock and export", async () => {
    const s = await site(), b = await person(s, { role: "department_head" }), a = await person(s, { manager: b.employeeId }); const [w] = await sql<{ id: string }[]>`insert into work_sessions (employee_id, work_date, started_at, status) values (${a.employeeId}, ${past}, ${`${past}T07:00:00Z`}, 'incomplete') returning id`;
    expect(await code(approveWeek(b, a.employeeId, past))).toBe("week_incomplete"); await requestCorrection(a, { sessionId: w!.id, date: past, start: "09:00", end: "17:30", breakMinutes: 60, reason: "Oubli" }); const [c] = await sql<{ id: string }[]>`select id from time_corrections where employee_id = ${a.employeeId}`;
    expect(await code(decideCorrection(a, c!.id, true))).toBe("not_found"); await decideCorrection(b, c!.id, true); const wk = await employeeWeek(a, a.employeeId, past); expect(wk.sessions.map((x) => [x.minutes, x.source])).toEqual([[450, "correction"]]); expect((await sql`select status from work_sessions where id = ${w!.id}`)[0]!.status).toBe("superseded");
    await approveWeek(b, a.employeeId, past); expect(await code(requestCorrection(a, { sessionId: null, date: past, start: "18:00", end: "19:00", breakMinutes: 0, reason: "Oubli" }))).toBe("week_approved"); expect(await code(approveWeek(b, b.employeeId, past))).toBe("forbidden"); expect(await code(approveWeek(b, a.employeeId, weekStart(day)))).toBe("week_not_over");
    const rows = await exportTime(await as("paie"), s, past, addDays(past, 6)); expect(rows).toMatchObject([{ worked: 450, contract: 2100, approved: true }]); expect(await code(exportTime(b, s, past, past))).toBe("forbidden");
    expect((await teamWeek(b, s, past)).rows.find((r) => r.id === a.employeeId)).toMatchObject({ worked: 450, approved: 450 });
  });
  it("shared terminal: PIN, scope, revocation", async () => {
    const f = await as("fondateur"), s = await site(), a = await person(s), out = await person(await site()); await sql`update employees set employee_number = employee_number where id = ${a.employeeId}`; const num = async (p: { employeeId: string }) => (await sql<{ n: string }[]>`select employee_number n from employees where id = ${p.employeeId}`)[0]!.n;
    expect(await code(setPin(a, "123456"))).toBe("weak_pin"); await setPin(a, "482915"); await setPin(out, "482915"); const key = await createKiosk(f, "T", s), k = (await authenticateKiosk(key))!; expect(await kioskPunch(k, String(Number((await num(a)).slice(3))), "482915", "in")).toMatchObject({ state: "working" });
    expect(await code(kioskPunch(k, await num(a), "482916", "out"))).toBe("bad_pin"); expect(await code(kioskPunch(k, await num(out), "482915", "in"))).toBe("bad_pin"); for (let i = 0; i < 8; i++) await code(kioskPunch(k, await num(a), "000001", "out")); expect(await code(kioskPunch(k, await num(a), "482915", "out"))).toBe("rate_limited"); await revokeKiosk(f, k.id); expect(await authenticateKiosk(key)).toBeNull();
  });
});

describe("leave", () => {
  const monday = addDays(weekStart(day), 35);
  it("two-step approval, balance, released shifts, HR cancellation", async () => {
    const f = await as("fondateur"), hr = await as("rh"), s = await site(), b = await person(s, { role: "department_head" }), a = await person(s, { manager: b.employeeId, paid: 6 }); await savePolicy(f, s, "paid", ["manager", "hr"], "mon_fri"); await saveShift(b, S(s, a.employeeId, monday));
    const r = await requestLeave(a, { type: "paid", start: monday, end: addDays(monday, 1), halfDay: false, note: null }); expect(await kinds(b.id)).toContain("leave_requested"); expect(await code(requestLeave(a, { type: "paid", start: addDays(monday, 7), end: addDays(monday, 18), halfDay: false, note: null }))).toBe("insufficient_balance"); expect(await code(requestLeave(a, { type: "unpaid", start: monday, end: monday, halfDay: false, note: null }))).toBe("leave_overlap");
    expect(await code(decideLeave(hr, r.id, true, null))).toBe("not_found"); expect((await leaveBoard(b, monday, monday)).pending.map((x) => x.conflicts)).toEqual([1]); await decideLeave(b, r.id, true, null); expect(await code(decideLeave(b, r.id, true, null))).toBe("not_found"); await decideLeave(hr, r.id, true, null);
    expect((await balances(a, a.employeeId))[0]).toMatchObject({ balance: 6 - r.days, pending: 0 }); expect((await sql`select employee_id from shifts where org_unit_id = ${s}`)[0]!.employee_id).toBeNull(); expect(await kinds(b.id)).toContain("shifts_to_cover"); expect(await code(cancelLeave(a, r.id))).toBe("not_cancellable"); await revokeLeave(hr, r.id); expect((await balances(a, a.employeeId))[0]!.balance).toBe(6);
  });
  it("two simultaneous requests cannot spend the same days", async () => { const a = await person(await site(), { paid: 2 }); const q = (d: number) => code(requestLeave(a, { type: "paid", start: addDays(monday, d), end: addDays(monday, d + 1), halfDay: false, note: null })); expect((await Promise.all([q(0), q(7)])).sort()).toEqual(["insufficient_balance", "ok"]); });
  it("sick leave goes to HR only; managers see the absence without the reason", async () => {
    const hr = await as("rh"), s = await site(), b = await person(s, { role: "site_director" }), a = await person(s, { manager: b.employeeId }); const r = await requestLeave(a, { type: "sick", start: monday, end: monday, halfDay: false, note: "privé" }); expect((await leaveBoard(b, monday, monday)).pending).toEqual([]); expect((await leaveBoard(b, monday, monday)).absences).toEqual([]);
    expect(await code(decideLeave(b, r.id, true, null))).toBe("not_found"); await decideLeave(hr, r.id, true, null); const seen = (await leaveBoard(b, monday, monday)).absences; expect(seen.map((x) => x.leave_type)).toEqual([null]); expect((await withUser(b.id, (tx) => tx`select 1 from leave_requests where id = ${r.id}`)).length).toBe(0); expect((await leaveBoard(hr, monday, monday)).absences.find((x) => x.request_id === r.id)!.leave_type).toBe("sick");
  });
  it("nobody decides on their own request; a refusal needs a reason", async () => { const s = await site(), b = await person(s, { role: "site_director", paid: 5 }), a = await person(s, { paid: 5 }); const q = { type: "paid", start: monday, end: monday, halfDay: false, note: null }; const own = await requestLeave(b, q), r = await requestLeave(a, q); expect(await code(decideLeave(b, own.id, true, null))).toBe("own_request"); expect(await code(decideLeave(b, r.id, false, null))).toBe("reason_required"); await decideLeave(b, r.id, false, "Effectif insuffisant"); expect(await kinds(a.id)).toContain("leave_rejected"); });
});

describe("HR lifecycle and automations", () => {
  const input = (u: string, m: string | null) => ({ firstName: "Nouvelle", lastName: "Recrue", workEmail: `r${Date.now()}${Math.random().toString(36).slice(2, 7)}@test.example`, jobTitle: "Agent", jobFamily: "security", unitId: u, managerId: m, hireDate: day, contractType: "fixed_term", contractEnd: addDays(day, 30), trialEnd: null, weeklyMinutes: 2100 });
  it("hiring creates everything once, in one transaction, and is undoable", async () => {
    const hr = await as("rh"), s = await site(), b = await person(s, { role: "department_head" }); const i = input(s, b.employeeId), r = await hire(hr, i); expect(r.inviteUrl).toContain("/set-password?token="); const [e] = await sql<{ employee_number: string; user_id: string; role: string }[]>`select e.employee_number, e.user_id, ra.role_key role from employees e join role_assignments ra on ra.user_id = e.user_id where e.id = ${r.id}`; expect(e).toMatchObject({ role: "security_agent" }); expect(e!.employee_number).toMatch(/^RT-\d{6}$/); expect(await kinds(b.id)).toContain("hired_notify_manager");
    const before = (await sql`select 1 from employees`).length; expect(await code(hire(hr, i))).toBe("email_taken"); expect((await sql`select 1 from employees`).length).toBe(before); expect(await code(hire(b, input(s, null)))).toBe("forbidden");
    const mine = (await listTasks(b, "open")).filter((x) => x.employee_id === r.id); expect(mine.map((x) => x.step_id).sort()).toEqual(["first_checkin", "prepare_equipment"]); await completeTask(b, mine[0]!.id, true); const [run] = await sql<{ id: string }[]>`select id from workflow_runs where employee_id = ${r.id}`; await cancelRun(hr, run!.id); expect((await listTasks(b, "open")).filter((x) => x.employee_id === r.id)).toEqual([]);
  });
  it("contract alert runs once; departure cuts access the day after", async () => {
    const hr = await as("rh"), s = await site(), b = await person(s, { role: "department_head" }), r = await hire(hr, input(s, b.employeeId)); await asSystem(processExpiringContracts); await asSystem(processExpiringContracts); expect((await kinds(b.id)).filter((k) => k === "contract_expiry_notify_manager")).toHaveLength(1);
    await recordDeparture(hr, r.id, day, "resignation"); await asSystem(processDepartures); const st = async () => (await sql`select e.status, u.status account, (select count(*)::int from role_assignments x where x.user_id = u.id) roles from employees e join users u on u.id = e.user_id where e.id = ${r.id}`)[0]; expect((await st())!.status).toBe("active"); await sql`update employees set hire_date = ${addDays(day, -5)}, end_date = ${addDays(day, -1)} where id = ${r.id}`; await asSystem(processDepartures); expect(await st()).toMatchObject({ status: "departed", account: "disabled", roles: 0 });
  });
  it("transfer moves the file and the basic role; reporting loops are refused", async () => {
    const hr = await as("rh"), s1 = await site(), s2 = await site(), b = await person(s1, { role: "department_head" }), a = await person(s1, { manager: b.employeeId }); const up = { jobTitle: "Test", jobFamily: "other", workPhone: null, effectiveOn: day }; expect(await code(updateEmployee(hr, b.employeeId, { ...up, unitId: s1, managerId: a.employeeId }))).toBe("manager_loop"); await updateEmployee(hr, a.employeeId, { ...up, unitId: s2, managerId: null });
    expect((await sql`select org_unit_id from contracts where employee_id = ${a.employeeId}`)[0]!.org_unit_id).toBe(s2); expect((await sql`select org_unit_id from role_assignments where user_id = ${a.id}`)[0]!.org_unit_id).toBe(s2); expect(await code(addContract(hr, hr.employeeId!, { kind: "amendment", type: "permanent", jobTitle: "x", weeklyMinutes: 2100, startDate: day, endDate: null, note: null }))).toBe("forbidden");
  });
  it("structure: hierarchy, subtree move, deactivation guard", async () => {
    const f = await as("fondateur"), root = await unitId("Branche Magasins"), base = { legalName: null, registrationNumber: null, country: null, timezone: null, currency: null }; const e = await createUnit(f, { ...base, parentId: root, type: "establishment", name: "E" }), d = await createUnit(f, { ...base, parentId: e, type: "department", name: "D" }); expect(await code(createUnit(f, { ...base, parentId: d, type: "region", name: "X" }))).toBe("unit_hierarchy"); expect(await code(createUnit(await as("rh"), { ...base, parentId: root, type: "team", name: "X" }))).toBe("forbidden");
    const reg = await unitId("Région Île-de-France"); await updateUnit(f, e, { name: "E", legalName: null, registrationNumber: null, parentId: reg, active: true }); expect((await sql`select c.path <@ r.path ok from org_units c, org_units r where c.id = ${d} and r.id = ${reg}`)[0]!.ok).toBe(true); await person(d); expect(await code(updateUnit(f, e, { name: "E", legalName: null, registrationNumber: null, parentId: null, active: false }))).toBe("unit_not_empty");
  });
  it("announcements reach the subtree only and track confirmations", async () => { const s = await site(), s2 = await site(), b = await person(s, { role: "site_director" }), a = await person(s), o = await person(s2); await publishAnnouncement(b, { unitId: s, channel: "site", title: "Info", body: "x", requiresAck: true }); const n = (await listAnnouncements(a)).find((x) => x.title === "Info")!; expect((await listAnnouncements(o)).some((x) => x.id === n.id)).toBe(false); await ackAnnouncement(a, n.id); expect((await listAnnouncements(b)).find((x) => x.id === n.id)).toMatchObject({ reads: 1, audience: 2 }); expect(await code(publishAnnouncement(b, { unitId: s2, channel: "site", title: "x", body: "x", requiresAck: false }))).toBe("forbidden"); });
  it("cron tick is repeatable", async () => { await tick(); expect(await tick()).toMatchObject({ departures: 0, contracts: 0, staleSessions: 0 }); });
});
