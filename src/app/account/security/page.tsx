import QRCode from "qrcode";
import { getI18n } from "@/i18n/server";
import { requireUser } from "@/server/auth";
import { sql, withUser } from "@/server/db";
import { decrypt, otpauthUrl } from "@/server/crypto";
import { env } from "@/server/env";
import { Alert, Badge, Card, Field, Input, PageHeader } from "@/components/ui/primitives";
import { ActionForm, SubmitButton } from "@/components/forms";
import { formatDateTime } from "@/lib/utils";
import { changePasswordAction, confirmMfaAction, disableMfaAction, revokeSessionAction, startMfaAction } from "../actions";

export default async function SecurityPage({ searchParams }: { searchParams: Promise<{ mfa?: string }> }) {
  const user = await requireUser("/account/security");
  const { t, locale } = await getI18n();
  const sp = await searchParams;
  const sessions = await withUser(user.id, (tx) => tx<{ id: string; user_agent: string | null; created_at: Date; last_seen_at: Date }[]>`
    select id, user_agent, created_at, last_seen_at from auth_sessions where user_id = ${user.id} and revoked_at is null and expires_at > now() order by last_seen_at desc`);
  let setup: { svg: string; secret: string } | null = null;
  if (!user.mfaEnabled && sp.mfa === "setup") {
    const [row] = await sql<{ mfa_secret_enc: string | null }[]>`select mfa_secret_enc from users where id = ${user.id}`;
    if (row?.mfa_secret_enc) {
      const secret = decrypt(row.mfa_secret_enc, env.ENCRYPTION_KEY);
      setup = { secret, svg: await QRCode.toString(otpauthUrl(secret, user.email), { type: "svg", margin: 1 }) };
    }
  }
  const ua = (s: string | null) => (s ?? "—").replace(/\(([^)]*)\).*/, "($1)").slice(0, 80);
  return (
    <>
      <PageHeader title={t("account.security.title")} />
      <div className="space-y-6">
        <Card className="p-6">
          <h2 className="font-display text-xl">{t("account.security.password")}</h2>
          <ActionForm action={changePasswordAction} className="mt-4 grid max-w-md gap-4">
            <Field label={t("account.security.current")} htmlFor="current"><Input id="current" name="current" type="password" required autoComplete="current-password" /></Field>
            <Field label={t("account.security.new")} htmlFor="new" hint={t("auth.password.hint")}><Input id="new" name="new" type="password" required minLength={12} autoComplete="new-password" /></Field>
            <div><SubmitButton>{t("common.actions.save")}</SubmitButton></div>
          </ActionForm>
        </Card>

        <Card className="p-6">
          <div className="flex items-center gap-3"><h2 className="font-display text-xl">{t("account.security.mfa")}</h2><Badge tone={user.mfaEnabled ? "success" : "neutral"}>{user.mfaEnabled ? t("account.security.mfaOn") : t("account.security.mfaOff")}</Badge></div>
          {sp.mfa === "enabled" && user.mfaEnabled && <div className="mt-4"><Alert tone="success">{t("account.security.mfaEnabled")}</Alert></div>}
          {!user.mfaEnabled && !setup && <form action={startMfaAction} className="mt-4"><SubmitButton>{t("account.security.mfaEnable")}</SubmitButton></form>}
          {setup && (
            <div className="mt-4 grid gap-6 md:grid-cols-[200px_1fr]">
              <div className="rounded-xl bg-white p-2" dangerouslySetInnerHTML={{ __html: setup.svg }} />
              <div>
                <p className="text-sm">{t("account.security.mfaScan")}</p>
                <p className="mt-2 text-sm text-muted">{t("account.security.mfaSecret")} <code className="break-all rounded bg-surface-2 px-1">{setup.secret}</code></p>
                <ActionForm action={confirmMfaAction} className="mt-4 flex max-w-xs gap-2">
                  <Input name="code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required aria-label="Code" autoComplete="one-time-code" />
                  <SubmitButton>{t("account.security.mfaConfirm")}</SubmitButton>
                </ActionForm>
              </div>
            </div>
          )}
          {user.mfaEnabled && (
            <ActionForm action={disableMfaAction} className="mt-4 flex max-w-xs gap-2">
              <Input name="code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required aria-label="Code" autoComplete="one-time-code" />
              <SubmitButton variant="secondary">{t("account.security.mfaDisable")}</SubmitButton>
            </ActionForm>
          )}
        </Card>

        <Card className="p-6">
          <h2 className="font-display text-xl">{t("account.security.sessions")}</h2>
          <ul className="mt-4 divide-y divide-border">
            {sessions.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
                <div className="min-w-0 flex-1"><p className="font-medium">{ua(s.user_agent)}</p><p className="text-muted">{t("account.security.lastSeen")} : {formatDateTime(s.last_seen_at, locale)}</p></div>
                {s.id === user.sessionId ? <Badge tone="sage">{t("account.security.current_")}</Badge>
                  : <form action={revokeSessionAction}><input type="hidden" name="sessionId" value={s.id} /><SubmitButton variant="secondary">{t("account.security.revoke")}</SubmitButton></form>}
              </li>
            ))}
          </ul>
          {sessions.length > 1 && <form action={revokeSessionAction} className="mt-4"><input type="hidden" name="sessionId" value="others" /><SubmitButton variant="danger">{t("account.security.revokeAll")}</SubmitButton></form>}
        </Card>
      </div>
    </>
  );
}
