import "server-only";
import { asSystem, sql, withUser, type Tx } from "../db";
import { integrations, env } from "../env";
import { hasPerm } from "../auth";
import { audit } from "../audit";
import { sendEmail } from "../adapters/email";
import { issueConnectInvoiceInTx, refundPayment } from "../payments";
import { csvCell, type ConnectProduct } from "@/lib/connect";
import { ConnectError, sellerComplete, type SettingsRow } from "./catalog";
import { getQuote, type QuoteLine, type QuoteRow } from "./quotes";
import { listOrders } from "./orders";
import { notifyBuyers } from "./refs";
import type { ContractRow, Unit } from "./space";

async function assertAdmin(userId: string) {
  if (!(await hasPerm(userId, "connect.manage"))) throw new ConnectError("forbidden");
}

/* ------------------------------------------------------------------ overview */
export async function overview(userId: string) {
  await assertAdmin(userId);
  // money actually received, by currency; demo rows never count as revenue
  const [counts, revenue, settings] = await Promise.all([
    sql<{ new_requests: number; quotes_sent: number; orders_open: number; service_open: number; customers: number }[]>`select
      (select count(*)::int from connect_quotes where status in ('new','in_review') and not is_demo) as new_requests,
      (select count(*)::int from connect_quotes where status = 'sent' and not is_demo) as quotes_sent,
      (select count(*)::int from connect_orders where status in ('pending_payment','confirmed','in_preparation','shipped') and not is_demo) as orders_open,
      (select count(*)::int from connect_service_requests where status in ('open','scheduled','in_progress') and not is_demo) as service_open,
      (select count(*)::int from connect_customers where not is_demo) as customers`,
    sql<{ month: string; currency: string; net_cents: number; orders: number }[]>`select to_char(date_trunc('month', created_at at time zone 'Europe/Paris'),'YYYY-MM') as month, trim(currency) as currency, sum(subtotal_cents + shipping_cents)::bigint::float8 as net_cents, count(*)::int as orders
      from connect_orders where payment_status = 'paid' and not is_demo and created_at > now() - interval '12 months' group by 1, 2 order by 1 desc, 2`,
    sql<SettingsRow[]>`select *, vat_rate::float as vat_rate from connect_settings`,
  ]);
  const [ready] = await sql<{ available: number; orderable: number; rates: number }[]>`select (select count(*)::int from connect_products where status = 'available') as available, (select count(*)::int from connect_products where orderable) as orderable, (select count(*)::int from connect_shipping_rates where active) as rates`;
  const s = settings[0]!;
  return { counts: counts[0]!, revenue, readiness: { seller: sellerComplete(s), terms: s.terms_validated, stripe: integrations.stripe, product: ready!.available > 0, orderable: ready!.orderable > 0, shipping: ready!.rates > 0, enabled: s.direct_orders_enabled } };
}

/* ------------------------------------------------------------------ catalogue */
export async function adminProducts(userId: string) {
  return withUser(userId, (tx) => tx<ConnectProduct[]>`select p.*, trim(p.currency) as currency, coalesce((select array_agg(o.key order by o.sort_order) from connect_product_options po join connect_options o on o.id = po.option_id where po.product_id = p.id), '{}') as option_keys from connect_products p where app.has_perm('connect.manage') order by p.sort_order, p.name`);
}
export type ProductInput = {
  id: string | null; slug: string; name: string; taglineFr: string; taglineEn: string; descriptionFr: string; descriptionEn: string; status: string; published: boolean; purchaseCents: number | null; rentalCents: number | null; indicative: boolean; orderable: boolean; stock: number | null;
  features: { fr: string; en: string; state: string }[]; images: { src: string; alt: { fr: string; en: string } }[]; optionKeys: string[]; sortOrder: number;
};
export async function saveProduct(userId: string, p: ProductInput): Promise<string> {
  await assertAdmin(userId);
  if (p.orderable && (p.status !== "available" || p.indicative || p.purchaseCents === null || p.stock === null)) throw new ConnectError("orderable_requirements");
  try {
    return await withUser(userId, async (tx) => {
      const values = { slug: p.slug, name: p.name, tagline: tx.json({ fr: p.taglineFr, en: p.taglineEn }), description: tx.json({ fr: p.descriptionFr, en: p.descriptionEn }), status: p.status, published: p.published, purchase_price_cents: p.purchaseCents, rental_price_cents: p.rentalCents, price_indicative: p.indicative, orderable: p.orderable, stock_quantity: p.stock, features: tx.json(p.features), images: tx.json(p.images), sort_order: p.sortOrder };
      const [r] = p.id ? await tx<{ id: string }[]>`update connect_products set ${tx(values as never)}, updated_at = now() where id = ${p.id} returning id` : await tx<{ id: string }[]>`insert into connect_products ${tx(values as never)} returning id`;
      if (!r) throw new ConnectError("not_found");
      await tx`delete from connect_product_options where product_id = ${r.id}`;
      await tx`insert into connect_product_options (product_id, option_id) select ${r.id}, id from connect_options where key = any(${p.optionKeys})`;
      return r.id;
    }).then(async (id) => { await audit({ actorId: userId, action: p.id ? "connect.product_update" : "connect.product_create", entity: "connect_product", entityId: id, metadata: { slug: p.slug, status: p.status, purchase: p.purchaseCents, rental: p.rentalCents, stock: p.stock, orderable: p.orderable } }); return id; });
  } catch (e) {
    if ((e as { code?: string }).code === "23505") throw new ConnectError("slug_taken");
    throw e;
  }
}
export type AdminOption = { id: string; key: string; name: { fr: string; en: string }; description: { fr: string; en: string }; purchase_price_cents: number | null; rental_price_cents: number | null; published: boolean };
export async function adminOptions(userId: string) {
  return withUser(userId, (tx) => tx<AdminOption[]>`select id, key, name, description, purchase_price_cents, rental_price_cents, published from connect_options where app.has_perm('connect.manage') order by sort_order`);
}
export async function saveOption(userId: string, p: { id: string | null; key: string; nameFr: string; nameEn: string; descFr: string; descEn: string; purchaseCents: number | null; rentalCents: number | null; published: boolean }) {
  await assertAdmin(userId);
  try {
    await withUser(userId, async (tx) => {
      const name = tx.json({ fr: p.nameFr, en: p.nameEn }), description = tx.json({ fr: p.descFr, en: p.descEn });
      if (p.id) await tx`update connect_options set name = ${name}, description = ${description}, purchase_price_cents = ${p.purchaseCents}, rental_price_cents = ${p.rentalCents}, published = ${p.published} where id = ${p.id}`;
      else await tx`insert into connect_options (key, name, description, purchase_price_cents, rental_price_cents, published) values (${p.key}, ${name}, ${description}, ${p.purchaseCents}, ${p.rentalCents}, ${p.published})`;
    });
  } catch (e) {
    if ((e as { code?: string }).code === "23505") throw new ConnectError("slug_taken");
    throw e;
  }
  await audit({ actorId: userId, action: "connect.option_save", entity: "connect_option", entityId: p.id ?? p.key, metadata: { purchase: p.purchaseCents, rental: p.rentalCents } });
}

/* ------------------------------------------------------------------ requests & quotes */
export async function adminQuotes(userId: string, f: { status?: string | null; kind?: string | null }) {
  return withUser(userId, (tx) => tx<{ id: string; reference: string; kind: string; status: string; establishment: string; contact_name: string; subtotal_cents: number; has_unpriced: boolean; currency: string; acquisition: string | null; created_at: Date; is_demo: boolean }[]>`
    select id, reference, kind, status, establishment, contact_name, subtotal_cents, has_unpriced, trim(currency) as currency, acquisition, created_at, is_demo from connect_quotes
    where app.has_perm('connect.manage') and (${f.status ?? null}::text is null or status = ${f.status ?? null}) and (${f.kind ?? null}::text is null or kind = ${f.kind ?? null}) order by created_at desc limit 300`);
}
export async function adminQuote(userId: string, id: string) {
  await assertAdmin(userId);
  const [r] = await withUser(userId, (tx) => tx<{ reference: string }[]>`select reference from connect_quotes where id = ${id}`);
  return r ? getQuote(r.reference, { userId }) : null;
}
export async function setQuoteStatus(userId: string, id: string, status: "in_review" | "closed" | "cancelled") {
  await assertAdmin(userId);
  const r = await withUser(userId, (tx) => tx`update connect_quotes set status = ${status}, updated_at = now() where id = ${id} and status in ('new','in_review','sent') returning id`);
  if (!r.length) throw new ConnectError("quote_not_open");
  await audit({ actorId: userId, action: "connect.quote_status", entity: "connect_quote", entityId: id, metadata: { status } });
}
/**
 * Price every line and send the quote. It is marked indicative (not acceptable online) as long as a product is not
 * commercially available or its price is not confirmed: a prototype can be quoted for information, never sold.
 */
export async function sendQuote(userId: string, id: string, p: { unitCents: Record<string, number>; shippingCents: number; validDays: number; message: string | null }) {
  await assertAdmin(userId);
  const q = await withUser(userId, async (tx) => {
    const [quote] = await tx<QuoteRow[]>`select *, email::text as email from connect_quotes where id = ${id} for update`;
    if (!quote || quote.kind !== "quote" || !["new", "in_review", "sent"].includes(quote.status)) throw new ConnectError("quote_not_open");
    const lines = await tx<QuoteLine[]>`select id, product_id, option_id, label, quantity, unit_cents from connect_quote_lines where quote_id = ${id}`;
    let subtotal = 0;
    for (const l of lines) {
      const c = p.unitCents[l.id];
      if (c === undefined) throw new ConnectError("price_missing");
      await tx`update connect_quote_lines set unit_cents = ${c} where id = ${l.id}`;
      subtotal += c * l.quantity;
    }
    const [ind] = await tx<{ indicative: boolean }[]>`select coalesce(bool_or(pr.status <> 'available' or pr.price_indicative), true) as indicative from connect_quote_lines l join connect_products pr on pr.id = l.product_id where l.quote_id = ${id}`;
    await tx`update connect_quotes set status = 'sent', subtotal_cents = ${subtotal}, shipping_cents = ${p.shippingCents}, has_unpriced = false, indicative = ${ind!.indicative}, vat_rate = (select vat_rate from connect_settings), valid_until = current_date + ${p.validDays}::int, seller_message = ${p.message}, sent_at = now(), updated_at = now() where id = ${id}`;
    return { ...quote, indicative: ind!.indicative };
  });
  await audit({ actorId: userId, action: "connect.quote_send", entity: "connect_quote", entityId: id, metadata: { indicative: q.indicative, shipping: p.shippingCents } });
  // the original secret link stays valid: it is the one the customer already received
  await sendEmail({ to: q.email, subject: `RIPOSE CONNECT — ${q.reference}`, template: "connect_quote_sent", text: `Votre devis ${q.reference} est prêt${q.indicative ? " (proposition indicative : produit en cours de développement)" : ""}. Consultez-le avec le lien reçu lors de votre demande ou depuis votre espace : ${env.APP_URL}/connect/espace/devis\n\nYour quote ${q.reference} is ready${q.indicative ? " (indicative proposal: product under development)" : ""}. Open it with the link you received with your request, or from your space.` });
  if (q.customer_id) await notifyBuyers(q.customer_id, { kind: "connect_quote", title: { fr: "Votre devis est prêt", en: "Your quote is ready" }, body: { fr: q.reference, en: q.reference }, link: `/connect/devis/${q.reference}` });
}

/* ------------------------------------------------------------------ orders */
/** Bank transfer received, checked on the company's account by the team: records it and issues the invoice. */
export async function markTransferPaid(userId: string, orderId: string, bankReference: string) {
  await assertAdmin(userId);
  const [s] = await sql<SettingsRow[]>`select * from connect_settings`;
  if (!s || !sellerComplete(s)) throw new ConnectError("seller_incomplete");
  await asSystem(async (tx) => {
    const ok = await tx`update connect_orders set payment_status = 'paid', updated_at = now() where id = ${orderId} and payment_method = 'bank_transfer' and payment_status = 'awaiting' and status <> 'cancelled' returning id`;
    if (!ok.length) throw new ConnectError("not_payable");
    const number = await issueConnectInvoiceInTx(tx, orderId);
    await audit({ actorId: userId, action: "connect.transfer_received", entity: "connect_order", entityId: orderId, metadata: { bankReference, invoice: number } }, tx);
  });
}
/** Refund a card payment in full; the order is then cancelled and stock released if it has not shipped. */
export async function refundOrder(userId: string, orderId: string, reason: string) {
  await assertAdmin(userId);
  if (!(await hasPerm(userId, "finance.refund"))) throw new ConnectError("forbidden");
  const [p] = await sql<{ id: string; amount_cents: number; refunded_cents: number }[]>`select id, amount_cents, refunded_cents from payments where connect_order_id = ${orderId} and status in ('succeeded','partially_refunded')`;
  if (!p) throw new ConnectError("not_refundable");
  const r = await refundPayment(p.id, p.amount_cents - p.refunded_cents, reason, userId);
  if (!r.ok) throw new ConnectError("refund_failed");
}
export async function ordersCsv(userId: string) {
  await assertAdmin(userId);
  const rows = await listOrders(userId, { limit: 5000 });
  await audit({ actorId: userId, action: "connect.orders_export", entity: "connect_order", metadata: { rows: rows.length } });
  const head = ["reference", "date", "establishment", "acquisition", "status", "payment_method", "payment_status", "units", "subtotal_excl_vat", "shipping_excl_vat", "vat", "total_incl_vat", "currency", "delivery_city", "delivery_postal_code", "planned_delivery", "demo"];
  const m = (c: number) => (c / 100).toFixed(2);
  return [head.join(","), ...rows.map((o) => [o.reference, o.created_at.toISOString(), o.customer_name, o.acquisition, o.status, o.payment_method, o.payment_status, o.units, m(o.subtotal_cents), m(o.shipping_cents), m(o.tax_cents), m(o.total_cents), o.currency, o.delivery.city, o.delivery.postalCode, o.planned_delivery, o.is_demo].map(csvCell).join(","))].join("\r\n");
}

/* ------------------------------------------------------------------ customers, cocoons, contracts */
export async function adminCustomers(userId: string) {
  return withUser(userId, (tx) => tx<{ id: string; name: string; segment: string; is_demo: boolean; created_at: Date; units: number; orders: number }[]>`select c.id, c.name, c.segment, c.is_demo, c.created_at, (select count(*)::int from connect_units u where u.customer_id = c.id and u.status <> 'retired') as units, (select count(*)::int from connect_orders o where o.customer_id = c.id) as orders from connect_customers c where app.has_perm('connect.manage') order by c.created_at desc limit 500`);
}
export async function saveUnit(userId: string, p: { id: string | null; customerId: string; productId: string; label: string; serial: string | null; site: string; room: string; status: Unit["status"]; installedOn: string | null }) {
  await assertAdmin(userId);
  try {
    await withUser(userId, (tx) => p.id
      ? tx`update connect_units set product_id = ${p.productId}, label = ${p.label}, serial_number = ${p.serial}, site = ${p.site}, room = ${p.room}, status = ${p.status}, installed_on = ${p.installedOn} where id = ${p.id} and customer_id = ${p.customerId}`
      : tx`insert into connect_units (customer_id, product_id, label, serial_number, site, room, status, installed_on) values (${p.customerId}, ${p.productId}, ${p.label}, ${p.serial}, ${p.site}, ${p.room}, ${p.status}, ${p.installedOn})`);
  } catch (e) {
    if ((e as { code?: string }).code === "23505") throw new ConnectError("serial_taken");
    throw e;
  }
  await audit({ actorId: userId, action: "connect.unit_save", entity: "connect_customer", entityId: p.customerId, metadata: { label: p.label, status: p.status } });
}
export async function adminUnitProducts(userId: string, customerId: string) {
  return withUser(userId, (tx) => tx<{ id: string; product_id: string }[]>`select id, product_id from connect_units where customer_id = ${customerId}`);
}
export async function adminContracts(userId: string) {
  return withUser(userId, (tx) => tx<(ContractRow & { customer_name: string; is_demo: boolean })[]>`select k.id, k.reference, k.customer_id, c.name as customer_name, k.status, k.monthly_cents, trim(k.currency) as currency, to_char(k.starts_on,'YYYY-MM-DD') as starts_on, to_char(k.ends_on,'YYYY-MM-DD') as ends_on, k.terms, k.is_demo, o.reference as order_reference
    from connect_contracts k join connect_customers c on c.id = k.customer_id left join connect_orders o on o.id = k.order_id where app.has_perm('connect.manage') order by k.created_at desc limit 500`);
}
export async function saveContract(userId: string, p: { id: string; status: string; startsOn: string | null; endsOn: string | null; terms: string | null }) {
  await assertAdmin(userId);
  if (p.status === "active" && !p.startsOn) throw new ConnectError("contract_dates");
  if (p.startsOn && p.endsOn && p.endsOn <= p.startsOn) throw new ConnectError("contract_dates");
  await withUser(userId, (tx) => tx`update connect_contracts set status = ${p.status}, starts_on = ${p.startsOn}, ends_on = ${p.endsOn}, terms = ${p.terms} where id = ${p.id}`);
  await audit({ actorId: userId, action: "connect.contract_update", entity: "connect_contract", entityId: p.id, metadata: { status: p.status } });
}
export async function updateService(userId: string, p: { id: string; status: string; scheduledFor: string | null; reply: string | null }) {
  await assertAdmin(userId);
  const [r] = await withUser(userId, (tx) => tx<{ customer_id: string; reference: string }[]>`update connect_service_requests set status = ${p.status}, scheduled_for = ${p.scheduledFor}, reply = ${p.reply}, updated_at = now() where id = ${p.id} returning customer_id, reference`);
  if (!r) throw new ConnectError("not_found");
  await audit({ actorId: userId, action: "connect.service_update", entity: "connect_service_request", entityId: p.id, metadata: { status: p.status } });
  await notifyBuyers(r.customer_id, { kind: "connect_service", title: { fr: "Maintenance : demande mise à jour", en: "Maintenance: request updated" }, body: { fr: r.reference, en: r.reference }, link: "/connect/espace/maintenance" });
}

/* ------------------------------------------------------------------ settings */
export async function saveSettings(userId: string, p: { directOrders: boolean; terms: boolean; threshold: number; validityDays: number; vatRate: number; sellerName: string | null; sellerAddress: string | null; sellerRegistration: string | null; sellerVat: string | null }) {
  await assertAdmin(userId);
  if (p.directOrders && (!p.terms || !integrations.stripe || !p.sellerName || !p.sellerAddress || !p.sellerRegistration || !p.sellerVat)) throw new ConnectError("direct_orders_requirements");
  await withUser(userId, (tx: Tx) => tx`update connect_settings set direct_orders_enabled = ${p.directOrders}, terms_validated = ${p.terms}, large_order_threshold = ${p.threshold}, quote_validity_days = ${p.validityDays}, vat_rate = ${p.vatRate}, seller_name = ${p.sellerName}, seller_address = ${p.sellerAddress}, seller_registration = ${p.sellerRegistration}, seller_vat_number = ${p.sellerVat}, updated_at = now()`);
  await audit({ actorId: userId, action: "connect.settings_update", entity: "connect_settings", metadata: { directOrders: p.directOrders, terms: p.terms, vatRate: p.vatRate } });
}
export type RateRow = { id: string; carrier: string; country_code: string; postal_prefix: string; base_cents: number; per_unit_cents: number; active: boolean };
export async function adminRates(userId: string) {
  return withUser(userId, (tx) => tx<RateRow[]>`select id, carrier, country_code, postal_prefix, base_cents, per_unit_cents, active from connect_shipping_rates where app.has_perm('connect.manage') order by country_code, postal_prefix, carrier`);
}
export async function addRate(userId: string, p: { carrier: string; country: string; prefix: string; baseCents: number; perUnitCents: number }) {
  await assertAdmin(userId);
  await withUser(userId, (tx) => tx`insert into connect_shipping_rates (carrier, country_code, postal_prefix, base_cents, per_unit_cents) values (${p.carrier}, ${p.country}, ${p.prefix}, ${p.baseCents}, ${p.perUnitCents})`);
  await audit({ actorId: userId, action: "connect.rate_add", entity: "connect_shipping_rate", metadata: p });
}
export async function toggleRate(userId: string, id: string) {
  await assertAdmin(userId);
  await withUser(userId, (tx) => tx`update connect_shipping_rates set active = not active where id = ${id}`);
  await audit({ actorId: userId, action: "connect.rate_toggle", entity: "connect_shipping_rate", entityId: id });
}
