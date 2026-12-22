import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { guard } from "../guard";

const NAV = [["overview", ""], ["quotes", "/quotes"], ["orders", "/orders"], ["products", "/products"], ["options", "/options"], ["customers", "/customers"], ["contracts", "/contracts"], ["service", "/service"], ["settings", "/settings"]] as const;
export default async function ConnectAdminLayout({ children }: { children: React.ReactNode }) {
  await guard(["connect.manage"], "/admin/connect");
  const { t } = await getI18n();
  return (
    <>
      <nav aria-label={t("connectAdmin.nav.label")} className="mb-8 border-b border-border"><ul className="flex gap-1 overflow-x-auto pb-2 text-sm">{NAV.map(([k, p]) => <li key={k} className="shrink-0"><Link href={`/admin/connect${p}`} className="block rounded-xl px-3 py-2 hover:bg-surface-2">{t(`connectAdmin.nav.${k}`)}</Link></li>)}</ul></nav>
      {children}
    </>
  );
}
