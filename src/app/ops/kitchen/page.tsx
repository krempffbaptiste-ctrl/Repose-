import { getI18n } from "@/i18n/server";
import { kitchenOrders } from "@/server/ops";
import { Badge, Card, EmptyState, PageHeader } from "@/components/ui/primitives";
import { SubmitButton } from "@/components/forms";
import { formatTime, tr } from "@/lib/utils";
import { LocationPicker, opsContext } from "../shared";
import { orderStatusAction } from "../actions";

const NEXT: Record<string, [string, string][]> = { paid: [["preparing", "start"], ["cancelled", "cancel"]], preparing: [["ready", "ready"]], ready: [["collected", "collected"]] };

export default async function KitchenPage({ searchParams }: { searchParams: Promise<{ loc?: string }> }) {
  const { user, locations, current } = await opsContext(["food.manage"], "/ops/kitchen", (await searchParams).loc);
  const { t, locale } = await getI18n();
  const orders = await kitchenOrders(user.id, current.id);
  return (
    <>
      <PageHeader eyebrow={current.name} title={t("ops.kitchen.title")} />
      <LocationPicker t={t} locations={locations} current={current} />
      {!orders.length ? <EmptyState title={t("ops.kitchen.empty")} /> : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{orders.map((o) => (
          <Card key={o.id} className="p-4">
            <div className="flex items-center gap-2"><p className="font-mono text-lg">{o.reference}</p><Badge tone={o.status === "ready" ? "success" : o.status === "paid" ? "warning" : "neutral"}>{t(`ops.kitchen.status.${o.status}`)}</Badge><span className="ml-auto text-xs text-muted">{formatTime(o.created_at, locale, current.timezone)}</span></div>
            {o.pickup_after && <p className="text-xs text-muted">{t("ops.kitchen.pickupAfter", { time: formatTime(o.pickup_after, locale, current.timezone) })}</p>}
            <ul className="mt-2 text-sm">{o.items.map((i, k) => <li key={k}>{i.quantity} × {tr(i.name, locale)}</li>)}</ul>
            <div className="mt-3 flex gap-2">{(NEXT[o.status] ?? []).map(([st, label]) => <form key={st} action={orderStatusAction}><input type="hidden" name="orderId" value={o.id} /><input type="hidden" name="status" value={st} /><SubmitButton variant={st === "cancelled" ? "secondary" : "primary"}>{t(`ops.kitchen.${label}`)}</SubmitButton></form>)}</div>
          </Card>))}</div>
      )}
    </>
  );
}
