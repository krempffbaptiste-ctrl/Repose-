import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { buttonVariants } from "@/components/ui/button";
import { StageBadge } from "@/components/connect/ui";
import { formatMoney } from "@/lib/utils";
import { requireUser } from "@/server/auth";
import { adminProducts } from "@/server/connect/admin";
import { DataTable } from "../table";

export default async function AdminProducts() {
  const { t, locale } = await getI18n();
  const u = await requireUser(), k = "connectAdmin.products";
  const rows = await adminProducts(u.id);
  const m = (c: number | null, cur: string) => (c === null ? "—" : formatMoney(c, cur, locale));
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="font-display text-3xl">{t(`${k}.title`)}</h1><Link href="/admin/connect/products/new" className={buttonVariants({ size: "sm" })}>{t(`${k}.new`)}</Link></div>
      <DataTable label={t(`${k}.title`)} empty={t("connectAdmin.none")} head={[t(`${k}.name`), t(`${k}.status`), t(`${k}.purchase`), t(`${k}.rental`), t(`${k}.stock`)]} rows={rows.map((p) => ({ key: p.id, cells: [<Link key="n" href={`/admin/connect/products/${p.id}`} className="font-medium underline underline-offset-4">{p.name}</Link>, <StageBadge key="s" status={p.status} t={t} />, m(p.purchase_price_cents, p.currency), m(p.rental_price_cents, p.currency), p.stock_quantity ?? t(`${k}.noStock`)] }))} />
    </>
  );
}
