import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { Badge, Select } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";
import { formatDateTime, formatMoney } from "@/lib/utils";
import { requireUser } from "@/server/auth";
import { adminQuotes } from "@/server/connect/admin";
import { DataTable } from "../table";

const STATUS = ["new", "in_review", "sent", "accepted", "declined", "expired", "cancelled", "closed"], KIND = ["quote", "callback", "demo", "contact"];
export default async function AdminQuotes({ searchParams }: { searchParams: Promise<{ status?: string; kind?: string }> }) {
  const { t, locale } = await getI18n();
  const u = await requireUser(), sp = await searchParams, k = "connectAdmin.quotes";
  const status = STATUS.find((s) => s === sp.status) ?? null, kind = KIND.find((s) => s === sp.kind) ?? null;
  const rows = await adminQuotes(u.id, { status, kind });
  return (
    <>
      <h1 className="font-display text-3xl">{t(`${k}.title`)}</h1>
      <form className="mt-5 flex flex-wrap items-end gap-3 text-sm">
        <label><span className="mb-1.5 block font-medium">{t("connectAdmin.orders.status")}</span><Select name="status" defaultValue={status ?? ""}><option value="">{t(`${k}.all`)}</option>{STATUS.map((s) => <option key={s} value={s}>{t(`connect.request.status.${s}`)}</option>)}</Select></label>
        <label><span className="mb-1.5 block font-medium">{t(`${k}.kind`)}</span><Select name="kind" defaultValue={kind ?? ""}><option value="">{t(`${k}.all`)}</option>{KIND.map((s) => <option key={s} value={s}>{t(`connect.request.kinds.${s}`)}</option>)}</Select></label>
        <Button type="submit" variant="secondary">{t(`${k}.filter`)}</Button>
      </form>
      <DataTable label={t(`${k}.title`)} empty={t("connectAdmin.none")} head={[t(`${k}.request`), t(`${k}.contact`), t("connect.request.subtotal"), t(`${k}.received`), t("connectAdmin.orders.status")]} rows={rows.map((q) => ({ key: q.id, cells: [
        <span key="r"><Link href={`/admin/connect/quotes/${q.id}`} className="font-medium underline underline-offset-4">{q.reference}</Link><span className="block text-muted">{t(`connect.request.kinds.${q.kind}`)}</span></span>,
        <span key="c">{q.establishment}{q.is_demo && <> <Badge tone="warning">{t("connectAdmin.demo")}</Badge></>}<span className="block text-muted">{q.contact_name}</span></span>,
        q.acquisition ? `${formatMoney(q.subtotal_cents, q.currency, locale)}${q.acquisition === "rental" ? ` ${t("connect.price.perMonth")}` : ""}` : "—", formatDateTime(q.created_at, locale), <Badge key="s">{t(`connect.request.status.${q.status}`)}</Badge>] }))} />
    </>
  );
}
