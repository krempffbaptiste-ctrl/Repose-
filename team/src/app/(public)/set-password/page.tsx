import { getI18n } from "@/i18n/server";
import { ActionForm } from "@/components/forms";
import { Field } from "@/components/ui";
import { setPasswordAction } from "../../actions";

export default async function SetPassword({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { t } = await getI18n();
  return <><h1 className="text-2xl font-semibold">{t("auth.choose_password")}</h1><p className="mt-2 text-sm text-muted">{t("auth.password_rule")}</p>
    <ActionForm action={setPasswordAction} submit={t("ui.save")} className="mt-6 space-y-4" hidden={{ token: (await searchParams).token ?? "" }}>
      <Field label={t("auth.new_password")}><input className="field" type="password" name="password" autoComplete="new-password" minLength={12} required /></Field>
      <Field label={t("auth.confirm_password")}><input className="field" type="password" name="confirm" autoComplete="new-password" minLength={12} required /></Field>
    </ActionForm></>;
}
