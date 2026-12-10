import { getI18n } from "@/i18n/server";
import { integrations } from "@/server/env";

/** Social sign-in is shown but disabled until OAuth credentials are configured (honest state). */
export async function OAuthButtons() {
  const { t } = await getI18n();
  const items = [["google", integrations.oauthGoogle], ["apple", integrations.oauthApple]] as const;
  return (
    <div className="mb-6">
      <div className="grid gap-2">
        {items.map(([k, enabled]) => (
          <button key={k} type="button" disabled={!enabled} title={enabled ? undefined : t("auth.oauth.notConfigured")} aria-describedby={`oauth-${k}-hint`}
            className="h-11 rounded-full border border-border text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50">
            {t(`auth.oauth.${k}`)}
          </button>
        ))}
      </div>
      <p id="oauth-google-hint" className="mt-2 text-xs text-muted"><span id="oauth-apple-hint">{t("auth.oauth.notConfigured")}</span></p>
      <div className="mt-5 flex items-center gap-3 text-xs text-muted"><span className="h-px flex-1 bg-border" />{t("auth.oauth.or")}<span className="h-px flex-1 bg-border" /></div>
    </div>
  );
}
