import Link from "next/link";
import { notFound } from "next/navigation";
import { getI18n } from "@/i18n/server";
import { requireUser } from "@/server/auth";
import { myGrants } from "@/server/grants";
import { Alert, Badge, Card, Container } from "@/components/ui/primitives";
import { buttonVariants } from "@/components/ui/button";
import { SimulationBadge } from "@/components/simulation-badge";
import { formatDateTime } from "@/lib/utils";
import { refreshAccessAction } from "../actions";
import { LiveCode } from "../live-code";

export default async function GrantPage({ params }: { params: Promise<{ grantId: string }> }) {
  const { grantId } = await params;
  const { t, locale } = await getI18n();
  const user = await requireUser(`/access/${grantId}`);
  const g = (await myGrants(user.id)).find((x) => x.id === grantId);
  if (!g) notFound();
  const initial = await refreshAccessAction(grantId);
  return (
    <Container className="max-w-lg py-10">
      <Link href="/access" className="text-sm underline">← {t("access.title")}</Link>
      <Card className="mt-4 p-6 text-center">
        <Badge tone={g.status === "active" ? "success" : "neutral"}>{t(`access.status.${g.status}`)}</Badge>
        <h1 className="mt-3 font-display text-3xl">{t(`access.kind.${g.kind}`)}{g.resource_name ? ` · ${g.resource_name}` : ""}</h1>
        <p className="mt-1 text-sm text-muted">{g.location_name}</p>
        <p className="mt-1 text-sm text-muted">{formatDateTime(g.valid_from, locale, g.timezone)} → {formatDateTime(g.valid_until, locale, g.timezone, { timeStyle: "short" })}</p>
        {g.max_uses > 1 && <p className="mt-1 text-xs text-muted">{t("access.uses", { n: g.use_count, max: g.max_uses })}</p>}
        <div className="mt-6">
          <LiveCode grantId={g.id} initial={initial} labels={{ qr: t("access.qr"), pin: t("access.pin"), pinHint: t("access.pinHint"), refresh: t("access.refresh"), offline: t("access.offline"), expired: t(`access.status.${g.status === "active" ? "expired" : g.status}`) }} />
        </div>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          {g.kind === "cabin" && g.booking_item_id && g.status === "active" && <Link href={`/cabin/${g.booking_item_id}`} className={buttonVariants({ variant: "secondary" })}>{t("booking.detail.cabin")}</Link>}
          {g.booking_id && <Link href={`/account/bookings/${g.booking_id}`} className={buttonVariants({ variant: "ghost" })}>{t("common.actions.details")}</Link>}
          {g.order_id && <Link href={`/food/orders/${g.order_id}`} className={buttonVariants({ variant: "ghost" })}>{t("common.actions.details")}</Link>}
        </div>
      </Card>
      <div className="mt-4 space-y-3"><SimulationBadge label={t("common.simulation.iot")} /><Alert>{t("access.egress")}</Alert></div>
    </Container>
  );
}
