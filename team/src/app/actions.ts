"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { act, bool, date, DomainError, email, errorState, id, int, optDate, optEmail, optId, optText, outcome, text, time } from "@/server/action";
import * as auth from "@/server/auth";
import * as admin from "@/server/admin";
import * as clock from "@/server/clock";
import * as docs from "@/server/documents";
import * as emp from "@/server/employees";
import * as leave from "@/server/leave";
import * as msg from "@/server/messages";
import * as org from "@/server/org";
import * as plan from "@/server/planning";
import * as wf from "@/server/workflows";
import * as academy from "@/server/academy";
import * as chat from "@/server/chat";
import * as exp from "@/server/expenses";
import * as rec from "@/server/recruiting";
import * as sales from "@/server/sales";
import { rateLimit } from "@/server/rate-limit";
import { sendTestEmail } from "@/server/email";
import { importEmployees, type ImportReport } from "@/server/import";
import { sql } from "@/server/db";
import { env } from "@/server/env";
import { isLocale, LOCALE_COOKIE } from "@/i18n";
import { safeNext } from "@/lib/safe-redirect";
import type { ActionState } from "@/lib/action-state";
import { zoned } from "@/lib/time";

type S = ActionState;
const str = (fd: FormData, k: string) => { const v = fd.get(k); return typeof v === "string" ? v.slice(0, 2000) : ""; };

// ------------------------------------------------------------------ public
export async function loginAction(_: S, fd: FormData): Promise<S> {
  let r: "ok" | "mfa";
  try { r = await auth.signIn(str(fd, "email"), str(fd, "password").slice(0, 200)); } catch (e) { return errorState(e); }
  const [u] = await sql<{ locale: string }[]>`select locale from users where lower(email) = ${str(fd, "email").trim().toLowerCase()}`;
  if (u) await setLocaleCookie(u.locale);
  const next = safeNext(str(fd, "next"));
  redirect(r === "mfa" ? `/mfa?next=${encodeURIComponent(next)}` : next);
}
export async function mfaAction(_: S, fd: FormData): Promise<S> {
  try { await auth.passMfa(str(fd, "code").replace(/\s/g, "")); } catch (e) { return errorState(e); }
  redirect(safeNext(str(fd, "next")));
}
export async function logoutAction() { await auth.signOut(); redirect("/login"); }
export async function forgotAction(_: S, fd: FormData): Promise<S> { await auth.requestReset(str(fd, "email")); return outcome("auth.reset_sent"); }
export async function setPasswordAction(_: S, fd: FormData): Promise<S> {
  try {
    if (str(fd, "password") !== str(fd, "confirm")) throw new DomainError("password_mismatch");
    await auth.setPasswordWithToken(str(fd, "token"), str(fd, "password"));
  } catch (e) { return errorState(e); }
  redirect("/login?ready=1");
}
async function setLocaleCookie(l: string) { (await cookies()).set(LOCALE_COOKIE, l, { path: "/", maxAge: 86400 * 365, sameSite: "lax", secure: env.APP_URL.startsWith("https://") }); }
export async function localeAction(fd: FormData) {
  const l = str(fd, "locale");
  if (!isLocale(l)) return;
  await setLocaleCookie(l);
  const u = await auth.getCurrentUser();
  if (u) await sql`update users set locale = ${l} where id = ${u.id}`;
  revalidatePath("/", "layout");
}
// --- shared terminal: authenticated by its device key, not by a user session
const KIOSK = "team_kiosk";
export async function kioskActivateAction(_: S, fd: FormData): Promise<S> {
  const key = str(fd, "key").trim();
  if (!(await clock.authenticateKiosk(key))) return errorState(new DomainError("bad_kiosk_key"));
  (await cookies()).set(KIOSK, key, { httpOnly: true, secure: env.APP_URL.startsWith("https://"), sameSite: "strict", path: "/kiosk", maxAge: 86400 * 365 });
  redirect("/kiosk");
}
export async function kioskPunchAction(input: { number: string; pin: string; kind: clock.Punch }): Promise<{ ok: { firstName: string; state: string } } | { error: string }> {
  const kiosk = await clock.authenticateKiosk((await cookies()).get(KIOSK)?.value);
  try {
    if (!kiosk) throw new DomainError("bad_kiosk_key");
    const v = z.object({ number: z.string().min(1).max(12), pin: z.string().regex(/^\d{6}$/), kind: z.enum(["in", "out", "break_start", "break_end"]) }).parse(input);
    return { ok: await clock.kioskPunch(kiosk, v.number, v.pin, v.kind) };
  } catch (e) { return { error: (await errorState(e))!.error! }; }
}

// ------------------------------------------------------------------ my account (reachable before MFA enrolment)
export async function mfaConfirmAction(_: S, fd: FormData): Promise<S> {
  const u = await auth.requireUser({ allowUnenrolled: true });
  try { await auth.confirmMfa(u, str(fd, "code").replace(/\s/g, "")); } catch (e) { return errorState(e); }
  revalidatePath("/", "layout");
  return outcome("security.mfa_on");
}
export const mfaDisableAction = async (_: S, fd: FormData) => act(fd, z.object({ code: z.string() }), async (u, v) => auth.disableMfa(u, v.code.replace(/\s/g, "")));
export const passwordAction = async (_: S, fd: FormData) => act(fd, z.object({ current: z.string().max(200), password: z.string().max(200), confirm: z.string() }), async (u, v) => {
  if (v.password !== v.confirm) throw new DomainError("password_mismatch");
  await auth.changePassword(u, v.current, v.password);
});
export const revokeDeviceAction = async (_: S, fd: FormData) => act(fd, z.object({ id }), async (u, v) => auth.revokeDevice(u.id, v.id));
export const pinAction = async (_: S, fd: FormData) => act(fd, z.object({ pin: z.string() }), async (u, v) => clock.setPin(u, v.pin));
const privateFields = z.object({ birthDate: optDate, personalEmail: optEmail, personalPhone: optText(40), address: optText(300), emergencyContact: optText(200) });
export const savePrivateAction = async (_: S, fd: FormData) => act(fd, privateFields.extend({ employeeId: id }), async (u, v) => emp.savePrivate(u, v.employeeId, v));
export const delegateAction = async (_: S, fd: FormData) => act(fd, z.object({ assignment: id, employee: id, until: date }), async (u, v) => admin.delegateRole(u, v.assignment, v.employee, zoned(v.until, "23:59", u.timezone)));
export const revokeRoleAction = async (_: S, fd: FormData) => act(fd, z.object({ id }), async (u, v) => admin.revokeRole(u, v.id));

// ------------------------------------------------------------------ time, planning, leave
const punchKind = z.enum(["in", "out", "break_start", "break_end"]);
export const punchAction = async (_: S, fd: FormData) => act(fd, z.object({ kind: punchKind }), async (u, v) => { await clock.punch(u, v.kind, "web"); return `clock.done.${v.kind}` as const; });
export const correctionAction = async (_: S, fd: FormData) => act(fd, z.object({ sessionId: optId, date, start: time, end: time, breakMinutes: int(0, 480), reason: text(500, 3) }), async (u, v) => { await clock.requestCorrection(u, v); return "clock.correction_sent"; });
export const decideCorrectionAction = async (_: S, fd: FormData) => act(fd, z.object({ id, decision: z.enum(["approve", "reject"]) }), async (u, v) => clock.decideCorrection(u, v.id, v.decision === "approve"));
export const approveWeekAction = async (_: S, fd: FormData) => act(fd, z.object({ employeeId: id, week: date }), async (u, v) => clock.approveWeek(u, v.employeeId, v.week));
export const reopenWeekAction = async (_: S, fd: FormData) => act(fd, z.object({ employeeId: id, week: date }), async (u, v) => clock.reopenWeek(u, v.employeeId, v.week));

const family = z.union([z.enum(emp.JOB_FAMILIES), z.literal("")]).optional().transform((v) => v || null);
export const saveShiftAction = async (_: S, fd: FormData) => act(fd, z.object({ id: optId, unitId: id, employeeId: optId, jobFamily: family, date, start: time, end: time, breakMinutes: int(0, 240), note: optText(500) }), async (u, v) => { await plan.saveShift(u, v); });
export const deleteShiftAction = async (_: S, fd: FormData) => act(fd, z.object({ id }), async (u, v) => plan.deleteShift(u, v.id));
export const assignShiftAction = async (_: S, fd: FormData) => act(fd, z.object({ id, employeeId: id }), async (u, v) => plan.assignShift(u, v.id, v.employeeId));
const unitWeek = z.object({ unitId: id, week: date });
export const copyWeekAction = async (_: S, fd: FormData) => act(fd, unitWeek, async (u, v) => ({ key: "plan.copied", params: await plan.copyWeek(u, v.unitId, v.week) }));
export const proposeWeekAction = async (_: S, fd: FormData) => act(fd, unitWeek, async (u, v) => ({ key: "plan.proposed", params: await plan.proposeWeek(u, v.unitId, v.week) }));
export const publishWeekAction = async (_: S, fd: FormData) => act(fd, unitWeek.extend({ justification: optText(1000) }), async (u, v) => ({ key: "plan.published_ok", params: await plan.publishWeek(u, v.unitId, v.week, v.justification) }));
export const replacementAction = async (_: S, fd: FormData) => act(fd, z.object({ shiftId: id, reason: text(500, 3) }), async (u, v) => { await plan.requestReplacement(u, v.shiftId, v.reason); return "planning.replacement_sent"; });
export const decideReplacementAction = async (_: S, fd: FormData) => act(fd, z.object({ id, decision: z.enum(["approve", "reject"]) }), async (u, v) => plan.decideReplacement(u, v.id, v.decision === "approve"));
export const unavailabilityAction = async (_: S, fd: FormData) => act(fd, z.object({ start: date, end: date, note: optText(200) }), async (u, v) => plan.addUnavailability(u, v.start, v.end, v.note));
export const removeUnavailabilityAction = async (_: S, fd: FormData) => act(fd, z.object({ id }), async (u, v) => plan.removeUnavailability(u, v.id));

export const requestLeaveAction = async (_: S, fd: FormData) => act(fd, z.object({ type: text(20), start: date, end: date, halfDay: bool, note: optText(500) }), async (u, v) => { const r = await leave.requestLeave(u, v); return { key: "leave.sent", params: { days: r.days } }; });
export const cancelLeaveAction = async (_: S, fd: FormData) => act(fd, z.object({ id }), async (u, v) => leave.cancelLeave(u, v.id));
export const decideLeaveAction = async (_: S, fd: FormData) => act(fd, z.object({ id, decision: z.enum(["approve", "reject"]), comment: optText(500) }), async (u, v) => leave.decideLeave(u, v.id, v.decision === "approve", v.comment));
export const revokeLeaveAction = async (_: S, fd: FormData) => act(fd, z.object({ id }), async (u, v) => leave.revokeLeave(u, v.id));
export const adjustBalanceAction = async (_: S, fd: FormData) => act(fd, z.object({ employeeId: id, type: text(20), delta: z.coerce.number().min(-100).max(100).refine((n) => n !== 0), reason: text(200, 3) }), async (u, v) => leave.adjustBalance(u, v.employeeId, v.type, v.delta, v.reason));

// ------------------------------------------------------------------ documents & communication
export const uploadAction = async (_: S, fd: FormData) => act(fd, z.object({ employeeId: optId, unitId: optId, category: text(30), title: text(160), requiresAck: bool, expiresOn: optDate, file: z.instanceof(File) }), async (u, v) => {
  if (v.file.size > docs.MAX_FILE) throw new DomainError("file_too_large");
  await docs.uploadDocument(u, { ...v, file: { name: v.file.name, bytes: Buffer.from(await v.file.arrayBuffer()) } });
  return "doc.uploaded";
});
export const ackDocumentAction = async (_: S, fd: FormData) => act(fd, z.object({ id }), async (u, v) => docs.ackDocument(u, v.id));
export const archiveDocumentAction = async (_: S, fd: FormData) => act(fd, z.object({ id }), async (u, v) => docs.archiveDocument(u, v.id));
export const announceAction = async (_: S, fd: FormData) => act(fd, z.object({ unitId: id, channel: z.enum(msg.CHANNELS), title: text(160), body: text(5000), requiresAck: bool }), async (u, v) => ({ key: "msg.published", params: { count: await msg.publishAnnouncement(u, v) } }));
export const ackAnnouncementAction = async (_: S, fd: FormData) => act(fd, z.object({ id }), async (u, v) => msg.ackAnnouncement(u, v.id));
export const deleteAnnouncementAction = async (_: S, fd: FormData) => act(fd, z.object({ id }), async (u, v) => msg.deleteAnnouncement(u, v.id));
export const readAllAction = async (_: S, fd: FormData) => act(fd, z.object({}), async (u) => msg.markAllRead(u));
export const taskAction = async (_: S, fd: FormData) => act(fd, z.object({ id, done: bool }), async (u, v) => wf.completeTask(u, v.id, v.done));

// ------------------------------------------------------------------ HR
const contractType = z.enum(emp.CONTRACT_TYPES);
const hours = z.coerce.number().min(0).max(60).transform((h) => Math.round(h * 60));
export async function hireAction(_: S, fd: FormData): Promise<S> {
  return act(fd, z.object({ firstName: text(80), lastName: text(80), workEmail: optEmail, jobTitle: text(120), jobFamily: z.enum(emp.JOB_FAMILIES), unitId: id, managerId: optId, hireDate: date, contractType, contractEnd: optDate, trialEnd: optDate, weeklyHours: hours }), async (u, v) => {
    if (v.contractType !== "permanent" && !v.contractEnd) throw new DomainError("end_required");
    const r = await emp.hire(u, { ...v, weeklyMinutes: v.weeklyHours });
    return { key: "hr.hired_ok", secret: r.inviteUrl, secretLabel: "hr.invite_link" };
  });
}
export const inviteAction = async (_: S, fd: FormData) => act(fd, z.object({ employeeId: id, email }), async (u, v) => ({ key: "hr.invited_ok", secret: await emp.invite(u, v.employeeId, v.email), secretLabel: "hr.invite_link" }));
export const updateEmployeeAction = async (_: S, fd: FormData) => act(fd, z.object({ employeeId: id, jobTitle: text(120), jobFamily: z.enum(emp.JOB_FAMILIES), unitId: id, managerId: optId, workPhone: optText(40), effectiveOn: date }), async (u, v) => emp.updateEmployee(u, v.employeeId, v));
export const addContractAction = async (_: S, fd: FormData) => act(fd, z.object({ employeeId: id, kind: z.enum(["original", "amendment"]), type: contractType, jobTitle: text(120), weeklyHours: hours, startDate: date, endDate: optDate, note: optText(500) }), async (u, v) => {
  if (v.type !== "permanent" && !v.endDate) throw new DomainError("end_required");
  await emp.addContract(u, v.employeeId, { ...v, weeklyMinutes: v.weeklyHours });
});
export const departureAction = async (_: S, fd: FormData) => act(fd, z.object({ employeeId: id, lastDay: date, reason: z.enum(["resignation", "end_of_contract", "mutual_agreement", "dismissal", "retirement", "other"]) }), async (u, v) => emp.recordDeparture(u, v.employeeId, v.lastDay, v.reason));

// ------------------------------------------------------------------ administration
export const grantRoleAction = async (_: S, fd: FormData) => act(fd, z.object({ userId: id, role: text(40), unitId: id, until: optDate }), async (u, v) => admin.grantRole(u, v.userId, v.role, v.unitId, v.until ? zoned(v.until, "23:59", u.timezone) : null));
export const accountStatusAction = async (_: S, fd: FormData) => act(fd, z.object({ userId: id, active: bool }), async (u, v) => admin.setAccountStatus(u, v.userId, v.active));
export const resetMfaAction = async (_: S, fd: FormData) => act(fd, z.object({ userId: id }), async (u, v) => admin.resetMfa(u, v.userId));
export const createUnitAction = async (_: S, fd: FormData) => act(fd, z.object({ parentId: id, type: z.enum(org.UNIT_TYPES), name: text(120), legalName: optText(160), registrationNumber: optText(60), country: z.union([z.string().regex(/^[A-Za-z]{2}$/), z.literal("")]).transform((v) => v || null), timezone: optText(60), currency: z.union([z.string().regex(/^[A-Za-z]{3}$/), z.literal("")]).transform((v) => v || null) }), async (u, v) => { await org.createUnit(u, v); });
export const updateUnitAction = async (_: S, fd: FormData) => act(fd, z.object({ id, name: text(120), legalName: optText(160), registrationNumber: optText(60), parentId: optId, active: bool }), async (u, v) => org.updateUnit(u, v.id, v));
export const laborRulesAction = async (_: S, fd: FormData) => act(fd, z.object({ country: z.string().regex(/^[A-Z]{2}$/), dailyRest: hours, weeklyRest: z.coerce.number().min(0).max(96).transform((h) => Math.round(h * 60)), maxDaily: hours, maxWeekly: hours, breakAfter: hours, minBreak: int(0, 240), maxDays: int(1, 7), source: text(500, 3), validated: bool }), async (u, v) => admin.saveLaborRules(u, v));
export const leavePolicyAction = async (_: S, fd: FormData) => act(fd, z.object({ unitId: id, type: text(20), steps: z.enum(["manager", "hr", "manager,hr"]), dayCount: z.enum(["mon_fri", "mon_sat"]) }), async (u, v) => leave.savePolicy(u, v.unitId, v.type, v.steps.split(","), v.dayCount));
export const workflowAction = async (_: S, fd: FormData) => act(fd, z.looseObject({ key: z.enum(["hired", "departure", "contract_expiry"]), enabled: bool }), async (u, v, f) => {
  const due = Object.fromEntries([...f.entries()].flatMap(([k, x]) => (k.startsWith("due.") ? [[k.slice(4), Number.parseInt(String(x), 10) || 0]] : [])));
  await wf.saveWorkflow(u, v.key, v.enabled, new Set(f.getAll("step").map(String)), due);
});
export const cancelRunAction = async (_: S, fd: FormData) => act(fd, z.object({ id }), async (u, v) => wf.cancelRun(u, v.id));
export const createKioskAction = async (_: S, fd: FormData) => act(fd, z.object({ name: text(80), unitId: id }), async (u, v) => ({ key: "ui.saved", secret: await admin.createKiosk(u, v.name, v.unitId), secretLabel: "kiosk.key_once" }));
export const revokeKioskAction = async (_: S, fd: FormData) => act(fd, z.object({ id }), async (u, v) => admin.revokeKiosk(u, v.id));

export const accrualRuleAction = async (_: S, fd: FormData) => act(fd, z.object({ unitId: id, type: text(20), monthlyDays: z.coerce.number().min(0).max(5), startsOn: date }), async (u, v) => leave.saveAccrualRule(u, v));
export const deleteAccrualRuleAction = async (_: S, fd: FormData) => act(fd, z.object({ id }), async (u, v) => leave.deleteAccrualRule(u, v.id));
export const testEmailAction = async (_: S, fd: FormData) => act(fd, z.object({}), async (u) => {
  if (!u.perms.has("settings.manage")) throw new DomainError("forbidden");
  if (!(await rateLimit(`mailtest:${u.id}`, 5, 3600))) throw new DomainError("rate_limited");
  const r = await sendTestEmail(u); if (r.failed) throw new DomainError("email_failed");
  return r.sent ? { key: "mailbox.test_sent", params: { email: u.email } } : "mailbox.test_simulated";
});

// ------------------------------------------------------------------ import of employees
export type ImportState = { report?: ImportReport; error?: string } | null;
export async function importAction(_: ImportState, fd: FormData): Promise<ImportState> {
  const u = await auth.requireUser();
  try {
    const f = fd.get("file"); if (!(f instanceof File) || !f.size) throw new DomainError("file_required"); if (f.size > 1_000_000) throw new DomainError("file_too_large");
    const bytes = Buffer.from(await f.arrayBuffer()); if (bytes.includes(0)) throw new DomainError("file_csv");
    const utf8 = bytes.toString("utf8"); // Excel often saves CSV as Windows-1252
    const report = await importEmployees(u, utf8.includes("\uFFFD") ? new TextDecoder("windows-1252").decode(bytes) : utf8, { commit: fd.get("mode") === "import", accounts: fd.get("accounts") === "on" });
    if (report.imported) revalidatePath("/", "layout");
    return { report };
  } catch (e) { return { error: (await errorState(e))?.error }; }
}

// ------------------------------------------------------------------ expenses
const money = z.string().trim().regex(/^\d{1,9}([.,]\d{1,2})?$/).transform((v) => Math.round(Number(v.replace(",", ".")) * 100));
export const expenseAction = async (_: S, fd: FormData) => act(fd, z.object({ category: z.enum(exp.EXPENSE_CATEGORIES), spentOn: date, amount: money.pipe(z.number().min(1).max(10_000_000)), description: text(300), file: z.instanceof(File) }), async (u, v) => {
  if (!v.file.size) throw new DomainError("file_required"); if (v.file.size > docs.MAX_FILE) throw new DomainError("file_too_large");
  await exp.submitExpense(u, { category: v.category, spentOn: v.spentOn, amountCents: v.amount, description: v.description, file: { name: v.file.name, bytes: Buffer.from(await v.file.arrayBuffer()) } });
  return "exp.sent";
});
export const cancelExpenseAction = async (_: S, fd: FormData) => act(fd, z.object({ id }), async (u, v) => exp.cancelExpense(u, v.id));
export const decideExpenseAction = async (_: S, fd: FormData) => act(fd, z.object({ id, decision: z.enum(["approve", "reject"]), comment: optText(500) }), async (u, v) => exp.decideExpense(u, v.id, v.decision === "approve", v.comment));
export const reimburseAction = async (_: S, fd: FormData) => act(fd, z.object({ id }), async (u, v) => exp.markReimbursed(u, v.id));

// ------------------------------------------------------------------ academy
export const submitCourseAction = async (_: S, fd: FormData) => act(fd, z.looseObject({ courseId: id, count: int(0, 50) }), async (u, v) => {
  const answers = Array.from({ length: v.count }, (_, i) => Number(fd.get(`q${i}`) ?? -1)); if (answers.some((a) => !Number.isInteger(a) || a < 0 || a > 10)) throw new DomainError("answers_missing");
  const score = await academy.submitCourse(u, v.courseId, answers); if (score < 80) throw new DomainError("quiz_failed");
  return { key: "aca.passed", params: { score } };
});
export const createCourseAction = async (_: S, fd: FormData) => act(fd, z.object({ unitId: id, title: text(160), body: text(20000), required: bool, validityMonths: z.union([int(1, 120), z.literal("")]).optional().transform((v) => v || null), quiz: optText(20000) }), async (u, v) => academy.createCourse(u, v));
export const closeCourseAction = async (_: S, fd: FormData) => act(fd, z.object({ id }), async (u, v) => academy.closeCourse(u, v.id));
export const attestAction = async (_: S, fd: FormData) => act(fd, z.object({ courseId: id, number: text(40), on: date }), async (u, v) => { if (v.on > new Date().toISOString().slice(0, 10)) throw new DomainError("in_future"); await academy.attestCourse(u, v.courseId, v.number, v.on); });
export const certificationAction = async (_: S, fd: FormData) => act(fd, z.object({ number: text(40), title: text(160), reference: optText(80), issuedOn: optDate, expiresOn: optDate }), async (u, v) => academy.addCertification(u, v));
export const revokeCertificationAction = async (_: S, fd: FormData) => act(fd, z.object({ id }), async (u, v) => academy.revokeCertification(u, v.id));

// ------------------------------------------------------------------ recruiting
export const createJobAction = async (_: S, fd: FormData) => act(fd, z.object({ unitId: id, title: text(160), description: optText(5000), contractType }), async (u, v) => rec.createJob(u, v));
export const jobStatusAction = async (_: S, fd: FormData) => act(fd, z.object({ id, open: bool }), async (u, v) => rec.setJobStatus(u, v.id, v.open));
export const applicantAction = async (_: S, fd: FormData) => act(fd, z.object({ jobId: id, firstName: text(80), lastName: text(80), email: optEmail, phone: optText(40), source: optText(120), keepMonths: int(1, 24) }), async (u, v) => rec.addApplicant(u, v));
export const moveApplicantAction = async (_: S, fd: FormData) => act(fd, z.object({ id, stage: z.enum(rec.STAGES), note: optText(2000) }), async (u, v) => rec.moveApplicant(u, v.id, v.stage, v.note));
export const eraseApplicantAction = async (_: S, fd: FormData) => act(fd, z.object({ id }), async (u, v) => rec.eraseApplicant(u, v.id));

// ------------------------------------------------------------------ sales
export const createClientAction = async (_: S, fd: FormData) => act(fd, z.object({ unitId: id, name: text(160), registrationNumber: optText(40), contactName: optText(120), contactEmail: optEmail, contactPhone: optText(40) }), async (u, v) => sales.createClient(u, v));
export const createDealAction = async (_: S, fd: FormData) => act(fd, z.object({ clientId: id, title: text(160), amount: money, expectedOn: optDate }), async (u, v) => sales.createDeal(u, { ...v, amountCents: v.amount }));
export const moveDealAction = async (_: S, fd: FormData) => act(fd, z.object({ id, stage: z.enum(sales.DEAL_STAGES) }), async (u, v) => sales.moveDeal(u, v.id, v.stage));

// ------------------------------------------------------------------ chat
export async function startChatAction(_: S, fd: FormData): Promise<S> {
  let to = "";
  const r = await act(fd, z.looseObject({ title: optText(120) }), async (u, v, f) => { const people = z.array(id).min(1).max(50).parse(f.getAll("user")); to = await chat.startConversation(u, people, v.title); });
  if (to) redirect(`/chat/${to}`);
  return r;
}
export const sendChatAction = async (_: S, fd: FormData) => act(fd, z.object({ id, body: text(4000) }), async (u, v) => { if (!(await rateLimit(`chat:${u.id}`, 60, 60))) throw new DomainError("rate_limited"); await chat.sendMessage(u, v.id, v.body); return "chat.sent"; });
export const deleteChatAction = async (_: S, fd: FormData) => act(fd, z.object({ id: z.string().regex(/^\d+$/) }), async (u, v) => chat.deleteMessage(u, v.id));
