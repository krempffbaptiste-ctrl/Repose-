import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getI18n } from "@/i18n/server";
import { registerAction } from "@/app/auth/actions";
import { ConnectAuthShell } from "@/components/connect/auth-shell";
import { ActionForm, SubmitButton } from "@/components/forms";
import { Field, Input } from "@/components/ui/primitives";
import { safeNext } from "@/lib/safe-redirect";
import { getCurrentUser } from "@/server/auth";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("connect.auth.registerTitle"), robots: { index: false } };
}
export default async function ConnectRegister({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { t } = await getI18n();
  const next = safeNext((await searchParams).next, "/connect/espace");
  if (await getCurrentUser()) redirect(next);
  const doc = (href: string, key: string) => <Link href={href} target="_blank" className="underline">{t(key)}<span className="sr-only"> {t("auth.register.newTab")}</span></Link>;
  return (
    <ConnectAuthShell title={t("connect.auth.registerTitle")} text={t("connect.auth.registerText")} imageAlt={t("connect.render")}>
      <ActionForm action={registerAction} className="space-y-4">
        <input type="hidden" name="next" value={next} />
        <div className="grid grid-cols-2 gap-3">
          <Field label={t("auth.fields.firstName")} htmlFor="firstName"><Input id="firstName" name="firstName" autoComplete="given-name" required maxLength={80} /></Field>
          <Field label={t("auth.fields.lastName")} htmlFor="lastName"><Input id="lastName" name="lastName" autoComplete="family-name" maxLength={80} /></Field>
        </div>
        <Field label={t("connect.form.email")} htmlFor="email"><Input id="email" name="email" type="email" autoComplete="email" required /></Field>
        <Field label={t("auth.fields.password")} htmlFor="password" hint={t("auth.password.hint")}><Input id="password" name="password" type="password" autoComplete="new-password" minLength={12} required /></Field>
        <div className="flex items-start gap-3 text-sm"><input id="terms" type="checkbox" name="terms" required className="mt-1 h-4 w-4 shrink-0" /><p><label htmlFor="terms">{t("auth.register.terms")}</label> ({doc("/legal/terms", "auth.register.termsLink")} · {doc("/legal/privacy", "auth.register.privacyLink")})</p></div>
        <SubmitButton className="w-full">{t("auth.register.submit")}</SubmitButton>
      </ActionForm>
      <p className="mt-6 text-sm"><Link href={`/connect/connexion?next=${encodeURIComponent(next)}`} className="underline underline-offset-4">{t("connect.auth.hasAccount")}</Link></p>
    </ConnectAuthShell>
  );
}
