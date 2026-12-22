import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { Badge } from "@/components/ui/primitives";
import { formatDateTime } from "@/lib/utils";
import { requireUser } from "@/server/auth";
import { adminCustomers } from "@/server/connect/admin";
import { DataTable } from "../table";

export default async function AdminCustomers() {
  const { t, locale } = await getI18n();
  const u = await requireUser(), k = "connectAdmin.customers";
  const rows = await adminCustomers(u.id);
  return (
    <>
      <h1 className="font-display text-3xl">{t(`${k}.title`)}</h1>
      <DataTable label={t(`${k}.title`)} empty={t("connectAdmin.none")} head={[t("connect.form.establishment"), t("connect.form.segment"), t(`${k}.units`), t(`${k}.orders`), t("connectAdmin.quotes.received")]} rows={rows.map((c) => ({ key: c.id, cells: [<span key="n"><Link href={`/admin/connect/customers/${c.id}`} className="font-medium underline underline-offset-4">{c.name}</Link>{c.is_demo && <> <Badge tone="warning">{t("connectAdmin.demo")}</Badge></>}</span>, t(`connect.form.segments.${c.segment}`), c.units, c.orders, formatDateTime(c.created_at, locale, undefined, { dateStyle: "medium" })] }))} />
    </>
  );
}
