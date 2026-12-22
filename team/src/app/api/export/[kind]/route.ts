import { getCurrentUser } from "@/server/auth";
import { exportMyData } from "@/server/admin";
import { exportTime } from "@/server/clock";
import { exportEmployees } from "@/server/employees";
import { myShifts } from "@/server/planning";
import { payrollMonth } from "@/server/payroll";
import { IMPORT_TEMPLATE_HEAD } from "@/lib/import";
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
      case "import-template": return file(toCsv(IMPORT_TEMPLATE_HEAD, [["Camille", "Exemple", "camille.exemple@demo.example", "Agent de sécurité", "sécurité", "Nom exact de l’unité", "", "2026-01-05", "CDI", "", "35", "", "12,5"]]), "text/csv", "modele-import.csv");
      case "payroll": { const unit = q.get("unit") ?? "", month = q.get("month") ?? ""; if (!/^[0-9a-f-]{36}$/.test(unit) || !/^20\d\d-(0[1-9]|1[0-2])$/.test(month)) return json({ error: { code: "invalid" } }, 422);
        const rows = await payrollMonth(u, unit, month, true); return file(toCsv([t("emp.number"), t("emp.last_name"), t("emp.first_name"), t("emp.unit"), t("time.hours_contract"), t("time.hours_worked"), t("pay.night"), t("pay.sunday"), t("pay.holiday"), t("pay.absences"), t("pay.expenses"), t("pay.currency"), t("pay.unapproved"), t("pay.incomplete")],
          rows.map((r) => [r.employee_number, r.last_name, r.first_name, r.unit, r.contract === null ? "" : h(r.contract), h(r.worked), h(r.night), h(r.sunday), h(r.holiday), r.absences.map((a) => `${a.type ? t(`leave.type.${a.type}` as Key) : t("pay.masked")} ${a.start}${a.end !== a.start ? "/" + a.end : ""}${a.half ? " ½" : ""}`).join(" | "), (r.expenses / 100).toFixed(2).replace(".", ","), r.currency, r.unapproved, r.incomplete])), "text/csv", `variables-paie-${month}.csv`); }
      case "employees": { const rows = await exportEmployees(u); return file(toCsv([t("emp.number"), t("emp.last_name"), t("emp.first_name"), t("emp.job"), t("emp.unit"), t("emp.manager"), t("emp.hire_date"), t("contract.end"), t("ui.status")], rows.map((r) => [r.employee_number, r.last_name, r.first_name, r.job_title, r.unit_name, r.manager_name, r.hire_date, r.end_date, t(`emp.status.${r.status}` as Key)])), "text/csv", `collaborateurs-${day}.csv`); }
      default: return json({ error: { code: "not_found" } }, 404);
    }
  } catch (e) { const code = errorCode(e); if (!code) throw e; return json({ error: { code } }, code === "forbidden" ? 403 : 422); }
}
