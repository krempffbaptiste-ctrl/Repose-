import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getI18n } from "@/i18n/server";
import { loginAction } from "@/app/auth/actions";
import { ConnectAuthShell } from "@/components/connect/auth-shell";
import { ActionForm, SubmitButton } from "@/components/forms";
import { Field, Input } from "@/components/ui/primitives";
import { safeNext } from "@/lib/safe-redirect";
import { getCurrentUser } from "@/server/auth";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("connect.nav.login"), robots: { index: false } };
}
export default async function ConnectLogin({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { t } = await getI18n();
  const next = safeNext((await searchParams).next, "/connect/espace");
  if (await getCurrentUser()) redirect(next);
  return (
    <ConnectAuthShell title={t("connect.auth.loginTitle")} text={t("connect.auth.loginText")} imageAlt={t("connect.render")}>
      <ActionForm action={loginAction} className="space-y-4">
        <input type="hidden" name="next" value={next} />
        <Field label={t("auth.fields.email")} htmlFor="email"><Input id="email" name="email" type="email" autoComplete="email" required /></Field>
        <Field label={t("auth.fields.password")} htmlFor="password"><Input id="password" name="password" type="password" autoComplete="current-password" required /></Field>
        <SubmitButton className="w-full">{t("auth.login.submit")}</SubmitButton>
      </ActionForm>
      <div className="mt-6 flex flex-wrap justify-between gap-3 text-sm"><Link href="/auth/forgot" className="underline underline-offset-4">{t("connect.auth.forgot")}</Link><Link href={`/connect/inscription?next=${encodeURIComponent(next)}`} className="underline underline-offset-4">{t("connect.auth.noAccount")}</Link></div>
    </ConnectAuthShell>
  );
}
