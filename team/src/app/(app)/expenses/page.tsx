import { requireUser } from "@/server/auth";
import { EXPENSE_CATEGORIES, myExpenses } from "@/server/expenses";
import { getI18n } from "@/i18n/server";
import type { Key } from "@/i18n";
import { ActionForm } from "@/components/forms";
import { Badge, Card, Empty, Field, Notice, PageHeader, type Tone } from "@/components/ui";
import { fmtDate, today } from "@/lib/time";
import { cancelExpenseAction, expenseAction } from "../../actions";

const TONE: Record<string, Tone> = { pending: "warn", approved: "info", reimbursed: "ok", rejected: "bad", cancelled: "neutral" };
export default async function Expenses() {
  const u = await requireUser(); const { t, locale } = await getI18n(); if (!u.employeeId) return <Notice>{t("home.no_employee")}</Notice>;
  const rows = await myExpenses(u);
  return <><PageHeader title={t("nav.expenses")} sub={t("exp.sub")} /><div className="grid gap-4 lg:grid-cols-3">
    <Card title={t("exp.new")} className="self-start"><ActionForm action={expenseAction} submit={t("ui.send")} resetOnOk className="space-y-3"><Field label={t("doc.category")}><select name="category" className="field">{EXPENSE_CATEGORIES.map((c) => <option key={c} value={c}>{t(`exp.cat.${c}` as Key)}</option>)}</select></Field>
      <div className="grid grid-cols-2 gap-3"><Field label={t("exp.date")}><input className="field" type="date" name="spentOn" max={today(u.timezone)} required /></Field><Field label={t("exp.amount")}><input className="field" name="amount" inputMode="decimal" pattern="\d{1,9}([.,]\d{1,2})?" required /></Field></div>
      <Field label={t("exp.description")}><input className="field" name="description" maxLength={300} required /></Field><Field label={t("exp.receipt")} hint={t("exp.receipt_hint")}><input className="field" type="file" name="file" accept=".pdf,.png,.jpg,.jpeg" required /></Field></ActionForm></Card>
    <Card title={t("exp.history")} className="self-start lg:col-span-2">{rows.length ? <ul className="divide-y divide-line">{rows.map((r) => <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><p className="font-medium">{r.description} · <span className="tnum">{(r.amount_cents / 100).toLocaleString(locale, { style: "currency", currency: r.currency })}</span></p><p className="text-sm text-muted">{t(`exp.cat.${r.category}` as Key)} · {fmtDate(r.spent_on, locale)} · <a className="text-sky underline" href={`/api/documents/${r.document_id}`}>{t("exp.receipt")}</a></p>{r.comment && <p className="text-sm">« {r.comment} »</p>}</div>
      <div className="flex items-center gap-3"><Badge tone={TONE[r.status]}>{t(`exp.status.${r.status}` as Key)}</Badge>{r.status === "pending" && <ActionForm inline action={cancelExpenseAction} submit={t("ui.cancel")} variant="ghost" hidden={{ id: r.id }} />}</div></li>)}</ul> : <Empty>{t("exp.none")}</Empty>}</Card></div></>;
}
