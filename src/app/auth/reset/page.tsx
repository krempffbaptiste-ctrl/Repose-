import { getI18n } from "@/i18n/server";
import { AuthShell } from "../shell";
import { ActionForm, SubmitButton } from "@/components/forms";
import { Field, Input } from "@/components/ui/primitives";
import { resetAction } from "../actions";

export default async function ResetPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { t } = await getI18n();
  const { token } = await searchParams;
  return (
    <AuthShell title={t("auth.reset.title")}>
      <ActionForm action={resetAction} className="space-y-4">
        <input type="hidden" name="token" value={token ?? ""} />
        <Field label={t("auth.fields.newPassword")} htmlFor="password" hint={t("auth.password.hint")}><Input id="password" name="password" type="password" autoComplete="new-password" minLength={12} required /></Field>
        <SubmitButton className="w-full">{t("auth.reset.submit")}</SubmitButton>
      </ActionForm>
    </AuthShell>
  );
}
