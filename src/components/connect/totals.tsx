import type { TFn } from "@/i18n/translate";
import { totals } from "@/lib/connect";
import { formatMoney } from "@/lib/utils";

/** Priced lines of a quote or an order. Unpriced items and unknown delivery costs stay visible as "to be quoted". */
export function TotalsTable({ t, locale, lines, currency, rental, vatRate, subtotal, shipping, hasUnpriced }: { t: TFn; locale: string; lines: { id: string; label: string; quantity: number; unit_cents: number | null; option_id: string | null }[]; currency: string; rental: boolean; vatRate: number; subtotal: number; shipping: number | null; hasUnpriced?: boolean }) {
  const m = (c: number) => formatMoney(c, currency, locale), tbd = t("connect.request.tbd");
  const s = totals(subtotal, shipping ?? 0, vatRate), final = shipping !== null && !hasUnpriced;
  return (
    <div>
      <div tabIndex={0} role="region" aria-label={t("connect.request.line")} className="overflow-x-auto">
        <table className="w-full min-w-[480px] text-sm">
          <thead><tr className="border-b border-border text-left text-muted"><th scope="col" className="py-2 font-medium">{t("connect.request.line")}</th><th scope="col" className="py-2 text-right font-medium">{t("connect.request.qty")}</th><th scope="col" className="py-2 text-right font-medium">{t("connect.request.unit")}</th><th scope="col" className="py-2 text-right font-medium">{t("connect.request.total")}</th></tr></thead>
          <tbody className="tabular-nums">{lines.map((l) => <tr key={l.id} className="border-b border-border"><td className={`py-2.5 pr-3 ${l.option_id ? "pl-4 text-muted" : "font-medium"}`}>{l.label}</td><td className="py-2.5 text-right">{l.quantity}</td><td className="py-2.5 text-right">{l.unit_cents === null ? tbd : m(l.unit_cents)}</td><td className="py-2.5 text-right">{l.unit_cents === null ? tbd : m(l.unit_cents * l.quantity)}</td></tr>)}</tbody>
        </table>
      </div>
      <dl className="ml-auto mt-4 max-w-sm space-y-2 text-sm tabular-nums">
        <div className="flex justify-between gap-4"><dt>{t("connect.request.subtotal")}</dt><dd>{m(subtotal)}</dd></div>
        <div className="flex justify-between gap-4"><dt>{t("connect.request.shipping")}</dt><dd>{shipping === null ? tbd : m(shipping)}</dd></div>
        {final && <><div className="flex justify-between gap-4 text-muted"><dt>{t("connect.request.vat", { rate: (vatRate * 100).toLocaleString(locale) })}</dt><dd>{m(s.taxCents)}</dd></div>
          <div className="flex justify-between gap-4 border-t border-border pt-2 text-base font-semibold"><dt>{t("connect.request.grand")}</dt><dd>{m(s.totalCents)}</dd></div></>}
      </dl>
      {rental && <p className="mt-3 text-right text-xs text-muted">{t("connect.request.perMonth")}</p>}
    </div>
  );
}
