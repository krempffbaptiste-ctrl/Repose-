import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { Badge, Card } from "@/components/ui/primitives";
import { formatMoney } from "@/lib/utils";
import { requireUser } from "@/server/auth";
import { overview } from "@/server/connect/admin";

export default async function ConnectOverview() {
  const { t, locale } = await getI18n();
  const u = await requireUser();
  const o = await overview(u.id), k = "connectAdmin.overview";
  const stats = [["requests", o.counts.new_requests, "/quotes?status=new"], ["quotes", o.counts.quotes_sent, "/quotes?status=sent"], ["orders", o.counts.orders_open, "/orders"], ["service", o.counts.service_open, "/service"], ["customers", o.counts.customers, "/customers"]] as const;
  return (
    <>
      <h1 className="font-display text-3xl">{t(`${k}.title`)}</h1>
      <ul className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-5">{stats.map(([s, n, href]) => <li key={s}><Link href={`/admin/connect${href}`} className="block h-full rounded-2xl border border-border bg-surface p-4 hover:border-accent"><span className="block font-display text-3xl tabular-nums">{n}</span><span className="text-sm text-muted">{t(`${k}.${s}`)}</span></Link></li>)}</ul>
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <Card className="p-6"><h2 className="font-display text-xl">{t(`${k}.revenue`)}</h2>
          {o.revenue.length ? <table className="mt-4 w-full text-sm tabular-nums"><thead><tr className="text-left text-muted"><th className="py-1 font-medium">{t(`${k}.month`)}</th><th className="py-1 text-right font-medium">{t(`${k}.orderCount`)}</th><th className="py-1 text-right font-medium">{t(`${k}.amount`)}</th></tr></thead><tbody>{o.revenue.map((r) => <tr key={r.month + r.currency} className="border-t border-border"><td className="py-2">{r.month}</td><td className="py-2 text-right">{r.orders}</td><td className="py-2 text-right">{formatMoney(r.net_cents, r.currency, locale)}</td></tr>)}</tbody></table> : <p className="mt-3">{t(`${k}.revenueNone`)}</p>}
          <p className="mt-3 text-sm text-muted">{t(`${k}.revenueNote`)}</p></Card>
        <Card className="p-6"><h2 className="font-display text-xl">{t(`${k}.ready`)}</h2><p className="mt-2 text-sm text-muted">{t(`${k}.readyText`)}</p>
          <ul className="mt-4 divide-y divide-border text-sm">{(Object.entries(o.readiness)).map(([r, done]) => <li key={r} className="flex justify-between gap-4 py-2.5"><span>{t(`${k}.r.${r}`)}</span><Badge tone={done ? "success" : "warning"} className="shrink-0 whitespace-nowrap">{t(`${k}.${done ? "done" : "todo"}`)}</Badge></li>)}</ul></Card>
      </div>
    </>
  );
}
