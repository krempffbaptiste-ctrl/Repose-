import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { Badge, Container, Select } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";
import { getSpace } from "@/server/connect/session";
import { switchEstablishmentAction } from "./actions";
import { SpaceNav } from "./nav";

export const metadata: Metadata = { robots: { index: false } };
const SECTIONS = [["overview", "", false], ["quotes", "/devis", true], ["orders", "/commandes", true], ["invoices", "/factures", true], ["contracts", "/contrats", true], ["cocoons", "/cocons", false], ["maintenance", "/maintenance", false], ["establishment", "/etablissement", true], ["users", "/utilisateurs", true]] as const;

export default async function SpaceLayout({ children }: { children: React.ReactNode }) {
  const { t } = await getI18n();
  const { all, current, buyer } = await getSpace();
  return (
    <Container className="grid gap-8 pt-8 lg:grid-cols-[230px_1fr] lg:gap-12">
      <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start">
        {current && <div className="mb-5">
          {all.length > 1 ? (
            <form action={switchEstablishmentAction} className="flex items-end gap-2"><label className="min-w-0 flex-1 text-sm"><span className="mb-1.5 block font-medium">{t("connect.space.switch")}</span><Select name="customerId" defaultValue={current.customer_id}>{all.map((m) => <option key={m.customer_id} value={m.customer_id}>{m.name}</option>)}</Select></label><Button type="submit" variant="secondary" className="px-4">{t("connect.space.switchGo")}</Button></form>
          ) : <p className="font-display text-xl leading-snug">{current.name}</p>}
          <p className="mt-2 flex flex-wrap gap-2"><Badge>{t(`connect.space.users.roles.${current.role}`)}</Badge>{current.is_demo && <Badge tone="warning">{t("connect.space.demo")}</Badge>}</p>
        </div>}
        <SpaceNav label={t("connect.space.navLabel")} items={SECTIONS.filter(([k, , b]) => k === "overview" || (current && (!b || buyer))).map(([k, p]) => [`/connect/espace${p}`, t(`connect.space.nav.${k}`)])} />
      </aside>
      <div className="min-w-0">{children}</div>
    </Container>
  );
}
