import Link from "next/link";
import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { AuthShell } from "../shell";
import { ActionForm, SubmitButton } from "@/components/forms";
import { Field, Input } from "@/components/ui/primitives";
import { loginAction } from "../actions";
import { OAuthButtons } from "../oauth";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("common.nav.login"), robots: { index: false } };
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { t } = await getI18n();
  const { next } = await searchParams;
  return (
    <AuthShell title={t("auth.login.title")} subtitle={t("auth.login.subtitle")}>
      <OAuthButtons />
      <ActionForm action={loginAction} className="space-y-4">
        <input type="hidden" name="next" value={next ?? "/account"} />
        <Field label={t("auth.fields.email")} htmlFor="email"><Input id="email" name="email" type="email" autoComplete="email" required /></Field>
        <Field label={t("auth.fields.password")} htmlFor="password"><Input id="password" name="password" type="password" autoComplete="current-password" required /></Field>
        <SubmitButton className="w-full">{t("auth.login.submit")}</SubmitButton>
      </ActionForm>
      <div className="mt-5 flex justify-between text-sm">
        <Link href="/auth/forgot" className="underline">{t("auth.login.forgot")}</Link>
        <Link href={`/auth/register${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="underline">{t("auth.login.noAccount")}</Link>
      </div>
    </AuthShell>
  );
}
