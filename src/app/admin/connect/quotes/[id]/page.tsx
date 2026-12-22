import Link from "next/link";
import { notFound } from "next/navigation";
import { getI18n } from "@/i18n/server";
import { ActionForm, SubmitButton } from "@/components/forms";
import { Alert, Badge, Card, Field, Input, Textarea } from "@/components/ui/primitives";
import { TotalsTable } from "@/components/connect/totals";
import { formatDateTime } from "@/lib/utils";
import { requireUser } from "@/server/auth";
import { adminQuote } from "@/server/connect/admin";
import { getSettings } from "@/server/connect/catalog";
import { AddressDetails } from "../../address";
import { quoteStatusAction, sendQuoteAction } from "../../actions";

export default async function AdminQuotePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { t, locale } = await getI18n();
  const u = await requireUser(), k = "connectAdmin.quotes";
  const [r, settings] = await Promise.all([adminQuote(u.id, id), getSettings()]);
  if (!r) notFound();
  const { quote: q, lines } = r, open = ["new", "in_review", "sent"].includes(q.status);
  const eur = (c: number | null) => (c === null ? "" : (c / 100).toFixed(2));
  const statusButton = (s: string, label: string) => <ActionForm key={s} action={quoteStatusAction}><input type="hidden" name="id" value={q.id} /><input type="hidden" name="status" value={s} /><SubmitButton variant="secondary" className="h-9">{label}</SubmitButton></ActionForm>;
  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-3"><div><h1 className="font-display text-3xl">{q.reference}</h1><p className="text-muted">{t(`connect.request.kinds.${q.kind}`)} · {formatDateTime(q.created_at, locale)}</p></div><Badge>{t(`connect.request.status.${q.status}`)}</Badge></div>
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="p-5 text-sm"><h2 className="mb-2 font-semibold">{t(`${k}.contact`)}</h2><p>{q.establishment}</p><p className="text-muted">{t(`connect.form.segments.${q.segment}`)}</p><p className="mt-2">{q.contact_name}</p><p><a className="underline" href={`mailto:${q.email}`}>{q.email}</a></p>{q.phone && <p><a className="underline" href={`tel:${q.phone.replace(/[^+0-9]/g, "")}`}>{q.phone}</a></p>}{q.vat_number && <p>{q.vat_number}</p>}</Card>
        <Card className="p-5 text-sm"><h2 className="mb-2 font-semibold">{t("connect.form.billing")}</h2><AddressDetails a={q.billing} t={t} /></Card>
        <Card className="p-5 text-sm"><h2 className="mb-2 font-semibold">{t("connect.form.delivery")}</h2><AddressDetails a={q.delivery} t={t} /></Card>
      </div>
      {(q.message || q.customization) && <Card className="mt-6 p-5 text-sm"><h2 className="mb-2 font-semibold">{t(`${k}.project`)}</h2>{q.customization && <p>{q.customization}</p>}{q.message && <p className="mt-2 whitespace-pre-line">{q.message}</p>}</Card>}
      {lines.length > 0 && <Card className="mt-6 p-5"><TotalsTable t={t} locale={locale} lines={lines} currency={q.currency} rental={q.acquisition === "rental"} vatRate={q.vat_rate} subtotal={q.subtotal_cents} shipping={q.shipping_cents} hasUnpriced={q.has_unpriced} /></Card>}
      {q.kind === "quote" && open && <Card className="mt-6 p-5"><h2 className="font-display text-xl">{t(`${k}.price`)}</h2>
        {q.indicative && <div className="mt-3"><Alert tone="warning">{t(`${k}.indicativeWarn`)}</Alert></div>}
        <ActionForm key={`${q.status}-${q.sent_at?.getTime()}`} action={sendQuoteAction} className="mt-5 space-y-4"><input type="hidden" name="id" value={q.id} />
          <div className="grid gap-4 sm:grid-cols-2">{lines.map((l) => <Field key={l.id} label={t(`${k}.lineUnit`, { label: `${l.quantity} × ${l.label}` })} htmlFor={`line_${l.id}`}><Input id={`line_${l.id}`} name={`line_${l.id}`} required inputMode="decimal" defaultValue={eur(l.unit_cents)} /></Field>)}
            <Field label={t(`${k}.shipping`)} htmlFor="shipping"><Input id="shipping" name="shipping" required inputMode="decimal" defaultValue={eur(q.shipping_cents)} /></Field>
            <Field label={t(`${k}.valid`)} htmlFor="valid"><Input id="valid" name="valid" type="number" min={1} max={365} required defaultValue={settings.quote_validity_days} /></Field></div>
          <Field label={t(`${k}.message`)} htmlFor="message"><Textarea id="message" name="message" maxLength={3000} defaultValue={q.seller_message ?? ""} /></Field>
          <SubmitButton>{t(`${k}.${q.status === "sent" ? "resend" : "send"}`)}</SubmitButton></ActionForm></Card>}
      {open && <div className="mt-6 flex flex-wrap gap-3">{q.status === "new" && statusButton("in_review", t(`${k}.review`))}{q.kind === "quote" ? statusButton("cancelled", t(`${k}.cancel`)) : statusButton("closed", t(`${k}.close`))}</div>}
      {q.order_id && <p className="mt-6"><Link href={`/admin/connect/orders/${q.order_id}`} className="underline">{t("connect.request.viewOrder")}</Link></p>}
    </>
  );
}
