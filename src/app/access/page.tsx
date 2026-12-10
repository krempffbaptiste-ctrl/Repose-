import Link from "next/link";
import type { Metadata } from "next";
import { QrCode, ChevronRight } from "lucide-react";
import { getI18n } from "@/i18n/server";
import { requireUser } from "@/server/auth";
import { myGrants } from "@/server/grants";
import { Alert, Badge, Card, Container, EmptyState, PageHeader } from "@/components/ui/primitives";
import { buttonVariants } from "@/components/ui/button";
import { SimulationBadge } from "@/components/simulation-badge";
import { formatDateTime } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("access.title"), robots: { index: false } };
}

export default async function AccessPage() {
  const { t, locale } = await getI18n();
  const user = await requireUser("/access");
  const grants = await myGrants(user.id);
  const active = grants.filter((g) => g.status === "active");
  const past = grants.filter((g) => g.status !== "active");
  const row = (g: (typeof grants)[number]) => (
    <li key={g.id}>
      <Link href={`/access/${g.id}`} className="block">
        <Card className="flex items-center gap-4 p-4 transition hover:border-foreground/30">
          <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${g.status === "active" ? "bg-primary text-primary-foreground" : "bg-surface-2 text-muted"}`}><QrCode className="h-6 w-6" aria-hidden /></span>
          <div className="min-w-0 flex-1">
            <p className="font-semibold">{t(`access.kind.${g.kind}`)}{g.resource_name ? ` · ${g.resource_name}` : ""}</p>
            <p className="truncate text-sm text-muted">{g.location_name} · {t("access.validFrom", { from: formatDateTime(g.valid_from, locale, g.timezone) })} {t("access.validUntil", { until: formatDateTime(g.valid_until, locale, g.timezone, { timeStyle: "short" }) })}</p>
          </div>
          <Badge tone={g.status === "active" ? "success" : "neutral"}>{t(`access.status.${g.status}`)}</Badge>
          <ChevronRight className="h-4 w-4 text-muted" aria-hidden />
        </Card>
      </Link>
    </li>
  );
  return (
    <Container className="max-w-3xl py-10">
      <PageHeader title={t("access.title")} description={t("access.description")} />
      <div className="mb-6 flex flex-wrap gap-2"><SimulationBadge label={t("common.simulation.iot")} /></div>
      {grants.length === 0 ? <EmptyState title={t("access.empty")} description={t("access.emptyHint")} action={<Link className={buttonVariants()} href="/book">{t("common.nav.book")}</Link>} /> : (
        <>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted">{t("access.upcoming")}</h2>
          {active.length ? <ul className="space-y-3">{active.map(row)}</ul> : <p className="text-sm text-muted">{t("access.empty")}</p>}
          {past.length > 0 && <><h2 className="mb-3 mt-8 text-sm font-semibold uppercase tracking-wider text-muted">{t("access.past")}</h2><ul className="space-y-3 opacity-80">{past.map(row)}</ul></>}
        </>
      )}
      <div className="mt-8 space-y-3"><Alert>{t("access.egress")}</Alert><Alert>{t("access.noPhone")}</Alert><Alert title={t("access.wallet.title")}>{t("access.wallet.text")}</Alert></div>
    </Container>
  );
}
