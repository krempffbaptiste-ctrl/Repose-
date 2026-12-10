import { getI18n } from "@/i18n/server";
import { requireUser } from "@/server/auth";
import { withUser } from "@/server/db";
import { Alert, Card, Field, Input, PageHeader } from "@/components/ui/primitives";
import { buttonVariants } from "@/components/ui/button";
import { ActionForm, SubmitButton } from "@/components/forms";
import { formatDateTime } from "@/lib/utils";
import { CONSENT_PURPOSES } from "@/lib/consents";
import { consentsAction, deleteAccountAction } from "../actions";

export default async function PrivacyPage() {
  const user = await requireUser("/account/privacy");
  const { t, locale } = await getI18n();
  const history = await withUser(user.id, (tx) => tx<{ purpose: string; granted: boolean; policy_version: string; created_at: Date }[]>`
    select purpose, granted, policy_version, created_at from consent_records where user_id = ${user.id} order by created_at desc limit 50`);
  const current = (p: string) => history.find((h) => h.purpose === p)?.granted ?? false;
  const label = (p: string) => { const k = `account.privacy.${p}`; const v = t(k); return v === k ? p : v; };
  return (
    <>
      <PageHeader title={t("account.privacy.title")} />
      <div className="space-y-6">
        <Card className="p-6">
          <h2 className="font-display text-xl">{t("account.privacy.consents")}</h2>
          <p className="mt-2 text-sm text-muted">{t("account.privacy.consentText")}</p>
          <ActionForm action={consentsAction} className="mt-4 space-y-3">
            {CONSENT_PURPOSES.map((p) => <label key={p} className="flex items-start gap-3 text-sm"><input type="checkbox" name={p} defaultChecked={current(p)} className="mt-0.5 h-4 w-4" />{t(`account.privacy.${p}`)}</label>)}
            <SubmitButton>{t("account.privacy.save")}</SubmitButton>
          </ActionForm>
          <details className="mt-6 text-sm"><summary className="cursor-pointer font-medium">{t("account.privacy.history")}</summary>
            <ul className="mt-2 space-y-1 text-muted">{history.map((h, i) => <li key={i}>{formatDateTime(h.created_at, locale)} — {label(h.purpose)} : {h.granted ? t("common.labels.yes") : t("common.labels.no")} (v{h.policy_version})</li>)}</ul>
          </details>
        </Card>
        <Card className="p-6">
          <h2 className="font-display text-xl">{t("account.privacy.export")}</h2>
          <p className="mt-2 text-sm text-muted">{t("account.privacy.exportText")}</p>
          <a href="/api/account/export" className={buttonVariants({ variant: "secondary", className: "mt-4" })} download>{t("account.privacy.exportCta")}</a>
        </Card>
        <Card className="p-6">
          <h2 className="font-display text-xl">{t("account.privacy.retention")}</h2>
          <p className="mt-2 text-sm text-muted">{t("account.privacy.retentionText")}</p>
        </Card>
        <Card className="border-danger/40 p-6">
          <h2 className="font-display text-xl">{t("account.privacy.delete")}</h2>
          <div className="mt-3"><Alert tone="warning">{t("account.privacy.deleteText")}</Alert></div>
          <ActionForm action={deleteAccountAction} className="mt-4 grid max-w-sm gap-3">
            <Field label={t("account.privacy.deleteConfirm")} htmlFor="confirm"><Input id="confirm" name="confirm" required autoComplete="off" /></Field>
            <div><SubmitButton variant="danger">{t("account.privacy.deleteCta")}</SubmitButton></div>
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
