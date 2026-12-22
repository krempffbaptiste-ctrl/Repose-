import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getI18n } from "@/i18n/server";
import { ActionForm, SubmitButton } from "@/components/forms";
import { PrintButton } from "@/components/print-button";
import { Alert, Badge, Card, Container } from "@/components/ui/primitives";
import { buttonVariants } from "@/components/ui/button";
import { TotalsTable } from "@/components/connect/totals";
import { formatDateTime } from "@/lib/utils";
import { getCurrentUser } from "@/server/auth";
import { integrations } from "@/server/env";
import { withUser } from "@/server/db";
import { getQuote, quoteBlockers } from "@/server/connect/quotes";
import { acceptQuoteAction, claimAction, declineQuoteAction } from "../../espace/actions";

// the link contains the secret that opens the request: never indexed, never sent to another site
export const metadata: Metadata = { title: "Demande", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default async function RequestPage({ params, searchParams }: { params: Promise<{ reference: string }>; searchParams: Promise<{ k?: string; envoye?: string }> }) {
  const { reference } = await params;
  const { k, envoye } = await searchParams;
  const token = typeof k === "string" ? k : null;
  const [{ t, locale }, user] = await Promise.all([getI18n(), getCurrentUser()]);
  const r = await getQuote(reference, { token, userId: user?.id });
  if (!r) notFound();
  const { quote: q, lines } = r;
  const open = q.status === "sent" && !q.expired;
  const blockers = open ? await quoteBlockers(q) : [];
  const canDecide = open && user && q.customer_id ? Boolean((await withUser(user.id, (tx) => tx<{ ok: boolean }[]>`select app.connect_is_buyer(${q.customer_id}) as ok`))[0]?.ok) : false;
  const back = `/connect/devis/${q.reference}${token ? `?k=${token}` : ""}`;
  return (
    <Container className="max-w-4xl pt-10 md:pt-14">
      {envoye && token && <div className="mb-8"><Alert tone="success" title={t("connect.request.sentTitle")}>{integrations.email ? t("connect.request.sentText", { email: q.email }) : t("connect.request.emailSimulated")}</Alert></div>}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div><h1 className="font-display text-3xl md:text-4xl">{t("connect.request.title", { ref: q.reference })}</h1><p className="mt-2 text-muted">{t(`connect.request.kinds.${q.kind}`)} · {q.establishment} · {formatDateTime(q.created_at, locale)}</p></div>
        <Badge tone={q.status === "accepted" ? "success" : q.status === "sent" && !q.expired ? "sage" : "neutral"}>{t(`connect.request.status.${q.expired && q.status === "sent" ? "expired" : q.status}`)}</Badge>
      </div>
      {q.seller_message && <Card className="mt-8 p-6"><h2 className="font-semibold">{t("connect.request.message")}</h2><p className="mt-2 whitespace-pre-line">{q.seller_message}</p></Card>}
      {lines.length > 0 && <section className="mt-8">
        <div className="mb-5"><Alert tone={open && q.indicative ? "warning" : "info"}>{open || q.status === "accepted" ? (q.indicative ? t("connect.request.indicativeNotice") : q.valid_until ? t("connect.request.validUntil", { date: formatDateTime(`${q.valid_until}T12:00:00Z`, locale, "UTC", { dateStyle: "long" }) }) : "") : t("connect.request.estimateNotice")}</Alert></div>
        <p className="mb-3 text-sm">{t("connect.quote.formula")} : <strong>{t(`connect.request.formulas.${q.acquisition}`)}</strong></p>
        <TotalsTable t={t} locale={locale} lines={lines} currency={q.currency} rental={q.acquisition === "rental"} vatRate={q.vat_rate} subtotal={q.subtotal_cents} shipping={q.shipping_cents} hasUnpriced={q.has_unpriced} />
      </section>}
      {(q.customization || q.message) && <dl className="mt-8 grid gap-6 sm:grid-cols-2">{q.customization && <div><dt className="font-semibold">{t("connect.request.customization")}</dt><dd className="mt-1 text-muted">{q.customization}</dd></div>}{q.message && <div><dt className="font-semibold">{t("connect.request.yourMessage")}</dt><dd className="mt-1 whitespace-pre-line text-muted">{q.message}</dd></div>}</dl>}
      {q.expired && q.status === "sent" && <p className="mt-6">{t("connect.request.expiredNote")}</p>}
      <div className="mt-10 space-y-6 print:hidden">
        {open && blockers.length > 0 && <Alert title={t("connect.request.acceptBlocked")}><ul className="list-disc pl-5">{blockers.map((b) => <li key={b}>{t(`connect.request.acceptBlockers.${b}`)}</li>)}</ul></Alert>}
        {canDecide && <div className="flex flex-wrap items-start gap-3">
          {blockers.length === 0 && <ActionForm action={acceptQuoteAction}><input type="hidden" name="quoteId" value={q.id} /><p className="mb-3 max-w-xl text-sm text-muted">{t("connect.request.acceptNote")} <Link href="/connect/cgv" className="underline">{t("connect.nav.terms")}</Link></p><SubmitButton>{t("connect.request.accept")}</SubmitButton></ActionForm>}
          <ActionForm action={declineQuoteAction} className={blockers.length === 0 ? "self-end" : undefined}><input type="hidden" name="quoteId" value={q.id} /><SubmitButton variant="secondary">{t("connect.request.decline")}</SubmitButton></ActionForm>
        </div>}
        {q.order_id && user && q.customer_id && <Link href={`/connect/espace/commandes/${q.order_id}`} className={buttonVariants()}>{t("connect.request.viewOrder")}</Link>}
        {!q.customer_id && token && <Card className="p-6"><h2 className="font-display text-xl">{t("connect.request.claimTitle")}</h2><p className="mb-4 mt-1 text-muted">{t("connect.request.claimText")}</p>
          {user ? <ActionForm action={claimAction}><input type="hidden" name="reference" value={q.reference} /><input type="hidden" name="token" value={token} /><SubmitButton>{t("connect.request.claim")}</SubmitButton></ActionForm> : <Link href={`/connect/connexion?next=${encodeURIComponent(back)}`} className={buttonVariants()}>{t("connect.request.login")}</Link>}</Card>}
        {lines.length > 0 && <PrintButton label={t("connect.request.print")} />}
      </div>
    </Container>
  );
}
