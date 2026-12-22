import Link from "next/link";
import { requireUser } from "@/server/auth";
import { getI18n } from "@/i18n/server";
import { FEATURES } from "@/lib/features";
import { visible } from "@/lib/nav";
import type { Key } from "@/i18n";
import { NavIcon } from "@/components/nav";
import { Badge, PageHeader } from "@/components/ui";

const SOON = ["academy", "payroll", "expenses", "sales", "recruiting", "benefits", "ai"] as const;
export default async function More() {
  const u = await requireUser(); const { t } = await getI18n();
  return <><PageHeader title={t("nav.more")} />{visible(u.perms).map((g) => <section key={g.key} className="mb-6"><h2 className="mb-2 text-sm font-semibold text-muted">{t(g.key)}</h2><ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{g.items.map((i) => <li key={i.href}><Link href={i.href} className="flex min-h-14 items-center gap-3 rounded-xl border border-line bg-white px-4 text-sm font-medium hover:bg-sky-soft"><NavIcon name={i.icon} className="size-5 text-sky" />{t(i.key)}</Link></li>)}</ul></section>)}
    <section><h2 className="mb-2 text-sm font-semibold text-muted">{t("ui.soon")}</h2><ul className="flex flex-wrap gap-2">{SOON.filter((k) => FEATURES[k] === "planned").map((k) => <li key={k}><Badge>{t(`feature.${k}` as Key)}</Badge></li>)}</ul><Link href="/status" className="mt-3 inline-flex min-h-11 items-center text-sm text-sky underline">{t("nav.status")}</Link></section></>;
}
