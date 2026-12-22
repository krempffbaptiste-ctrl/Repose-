import Link from "next/link";
import { redirect } from "next/navigation";
import { getI18n } from "@/i18n/server";
import { requireUser } from "@/server/auth";
import { ADMIN_PERMS, myPerms } from "@/server/admin";
import { Container } from "@/components/ui/primitives";

const NAV: [string, string, string[]][] = [
  ["dashboard", "/admin", ["analytics.read", "finance.read"]],
  ["locations", "/admin/locations", ["catalog.manage", "locations.create"]],
  ["catalog", "/admin/catalog", ["catalog.manage"]],
  ["promos", "/admin/promos", ["catalog.manage"]],
  ["plans", "/admin/plans", ["catalog.manage"]],
  ["users", "/admin/users", ["users.manage"]],
  ["finance", "/admin/finance", ["finance.refund"]],
  ["costs", "/admin/costs", ["finance.read"]],
  ["connect", "/admin/connect", ["connect.manage"]],
  ["practitioners", "/admin/practitioners", ["practitioners.verify"]],
  ["applications", "/admin/applications", ["network.manage"]],
  ["partners", "/admin/partners", ["network.manage"]],
  ["audit", "/admin/audit", ["audit.read"]],
  ["outbox", "/admin/outbox", ["users.manage", "support.manage"]],
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser("/admin");
  const perms = await myPerms(user.id, ADMIN_PERMS);
  if (!perms.size) redirect("/forbidden");
  const { t } = await getI18n();
  const items = NAV.filter(([, , need]) => need.some((p) => perms.has(p)));
  return (
    <Container className="grid gap-8 py-8 lg:grid-cols-[220px_1fr]">
      <nav aria-label={t("admin.title")} className="lg:sticky lg:top-24 lg:self-start">
        <p className="mb-2 hidden px-3 text-xs font-semibold tracking-[0.2em] text-muted lg:block">{t("admin.title").toUpperCase()}</p>
        <ul className="flex gap-1 overflow-x-auto pb-2 text-sm lg:flex-col lg:overflow-visible">
          {items.map(([k, href]) => <li key={k} className="shrink-0"><Link href={href} className="block rounded-xl px-3 py-2 hover:bg-surface-2">{t(`admin.nav.${k}`)}</Link></li>)}
        </ul>
      </nav>
      <div className="min-w-0">{children}</div>
    </Container>
  );
}
