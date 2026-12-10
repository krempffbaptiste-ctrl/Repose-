import { getI18n } from "@/i18n/server";
import { AuthShell } from "../shell";
import { ActionForm, SubmitButton } from "@/components/forms";
import { Field, Input } from "@/components/ui/primitives";
import { forgotAction } from "../actions";

export default async function ForgotPage() {
  const { t } = await getI18n();
  return (
    <AuthShell title={t("auth.forgot.title")} subtitle={t("auth.forgot.subtitle")}>
      <ActionForm action={forgotAction} className="space-y-4">
        <Field label={t("auth.fields.email")} htmlFor="email"><Input id="email" name="email" type="email" autoComplete="email" required /></Field>
        <SubmitButton className="w-full">{t("auth.forgot.submit")}</SubmitButton>
      </ActionForm>
    </AuthShell>
  );
}
