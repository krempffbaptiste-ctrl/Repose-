import Link from "next/link";
import { requirePerm } from "@/server/auth";
import { expiringContracts } from "@/server/employees";
import { getI18n } from "@/i18n/server";
import type { Key } from "@/i18n";
import { Badge, Card, Empty, PageHeader, Table, Td } from "@/components/ui";
import { daysBetween, fmtDate, today } from "@/lib/time";
export default async function Contracts() {
  const u = await requirePerm("contracts.read"); const { t, locale } = await getI18n(); const rows = await expiringContracts(u); const day = today(u.timezone);
  return <><PageHeader title={t("nav.contracts")} sub={t("contract.expiring_text")} /><Card>{rows.length ? <Table label={t("nav.contracts")} head={[t("ui.name"), t("emp.unit"), t("emp.contract"), t("contract.end"), ""]}>{rows.map((r) => { const n = daysBetween(day, r.end_date); return <tr key={r.id}><Td><Link className="font-medium text-sky hover:underline" href={`/hr/employees/${r.id}?tab=contracts`}>{r.name}</Link></Td><Td>{r.unit_name}</Td><Td>{t(`contract.${r.type}` as Key)}</Td><Td>{fmtDate(r.end_date, locale)}</Td><Td><Badge tone={n <= 30 ? "bad" : "warn"}>{t("contract.in_days", { days: n })}</Badge></Td></tr>; })}</Table> : <Empty>{t("contract.none_expiring")}</Empty>}</Card></>;
}
