import Link from "next/link";
import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { AuthShell } from "../shell";
import { ActionForm, SubmitButton } from "@/components/forms";
import { Field, Input } from "@/components/ui/primitives";
import { registerAction } from "../actions";
import { OAuthButtons } from "../oauth";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("common.nav.register"), robots: { index: false } };
}

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string; ref?: string }> }) {
  const { t } = await getI18n();
  const { next, ref } = await searchParams;
  return (
    <AuthShell title={t("auth.register.title")} subtitle={t("auth.register.subtitle")}>
      <OAuthButtons />
      <ActionForm action={registerAction} className="space-y-4">
        <input type="hidden" name="next" value={next ?? "/account"} />
        <div className="grid grid-cols-2 gap-3">
          <Field label={t("auth.fields.firstName")} htmlFor="firstName"><Input id="firstName" name="firstName" autoComplete="given-name" required maxLength={80} /></Field>
          <Field label={`${t("auth.fields.lastName")} (${t("common.labels.optional")})`} htmlFor="lastName"><Input id="lastName" name="lastName" autoComplete="family-name" maxLength={80} /></Field>
        </div>
        <Field label={t("auth.fields.email")} htmlFor="email"><Input id="email" name="email" type="email" autoComplete="email" required /></Field>
        <Field label={t("auth.fields.password")} htmlFor="password" hint={t("auth.password.hint")}><Input id="password" name="password" type="password" autoComplete="new-password" minLength={12} required /></Field>
        <Field label={t("auth.register.referral")} htmlFor="referral"><Input id="referral" name="referral" defaultValue={ref ?? ""} maxLength={40} /></Field>
        <label className="flex items-start gap-3 text-sm"><input type="checkbox" name="terms" required className="mt-1 h-4 w-4" /> <span>{t("auth.register.terms")} <span className="whitespace-nowrap">(<Link href="/legal/terms" target="_blank" rel="noopener" className="underline">{t("auth.register.termsLink")}<span className="sr-only"> {t("auth.register.newTab")}</span></Link> · <Link href="/legal/privacy" target="_blank" rel="noopener" className="underline">{t("auth.register.privacyLink")}<span className="sr-only"> {t("auth.register.newTab")}</span></Link>)</span></span></label>
        <label className="flex items-start gap-3 text-sm text-muted"><input type="checkbox" name="marketing" className="mt-1 h-4 w-4" /> {t("auth.register.marketing")}</label>
        <SubmitButton className="w-full">{t("auth.register.submit")}</SubmitButton>
      </ActionForm>
      <p className="mt-5 text-sm">{t("auth.register.hasAccount")} <Link href="/auth/login" className="underline">{t("auth.login.submit")}</Link></p>
    </AuthShell>
  );
}
