import { getCurrentUser } from "@/server/auth";
import { exportMyData } from "@/server/admin";
import { exportTime } from "@/server/clock";
import { exportEmployees } from "@/server/employees";
import { myShifts } from "@/server/planning";
import { json } from "@/server/api";
import { errorCode } from "@/server/errors";
import { getI18n } from "@/i18n/server";
import type { Key } from "@/i18n";
import { toCsv, toIcs } from "@/lib/export";
import { addDays, isIsoDate, today } from "@/lib/time";

const file = (body: string, type: string, name: string) => new Response(body, { headers: { "Content-Type": `${type}; charset=utf-8`, "Content-Disposition": `attachment; filename="${name}"`, "Cache-Control": "private, no-store" } });
export async function GET(req: Request, { params }: { params: Promise<{ kind: string }> }) {
  const u = await getCurrentUser(); if (!u || u.mustEnrolMfa) return json({ error: { code: "unauthorized" } }, 401);
  const { t } = await getI18n(); const q = new URL(req.url).searchParams; const day = today(u.timezone); const h = (m: number) => (m / 60).toFixed(2).replace(".", ",");
  try {
    switch ((await params).kind) {
      case "planning.ics": { const s = await myShifts(u, addDays(day, -30), addDays(day, 180)); return file(toIcs(s.map((x) => ({ id: x.id, start: x.starts_at, end: x.ends_at, title: `RIPOSE — ${x.unit_name}`, location: x.unit_name, note: x.note }))), "text/calendar", "ripose-team-planning.ics"); }
      case "my-data": return file(JSON.stringify(await exportMyData(u), null, 2), "application/json", `ripose-team-${day}.json`);
      case "time": { const unit = q.get("unit") ?? "", from = q.get("from"), to = q.get("to"); if (!/^[0-9a-f-]{36}$/.test(unit) || !isIsoDate(from) || !isIsoDate(to)) return json({ error: { code: "invalid" } }, 422);
        const rows = await exportTime(u, unit, from, to); return file(toCsv([t("emp.number"), t("emp.last_name"), t("emp.first_name"), t("emp.unit"), t("ui.week"), t("time.hours_worked"), t("time.hours_contract"), t("time.hours_beyond"), t("time.validation")], rows.map((r) => [r.employee_number, r.last_name, r.first_name, r.unit, r.week, h(r.worked), r.contract === null ? "" : h(r.contract), r.contract === null ? "" : h(Math.max(0, r.worked - r.contract)), r.approved ? t("clock.approved") : t("clock.not_approved")])), "text/csv", `heures-${from}-${to}.csv`); }
      case "employees": { const rows = await exportEmployees(u); return file(toCsv([t("emp.number"), t("emp.last_name"), t("emp.first_name"), t("emp.job"), t("emp.unit"), t("emp.manager"), t("emp.hire_date"), t("contract.end"), t("ui.status")], rows.map((r) => [r.employee_number, r.last_name, r.first_name, r.job_title, r.unit_name, r.manager_name, r.hire_date, r.end_date, t(`emp.status.${r.status}` as Key)])), "text/csv", `collaborateurs-${day}.csv`); }
      default: return json({ error: { code: "not_found" } }, 404);
    }
  } catch (e) { const code = errorCode(e); if (!code) throw e; return json({ error: { code } }, code === "forbidden" ? 403 : 422); }
}
