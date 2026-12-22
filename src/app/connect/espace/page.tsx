import type { Metadata } from "next";
import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { Badge, EmptyState } from "@/components/ui/primitives";
import { buttonVariants } from "@/components/ui/button";
import { formatDateTime } from "@/lib/utils";
import { listOrders } from "@/server/connect/orders";
import { getSpace } from "@/server/connect/session";
import { listQuotes, listService, listUnits } from "@/server/connect/space";

export async function generateMetadata(): Promise<Metadata> { return { title: (await getI18n()).t("connect.space.title") }; }
export default async function SpaceHome() {
  const { t, locale } = await getI18n();
  const { user, current, buyer } = await getSpace();
  const hello = <h1 className="font-display text-4xl">{t("connect.space.overview.hello", { name: user.firstName ?? user.displayName })}</h1>;
  if (!current) return <>{hello}<div className="mt-8"><EmptyState title={t("connect.space.noneTitle")} description={t("connect.space.noneText")} action={<Link href="/connect/devis" className={buttonVariants()}>{t("connect.cta.quote")}</Link>} /></div></>;
  const c = current.customer_id;
  const [quotes, orders, units, service] = await Promise.all([buyer ? listQuotes(user.id, c) : [], buyer ? listOrders(user.id, { customerId: c }) : [], listUnits(user.id, c), listService(user.id, c)]);
  const stats = [
    ...(buyer ? [["quotes", "devis", quotes.filter((q) => ["new", "in_review", "sent"].includes(q.status)).length], ["orders", "commandes", orders.filter((o) => !["installed", "delivered", "cancelled"].includes(o.status)).length]] as const : []),
    ["units", "cocons", units.length], ["service", "maintenance", service.filter((s) => !["resolved", "closed"].includes(s.status)).length],
  ] as const;
  const latest = [
    ...quotes.slice(0, 5).map((q) => ({ at: q.created_at, ref: q.reference, href: `/connect/devis/${q.reference}`, status: t(`connect.request.status.${q.expired && q.status === "sent" ? "expired" : q.status}`) })),
    ...orders.slice(0, 5).map((o) => ({ at: o.created_at, ref: o.reference, href: `/connect/espace/commandes/${o.id}`, status: t(`connect.space.orderStatus.${o.status}`) })),
  ].sort((a, b) => b.at.getTime() - a.at.getTime()).slice(0, 6);
  return (
    <>
      {hello}
      <ul className="mt-8 grid grid-cols-2 gap-3 xl:grid-cols-4">{stats.map(([k, path, n]) => <li key={k}><Link href={`/connect/espace/${path}`} className="block h-full rounded-[1.25rem] border border-border bg-surface p-5 hover:border-accent"><span className="block font-display text-4xl tabular-nums">{n}</span><span className="mt-1 block text-sm text-muted">{t(`connect.space.overview.${k}`)}</span></Link></li>)}</ul>
      {buyer && <section className="mt-12"><h2 className="font-display text-2xl">{t("connect.space.overview.latest")}</h2>
        {latest.length ? <ul className="mt-4 divide-y divide-border border-y border-border">{latest.map((l) => <li key={l.ref}><Link href={l.href} className="flex flex-wrap items-center justify-between gap-3 py-3.5 hover:underline"><span className="font-medium">{l.ref}</span><span className="text-sm text-muted">{formatDateTime(l.at, locale, undefined, { dateStyle: "medium" })}</span><Badge>{l.status}</Badge></Link></li>)}</ul> : <p className="mt-3 text-muted">{t("connect.space.overview.nothing")}</p>}
        <div className="mt-8 flex flex-wrap gap-3"><Link href="/connect/configurateur" className={buttonVariants()}>{t("connect.cta.quote")}</Link><Link href="/connect/contact" className={buttonVariants({ variant: "secondary" })}>{t("connect.cta.contact")}</Link></div>
      </section>}
    </>
  );
}
