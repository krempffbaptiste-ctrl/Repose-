import { requireUser } from "@/server/auth";
import { balances, myLeave, myLedger } from "@/server/leave";
import { getI18n } from "@/i18n/server";
import { hasKey, type Key } from "@/i18n";
import { ActionForm } from "@/components/forms";
import { Badge, Card, Check, Empty, Field, Notice, PageHeader } from "@/components/ui";
import { fmtDate } from "@/lib/time";
import { cancelLeaveAction, requestLeaveAction } from "../../actions";

const LEAVE_TONE = { pending: "warn", approved: "ok", rejected: "bad", cancelled: "neutral" } as const;
export default async function Leave() {
  const u = await requireUser(); const { t, locale } = await getI18n();
  if (!u.employeeId) return <Notice>{t("home.no_employee")}</Notice>;
  const [b, l, moves] = await Promise.all([balances(u, u.employeeId), myLeave(u), myLedger(u)]);
  return <>
    <PageHeader title={t("nav.leave")} sub={t("leave.sub")} />
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-1"><Card title={t("leave.balances")}><ul className="space-y-3">{b.map((x) => <li key={x.leave_type} className="flex items-baseline justify-between"><span className="text-sm">{t(`leave.type.${x.leave_type}` as Key)}{x.pending > 0 && <span className="block text-xs text-muted">{t("leave.pending_days", { days: x.pending })}</span>}</span><span className="tnum text-xl font-semibold">{t("leave.days", { days: x.available })}</span></li>)}</ul>{moves.length > 0 && <details className="mt-3 border-t border-line pt-1"><summary className="flex min-h-11 cursor-pointer items-center text-sm text-sky">{t("leave.moves")}</summary><ul className="space-y-1.5 text-sm">{moves.map((m) => { const k = `ledger.${m.reason}`; return <li key={m.id} className="flex justify-between gap-3"><span>{t(`leave.type.${m.leave_type}` as Key)} · {hasKey(k) ? t(k, { month: m.accrual_month ? fmtDate(m.accrual_month, locale, { month: "long", year: "numeric" }) : "" }) : m.reason}</span><span className="tnum whitespace-nowrap">{m.delta > 0 ? "+" : ""}{m.delta.toLocaleString(locale)}</span></li>; })}</ul></details>}</Card>
        <Card title={t("leave.request")}><ActionForm action={requestLeaveAction} submit={t("leave.send")} resetOnOk className="space-y-3"><Field label={t("leave.type")}><select name="type" className="field">{l.types.map((x) => <option key={x.key} value={x.key}>{t(`leave.type.${x.key}` as Key)}</option>)}</select></Field>
          <div className="grid grid-cols-2 gap-3"><Field label={t("ui.from")}><input className="field" type="date" name="start" required /></Field><Field label={t("ui.to")}><input className="field" type="date" name="end" required /></Field></div><Check name="halfDay" label={t("leave.half_day")} /><Field label={t("ui.note")} hint={t("leave.note_hint")}><input className="field" name="note" maxLength={500} /></Field></ActionForm></Card></div>
      <Card title={t("leave.history")} className="self-start lg:col-span-2">{l.requests.length ? <ul className="divide-y divide-line">{l.requests.map((r) => <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><p className="font-medium">{t(`leave.type.${r.leave_type}` as Key)} · {t("leave.days", { days: Number(r.days) })}</p><p className="text-sm text-muted">{fmtDate(r.start_date, locale)}{r.end_date !== r.start_date && ` – ${fmtDate(r.end_date, locale)}`}{r.status === "pending" && ` · ${t(`leave.step.${r.steps[r.step]}` as Key)}`}</p>{l.decisions.filter((d) => d.request_id === r.id).map((d, i) => <p key={i} className="text-sm">« {d.comment} »</p>)}</div>
        <div className="flex items-center gap-3"><Badge tone={LEAVE_TONE[r.status as keyof typeof LEAVE_TONE]}>{t(`status.${r.status}` as Key)}</Badge>{r.status === "pending" && <ActionForm inline action={cancelLeaveAction} submit={t("ui.cancel")} variant="ghost" confirm={t("leave.cancel_confirm")} hidden={{ id: r.id }} />}</div></li>)}</ul> : <Empty>{t("leave.none")}</Empty>}</Card>
    </div>
  </>;
}
