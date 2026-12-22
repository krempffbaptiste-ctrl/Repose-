import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { integrations } from "@/server/env";
import { ActionForm } from "@/components/forms";
import { Field, Notice } from "@/components/ui";
import { forgotAction } from "../../actions";

export default async function Forgot() {
  const { t } = await getI18n();
  return <><h1 className="text-2xl font-semibold">{t("auth.forgot")}</h1><p className="mt-2 text-sm text-muted">{t("auth.forgot_text")}</p>
    {!integrations.email && <div className="mt-4"><Notice tone="warn">{t("sim.email")}</Notice></div>}
    <ActionForm action={forgotAction} submit={t("auth.send_link")} className="mt-6"><Field label={t("auth.email")}><input className="field" type="email" name="email" autoComplete="username" required /></Field></ActionForm>
    <Link href="/login" className="mt-4 inline-flex min-h-11 items-center text-sm text-sky underline">{t("auth.back")}</Link></>;
}
