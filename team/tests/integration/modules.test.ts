import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { randomUUID } from "node:crypto";
import { asSystem, sql, withUser } from "@/server/db";
import * as academy from "@/server/academy";
import * as chat from "@/server/chat";
import * as exp from "@/server/expenses";
import * as rec from "@/server/recruiting";
import * as sales from "@/server/sales";
import { importEmployees } from "@/server/import";
import { accrueLeave, saveAccrualRule, balances } from "@/server/leave";
import { payrollMonth } from "@/server/payroll";
import { readDocument } from "@/server/documents";
import { tick } from "@/server/cron";
import { addMonths, monthStart, today, zoned } from "@/lib/time";
import { as, code, kinds, person, site, unitId } from "./helpers";

const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
const day = today("Europe/Paris"), tag = () => randomUUID().slice(0, 8);
let S: string, siteName: string, hr: Awaited<ReturnType<typeof person>>, boss: typeof hr, agent: typeof hr, colleague: typeof hr, stranger: typeof hr;
beforeAll(async () => {
  siteName = `Import ${tag()}`; S = await site(siteName); const other = await site();
  hr = await person(S, { role: "hr_manager" }); boss = await person(S, { role: "site_director" }); agent = await person(S, { manager: boss.employeeId }); colleague = await person(S); stranger = await person(other);
});
afterAll(() => sql.end());

describe("import", () => {
  const head = "Prénom;Nom;E-mail professionnel;Poste;Unité;Responsable;Date d'embauche;Type de contrat;Heures hebdo;Matricule;Solde CP";
  const row = (k: string, o: Partial<Record<"unit" | "mgr" | "mail", string>> = {}) => `Test;${k};${o.mail ?? `${k}@import.example`};Agent;${o.unit ?? siteName};${o.mgr ?? ""};2021-01-01;CDI;35;M-${k};12,5`;
  it("checks without writing, then creates files, contracts, managers and balances", async () => {
    const a = tag(), b = tag(), csv = [head, row(a, { mgr: `M-${b}` }), row(b, { mgr: boss.email })].join("\n");
    await sql`update employees set work_email = ${boss.email} where id = ${boss.employeeId}`;
    expect(await importEmployees(hr, csv, { commit: false, accounts: false })).toMatchObject({ total: 2, valid: 2, issues: [], imported: null });
    expect(await sql`select 1 from employees where employee_number = ${"M-" + a}`).toHaveLength(0);
    expect((await importEmployees(hr, csv, { commit: true, accounts: false })).imported).toBe(2);
    const [e] = await sql`select e.user_id, m.employee_number mgr, (select weekly_minutes from contracts where employee_id = e.id) w, (select sum(delta)::float8 from leave_ledger where employee_id = e.id) cp, (select count(*)::int from workflow_runs where employee_id = e.id) runs from employees e join employees m on m.id = e.manager_id where e.employee_number = ${"M-" + a}`;
    expect(e).toEqual({ user_id: null, mgr: `M-${b}`, w: 2100, cp: 12.5, runs: 0 });
    expect(await sql`select 1 from audit_logs where action = 'employees.import' and actor_id = ${hr.id}`).toHaveLength(1);
    const again = await importEmployees(hr, csv, { commit: true, accounts: false }); expect(again.imported).toBeNull(); expect(new Set(again.issues.map((i) => i.code))).toEqual(new Set(["taken", "already_there"]));
  });
  it("writes nothing when one row is wrong, and never outside one's scope", async () => {
    const a = tag(), b = tag();
    const r = await importEmployees(hr, [head, row(a), row(b, { unit: "Filiale France (démo)" })].join("\n"), { commit: true, accounts: false });
    expect(r).toMatchObject({ imported: null, issues: [{ line: 3, code: "unit" }] }); expect(await sql`select 1 from employees where employee_number = ${"M-" + a}`).toHaveLength(0);
    const loop = await importEmployees(hr, [head, row(a, { mgr: `M-${b}` }), row(b, { mgr: `M-${a}` })].join("\n"), { commit: true, accounts: false }); expect(loop.issues.map((i) => i.code)).toContain("manager_loop");
    expect(await code(importEmployees(boss, head, { commit: false, accounts: false }))).toBe("forbidden"); expect(await code(importEmployees(hr, head, { commit: true, accounts: true }))).toBe("email_not_connected");
  });
});

describe("leave accrual", () => {
  it("credits each completed month once, pro rata, using the closest rule", async () => {
    const U = await site(), admin = await as("fondateur"), start = addMonths(monthStart(day), -3), france = await unitId("Filiale France (démo)"); void france;
    const full = await person(U), late = await person(U);
    const second = addMonths(start, 1), len = new Date(Date.UTC(+second.slice(0, 4), +second.slice(5, 7), 0)).getUTCDate(); await sql`update employees set hire_date = ${second.slice(0, 8) + "16"} where id = ${late.employeeId}`;
    await saveAccrualRule(admin, { unitId: U, type: "paid", monthlyDays: 2.5, startsOn: start.slice(0, 8) + "10" });
    expect(await asSystem((tx) => accrueLeave(tx, U))).toBe(5); expect(await asSystem((tx) => accrueLeave(tx, U))).toBe(0);
    const paid = async (p: typeof full) => (await balances(p, p.employeeId)).find((b) => b.leave_type === "paid")!.balance;
    expect(await paid(full)).toBe(7.5); expect(await paid(late)).toBeCloseTo(2.5 + Math.round((2.5 * (len - 15) / len) * 100) / 100, 5);
    await saveAccrualRule(admin, { unitId: U, type: "paid", monthlyDays: 1, startsOn: start }); expect(await asSystem((tx) => accrueLeave(tx, U))).toBe(0); expect(await paid(full)).toBe(7.5); // the past is never rewritten
    expect(await code(saveAccrualRule(boss, { unitId: S, type: "paid", monthlyDays: 5, startsOn: start }))).toBe("forbidden"); expect(await code(saveAccrualRule(admin, { unitId: U, type: "sick", monthlyDays: 1, startsOn: start }))).toBe("invalid");
  });
  it("runs the daily jobs once a day", async () => { await sql`delete from job_runs`; await tick(); const r = await tick(); expect(r).toMatchObject({ accruals: 0, certifications: 0 }); });
});

describe("expenses", () => {
  const send = (u: typeof agent, spentOn = day) => exp.submitExpense(u, { category: "travel", spentOn, amountCents: 1250, description: "Train", file: { name: "r.png", bytes: PNG } });
  it("goes from the employee to the approver, then to accounting, never to oneself", async () => {
    await send(agent); const [x] = await exp.myExpenses(agent); expect(x).toMatchObject({ status: "pending", amount_cents: 1250, currency: "EUR" }); expect(await kinds(boss.id)).toContain("expense_submitted");
    expect(await exp.expenseBoard(colleague)).toEqual([]); expect(await readDocument(colleague, x!.document_id)).toBeNull(); expect((await readDocument(boss, x!.document_id))!.bytes.equals(PNG)).toBe(true);
    expect(await code(exp.decideExpense(agent, x!.id, true, null))).toBe("forbidden"); expect(await code(exp.decideExpense(colleague, x!.id, true, null))).toBe("forbidden"); expect(await code(exp.decideExpense(boss, x!.id, false, null))).toBe("reason_required");
    const acc = await person(S, { role: "accountant" }); expect(await code(exp.markReimbursed(acc, x!.id))).toBe("forbidden");
    await exp.decideExpense(boss, x!.id, true, null); expect(await code(exp.markReimbursed(boss, x!.id))).toBe("forbidden"); expect(await code(exp.cancelExpense(agent, x!.id))).toBe("not_cancellable");
    expect((await exp.expenseBoard(acc)).map((r) => [r.id, r.name])).toEqual([[x!.id, `${agent.firstName} ${agent.lastName}`]]);
    await exp.markReimbursed(acc, x!.id); expect((await exp.myExpenses(agent))[0]!.status).toBe("reimbursed"); expect(await kinds(agent.id)).toEqual(expect.arrayContaining(["expense_approved", "expense_reimbursed"]));
  });
  it("refuses future dates and one's own expense, and keeps no orphan receipt", async () => {
    expect(await code(send(agent, "2999-01-01"))).toBe("in_future"); await send(boss); const [x] = await exp.myExpenses(boss); expect(await code(exp.decideExpense(boss, x!.id, true, null))).toBe("forbidden");
    const n = async () => (await sql`select count(*)::int n from documents where employee_id = ${agent.employeeId}`)[0]!.n; const before = await n();
    expect(await code(exp.submitExpense(agent, { category: "nope", spentOn: day, amountCents: 1, description: "x", file: { name: "r.png", bytes: PNG } }))).toBe("invalid"); expect(await n()).toBe(before);
  });
});

describe("academy", () => {
  it("grades in the database and never reveals the answers", async () => {
    await academy.createCourse(hr, { unitId: S, title: "Test", body: "…", required: true, validityMonths: 12, quiz: "Q1\n* a\n- b\n\nQ2\n- a\n* b" });
    const c = (await academy.myAcademy(agent)).courses.find((x) => x.title === "Test")!; expect(c.up_to_date).toBe(false); expect(JSON.stringify(await academy.getCourse(agent, c.id))).not.toContain("answer_key");
    expect(await code(withUser(agent.id, (tx) => tx`select answer_key from courses`))).toBe("forbidden"); expect(await code(withUser(agent.id, (tx) => tx`insert into course_completions (course_id, employee_id, org_unit_id, actor_id, source) values (${c.id}, ${agent.employeeId}, ${S}, ${agent.id}, 'attested')`))).toBe("forbidden");
    expect(await academy.submitCourse(agent, c.id, [0, 0])).toBe(50); expect((await academy.trainingBoard(boss)).late.some((l) => l.course_id === c.id && l.employee_id === agent.employeeId)).toBe(true);
    expect(await academy.submitCourse(agent, c.id, [0, 1])).toBe(100); expect((await academy.getCourse(agent, c.id))!.up_to_date).toBe(true); expect((await academy.trainingBoard(boss)).late.some((l) => l.course_id === c.id && l.employee_id === agent.employeeId)).toBe(false);
    expect(await code(academy.submitCourse(agent, c.id, [0]))).toBe("answers_missing"); expect(await academy.getCourse(stranger, c.id)).toBeNull(); expect(await code(academy.submitCourse(stranger, c.id, [0, 1]))).toBe("not_found");
    expect(await code(academy.createCourse(boss, { unitId: S, title: "x", body: "x", required: false, validityMonths: null, quiz: null }))).toBe("forbidden");
  });
  it("alerts once before a certification expires", async () => {
    const [e] = await sql<{ n: string }[]>`select employee_number n from employees where id = ${agent.employeeId}`;
    await academy.addCertification(hr, { number: e!.n, title: "Carte", reference: null, issuedOn: null, expiresOn: day }); await asSystem((tx) => academy.alertCertifications(tx)); expect(await asSystem((tx) => academy.alertCertifications(tx))).toBe(0);
    expect(await kinds(agent.id)).toContain("certification_expiring"); expect(await kinds(boss.id)).toContain("certification_expiring_team"); expect(await code(academy.addCertification(boss, { number: e!.n, title: "x", reference: null, issuedOn: null, expiresOn: null }))).toBe("forbidden");
  });
});

it("recruiting stays with recruiters, requires a human reason to decline, and erases on time", async () => {
  await rec.createJob(hr, { unitId: S, title: "Poste", description: null, contractType: "permanent" }); const job = (await rec.listJobs(hr)).find((j) => j.org_unit_id === S)!;
  const add = () => rec.addApplicant(hr, { jobId: job.id, firstName: "Test", lastName: tag(), email: null, phone: null, source: null, keepMonths: 12 }); await add(); await add();
  const [a, b] = (await rec.getJob(hr, job.id))!.candidates; expect(await rec.getJob(agent, job.id)).toBeNull(); expect(await rec.getApplicant(colleague, a!.id)).toBeNull(); expect(await code(rec.moveApplicant(agent, a!.id, "hired", null))).toBe("not_found");
  expect(await code(rec.moveApplicant(hr, a!.id, "rejected", null))).toBe("reason_required"); await rec.moveApplicant(hr, a!.id, "interview", "OK"); expect((await rec.getApplicant(hr, a!.id))!.stage).toBe("interview");
  await sql`update candidates set delete_after = current_date - 1 where id = ${a!.id}`; await tick(); await rec.eraseApplicant(hr, b!.id); expect((await rec.getJob(hr, job.id))!.candidates).toEqual([]); expect(await sql`select 1 from candidate_events where candidate_id in (${a!.id}, ${b!.id})`).toHaveLength(0);
});

it("sales are limited to the sales scope", async () => {
  const s = await person(S, { role: "sales_manager" }), name = `Client ${tag()}`; await sales.createClient(s, { unitId: S, name, registrationNumber: null, contactName: null, contactEmail: null, contactPhone: null });
  const client = (await sales.salesBoard(s)).clients.find((c) => c.name === name)!; await sales.createDeal(s, { clientId: client.id, title: "Affaire", amountCents: 500_000, expectedOn: null }); const deal = (await sales.salesBoard(s)).deals[0]!; await sales.moveDeal(s, deal.id, "won");
  expect((await sales.salesBoard(s)).totals).toEqual([{ stage: "won", currency: "EUR", n: 1, amount: 500_000 }]); expect(await sales.salesBoard(agent)).toEqual({ clients: [], deals: [], totals: [] }); expect(await code(sales.moveDeal(agent, deal.id, "lost"))).toBe("forbidden"); expect(await code(sales.createDeal(agent, { clientId: client.id, title: "x", amountCents: 1, expectedOn: null }))).toBe("not_found");
});

it("a conversation is readable by its members only, even for the founder", async () => {
  const id = await chat.startConversation(agent, [colleague.id], null); expect(await chat.startConversation(colleague, [agent.id], null)).toBe(id); await chat.sendMessage(agent, id, "Bonjour");
  expect((await chat.listConversations(colleague))[0]).toMatchObject({ id, unread: true, preview: "Bonjour" }); const c = (await chat.openConversation(colleague, id))!; expect(c.messages.map((m) => m.body)).toEqual(["Bonjour"]); expect((await chat.listConversations(colleague))[0]!.unread).toBe(false);
  for (const who of [await as("fondateur"), hr, boss]) { expect(await chat.openConversation(who, id)).toBeNull(); expect(await code(chat.sendMessage(who, id, "x"))).toBe("forbidden"); }
  expect(await code(chat.startConversation(agent, [stranger.id], null))).toBe("forbidden"); expect(await code(chat.startConversation(agent, [colleague.id, boss.id], null))).toBe("title_required"); expect((await chat.directory(agent, "")).map((p) => p.user_id)).not.toContain(stranger.id);
  expect(await code(chat.deleteMessage(colleague, c.messages[0]!.id))).toBe("forbidden"); await chat.deleteMessage(agent, c.messages[0]!.id); expect(await sql`select body from chat_messages where conversation_id = ${id}`).toEqual([{ body: "-" }]);
});

it("payroll variables count night, Sunday and public holidays, and mask confidential absences", async () => {
  const U = await site(), p = await person(U), pay = await person(U, { role: "payroll_manager" }), at = (d: string, h: string) => zoned(d, h, "Europe/Paris");
  await sql`insert into public_holidays (country, day, name) values ('FR', '2024-07-14', 'test') on conflict do nothing`; // a Sunday
  for (const [d, a, d2, b] of [["2024-07-13", "20:00", "2024-07-14", "04:00"], ["2024-07-16", "09:00", "2024-07-16", "17:00"]] as const) await sql`insert into work_sessions (employee_id, org_unit_id, work_date, started_at, ended_at, status, source) values (${p.employeeId}, ${U}, ${d}, ${at(d, a)}, ${at(d2, b)}, 'closed', 'web')`;
  await sql`insert into leave_requests (employee_id, leave_type, start_date, end_date, days, steps, status, step) values (${p.employeeId}, 'sick', '2024-07-30', '2024-08-02', 4, array['hr'], 'approved', 1)`;
  const [r] = (await payrollMonth(pay, U, "2024-07", true)).filter((x) => x.id === p.employeeId); expect(r).toMatchObject({ worked: 960, night: 420, sunday: 240, holiday: 240, unapproved: 2, incomplete: 0, contract: 2100, absences: [{ type: null, start: "2024-07-30", end: "2024-07-31", half: false }] });
  expect(await code(payrollMonth(p, U, "2024-07"))).toBe("forbidden");
});

describe("e-mail with a provider (fake server, never a real send)", () => {
  it("sends with an idempotency key, retries, then gives up", async () => {
    vi.resetModules(); process.env.RESEND_API_KEY = "re_test"; const to = `${tag()}@test.example`; let ok = false; const calls: RequestInit[] = [];
    vi.stubGlobal("fetch", async (_: string, i: RequestInit) => { if (String(i.body).includes(to)) calls.push(i); return new Response("{}", { status: ok || !String(i.body).includes(to) ? 200 : 500 }); });
    try {
      const mail = await import("@/server/email"), db = await import("@/server/db"); await db.sql`update email_outbox set status = 'simulated' where status = 'queued'`;
      const status = async () => (await db.sql`select status, attempts from email_outbox where recipient = ${to} order by created_at desc limit 1`)[0];
      expect(await mail.sendTestEmail({ email: to, locale: "fr" })).toMatchObject({ sent: 0, failed: 1 }); expect(await status()).toEqual({ status: "queued", attempts: 1 }); ok = true; expect(await mail.deliverEmails()).toMatchObject({ sent: 1 }); expect(await status()).toEqual({ status: "sent", attempts: 2 });
      expect((calls[0]!.headers as Record<string, string>)["Idempotency-Key"]).toBe((calls[1]!.headers as Record<string, string>)["Idempotency-Key"]);
      ok = false; await mail.sendTestEmail({ email: to, locale: "en" }); for (let i = 0; i < 6; i++) await mail.deliverEmails(); expect(await status()).toEqual({ status: "failed", attempts: 5 }); await db.sql.end();
    } finally { delete process.env.RESEND_API_KEY; vi.unstubAllGlobals(); vi.resetModules(); }
  });
});
