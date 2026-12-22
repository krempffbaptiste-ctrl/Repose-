import Link from "next/link";
import { requireUser } from "@/server/auth";
import { myShifts, myUnavailabilities } from "@/server/planning";
import { myLeave } from "@/server/leave";
import { getI18n } from "@/i18n/server";
import type { Key } from "@/i18n";
import { ActionForm, PrintButton } from "@/components/forms";
import { Badge, btn, Card, cx, Empty, Field, PageHeader, Tabs } from "@/components/ui";
import { addDays, addMonths, fmtDate, hm, isIsoDate, localDate, localTime, monthStart, today, weekStart } from "@/lib/time";
import { removeUnavailabilityAction, replacementAction, unavailabilityAction } from "../../actions";

type View = "day" | "week" | "month";
export default async function Planning({ searchParams }: { searchParams: Promise<{ view?: string; date?: string }> }) {
  const u = await requireUser(); const { t, locale } = await getI18n(); const sp = await searchParams;
  const now = today(u.timezone);
  const view: View = sp.view === "day" || sp.view === "month" ? sp.view : "week";
  const date = isIsoDate(sp.date) ? sp.date : now;
  const start = view === "day" ? date : view === "week" ? weekStart(date) : monthStart(date);
  const end = view === "day" ? date : view === "week" ? addDays(start, 6) : addDays(addMonths(start, 1), -1);
  const prev = view === "month" ? addMonths(start, -1) : addDays(start, view === "day" ? -1 : -7), next = view === "month" ? addMonths(start, 1) : addDays(start, view === "day" ? 1 : 7);
  const [shifts, away, leave] = u.employeeId ? await Promise.all([myShifts(u, start, end), myUnavailabilities(u), myLeave(u)]) : [[], [], { requests: [] }];
  const href = (v: View, d: string) => `/planning?view=${v}&date=${d}`;
  const dates: string[] = []; for (let d = start; d <= end; d = addDays(d, 1)) dates.push(d);
  const of = (d: string) => shifts.filter((s) => localDate(s.starts_at, u.timezone) === d);
  const offOn = (d: string) => leave.requests.find((l) => l.status === "approved" && l.start_date <= d && l.end_date >= d);
  const total = shifts.filter((s) => localDate(s.starts_at, u.timezone) >= start).reduce((n, s) => n + (s.ends_at.getTime() - s.starts_at.getTime()) / 60_000 - s.break_minutes, 0);
  const title = view === "day" ? fmtDate(date, locale, { weekday: "long", day: "numeric", month: "long" }) : view === "week" ? `${fmtDate(start, locale, { day: "numeric", month: "short" })} – ${fmtDate(end, locale)}` : fmtDate(start, locale, { month: "long", year: "numeric" });
  return <>
    <PageHeader title={t("nav.planning")} sub={t("planning.sub")}><a href="/api/export/planning.ics" className={btn("ghost")}>{t("planning.ics")}</a><PrintButton /></PageHeader>
    <Tabs label={t("planning.view")} items={(["day", "week", "month"] as const).map((v) => ({ href: href(v, date), label: t(`planning.${v}` as Key), active: v === view }))} />
    <div className="mb-4 flex flex-wrap items-center gap-2"><Link className={cx(btn("ghost"), "noprint")} href={href(view, prev)} aria-label={t("ui.previous")}>←</Link><h2 className="min-w-48 text-center text-lg font-semibold first-letter:uppercase">{title}</h2><Link className={cx(btn("ghost"), "noprint")} href={href(view, next)} aria-label={t("ui.next")}>→</Link>
      <Link className="noprint inline-flex min-h-11 items-center px-2 text-sm text-sky underline" href={href(view, now)}>{t("ui.today")}</Link><span className="tnum ml-auto text-sm text-muted">{t("planning.total", { time: hm(total) })}</span></div>
    {view === "month" ? <Card><div className="grid grid-cols-7 gap-px overflow-hidden rounded-lg bg-line text-xs">
      {Array.from({ length: 7 }, (_, i) => <div key={i} className="bg-canvas p-1.5 text-center font-medium text-muted">{fmtDate(addDays("2024-01-01", i), locale, { weekday: "short" })}</div>)}
      {Array.from({ length: (new Date(start).getUTCDay() + 6) % 7 }, (_, i) => <div key={"e" + i} className="bg-white" />)}
      {dates.map((d) => <Link key={d} href={href("day", d)} className={cx("min-h-16 bg-white p-1.5 hover:bg-sky-soft sm:min-h-24", d === now && "ring-2 ring-sky ring-inset")}><span className="font-medium">{Number(d.slice(8))}</span>{of(d).map((s) => <span key={s.id} className="tnum mt-1 block rounded bg-sky-soft px-1 text-[11px] text-night">{localTime(s.starts_at, u.timezone)}<span className="hidden sm:inline">–{localTime(s.ends_at, u.timezone)}</span></span>)}{offOn(d) && <span className="mt-1 block rounded bg-ok-soft px-1 text-[11px] text-ok">{t("planning.off")}</span>}</Link>)}
    </div></Card>
    : <div className="space-y-3">{dates.map((d) => <Card key={d} className={d === now ? "border-sky" : undefined}><h3 className="text-sm font-semibold first-letter:uppercase">{fmtDate(d, locale, { weekday: "long", day: "numeric", month: "long" })}</h3>
      {offOn(d) && <div className="mt-2"><Badge tone="ok">{t("planning.off")}</Badge></div>}
      {of(d).length === 0 && !offOn(d) && <p className="mt-1 text-sm text-muted">{t("planning.rest")}</p>}
      {of(d).map((s) => <div key={s.id} className="mt-2"><p><span className="tnum text-lg font-semibold">{localTime(s.starts_at, u.timezone)} – {localTime(s.ends_at, u.timezone)}</span> <span className="text-sm text-muted">{s.unit_name} · {t("planning.break", { min: s.break_minutes })}</span></p>{s.note && <p className="text-sm">{s.note}</p>}
        {s.request ? <div className="mt-1"><Badge tone={s.request === "pending" ? "warn" : "neutral"}>{t(`planning.request.${s.request}` as Key)}</Badge></div>
          : s.starts_at > new Date() && <details className="noprint mt-1"><summary className="inline-flex min-h-11 cursor-pointer items-center text-sm text-sky underline">{t("planning.ask_replacement")}</summary><ActionForm action={replacementAction} submit={t("ui.send")} hidden={{ shiftId: s.id }} className="mt-2 max-w-md"><Field label={t("planning.reason")} hint={t("planning.reason_hint")}><input className="field" name="reason" minLength={3} maxLength={500} required /></Field></ActionForm></details>}</div>)}
    </Card>)}</div>}
    {u.employeeId && <Card title={t("planning.unavailable")} className="noprint mt-4"><p className="text-sm text-muted">{t("planning.unavailable_text")}</p>
      {away.length ? <ul className="mt-3 divide-y divide-line text-sm">{away.map((a) => <li key={a.id} className="flex items-center justify-between gap-3 py-1"><span>{fmtDate(a.start_date, locale)} – {fmtDate(a.end_date, locale)} {a.note && <span className="text-muted">· {a.note}</span>}</span><ActionForm inline action={removeUnavailabilityAction} submit={t("ui.remove")} variant="ghost" hidden={{ id: a.id }} /></li>)}</ul> : <Empty>{t("planning.no_unavailable")}</Empty>}
      <ActionForm action={unavailabilityAction} submit={t("ui.add")} variant="ghost" resetOnOk className="mt-3"><div className="grid gap-3 sm:grid-cols-3"><Field label={t("ui.from")}><input className="field" type="date" name="start" min={now} required /></Field><Field label={t("ui.to")}><input className="field" type="date" name="end" min={now} required /></Field><Field label={t("ui.note")}><input className="field" name="note" maxLength={200} /></Field></div></ActionForm></Card>}
  </>;
}
