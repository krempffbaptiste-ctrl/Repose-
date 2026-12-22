import "server-only";
import { cache } from "react";
import { withUser } from "../db";
import { integrations } from "../env";
import type { CommerceSettings, ConnectOption, ConnectProduct, ShippingRate } from "@/lib/connect";

export class ConnectError extends Error {
  constructor(public code: string) { super(code); }
}

/** Published catalogue, read as an anonymous visitor (RLS: published rows only). */
export const listProducts = cache(async (): Promise<ConnectProduct[]> => withUser(null, (tx) => tx<ConnectProduct[]>`
  select p.id, p.slug, p.name, p.tagline, p.description, p.status, p.published, p.purchase_price_cents, p.rental_price_cents, trim(p.currency) as currency, p.price_indicative, p.orderable, p.stock_quantity,
    p.features, p.comparison, p.images, coalesce((select array_agg(o.key order by o.sort_order) from connect_product_options po join connect_options o on o.id = po.option_id where po.product_id = p.id), '{}') as option_keys
  from connect_products p where p.published and p.status <> 'discontinued' order by p.sort_order, p.name`));

export const listOptions = cache(async (): Promise<ConnectOption[]> => withUser(null, (tx) => tx<ConnectOption[]>`
  select id, key, name, description, purchase_price_cents, rental_price_cents from connect_options where published order by sort_order`));

export const listShippingRates = cache(async (): Promise<ShippingRate[]> => withUser(null, (tx) => tx<ShippingRate[]>`
  select carrier, country_code, postal_prefix, base_cents, per_unit_cents from connect_shipping_rates where active`));

export type SettingsRow = { direct_orders_enabled: boolean; terms_validated: boolean; large_order_threshold: number; quote_validity_days: number; vat_rate: number; seller_name: string | null; seller_address: string | null; seller_registration: string | null; seller_vat_number: string | null };
export const getSettings = cache(async (): Promise<SettingsRow & CommerceSettings> => {
  const [s] = await withUser(null, (tx) => tx<SettingsRow[]>`select direct_orders_enabled, terms_validated, large_order_threshold, quote_validity_days, vat_rate::float as vat_rate, seller_name, seller_address, seller_registration, seller_vat_number from connect_settings`);
  return { ...s!, seller_complete: sellerComplete(s!), payments_ready: integrations.stripe };
});
export const sellerComplete = (s: Pick<SettingsRow, "seller_name" | "seller_address" | "seller_registration" | "seller_vat_number">) =>
  Boolean(s.seller_name && s.seller_address && s.seller_registration && s.seller_vat_number);
