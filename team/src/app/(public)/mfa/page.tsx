import { redirect } from "next/navigation";
import { getPendingMfa } from "@/server/auth";
import { getI18n } from "@/i18n/server";
import { ActionForm } from "@/components/forms";
import { Field } from "@/components/ui";
import { mfaAction } from "../../actions";

export default async function Mfa({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (!(await getPendingMfa())) redirect("/login");
  const { t } = await getI18n();
  return <><h1 className="text-2xl font-semibold">{t("auth.mfa_title")}</h1><p className="mt-2 text-sm text-muted">{t("auth.mfa_text")}</p>
    <ActionForm action={mfaAction} submit={t("ui.confirm")} className="mt-6" hidden={{ next: (await searchParams).next ?? "/" }}>
      <Field label={t("auth.code")}><input className="field tnum tracking-[0.3em]" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} required autoFocus /></Field>
    </ActionForm></>;
}
