import { redirect } from "next/navigation";
import { getI18n } from "@/i18n/server";
import { getPendingMfaUserId } from "@/server/auth";
import { AuthShell } from "../shell";
import { ActionForm, SubmitButton } from "@/components/forms";
import { Field, Input } from "@/components/ui/primitives";
import { mfaAction } from "../actions";

export default async function MfaPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { t } = await getI18n();
  if (!(await getPendingMfaUserId())) redirect("/auth/login");
  const { next } = await searchParams;
  return (
    <AuthShell title={t("auth.mfa.title")} subtitle={t("auth.mfa.subtitle")}>
      <ActionForm action={mfaAction} className="space-y-4">
        <input type="hidden" name="next" value={next ?? "/account"} />
        <Field label={t("auth.fields.code")} htmlFor="code"><Input id="code" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,7}" required autoFocus /></Field>
        <SubmitButton className="w-full">{t("auth.mfa.submit")}</SubmitButton>
      </ActionForm>
    </AuthShell>
  );
}
