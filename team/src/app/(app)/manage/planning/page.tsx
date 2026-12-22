import Link from "next/link";
import { redirect } from "next/navigation";
import { requirePerm } from "@/server/auth";
import { scopedUnits } from "@/server/org";
import { shiftDetail, weekPlan } from "@/server/planning";
import { JOB_FAMILIES } from "@/server/employees";
import { getI18n } from "@/i18n/server";
import type { Key } from "@/i18n";
import type { Violation } from "@/lib/labor";
import { ActionForm, PrintButton } from "@/components/forms";
import { Badge, btn, Card, cx, Empty, Field, Notice, PageHeader, UnitSelect } from "@/components/ui";
import { addDays, fmtDate, fmtInstant, hm, isIsoDate, localDate, localTime, today, weekStart } from "@/lib/time";
import { assignShiftAction, copyWeekAction, decideReplacementAction, deleteShiftAction, proposeWeekAction, publishWeekAction, saveShiftAction } from "../../../actions";

const uuid = (s?: string) => (s && /^[0-9a-f-]{36}$/.test(s) ? s : null);
const inMinutes = new Set(["daily_rest", "weekly_rest", "daily_max", "weekly_max", "overtime"]);
export default async function ManagePlanning({ searchParams }: { searchParams: Promise<{ unit?: string; week?: string; shift?: string; new?: string; emp?: string }> }) {
  const u = await requirePerm("planning.read"); const { t, locale } = await getI18n(); const sp = await searchParams;
  const units = await scopedUnits(u, "planning.read");
  // default: the closest small unit, not the whole group
  const unitId = units.some((x) => x.id === sp.unit) ? sp.unit! : (units.find((x) => x.id === u.unitId) ?? units.find((x) => x.type === "establishment") ?? units[0])!.id;
  const week = weekStart(isIsoDate(sp.week) ? sp.week : today(u.timezone));
  const p = await weekPlan(u, unitId, week).catch(() => null);
  if (!p) redirect("/forbidden");
  const tz = p.unit.timezone; const days = Array.from({ length: 7 }, (_, i) => addDays(week, i));
  const q = (o: Record<string, string>) => `/manage/planning?${new URLSearchParams({ unit: unitId, week, ...o })}`;
  const detail = uuid(sp.shift) ? await shiftDetail(u, sp.shift!, unitId) : null;
  const editing = detail?.shift; const creating = !editing && isIsoDate(sp.new) ? sp.new : null;
  const describe = (v: Violation) => t(`rule.${v.code}` as Key, { value: inMinutes.has(v.code) ? hm(v.value ?? 0) : v.value ?? 0, limit: inMinutes.has(v.code) ? hm(v.limit ?? 0) : v.limit ?? 0, date: fmtDate(v.date, locale, { weekday: "long", day: "numeric", month: "short" }) });
  const alerts = p.people.flatMap((e) => (p.violations.get(e.id) ?? []).map((v) => ({ e, v })));
  const blocking = alerts.filter((a) => a.v.severity === "blocking"), drafts = p.shifts.filter((s) => s.status === "draft").length;
  const chip = (s: (typeof p.shifts)[number]) => { const bad = s.employee_id && (p.violations.get(s.employee_id) ?? []).some((v) => v.severity === "blocking" && v.shiftIds.includes(s.id));
    return <Link key={s.id} href={q({ shift: s.id }) + "#edit"} className={cx("tnum mb-1 block rounded-md border px-1.5 py-1 text-xs hover:brightness-95", bad ? "border-bad bg-bad-soft text-bad" : s.status === "draft" ? "border-dashed border-sky bg-white text-sky" : "border-transparent bg-sky-soft text-night")}>{localTime(s.starts_at, tz)}–{localTime(s.ends_at, tz)}{bad && <span className="sr-only"> {t("plan.alert")}</span>}{s.org_unit_id !== unitId && <span className="block truncate text-[10px]">{s.unit_name}</span>}</Link>; };
  const cell = (emp: string | null, d: string) => p.shifts.filter((s) => s.employee_id === emp && localDate(s.starts_at, tz) === d);
  const opUnits = units.filter((x) => !["group", "subsidiary"].includes(x.type));
  return <>
    <PageHeader title={t("nav.manage_planning")} sub={p.unit.name}><PrintButton /></PageHeader>
    <form className="noprint mb-4 flex flex-wrap items-end gap-3"><input type="hidden" name="week" value={week} /><Field label={t("emp.unit")} className="w-full sm:w-72"><UnitSelect units={units} value={unitId} /></Field><button className={btn("ghost")}>{t("ui.show")}</button>
      <div className="flex items-center gap-2 sm:ml-auto"><Link className={btn("ghost")} href={q({ week: addDays(week, -7) })} aria-label={t("ui.previous")}>←</Link><span className="text-sm font-semibold">{t("ui.week_of", { date: fmtDate(week, locale) })}</span><Link className={btn("ghost")} href={q({ week: addDays(week, 7) })} aria-label={t("ui.next")}>→</Link></div></form>
    {!p.rules.legally_validated && <div className="noprint mb-4"><Notice tone="warn">{t("plan.rules_notice", { source: p.rules.source })}</Notice></div>}
    {p.requests.length > 0 && p.can.manage && <Card title={t("plan.requests")} className="noprint mb-4"><ul className="divide-y divide-line">{p.requests.map((r) => <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-2 text-sm"><span><span className="font-medium">{r.name}</span> · {fmtInstant(r.starts_at, locale, tz)} – {localTime(r.ends_at, tz)}<span className="block text-muted">{r.reason}</span></span><ActionForm inline decision action={decideReplacementAction} hidden={{ id: r.id }} /></li>)}</ul></Card>}
    {p.can.manage && (editing || creating) && <Card id="edit" title={editing ? t("plan.edit") : t("plan.new")} action={<Link href={q({})} className="inline-flex min-h-11 items-center text-sm text-sky underline">{t("ui.close")}</Link>} className="noprint mb-4 border-sky">
      <ActionForm key={editing?.id ?? `${creating}${sp.emp}`} action={saveShiftAction} submit={t("ui.save")} hidden={editing ? { id: editing.id } : undefined}><div className="grid gap-3 sm:grid-cols-4">
        <Field label={t("emp.unit")} className="sm:col-span-2"><UnitSelect units={opUnits.length ? opUnits : units} name="unitId" value={editing?.org_unit_id ?? unitId} required /></Field>
        <Field label={t("plan.person")} className="sm:col-span-2"><select name="employeeId" className="field" defaultValue={editing ? editing.employee_id ?? "" : sp.emp ?? ""}><option value="">{t("plan.open_shift")}</option>{p.people.map((e) => <option key={e.id} value={e.id}>{e.name} — {e.job_title}</option>)}</select></Field>
        <Field label={t("ui.date")}><input className="field" type="date" name="date" defaultValue={editing ? localDate(editing.starts_at, tz) : creating!} required /></Field><Field label={t("clock.start")}><input className="field" type="time" name="start" defaultValue={editing ? localTime(editing.starts_at, tz) : "09:00"} required /></Field><Field label={t("clock.end")} hint={t("plan.night_hint")}><input className="field" type="time" name="end" defaultValue={editing ? localTime(editing.ends_at, tz) : "17:00"} required /></Field><Field label={t("clock.break_min")}><input className="field" type="number" name="breakMinutes" min={0} max={240} defaultValue={editing?.break_minutes ?? 60} required /></Field>
        <Field label={t("plan.required_job")} className="sm:col-span-2"><select name="jobFamily" className="field" defaultValue={editing?.job_family ?? ""}><option value="">{t("plan.any_job")}</option>{JOB_FAMILIES.map((j) => <option key={j} value={j}>{t(`job.${j}` as Key)}</option>)}</select></Field><Field label={t("ui.note")} className="sm:col-span-2"><input className="field" name="note" maxLength={500} defaultValue={editing?.note ?? ""} /></Field></div></ActionForm>
      {editing && !editing.employee_id && <div className="mt-5"><h3 className="text-sm font-semibold">{t("plan.candidates")}</h3><p className="text-xs text-muted">{t("plan.candidates_text")}</p>{detail!.candidates.length ? <ul className="mt-2 divide-y divide-line">{detail!.candidates.map((c) => <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-1.5 text-sm"><span><span className="font-medium">{c.name}</span> <span className="text-muted">{c.job_title} · {t("plan.already", { time: hm(c.weekMinutes) })}</span>{c.warnings.map((w, i) => <span key={i} className="block text-xs text-warn">{describe(w)}</span>)}</span><ActionForm inline action={assignShiftAction} submit={t("plan.assign")} variant="ghost" hidden={{ id: editing.id, employeeId: c.id }} /></li>)}</ul> : <Empty>{t("plan.no_candidate")}</Empty>}</div>}
      {editing && <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3"><p className="text-xs text-muted">{detail!.log.map((l) => `${t(`plan.log.${l.op}` as Key)} ${fmtInstant(l.at, locale, tz)}`).join(" · ")}</p><ActionForm inline action={deleteShiftAction} submit={t("ui.delete")} variant="danger" confirm={t("plan.delete_confirm")} hidden={{ id: editing.id }} /></div>}
    </Card>}
    <Card className="p-0 sm:p-0"><div className="overflow-x-auto" tabIndex={0} role="region" aria-label={t("nav.manage_planning")}><table className="w-full min-w-[900px] table-fixed text-sm"><thead><tr className="border-b border-line text-left text-xs text-muted"><th scope="col" className="sticky left-0 z-10 w-32 bg-white sm:w-44 p-3 font-medium">{t("plan.person")}</th>{days.map((d) => { const h = p.holidays.find((x) => x.day === d); return <th key={d} scope="col" className={cx("p-2 font-medium first-letter:uppercase", h && "bg-warn-soft")}>{fmtDate(d, locale, { weekday: "short", day: "numeric", month: "short" })}{h && <span className="block truncate text-[10px] text-warn">{h.name}</span>}</th>; })}</tr></thead>
      <tbody className="divide-y divide-line">
        <tr className="bg-canvas"><th scope="row" className="sticky left-0 z-10 bg-canvas p-3 text-left font-medium">{t("plan.to_fill")}</th>{days.map((d) => <td key={d} className="p-1.5 align-top">{cell(null, d).map(chip)}{p.can.manage && <Link href={q({ new: d }) + "#edit"} aria-label={t("plan.add_on", { date: fmtDate(d, locale) })} className="noprint flex min-h-8 items-center justify-center rounded-md text-muted hover:bg-white hover:text-sky">+</Link>}</td>)}</tr>
        {p.people.map((e) => <tr key={e.id}><th scope="row" className="sticky left-0 z-10 bg-white p-3 text-left font-medium">{e.name}<span className="block truncate text-xs font-normal text-muted">{e.job_title}</span></th>{days.map((d) => { const a = p.absences.find((x) => x.employee_id === e.id && x.start_date <= d && x.end_date >= d); return <td key={d} className="p-1.5 align-top">{a && <span className={cx("mb-1 block rounded-md px-1.5 py-1 text-xs", a.status === "approved" ? "bg-ok-soft text-ok" : "bg-warn-soft text-warn")}>{a.status === "approved" ? t("plan.absent") : t("plan.absence_pending")}</span>}{cell(e.id, d).map(chip)}{p.can.manage && !(a?.status === "approved") && <Link href={q({ new: d, emp: e.id }) + "#edit"} aria-label={`${e.name}, ${t("plan.add_on", { date: fmtDate(d, locale) })}`} className="noprint flex min-h-8 items-center justify-center rounded-md text-line hover:bg-sky-soft hover:text-sky">+</Link>}</td>; })}</tr>)}
      </tbody></table></div>{p.people.length === 0 && <Empty>{t("emp.none")}</Empty>}</Card>
    {p.truncated && <p className="mt-2 text-sm text-warn">{t("plan.truncated")}</p>}
    <p className="mt-2 flex flex-wrap gap-4 text-xs text-muted"><span><span className="mr-1 inline-block size-3 rounded border border-dashed border-sky align-middle" />{t("plan.legend_draft")}</span><span><span className="mr-1 inline-block size-3 rounded bg-sky-light align-middle" />{t("plan.legend_published")}</span><span><span className="mr-1 inline-block size-3 rounded border border-bad bg-bad-soft align-middle" />{t("plan.legend_alert")}</span></p>
    <div className="noprint mt-4 grid gap-4 lg:grid-cols-2">
      <Card title={t("plan.alerts", { count: alerts.length })}>{alerts.length ? <ul className="space-y-2 text-sm">{alerts.map(({ e, v }, i) => <li key={i} className="flex gap-2"><Badge tone={v.severity === "blocking" ? "bad" : "warn"}>{t(`plan.${v.severity}` as Key)}</Badge><span><span className="font-medium">{e.name}</span> — {describe(v)}</span></li>)}</ul> : <Empty>{t("plan.no_alert")}</Empty>}</Card>
      {p.can.manage && <Card title={t("plan.publication")}><p className="text-sm text-muted">{t("plan.publication_text", { count: drafts })}</p>
        <ActionForm action={publishWeekAction} submit={t("plan.publish")} hidden={{ unitId, week }} className="mt-3">{blocking.length > 0 && (p.can.override ? <Field label={t("plan.justification")} hint={t("plan.justification_hint")}><textarea className="field" name="justification" minLength={10} maxLength={1000} /></Field> : <Notice tone="bad">{t("plan.no_override")}</Notice>)}</ActionForm>
        <div className="mt-5 flex flex-wrap gap-3 border-t border-line pt-4"><ActionForm inline action={proposeWeekAction} submit={t("plan.propose")} variant="ghost" hidden={{ unitId, week }} /><ActionForm inline action={copyWeekAction} submit={t("plan.copy")} variant="ghost" hidden={{ unitId, week }} /></div><p className="mt-2 text-xs text-muted">{t("plan.propose_text")}</p></Card>}
    </div>
  </>;
}
