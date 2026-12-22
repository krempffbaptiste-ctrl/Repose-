import type { Metadata } from "next";
import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { ActionForm, SubmitButton } from "@/components/forms";
import { Container, Field, Input, Select, Textarea } from "@/components/ui/primitives";
import { ConsentField, ContactFields } from "@/components/connect/form-fields";
import { PageIntro, TextLink } from "@/components/connect/ui";
import { MAX_UNITS, SEGMENTS } from "@/lib/connect";
import { formatMoney } from "@/lib/utils";
import { getCurrentUser } from "@/server/auth";
import { listProducts } from "@/server/connect/catalog";
import { requestAction } from "../actions";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("connect.quote.title"), description: t("connect.quote.lead") };
}
export default async function QuotePage({ searchParams }: { searchParams: Promise<{ modele?: string; secteur?: string }> }) {
  const { t, locale } = await getI18n();
  const [{ modele, secteur }, products, user] = await Promise.all([searchParams, listProducts(), getCurrentUser()]);
  return (
    <Container className="max-w-4xl">
      <PageIntro title={t("connect.quote.title")} lead={t("connect.quote.lead")}><TextLink href="/connect/configurateur">{t("connect.quote.configurator")}</TextLink></PageIntro>
      <ActionForm action={requestAction} className="relative mt-12 space-y-8">
        <input type="hidden" name="kind" value="quote" />
        <fieldset>
          <legend className="font-display text-2xl">{t("connect.quote.quantity")}</legend>
          <ul className="mt-4 divide-y divide-border border-y border-border">
            {products.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-4 py-4">
                <label htmlFor={`qty_${p.slug}`}><span className="font-medium">{p.name}</span><span className="block text-sm text-muted">{p.purchase_price_cents !== null && `${formatMoney(p.purchase_price_cents, p.currency, locale)} ${t("connect.price.excl")}`}{p.rental_price_cents !== null && ` · ${formatMoney(p.rental_price_cents, p.currency, locale)} ${t("connect.price.perMonth")}`}</span></label>
                <Input id={`qty_${p.slug}`} name={`qty_${p.slug}`} type="number" inputMode="numeric" min={0} max={MAX_UNITS} defaultValue={p.slug === modele ? 1 : 0} className="w-24 text-center" />
              </li>
            ))}
          </ul>
          <p className="mt-2 text-sm text-muted">{t("connect.price.indicative")}. {t("connect.quote.pickOne")}</p>
        </fieldset>
        <Field label={t("connect.quote.formula")} htmlFor="acquisition"><Select id="acquisition" name="acquisition" className="max-w-xs"><option value="purchase">{t("connect.price.purchase")}</option><option value="rental">{t("connect.price.rental")}</option></Select></Field>
        <div className="space-y-4"><ContactFields t={t} defaults={{ segment: SEGMENTS.find((s) => s === secteur), email: user?.email, name: user?.displayName }} /></div>
        <Field label={t("connect.quote.message")} htmlFor="message" hint={t("connect.quote.messageHint")}><Textarea id="message" name="message" maxLength={4000} /></Field>
        <ConsentField t={t} />
        <SubmitButton>{t("connect.quote.submit")}</SubmitButton>
      </ActionForm>
      <p className="mt-8 text-sm"><Link href="/connect/contact" className="underline underline-offset-4">{t("connect.cta.contact")}</Link></p>
    </Container>
  );
}
