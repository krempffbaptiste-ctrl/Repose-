import Link from "next/link";
import { redirect } from "next/navigation";
import { requirePerm } from "@/server/auth";
import { scopedUnits } from "@/server/org";
import { employeeWeek, teamWeek } from "@/server/clock";
import { getI18n } from "@/i18n/server";
import type { Key } from "@/i18n";
import { ActionForm } from "@/components/forms";
import { SessionsTable } from "@/components/sessions-table";
import { Badge, btn, Card, Empty, Field, PageHeader, Table, Td, UnitSelect } from "@/components/ui";
import { addDays, fmtDate, fmtInstant, hm, isIsoDate, localTime, today, weekStart } from "@/lib/time";
import { approveWeekAction, decideCorrectionAction, reopenWeekAction } from "../../../actions";

export default async function ManageTime({ searchParams }: { searchParams: Promise<{ unit?: string; week?: string; emp?: string }> }) {
  const u = await requirePerm("time.read"); const { t, locale } = await getI18n(); const sp = await searchParams;
  const units = await scopedUnits(u, "time.read");
  const unitId = units.some((x) => x.id === sp.unit) ? sp.unit! : (units.find((x) => x.id === u.unitId) ?? units.find((x) => x.type === "establishment") ?? units[0])!.id;
  const week = weekStart(isIsoDate(sp.week) ? sp.week : today(u.timezone));
  const w = await teamWeek(u, unitId, week).catch(() => null);
  if (!w) redirect("/forbidden");
  const q = (o: Record<string, string>) => `/manage/time?${new URLSearchParams({ unit: unitId, week, ...o })}`;
  const person = w.rows.find((r) => r.id === sp.emp); const detail = person ? await employeeWeek(u, person.id, week) : null;
  const over = addDays(week, 6) < today(w.timezone);
  return <>
    <PageHeader title={t("nav.manage_time")} sub={w.unit}>{w.canExport && <a className={btn("ghost")} href={`/api/export/time?unit=${unitId}&from=${week}&to=${addDays(week, 6)}`}>{t("time.export")}</a>}</PageHeader>
    <form className="mb-4 flex flex-wrap items-end gap-3"><input type="hidden" name="week" value={week} /><Field label={t("emp.unit")} className="w-full sm:w-72"><UnitSelect units={units} value={unitId} /></Field><button className={btn("ghost")}>{t("ui.show")}</button><div className="flex items-center gap-2 sm:ml-auto"><Link className={btn("ghost")} href={q({ week: addDays(week, -7) })} aria-label={t("ui.previous")}>←</Link><span className="text-sm font-semibold">{t("ui.week_of", { date: fmtDate(week, locale) })}</span><Link className={btn("ghost")} href={q({ week: addDays(week, 7) })} aria-label={t("ui.next")}>→</Link></div></form>
    {w.corrections.length > 0 && <Card title={t("time.pending_corrections")} className="mb-4"><ul className="divide-y divide-line">{w.corrections.map((c) => <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"><div><p className="font-medium">{c.name} · {fmtInstant(c.started_at, locale, w.timezone, { dateStyle: "medium" })}</p><p className="tnum">{c.old_start && <span className="text-muted line-through">{localTime(c.old_start, w.timezone)} – {c.old_end ? localTime(c.old_end, w.timezone) : "?"}</span>} {localTime(c.started_at, w.timezone)} – {localTime(c.ended_at, w.timezone)} · {t("planning.break", { min: c.break_minutes })}</p><p className="text-muted">{c.reason}</p></div>{w.canValidate && c.employee_id !== u.employeeId && <ActionForm inline decision action={decideCorrectionAction} hidden={{ id: c.id }} />}</li>)}</ul></Card>}
    {detail && person && <Card title={person.name} action={<Link href={q({})} className="text-sm text-sky underline">{t("ui.close")}</Link>} className="mb-4 border-sky">{detail.sessions.length ? <SessionsTable sessions={detail.sessions} t={t} locale={locale} /> : <Empty>{t("clock.none")}</Empty>}</Card>}
    <Card>{w.rows.length ? <Table label={t("nav.manage_time")} head={[t("plan.person"), t("time.planned"), t("clock.worked"), t("time.gap"), t("time.anomalies"), t("time.validation")]}>{w.rows.map((r) => <tr key={r.id}>
      <Td><Link href={q({ emp: r.id })} className="font-medium text-sky underline-offset-2 hover:underline">{r.name}</Link><span className="block text-xs text-muted">{r.employee_number}</span></Td><Td className="tnum">{hm(r.planned)}</Td><Td className="tnum font-semibold">{hm(r.worked)}{r.open && <span className="ml-1"><Badge tone="info">{t("clock.session.open")}</Badge></span>}</Td><Td className="tnum">{hm(r.worked - r.planned)}</Td>
      <Td>{r.anomalies.length ? <ul className="space-y-0.5 text-xs">{r.anomalies.map((a, i) => <li key={i} className={a.kind === "incomplete" || a.kind === "long_day" ? "text-bad" : "text-warn"}>{fmtDate(a.date, locale, { weekday: "short", day: "numeric" })} · {t(`anomaly.${a.kind}` as Key)}</li>)}</ul> : <span className="text-muted">—</span>}</Td>
      <Td>{r.approved !== null ? <span className="flex items-center gap-2"><Badge tone="ok">{t("clock.approved")}</Badge>{w.canValidate && !r.isMe && <ActionForm inline action={reopenWeekAction} submit={t("time.reopen")} variant="ghost" confirm={t("time.reopen_confirm")} hidden={{ employeeId: r.id, week }} />}</span> : !w.canValidate || r.isMe ? <Badge>{t("clock.not_approved")}</Badge> : over ? <ActionForm inline action={approveWeekAction} submit={t("ui.approve")} variant="ghost" hidden={{ employeeId: r.id, week }} /> : <span className="text-xs text-muted">{t("time.week_running")}</span>}</Td></tr>)}</Table> : <Empty>{t("emp.none")}</Empty>}</Card>
    <p className="mt-3 text-xs text-muted">{t("clock.privacy")}</p>
  </>;
}
