import Link from "next/link";
import { requirePerm } from "@/server/auth";
import { leaveBoard } from "@/server/leave";
import { getI18n } from "@/i18n/server";
import type { Key } from "@/i18n";
import { ActionForm } from "@/components/forms";
import { Badge, btn, Card, Empty, Field, PageHeader, Table, Td } from "@/components/ui";
import { addDays, addMonths, fmtDate, isIsoDate, monthStart, today } from "@/lib/time";
import { decideLeaveAction } from "../../../actions";

export default async function ManageLeave({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const u = await requirePerm("leave.read", "leave.approve", "leave.hr"); const { t, locale } = await getI18n(); const sp = await searchParams;
  const month = monthStart(isIsoDate(sp.month) ? sp.month : today(u.timezone));
  const b = await leaveBoard(u, month, addDays(addMonths(month, 1), -1));
  return <>
    <PageHeader title={t("nav.manage_leave")} sub={t("leave.manage_sub")} />
    <Card title={t("leave.to_decide", { count: b.pending.length })}>{b.pending.length ? <ul className="divide-y divide-line">{b.pending.map((r) => <li key={r.id} className="grid gap-3 py-4 lg:grid-cols-2"><div><p className="font-medium">{r.name} <span className="font-normal text-muted">· {r.unit_name}</span></p><p className="text-sm">{t(`leave.type.${r.leave_type}` as Key)} · {fmtDate(r.start_date, locale)} – {fmtDate(r.end_date, locale)} · {t("leave.days", { days: Number(r.days) })}</p>{r.note && <p className="text-sm text-muted">{r.note}</p>}{r.conflicts > 0 && <p className="mt-1 text-sm text-warn">{t("leave.conflicts", { count: r.conflicts })}</p>}</div>
      <ActionForm decision action={decideLeaveAction} hidden={{ id: r.id }}><Field label={t("leave.comment")}><input className="field" name="comment" maxLength={500} /></Field></ActionForm></li>)}</ul> : <Empty>{t("leave.nothing")}</Empty>}</Card>
    <div className="mt-6 mb-3 flex items-center gap-2"><Link className={btn("ghost")} href={`/manage/leave?month=${addMonths(month, -1)}`} aria-label={t("ui.previous")}>←</Link><h2 className="font-semibold first-letter:uppercase">{fmtDate(month, locale, { month: "long", year: "numeric" })}</h2><Link className={btn("ghost")} href={`/manage/leave?month=${addMonths(month, 1)}`} aria-label={t("ui.next")}>→</Link></div>
    <Card title={t("leave.calendar")}>{b.absences.length ? <Table label={t("leave.calendar")} head={[t("plan.person"), t("emp.unit"), t("ui.from"), t("ui.to"), t("leave.type"), t("ui.status")]}>{b.absences.map((a) => <tr key={a.request_id}><Td className="font-medium">{a.name}</Td><Td>{a.unit_name}</Td><Td>{fmtDate(a.start_date, locale)}</Td><Td>{fmtDate(a.end_date, locale)}</Td><Td>{a.leave_type ? t(`leave.type.${a.leave_type}` as Key) : t("leave.masked")}</Td><Td><Badge tone={a.status === "approved" ? "ok" : "warn"}>{t(`status.${a.status}` as Key)}</Badge></Td></tr>)}</Table> : <Empty>{t("leave.no_absence")}</Empty>}</Card>
  </>;
}
