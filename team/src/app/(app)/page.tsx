import Link from "next/link";
import { requireUser } from "@/server/auth";
import { withUser } from "@/server/db";
import { getEmployee } from "@/server/employees";
import { clockState } from "@/server/clock";
import { myShifts } from "@/server/planning";
import { balances, leaveBoard } from "@/server/leave";
import { listAnnouncements } from "@/server/messages";
import { listTasks } from "@/server/workflows";
import { getI18n } from "@/i18n/server";
import type { Key } from "@/i18n";
import { Card, Dl, Empty, Badge } from "@/components/ui";
import { ClockPanel } from "@/components/clock-panel";
import { NavIcon } from "@/components/nav";
import { addDays, fmtDate, fmtInstant, localDate, localTime, today } from "@/lib/time";

export default async function Home() {
  const u = await requireUser();
  const { t, locale } = await getI18n();
  const day = today(u.timezone);
  const [e, clock, shifts, bal, news, tasks] = await Promise.all([
    u.employeeId ? getEmployee(u, u.employeeId) : null, clockState(u), u.employeeId ? myShifts(u, day, addDays(day, 13)) : [], u.employeeId ? balances(u, u.employeeId) : [], listAnnouncements(u, 3), listTasks(u, "open"),
  ]);
  const [contract, manager] = await withUser(u.id, async (tx) => [
    (await tx<{ type: string }[]>`select type from contracts where employee_id = app.eid() order by start_date desc, created_at desc limit 1`)[0],
    (await tx<{ first_name: string; last_name: string; work_email: string | null }[]>`select first_name, last_name, work_email from app.my_manager()`)[0],
  ] as const);
  const decides = u.perms.has("leave.approve") || u.perms.has("leave.hr");
  const pending = decides ? (await leaveBoard(u, day, day)).pending.length : 0;
  const upcoming = shifts.filter((s) => s.ends_at > new Date());
  const next = upcoming[0];
  const SHORTCUTS: [string, Key, string][] = [["/leave", "nav.leave", "sun"], ["/clock", "home.timesheet", "clock"], ["/documents", "nav.documents", "file"], ["/tasks", "nav.tasks", "check"]];
  return <>
    <section className="rounded-2xl bg-night p-5 text-white sm:p-7">
      <h1 className="text-2xl font-semibold">{t("home.hello", { name: u.firstName })}</h1>
      <p className="mt-1 text-sm text-sky-light first-letter:uppercase">{fmtDate(day, locale, { weekday: "long", day: "numeric", month: "long" })}</p>
      {u.employeeId ? <div className="mt-5 grid gap-6 lg:grid-cols-2"><ClockPanel state={clock} timezone={u.timezone} />
        <div><p className="text-sm text-sky-light">{t("home.next_shift")}</p>{next ? <Link href={`/planning?date=${localDate(next.starts_at, u.timezone)}`} className="mt-1 block"><span className="tnum text-2xl font-semibold">{localTime(next.starts_at, u.timezone)} – {localTime(next.ends_at, u.timezone)}</span><span className="block text-sm first-letter:uppercase">{fmtInstant(next.starts_at, locale, u.timezone, { weekday: "long", day: "numeric", month: "long" })} · {next.unit_name}</span></Link> : <p className="mt-1">{t("home.no_shift")}</p>}</div>
      </div> : <p className="mt-4 text-sm">{t("home.no_employee")}</p>}
    </section>
    {pending > 0 && <Link href="/manage/leave" className="mt-4 flex min-h-11 items-center justify-between rounded-xl border border-line bg-white px-4 py-3 text-sm font-medium hover:bg-sky-soft"><span>{t("home.pending_leave", { count: pending })}</span><span className="text-sky">{t("ui.open")}</span></Link>}
    <div className="mt-4 grid gap-4 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        <Card title={t("home.upcoming")} action={<Link className="text-sm text-sky underline" href="/planning">{t("ui.see_all")}</Link>}>{upcoming.length ? <ul className="divide-y divide-line">{upcoming.slice(0, 5).map((s) => <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm"><span className="font-medium first-letter:uppercase">{fmtInstant(s.starts_at, locale, u.timezone, { weekday: "long", day: "numeric", month: "short" })}</span><span className="tnum">{localTime(s.starts_at, u.timezone)} – {localTime(s.ends_at, u.timezone)}</span><span className="w-full text-muted sm:w-auto">{s.unit_name}</span></li>)}</ul> : <Empty>{t("home.no_shift")}</Empty>}</Card>
        <Card title={t("msg.announcements")} action={<Link className="text-sm text-sky underline" href="/messages">{t("ui.see_all")}</Link>}>{news.length ? <ul className="divide-y divide-line">{news.map((a) => <li key={a.id} className="py-2.5"><Link href={`/messages#a-${a.id}`} className="font-medium hover:underline">{a.title}</Link>{a.requires_ack && !a.read_at && <span className="ml-2"><Badge tone="warn">{t("msg.to_ack")}</Badge></span>}<p className="line-clamp-2 text-sm text-muted">{a.body}</p></li>)}</ul> : <Empty>{t("msg.none")}</Empty>}</Card>
      </div>
      <div className="space-y-4">
        <ul className="grid grid-cols-2 gap-3">{SHORTCUTS.map(([href, key, icon]) => <li key={href}><Link href={href} className="flex min-h-20 flex-col justify-between rounded-xl border border-line bg-white p-3 text-sm font-medium hover:bg-sky-soft"><NavIcon name={icon} className="size-5 text-sky" /><span>{t(key)}{href === "/tasks" && tasks.length > 0 ? ` (${tasks.length})` : ""}</span></Link></li>)}</ul>
        {bal.length > 0 && <Card title={t("leave.balances")}><ul className="space-y-2 text-sm">{bal.map((b) => <li key={b.leave_type} className="flex justify-between"><span>{t(`leave.type.${b.leave_type}` as Key)}</span><span className="tnum font-semibold">{t("leave.days", { days: b.available })}</span></li>)}</ul></Card>}
        {e && <Card title={t("home.my_file")}><Dl items={[[t("emp.number"), e.employee_number], [t("emp.job"), e.job_title], [t("emp.unit"), e.unit_name], [t("emp.manager"), manager ? `${manager.first_name} ${manager.last_name}` : null], [t("emp.hire_date"), fmtDate(e.hire_date, locale)], [t("emp.contract"), contract ? t(`contract.${contract.type}` as Key) : null]]} /></Card>}
      </div>
    </div>
  </>;
}
