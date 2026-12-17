"use client";
import { Cloud, Cpu, Lock, ScanEye } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { LangSwitch } from "@/components/shell";
import { Badge, Card, LinkButton, Logo } from "@/components/ui";
import { api } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { type EngineInfo, MODES, type Plan } from "@/lib/types";

export default function Landing() {
  const { t } = useI18n();
  const [engines, setEngines] = useState<EngineInfo[] | null>(null);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [apiDown, setApiDown] = useState(false);

  useEffect(() => {
    api<{ engines: EngineInfo[] }>("/api/engines")
      .then((r) => setEngines(r.engines))
      .catch(() => setApiDown(true));
    api<{ plans: Plan[] }>("/api/plans")
      .then((r) => setPlans(r.plans))
      .catch(() => undefined);
  }, []);

  return (
    <div className="grid-bg min-h-dvh">
      <header className="mx-auto flex max-w-6xl items-center gap-4 px-5 py-5">
        <Logo />
        <div className="flex-1" />
        <LangSwitch />
        <LinkButton href="/login" variant="ghost">
          {t("nav.login")}
        </LinkButton>
      </header>

      <section className="mx-auto max-w-6xl px-5 pb-16 pt-10 sm:pt-20">
        <p className="mb-4 text-xs font-semibold tracking-[0.4em] text-cyan">{t("brand.tagline")}</p>
        <h1 className="max-w-3xl text-4xl font-semibold leading-tight sm:text-6xl">{t("landing.title")}</h1>
        <p className="mt-6 max-w-2xl text-lg text-muted">{t("landing.subtitle")}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <LinkButton href="/register">
            <ScanEye size={18} /> {t("landing.cta")}
          </LinkButton>
          <LinkButton href="/login" variant="ghost">
            {t("nav.open_app")}
          </LinkButton>
        </div>
        <p className="mt-6 flex items-center gap-2 text-sm text-muted">
          <Lock size={14} aria-hidden="true" /> {t("landing.privacy")}
        </p>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-14">
        <h2 className="mb-1 text-lg font-semibold">{t("landing.engines")}</h2>
        <p className="mb-4 text-sm text-muted">{t("landing.engines_note")}</p>
        {apiDown && <p className="text-sm text-danger">API unreachable — start the backend (see README).</p>}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(engines ?? []).map((e) => (
            <Card key={e.id} className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-sm font-semibold">
                  {e.kind === "cloud" ? <Cloud size={16} className="text-cyan" /> : <Cpu size={16} className="text-electric" />}
                  {e.name}
                </span>
                <Badge tone={e.available ? "ok" : "warn"}>{e.available ? t("common.available") : t("common.unavailable")}</Badge>
              </div>
              <p className="text-xs text-muted">{e.description}</p>
              <p className="text-[11px] text-muted/80">
                {e.kind === "cloud" ? t("common.cloud") : t("common.local")} · {e.license}
                {!e.available && ` · ${e.reason}`}
              </p>
            </Card>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-14">
        <h2 className="mb-4 text-lg font-semibold">{t("landing.modes")}</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {MODES.map((m) => (
            <div key={m} className="rounded-xl border border-line bg-panel/60 p-3">
              <p className="text-sm font-semibold">{t(`mode.${m}`)}</p>
              <p className="mt-1 text-xs text-muted">{t(`modedesc.${m}`)}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-20">
        <h2 className="mb-1 text-lg font-semibold">{t("landing.plans")}</h2>
        <p className="mb-4 text-sm text-muted">{t("landing.plans_note")}</p>
        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {plans.map((p) => (
            <div key={p.code} className="rounded-xl border border-line bg-panel/60 p-3">
              <p className="text-sm font-semibold">{p.name}</p>
              <p className="mt-1 text-xs text-muted">{p.audience}</p>
              <p className="mt-3 text-xs">
                {p.monthly_analyses === null ? t("landing.unlimited") : `${p.monthly_analyses} ${t("landing.per_month")}`}
              </p>
              <p className="mt-1 text-xs text-muted">{p.price_cents === null ? t("landing.price_tbd") : `${(p.price_cents / 100).toFixed(2)} ${p.currency}`}</p>
              {p.is_hypothesis && (
                <span className="mt-2 inline-block">
                  <Badge tone="warn">{t("common.hypothesis")}</Badge>
                </span>
              )}
            </div>
          ))}
        </div>
      </section>
      <footer className="border-t border-line py-6 text-center text-xs text-muted">
        IRIS VISION AI · <Link href="/register" className="underline">{t("nav.register")}</Link>
      </footer>
    </div>
  );
}
