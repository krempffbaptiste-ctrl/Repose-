import Link from "next/link";
import { requireUser } from "@/server/auth";
import { clockState, employeeWeek } from "@/server/clock";
import { getI18n } from "@/i18n/server";
import type { Key } from "@/i18n";
import { ActionForm } from "@/components/forms";
import { ClockPanel } from "@/components/clock-panel";
import { Badge, btn, Card, Empty, Field, Notice, PageHeader } from "@/components/ui";
import { SessionsTable } from "@/components/sessions-table";
import { addDays, fmtDate, hm, isIsoDate, localDate, localTime, today, weekStart } from "@/lib/time";
import { correctionAction } from "../../actions";

export default async function ClockPage({ searchParams }: { searchParams: Promise<{ week?: string; fix?: string }> }) {
  const u = await requireUser(); const { t, locale } = await getI18n(); const sp = await searchParams;
  if (!u.employeeId) return <Notice>{t("home.no_employee")}</Notice>;
  const week = weekStart(isIsoDate(sp.week) ? sp.week : today(u.timezone));
  const [state, w] = await Promise.all([clockState(u), employeeWeek(u, u.employeeId, week)]);
  const worked = w.sessions.reduce((n, s) => n + (s.minutes ?? 0), 0);
  const fix = w.sessions.find((s) => s.id === sp.fix);
  return <>
    <PageHeader title={t("nav.clock")} sub={t("clock.sub")} />
    <div className="rounded-2xl bg-night p-5 text-white"><ClockPanel state={state} timezone={u.timezone} /></div>
    <div className="my-4 flex flex-wrap items-center gap-2"><Link className={btn("ghost")} href={`/clock?week=${addDays(week, -7)}`} aria-label={t("ui.previous")}>←</Link><h2 className="text-lg font-semibold">{t("ui.week_of", { date: fmtDate(week, locale) })}</h2><Link className={btn("ghost")} href={`/clock?week=${addDays(week, 7)}`} aria-label={t("ui.next")}>→</Link>
      <span className="tnum ml-auto text-sm">{t("clock.totals", { worked: hm(worked), planned: hm(w.planned) })}</span>{w.approved ? <Badge tone="ok">{t("clock.approved")}</Badge> : <Badge>{t("clock.not_approved")}</Badge>}</div>
    <Card>{w.sessions.length ? <SessionsTable sessions={w.sessions} t={t} locale={locale} fixHref={w.approved ? undefined : (id) => `/clock?week=${week}&fix=${id}#fix`} /> : <Empty>{t("clock.none")}</Empty>}</Card>
    {w.corrections.length > 0 && <Card title={t("clock.corrections")} className="mt-4"><ul className="divide-y divide-line text-sm">{w.corrections.map((c) => <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-2"><span className="tnum">{fmtDate(localDate(c.started_at, u.timezone), locale)} · {localTime(c.started_at, u.timezone)} – {localTime(c.ended_at, u.timezone)}</span><span className="text-muted">{c.reason}</span><Badge tone={c.status === "approved" ? "ok" : c.status === "rejected" ? "bad" : "warn"}>{t(`status.${c.status}` as Key)}</Badge></li>)}</ul></Card>}
    {!w.approved && <Card id="fix" title={fix ? t("clock.fix_session", { date: fmtDate(fix.work_date, locale) }) : t("clock.fix_missing")} className="mt-4"><p className="text-sm text-muted">{t("clock.fix_text")}</p>
      <ActionForm key={fix?.id ?? "new"} action={correctionAction} submit={t("ui.send")} resetOnOk className="mt-3" hidden={fix ? { sessionId: fix.id } : undefined}><div className="grid gap-3 sm:grid-cols-4">
        <Field label={t("ui.date")}><input className="field" type="date" name="date" defaultValue={fix?.work_date} max={today(u.timezone)} required /></Field><Field label={t("clock.start")}><input className="field" type="time" name="start" defaultValue={fix ? localTime(fix.started_at, fix.timezone) : ""} required /></Field>
        <Field label={t("clock.end")}><input className="field" type="time" name="end" defaultValue={fix?.ended_at ? localTime(fix.ended_at, fix.timezone) : ""} required /></Field><Field label={t("clock.break_min")}><input className="field" type="number" name="breakMinutes" min={0} max={480} defaultValue={fix?.break_minutes ?? 0} required /></Field>
        <Field label={t("clock.reason")} className="sm:col-span-4"><input className="field" name="reason" minLength={3} maxLength={500} required /></Field></div></ActionForm></Card>}
    <p className="mt-4 text-xs text-muted">{t("clock.privacy")}</p>
  </>;
}
