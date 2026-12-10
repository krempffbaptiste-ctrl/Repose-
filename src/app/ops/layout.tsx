import Link from "next/link";
import { redirect } from "next/navigation";
import { getI18n } from "@/i18n/server";
import { requireUser } from "@/server/auth";
import { myPerms } from "@/server/admin";
import { Alert, Container } from "@/components/ui/primitives";

const NAV: [string, string, string[]][] = [
  ["desk", "/ops", ["bookings.read", "access.manage"]],
  ["cleaning", "/ops/cleaning", ["ops.cleaning"]],
  ["maintenance", "/ops/maintenance", ["ops.maintenance"]],
  ["incidents", "/ops/incidents", ["ops.incidents", "ops.security"]],
  ["kitchen", "/ops/kitchen", ["food.manage"]],
  ["devices", "/ops/devices", ["access.manage"]],
];

export default async function OpsLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser("/ops");
  const perms = await myPerms(user.id, [...new Set(NAV.flatMap(([, , p]) => p))]);
  if (!perms.size) redirect("/forbidden");
  const { t } = await getI18n();
  const items = NAV.filter(([, , need]) => need.some((p) => perms.has(p)));
  return (
    <Container className="py-8">
      <nav aria-label={t("ops.title")} className="mb-6 overflow-x-auto">
        <ul className="flex gap-1 text-sm">{items.map(([k, href]) => <li key={k} className="shrink-0"><Link href={href} className="block rounded-full border border-border px-4 py-2 hover:bg-surface-2">{t(`ops.nav.${k}`)}</Link></li>)}</ul>
      </nav>
      <div className="mb-6"><Alert tone="warning">{t("ops.safety")}</Alert></div>
      {children}
    </Container>
  );
}
