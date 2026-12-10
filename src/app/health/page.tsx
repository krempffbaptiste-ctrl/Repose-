import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck, Stethoscope } from "lucide-react";
import { getI18n } from "@/i18n/server";
import { getCurrentUser } from "@/server/auth";
import { PROFESSIONS, searchPractitioners } from "@/server/health";
import { Alert, Badge, Card, Container, EmptyState, Input, Label, PageHeader, Select } from "@/components/ui/primitives";
import { Button, buttonVariants } from "@/components/ui/button";
import { formatMoney, tr } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: `${t("health.universe.eyebrow")} — ${t("health.search.title")}`, description: t("health.universe.intro") };
}

type SP = { profession?: string; location?: string; language?: string; q?: string };

export default async function HealthPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const { t, locale } = await getI18n();
  const [all, results, user] = await Promise.all([searchPractitioners(), searchPractitioners(sp), getCurrentUser()]);
  const locations = [...new Map(all.filter((p) => p.location_slug).map((p) => [p.location_slug!, p.location_name!])).entries()];
  const languages = [...new Set(all.flatMap((p) => p.languages))].sort();
  const langName = (l: string) => { try { return new Intl.DisplayNames([locale], { type: "language" }).of(l) ?? l; } catch { return l; } };
  return (
    <Container className="py-10">
      <PageHeader eyebrow={t("health.universe.eyebrow")} title={t("health.universe.title")} description={t("health.universe.intro")}>
        {user && <Link href="/health/appointments" className={buttonVariants({ variant: "secondary" })}>{t("health.universe.myAppointments")}</Link>}
      </PageHeader>
      <Alert tone="warning" title={t("health.universe.emergencyTitle")}>{t("health.universe.emergency")}</Alert>

      <section aria-labelledby="principles" className="mt-8">
        <h2 id="principles" className="mb-3 font-display text-2xl">{t("health.universe.principles")}</h2>
        <ul className="grid gap-3 md:grid-cols-2">
          {(["noRecord", "separation", "noDiagnosis", "payOnSite", "teleconsult"] as const).map((k) => (
            <li key={k}><Card className="flex h-full gap-3 p-4 text-sm"><ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden />{t(`health.universe.${k}`)}</Card></li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="search" className="mt-12">
        <h2 id="search" className="mb-4 font-display text-2xl">{t("health.search.title")}</h2>
        <form className="grid gap-3 rounded-2xl border border-border bg-surface p-4 md:grid-cols-5" role="search">
          <div><Label htmlFor="profession">{t("health.search.profession")}</Label>
            <Select id="profession" name="profession" defaultValue={sp.profession ?? ""}><option value="">{t("health.search.allProfessions")}</option>{PROFESSIONS.map((p) => <option key={p} value={p}>{t(`health.professions.${p}`)}</option>)}</Select></div>
          <div><Label htmlFor="location">{t("health.search.location")}</Label>
            <Select id="location" name="location" defaultValue={sp.location ?? ""}><option value="">{t("health.search.allLocations")}</option>{locations.map(([slug, name]) => <option key={slug} value={slug}>{name}</option>)}</Select></div>
          <div><Label htmlFor="language">{t("health.search.language")}</Label>
            <Select id="language" name="language" defaultValue={sp.language ?? ""}><option value="">{t("health.search.anyLanguage")}</option>{languages.map((l) => <option key={l} value={l}>{langName(l)}</option>)}</Select></div>
          <div><Label htmlFor="q">{t("health.search.q")}</Label><Input id="q" name="q" defaultValue={sp.q ?? ""} maxLength={60} /></div>
          <div className="flex items-end"><Button type="submit" className="w-full">{t("health.search.submit")}</Button></div>
        </form>
        <p className="mt-4 text-sm text-muted" role="status">{t(results.length === 1 ? "health.search.results_one" : "health.search.results_other", { n: results.length })}</p>
        {!results.length ? <div className="mt-4"><EmptyState title={t("health.search.empty")} /></div> : (
          <ul className="mt-4 grid gap-4 md:grid-cols-2">
            {results.map((p) => (
              <li key={p.id}>
                <Card className="flex h-full flex-col p-5">
                  <div className="flex items-start gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-surface-2"><Stethoscope className="h-5 w-5" aria-hidden /></span>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-display text-xl">{p.display_name}</h3>
                      <p className="text-sm text-muted">{t(`health.professions.${p.profession}`)} · {p.location_name ?? "—"}</p>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {p.is_demo ? <Badge tone="sand">{t("health.search.verifiedDemo")}</Badge> : <Badge tone="success">{t("health.search.verified")}</Badge>}
                    {p.is_demo && <Badge tone="sand">{t("health.search.demo")}</Badge>}
                    {p.languages.map((l) => <Badge key={l}>{langName(l)}</Badge>)}
                  </div>
                  <p className="mt-3 line-clamp-3 text-sm text-muted">{tr(p.bio, locale)}</p>
                  <p className="mt-3 text-sm">{t("health.search.consultation", { min: p.consultation_min })} · {t("health.search.fee", { amount: formatMoney(p.fee_cents, p.currency, locale) })}</p>
                  <div className="mt-auto pt-4"><Link href={`/health/practitioners/${p.id}`} className={buttonVariants({ variant: "secondary" })}>{t("health.search.see")}</Link></div>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>
    </Container>
  );
}
