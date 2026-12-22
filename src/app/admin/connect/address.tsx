import type { TFn } from "@/i18n/translate";
import type { Address, Delivery } from "@/lib/connect";

export function AddressDetails({ a, t }: { a: Partial<Address & Delivery>; t: TFn }) {
  const extra = ([["type", a.type && t(`connect.form.deliveryTypes.${a.type}`)], ["floor", a.floor], ["building", a.access], ["elevator", a.elevator && a.elevator !== "unknown" && t(`connect.form.elevators.${a.elevator}`)], ["parking", a.parking], ["reception", a.receptionContact], ["slots", a.slots]] as const).filter(([, v]) => v);
  return (
    <div>{a.line1 ? <address className="not-italic">{a.line1}{a.line2 && <><br />{a.line2}</>}<br />{a.postalCode} {a.city}<br />{a.country && t(`connect.countries.${a.country}`)}</address> : <p className="text-muted">—</p>}
      {extra.length > 0 && <dl className="mt-3 space-y-1 text-muted">{extra.map(([k, v]) => <div key={k}><dt className="inline">{t(k === "type" ? "connect.form.deliveryType" : `connect.form.${k}`)} : </dt><dd className="inline text-foreground">{v}</dd></div>)}</dl>}
      {a.installation && <p className="mt-2 font-medium">{t("connect.form.installation")}</p>}</div>
  );
}
