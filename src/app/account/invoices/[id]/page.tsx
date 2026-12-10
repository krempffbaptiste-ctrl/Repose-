import { notFound } from "next/navigation";
import { getI18n } from "@/i18n/server";
import { requireUser } from "@/server/auth";
import { withUser } from "@/server/db";
import { Alert, Card } from "@/components/ui/primitives";
import { Logo } from "@/components/logo";
import { PrintButton } from "@/components/print-button";
import { formatDateTime, formatMoney } from "@/lib/utils";

type Line = { label: string; quantity: number; unit_cents: number; total_cents: number; vat_rate: number };

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const user = await requireUser(`/account/invoices/${id}`);
  const { t, locale } = await getI18n();
  const [inv] = await withUser(user.id, (tx) => tx<{ number: string; kind: string; seller: Record<string, string>; buyer: Record<string, string>; lines: Line[]; subtotal_cents: number; tax_cents: number; total_cents: number; currency: string; issued_at: Date }[]>`
    select number, kind, seller, buyer, lines, subtotal_cents, tax_cents, total_cents, currency, issued_at from invoices where id = ${id}`);
  if (!inv) notFound();
  const m = (c: number) => formatMoney(c, inv.currency, locale);
  const placeholder = Object.values(inv.seller).some((v) => String(v).includes("compléter"));
  return (
    <Card className="p-8 print:border-0 print:p-0 print:shadow-none">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <Logo />
        <div className="text-right"><p className="font-display text-2xl">{t(`account.invoices.kind.${inv.kind}`)} {inv.number}</p><p className="text-sm text-muted">{formatDateTime(inv.issued_at, locale)}</p></div>
      </div>
      {placeholder && <div className="mt-4 print:hidden"><Alert tone="warning">{t("account.invoices.sellerNote")}</Alert></div>}
      <div className="mt-6 grid gap-6 sm:grid-cols-2 text-sm">
        <div><p className="font-medium">{t("account.invoices.seller")}</p>{Object.values(inv.seller).map((v, i) => <p key={i} className="text-muted">{String(v)}</p>)}</div>
        <div><p className="font-medium">{t("account.invoices.buyer")}</p>{Object.values(inv.buyer).map((v, i) => <p key={i} className="text-muted">{String(v)}</p>)}</div>
      </div>
      <table className="mt-8 w-full text-sm">
        <thead><tr className="border-b border-border text-left text-muted"><th className="py-2">{t("account.invoices.line")}</th><th className="py-2 text-right">{t("account.invoices.qty")}</th><th className="py-2 text-right">{t("account.invoices.unit")}</th><th className="py-2 text-right">{t("account.invoices.vat")}</th><th className="py-2 text-right">{t("common.labels.total")}</th></tr></thead>
        <tbody>{(inv.lines ?? []).map((l, i) => <tr key={i} className="border-b border-border"><td className="py-2">{l.label}</td><td className="py-2 text-right">{l.quantity}</td><td className="py-2 text-right">{m(l.unit_cents)}</td><td className="py-2 text-right">{Math.round(Number(l.vat_rate) * 1000) / 10} %</td><td className="py-2 text-right">{m(l.total_cents)}</td></tr>)}</tbody>
      </table>
      <div className="ml-auto mt-6 max-w-xs space-y-1 text-sm">
        <p className="flex justify-between"><span>HT</span><span>{m(inv.subtotal_cents)}</span></p>
        <p className="flex justify-between"><span>{t("account.invoices.vat")}</span><span>{m(inv.tax_cents)}</span></p>
        <p className="flex justify-between text-base font-semibold"><span>TTC</span><span>{m(inv.total_cents)}</span></p>
      </div>
      <div className="mt-8 print:hidden"><PrintButton label={t("account.invoices.print")} /></div>
    </Card>
  );
}
