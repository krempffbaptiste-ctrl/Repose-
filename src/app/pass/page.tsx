import { SimulationBadge } from "@/components/simulation-badge";
import { integrations } from "@/server/env";
import type { Metadata } from "next";
import Link from "next/link";
import { Check } from "lucide-react";
import { getI18n } from "@/i18n/server";
import { getCurrentUser } from "@/server/auth";
import { withUser } from "@/server/db";
import { membershipPlans } from "@/server/catalog";
import { Alert, Badge, Container } from "@/components/ui/primitives";
import { buttonVariants } from "@/components/ui/button";
import { SubmitButton } from "@/components/forms";
import { cn, formatMoney, tr } from "@/lib/utils";
import { subscribeAction } from "./actions";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: `${t("pass.eyebrow")} — ${t("pass.title")}`, description: t("pass.lead"), alternates: { canonical: "/pass" } };
}

const KINDS = ["toilet", "shower", "locker_room"] as const;

/** Spending monthly credits at checkout is planned (FEATURES_STATUS: plan_credits) — flagged wherever credits are listed. */
const CREDIT_RE = /cr[ée]dit/i;

export default async function PassPage({ searchParams }: { searchParams: Promise<{ error?: string; activated?: string }> }) {
  const sp = await searchParams;
  const { t, locale } = await getI18n();
  const [plans, user] = await Promise.all([membershipPlans(), getCurrentUser()]);
  const current = user ? (await withUser(user.id, (tx) => tx<{ key: string; status: string }[]>`
    select p.key, s.status from subscriptions s join membership_plans p on p.id = s.plan_id where s.user_id = ${user.id} and s.status in ('active','past_due','pending_payment') order by s.created_at desc limit 1`))[0] : undefined;
  const price = (p: (typeof plans)[number]) => (p.price_cents === 0 ? t("pass.free") : formatMoney(p.price_cents, p.currency, locale));
  const errKey = sp.error && ["already_subscribed", "invalid_items"].includes(sp.error) ? sp.error : "generic";

  return (
    <>
      <section className="ambience-sleep text-paper">
        <Container className="py-20 md:py-24">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] opacity-80">{t("pass.eyebrow")}</p>
          <h1 className="mt-4 max-w-3xl font-display text-4xl md:text-6xl">{t("pass.title")}</h1>
          <p className="mt-5 max-w-2xl text-lg opacity-90">{t("pass.lead")}</p>
        </Container>
      </section>
      <Container className="py-12">
        <div className="space-y-3">
          <Alert tone="warning">{t("pass.hypothesis")}</Alert>
          {!integrations.stripe && <SimulationBadge label={t("common.simulation.payment")} />}
          {sp.error && <Alert tone="danger">{t(`pass.errors.${errKey}`)}</Alert>}
          {sp.activated && <Alert tone="success">{t("pass.activated")}</Alert>}
          {current && <Alert>{t("pass.current")} : <strong>{current.key.toUpperCase()}</strong> — <Link href="/account/subscription" className="underline underline-offset-4">{t("pass.manage")}</Link></Alert>}
        </div>

        <ul className="mt-10 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {plans.map((p) => {
            const isCurrent = current?.key === p.key;
            const featured = p.key === "premium";
            return (
              <li key={p.key} id={`plan-${p.key}`} className={cn("flex scroll-mt-24 flex-col rounded-[1.5rem] border p-6", featured ? "border-night bg-night text-paper dark:border-sky" : "border-border bg-surface")}>
                <div className="flex items-center justify-between gap-2"><h2 className="text-sm font-semibold tracking-[0.18em]">{tr(p.name, locale)}</h2><Badge tone={featured ? "oak" : "neutral"}>{t(`pass.audience.${p.audience}`)}</Badge></div>
                <p className="mt-4 font-display text-4xl">{price(p)}{p.price_cents > 0 && <span className="text-sm opacity-70"> {t("pass.perMonth")}</span>}</p>
                <ul className="mt-5 flex-1 space-y-2 text-sm">{(p.benefits[locale] ?? p.benefits.en ?? []).map((b) => <li key={b} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /><span>{b}{CREDIT_RE.test(b) && <> <Badge tone={featured ? "oak" : "warning"}>{t("common.comingSoon")}</Badge></>}</span></li>)}</ul>
                {p.audience === "student" && <p className="mt-3 text-xs opacity-80">{t("pass.studentNote")}</p>}
                {p.audience === "business" && <p className="mt-3 text-xs opacity-80">{t("pass.businessNote")} <Link href="/business" className="underline">{t("pass.seeBusiness")}</Link></p>}
                <div className="mt-6">
                  {isCurrent ? <Link href="/account/subscription" className={cn(buttonVariants({ variant: "secondary" }), "w-full")}>{t("pass.current")}</Link>
                    : user ? <form action={subscribeAction}><input type="hidden" name="plan" value={p.key} /><SubmitButton className="w-full" variant={featured ? "accent" : "primary"}>{t("pass.subscribe", { plan: tr(p.name, locale) })}</SubmitButton></form>
                    : <Link href={`/auth/login?next=${encodeURIComponent(`/pass#plan-${p.key}`)}`} className={cn(buttonVariants({ variant: featured ? "accent" : "primary" }), "w-full")}>{t("pass.loginToSubscribe")}</Link>}
                </div>
              </li>
            );
          })}
        </ul>

        <h2 className="mt-16 font-display text-3xl">{t("pass.compare")}</h2>
        <div className="mt-6 overflow-x-auto rounded-[1.25rem] border border-border bg-surface">
          <table className="w-full min-w-[720px] text-sm">
            <caption className="sr-only">{t("pass.compare")}</caption>
            <thead><tr className="border-b border-border text-left"><th scope="col" className="p-3">{t("pass.feature")}</th>{plans.map((p) => <th key={p.key} scope="col" className="p-3">{tr(p.name, locale)}</th>)}</tr></thead>
            <tbody>
              <tr className="border-b border-border"><th scope="row" className="p-3 text-left font-normal text-muted">{t("pass.price")}</th>{plans.map((p) => <td key={p.key} className="p-3">{price(p)}</td>)}</tr>
              <tr className="border-b border-border"><th scope="row" className="p-3 text-left font-normal text-muted">{t("pass.credits")} <Badge tone="warning">{t("common.comingSoon")}</Badge></th>{plans.map((p) => <td key={p.key} className="p-3">{p.monthly_credit_cents ? formatMoney(p.monthly_credit_cents, p.currency, locale) : t("pass.none")}</td>)}</tr>
              <tr className="border-b border-border"><th scope="row" className="p-3 text-left font-normal text-muted">{t("pass.discount")}</th>{plans.map((p) => <td key={p.key} className="p-3">{p.discount_pct ? `−${p.discount_pct} %` : t("pass.none")}</td>)}</tr>
              {KINDS.map((k) => <tr key={k} className="border-b border-border"><th scope="row" className="p-3 text-left font-normal text-muted">{t("pass.included")} — {t(`access.kind.${k}`)}</th>{plans.map((p) => <td key={p.key} className="p-3">{p.included_access[k]?.per_month ?? t("pass.none")}</td>)}</tr>)}
              <tr><th scope="row" className="p-3 text-left font-normal text-muted">{t("pass.priority")}</th>{plans.map((p) => <td key={p.key} className="p-3">{p.priority_booking ? t("pass.yes") : t("pass.no")}</td>)}</tr>
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-muted">{t("pass.quotasNote")}</p>

        <h2 className="mt-16 font-display text-3xl">{t("pass.faqTitle")}</h2>
        <div className="mt-6 divide-y divide-border rounded-[1.25rem] border border-border bg-surface">
          {[1, 2, 3, 4].map((i) => (
            <details key={i} className="group p-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">{t(`pass.faq.q${i}`)}<span aria-hidden className="text-xl leading-none text-muted transition group-open:rotate-45">+</span></summary>
              <p className="mt-3 text-sm text-muted">{t(`pass.faq.a${i}`)}</p>
            </details>
          ))}
        </div>
      </Container>
    </>
  );
}
