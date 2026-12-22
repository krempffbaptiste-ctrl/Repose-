import QRCode from "qrcode";
import { listDevices, requireUser, startMfa } from "@/server/auth";
import { otpauthUrl } from "@/server/crypto";
import { getI18n } from "@/i18n/server";
import { ActionForm } from "@/components/forms";
import { Badge, Card, Field, Notice, PageHeader, Tabs } from "@/components/ui";
import { fmtInstant } from "@/lib/time";
import { mfaConfirmAction, mfaDisableAction, passwordAction, revokeDeviceAction } from "../../../actions";

export default async function Security({ searchParams }: { searchParams: Promise<{ setup?: string }> }) {
  const u = await requireUser({ allowUnenrolled: true }); const { t, locale } = await getI18n();
  const setup = !u.mfaEnabled && (u.mustEnrolMfa || (await searchParams).setup === "1");
  const secret = setup ? await startMfa(u.id) : null;
  const svg = secret ? await QRCode.toString(otpauthUrl(secret, u.email), { type: "svg", margin: 1 }) : null;
  const devices = await listDevices(u.id, u.sessionId);
  const code = <Field label={t("auth.code")}><input className="field tnum" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} required /></Field>;
  return <>
    <PageHeader title={t("security.title")} />
    {u.mustEnrolMfa ? <div className="mb-4"><Notice tone="warn" title={t("security.must_enrol")}>{t("security.must_enrol_text")}</Notice></div> : <Tabs label={t("nav.profile")} items={[{ href: "/profile", label: t("profile.file"), active: false }, { href: "/profile/security", label: t("security.title"), active: true }]} />}
    <div className="grid gap-4 lg:grid-cols-2">
      <Card title={t("security.mfa")} action={<Badge tone={u.mfaEnabled ? "ok" : "warn"}>{u.mfaEnabled ? t("ui.on") : t("ui.off")}</Badge>}>
        {u.mfaEnabled ? <><p className="text-sm text-muted">{t("security.mfa_active")}</p><details className="mt-3"><summary className="flex min-h-11 cursor-pointer items-center text-sm text-bad underline">{t("security.mfa_disable")}</summary><ActionForm action={mfaDisableAction} submit={t("security.mfa_disable")} variant="danger">{code}</ActionForm></details></>
          : svg && secret ? <><ol className="list-decimal space-y-1 pl-5 text-sm"><li>{t("security.mfa_step1")}</li><li>{t("security.mfa_step2")}</li></ol><div className="my-4 w-44" role="img" aria-label={t("security.qr")} dangerouslySetInnerHTML={{ __html: svg }} /><p className="text-xs text-muted">{t("security.manual")} <code className="break-all select-all text-ink">{secret}</code></p><ActionForm action={mfaConfirmAction} submit={t("security.mfa_enable")} className="mt-3">{code}</ActionForm></>
          : <><p className="text-sm text-muted">{t("security.mfa_text")}</p><a href="/profile/security?setup=1" className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-sky underline">{t("security.mfa_enable")}</a></>}
      </Card>
      {!u.mustEnrolMfa && <><Card title={t("security.password")}><ActionForm action={passwordAction} submit={t("ui.save")} resetOnOk className="space-y-3"><Field label={t("security.current")}><input className="field" type="password" name="current" autoComplete="current-password" required /></Field><Field label={t("auth.new_password")} hint={t("auth.password_rule")}><input className="field" type="password" name="password" autoComplete="new-password" minLength={12} required /></Field><Field label={t("auth.confirm_password")}><input className="field" type="password" name="confirm" autoComplete="new-password" minLength={12} required /></Field></ActionForm></Card>
        <Card title={t("security.devices")} className="lg:col-span-2"><ul className="divide-y divide-line text-sm">{devices.map((d) => <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 py-2"><span><span className="font-medium">{d.label}</span> <span className="text-muted">{t("security.last_seen", { date: fmtInstant(d.last_seen_at, locale, u.timezone) })}</span></span>{d.current ? <Badge tone="info">{t("security.this_device")}</Badge> : d.revoked_at ? <Badge>{t("security.revoked")}</Badge> : <ActionForm inline action={revokeDeviceAction} submit={t("ui.revoke")} variant="danger" hidden={{ id: d.id }} />}</li>)}</ul><p className="mt-3 text-xs text-muted">{t("security.devices_note")}</p></Card></>}
    </div>
  </>;
}
