import { requireUser } from "@/server/auth";
import { redirect } from "next/navigation";
import { expenseBoard, type Expense } from "@/server/expenses";
import { getI18n } from "@/i18n/server";
import type { Key } from "@/i18n";
import { ActionForm } from "@/components/forms";
import { Badge, Card, Empty, Field, Notice, PageHeader } from "@/components/ui";
import { fmtDate } from "@/lib/time";
import { decideExpenseAction, reimburseAction } from "../../../actions";

export default async function ManageExpenses() {
  const u = await requireUser(); if (!u.perms.has("expenses.approve") && !u.perms.has("expenses.pay")) redirect("/forbidden");
  const { t, locale } = await getI18n(); const rows = await expenseBoard(u); const of = (...s: string[]) => rows.filter((r) => s.includes(r.status));
  const line = (r: Expense) => <div><p className="font-medium">{r.name} · <span className="tnum">{(r.amount_cents / 100).toLocaleString(locale, { style: "currency", currency: r.currency })}</span></p><p className="text-sm text-muted">{r.description} · {t(`exp.cat.${r.category}` as Key)} · {fmtDate(r.spent_on, locale)} · {r.unit_name} · <a className="text-sky underline" href={`/api/documents/${r.document_id}`}>{t("exp.receipt")}</a></p></div>;
  const list = (title: Key, items: Expense[], act: (r: Expense) => React.ReactNode) => <Card title={t(title)}>{items.length ? <ul className="divide-y divide-line">{items.map((r) => <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3">{line(r)}{act(r)}</li>)}</ul> : <Empty>{t("exp.none_here")}</Empty>}</Card>;
  return <><PageHeader title={t("nav.manage_expenses")} sub={t("exp.manage_sub")} /><div className="space-y-4">
    {u.perms.has("expenses.approve") && list("exp.to_decide", of("pending"), (r) => <ActionForm decision action={decideExpenseAction} hidden={{ id: r.id }}><Field label={t("exp.comment")}><input className="field" name="comment" maxLength={500} /></Field></ActionForm>)}
    {u.perms.has("expenses.pay") && <><Notice>{t("exp.no_transfer")}</Notice>{list("exp.to_pay", of("approved"), (r) => <ActionForm inline action={reimburseAction} submit={t("exp.mark_paid")} variant="ghost" confirm={t("exp.mark_confirm")} hidden={{ id: r.id }} />)}</>}
    {list("exp.recent", of("reimbursed", "rejected").slice(-50).reverse(), (r) => <Badge tone={r.status === "reimbursed" ? "ok" : "bad"}>{t(`exp.status.${r.status}` as Key)}</Badge>)}</div></>;
}
