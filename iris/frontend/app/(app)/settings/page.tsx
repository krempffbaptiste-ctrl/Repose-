"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth";
import { AppShell, LangSwitch } from "@/components/shell";
import { Badge, Button, Card, cx, ErrorNote, inputCls } from "@/components/ui";
import { api, ApiError } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import type { Plan, UserSettings } from "@/lib/types";

function Toggle({ label, help, checked, disabled, onChange }: { label: string; help?: string; checked: boolean; disabled?: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className={cx("flex items-start gap-3 py-2", disabled && "opacity-60")}>
      <input type="checkbox" className="mt-1 h-4 w-4 accent-[#2f7bff]" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span>
        <span className="block text-sm">{label}</span>
        {help && <span className="block text-xs text-muted">{help}</span>}
      </span>
    </label>
  );
}

export default function SettingsPage() {
  const { t } = useI18n();
  const router = useRouter();
  const { user, settings, refreshSettings } = useAuth();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [saved, setSaved] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [days, setDays] = useState<string>("");
  const [pw, setPw] = useState("");
  const [delErr, setDelErr] = useState<string | null>(null);

  useEffect(() => {
    api<{ plans: Plan[] }>("/api/plans").then((r) => setPlans(r.plans)).catch(() => undefined);
  }, []);
  useEffect(() => {
    setDays(settings?.retention_days ? String(settings.retention_days) : "");
  }, [settings?.retention_days]);

  async function save(patch: Partial<UserSettings> & { clear_retention?: boolean }) {
    setErr(null);
    try {
      await api("/api/settings", { method: "PUT", json: patch });
      await refreshSettings();
      setSaved(true);
      setTimeout(() => setSaved(false), 1500);
    } catch {
      setErr(t("common.error"));
    }
  }

  async function deleteAccount() {
    setDelErr(null);
    if (!window.confirm(t("common.confirm_delete"))) return;
    try {
      await api("/api/auth/delete-account", { method: "POST", json: { password: pw } });
      router.replace("/");
    } catch (e) {
      setDelErr(e instanceof ApiError && e.status === 403 ? t("auth.invalid_credentials") : t("common.error"));
    }
  }

  if (!settings) return null;
  return (
    <AppShell>
      <div className="mb-5 flex items-center gap-3">
        <h1 className="text-2xl font-semibold">{t("set.title")}</h1>
        {saved && <Badge tone="ok">{t("set.saved")}</Badge>}
      </div>
      {err && <ErrorNote>{err}</ErrorNote>}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title={t("set.language")}>
          <div className="inline-block">
            <LangSwitch persist />
          </div>
        </Card>
        <Card title={t("set.privacy")}>
          <Toggle label={t("set.strip_gps")} checked={settings.strip_gps_on_upload} onChange={(v) => save({ strip_gps_on_upload: v })} />
          <Toggle label={t("set.strip_all")} checked={settings.strip_all_exif_on_upload} onChange={(v) => save({ strip_all_exif_on_upload: v })} />
          <Toggle
            label={t("set.cloud")}
            help={settings.cloud_ai_configured ? `${t("set.cloud_help")} (${settings.cloud_ai_model})` : t("set.cloud_not_configured")}
            checked={settings.cloud_ai_enabled}
            disabled={!settings.cloud_ai_configured && !settings.cloud_ai_enabled}
            onChange={(v) => save({ cloud_ai_enabled: v })}
          />
          <Toggle label={t("set.training")} help={t("set.training_help")} checked={settings.allow_training_use} onChange={(v) => save({ allow_training_use: v })} />
        </Card>
        <Card title={t("set.retention")}>
          <div className="flex flex-wrap items-center gap-2">
            <input
              className={cx(inputCls, "w-28!")}
              type="number"
              min={1}
              max={3650}
              value={days}
              placeholder="∞"
              onChange={(e) => setDays(e.target.value)}
              aria-label={t("set.retention_days")}
            />
            <span className="text-sm text-muted">{t("set.retention_days")}</span>
            <Button variant="subtle" disabled={!days || Number(days) < 1 || Number(days) > 3650} onClick={() => save({ retention_days: Number(days) })}>
              {t("common.save")}
            </Button>
            <Button variant="ghost" disabled={settings.retention_days === null} onClick={() => save({ clear_retention: true })}>
              {t("set.retention_forever")}
            </Button>
          </div>
          <p className="mt-2 text-xs text-muted">
            {settings.retention_days === null ? t("set.retention_forever") : `${settings.retention_days} ${t("set.retention_days")}`} — {t("set.retention_help")}
          </p>
        </Card>
        <Card title={t("set.plans")}>
          <p className="mb-3 text-xs text-warn">{t("set.payment_disabled")}</p>
          <ul className="divide-y divide-line text-sm">
            {plans.map((p) => (
              <li key={p.code} className="flex items-center justify-between gap-3 py-2">
                <span>
                  <span className="font-medium">{p.name}</span>
                  {p.code === user.plan && (
                    <span className="ml-2">
                      <Badge tone="electric">{t("set.current_plan")}</Badge>
                    </span>
                  )}
                  <span className="block text-xs text-muted">
                    {p.monthly_analyses === null ? t("landing.unlimited") : `${p.monthly_analyses} ${t("landing.per_month")}`} · {p.max_upload_mb} MB
                  </span>
                </span>
                <span className="text-right text-xs text-muted">
                  {p.price_cents === null ? t("landing.price_tbd") : `${(p.price_cents / 100).toFixed(2)} ${p.currency}`}
                  {p.is_hypothesis && (
                    <span className="ml-2">
                      <Badge tone="warn">{t("common.hypothesis")}</Badge>
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </Card>
        <Card title={t("set.danger")} className="border-danger/40 lg:col-span-2">
          <div className="flex flex-wrap items-end gap-3">
            <label className="space-y-1">
              <span className="text-xs text-muted">{t("set.delete_confirm_pw")}</span>
              <input className={cx(inputCls, "w-72!")} type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} />
            </label>
            <Button variant="danger" disabled={!pw} onClick={deleteAccount}>
              {t("set.delete_account")}
            </Button>
          </div>
          {delErr && <ErrorNote>{delErr}</ErrorNote>}
        </Card>
      </div>
    </AppShell>
  );
}
