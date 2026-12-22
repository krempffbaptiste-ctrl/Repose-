import "server-only";
import { asSystem, sql, withUser, type Tx } from "../db";
import { env } from "../env";
import { randomToken, sha256 } from "../crypto";
import { sendEmail } from "../adapters/email";
import { audit } from "../audit";
import { addressComplete, estimateShipping, priceConfig, requestSchema, totals, type Address, type Delivery, type RequestInput } from "@/lib/connect";
import { ConnectError, getSettings, listOptions, listProducts, listShippingRates } from "./catalog";
import { nextRef, notifyBuyers, notifyTeam } from "./refs";

export type QuoteRow = {
  id: string; reference: string; kind: string; status: string; acquisition: "purchase" | "rental" | null; customer_id: string | null; user_id: string | null; establishment: string; segment: string; contact_name: string; email: string; phone: string | null;
  vat_number: string | null; billing: Partial<Address>; delivery: Partial<Delivery>; customization: string | null; message: string | null; currency: string; vat_rate: number; subtotal_cents: number; shipping_cents: number | null;
  has_unpriced: boolean; indicative: boolean; valid_until: string | null; expired: boolean; sent_at: Date | null; decided_at: Date | null; seller_message: string | null; is_demo: boolean; created_at: Date; order_id: string | null;
};
export type QuoteLine = { id: string; product_id: string | null; option_id: string | null; label: string; quantity: number; unit_cents: number | null };
const COLS = `q.id, q.reference, q.kind, q.status, q.acquisition, q.customer_id, q.user_id, q.establishment, q.segment, q.contact_name, q.email::text as email, q.phone, q.vat_number, q.billing, q.delivery, q.customization, q.message, trim(q.currency) as currency,
  q.vat_rate::float as vat_rate, q.subtotal_cents, q.shipping_cents, q.has_unpriced, q.indicative, to_char(q.valid_until,'YYYY-MM-DD') as valid_until, (q.valid_until is not null and q.valid_until < current_date) as expired,
  q.sent_at, q.decided_at, q.seller_message, q.is_demo, q.created_at, (select o.id from connect_orders o where o.quote_id = q.id) as order_id`;

/** First establishment the user may buy for; created from the request when they have none. */
export async function ensureCustomer(tx: Tx, userId: string, from: { establishment: string; segment: string; vatNumber: string | null; phone: string | null; billing: unknown; delivery: unknown }): Promise<string> {
  await tx`select pg_advisory_xact_lock(hashtextextended(${"connect-customer:" + userId}, 0))`;
  const [m] = await tx<{ customer_id: string }[]>`select customer_id from connect_members where user_id = ${userId} and role in ('owner','manager') order by created_at limit 1`;
  if (m) return m.customer_id;
  const [c] = await tx<{ id: string }[]>`insert into connect_customers (name, segment, vat_number, phone, billing, delivery)
    values (${from.establishment}, ${from.segment}, ${from.vatNumber}, ${from.phone}, ${tx.json(from.billing as never)}, ${tx.json(from.delivery as never)}) returning id`;
  await tx`insert into connect_members (customer_id, user_id, role) values (${c!.id}, ${userId}, 'owner')`;
  return c!.id;
}

/**
 * Store a quote / callback / demo / contact request. Prices are recomputed from the database: nothing
 * priced by the browser is trusted. Visitors have no account, so the request is readable only through an
 * unguessable link (256-bit token, stored hashed) or later from their space.
 */
export async function submitRequest(raw: RequestInput, userId: string | null) {
  const d = requestSchema.parse(raw);
  const [products, options, rates, settings] = await Promise.all([listProducts(), listOptions(), listShippingRates(), getSettings()]);
  const acquisition = d.acquisition ?? "purchase";
  let priced;
  try { priced = priceConfig(d.config, acquisition, products, options); } catch { throw new ConnectError("invalid_configuration"); }
  const ship = priced.units ? estimateShipping(rates, d.delivery.country, d.delivery.postalCode, priced.units) : null;
  // installation is always quoted by the team
  const shipping = d.delivery.installation ? null : ship?.cents ?? null;
  const indicative = d.config.some((c) => { const p = products.find((x) => x.slug === c.slug)!; return p.price_indicative || p.status !== "available"; });
  const token = randomToken(32);
  const ref = await asSystem(async (tx) => {
    const customerId = userId && d.kind === "quote" ? await ensureCustomer(tx, userId, { establishment: d.establishment, segment: d.segment, vatNumber: d.vatNumber || null, phone: d.phone || null, billing: d.billing, delivery: d.delivery }) : null;
    const reference = await nextRef(tx, "DEV");
    const [q] = await tx<{ id: string }[]>`insert into connect_quotes (reference, kind, acquisition, customer_id, user_id, establishment, segment, contact_name, email, phone, vat_number, billing, delivery, customization, message, currency, vat_rate, subtotal_cents, shipping_cents, has_unpriced, indicative, token_hash)
      values (${reference}, ${d.kind}, ${d.config.length ? acquisition : null}, ${customerId}, ${userId}, ${d.establishment}, ${d.segment}, ${d.contactName}, ${d.email}, ${d.phone || null}, ${d.vatNumber || null}, ${tx.json(d.billing)}, ${tx.json(d.delivery)}, ${d.customization || null}, ${d.message || null},
        ${priced.currency}, ${settings.vat_rate}, ${priced.subtotalCents}, ${shipping}, ${priced.hasUnpriced}, ${indicative}, ${sha256(token)}) returning id`;
    for (const [i, l] of priced.lines.entries()) await tx`insert into connect_quote_lines (quote_id, product_id, option_id, label, quantity, unit_cents, position) values (${q!.id}, ${l.productId}, ${l.optionId}, ${l.label.fr}, ${l.quantity}, ${l.unitCents}, ${i})`;
    return { id: q!.id, reference };
  });
  const path = `/connect/devis/${ref.reference}?k=${token}`;
  await sendEmail({ to: d.email, subject: `RIPOSE CONNECT — ${ref.reference}`, template: `connect_${d.kind}_received`, text: `Bonjour ${d.contactName},\n\nNous avons bien reçu votre demande ${ref.reference}. Notre équipe vous recontacte ; aucun montant n'est dû à ce stade.\nSuivre la demande : ${env.APP_URL}${path}\n\n—\nHello ${d.contactName},\n\nWe have received your request ${ref.reference}. Our team will get back to you; nothing is due at this stage.\nFollow the request: ${env.APP_URL}${path}` });
  await notifyTeam({ kind: "connect_request", title: { fr: "Nouvelle demande RIPOSE CONNECT", en: "New RIPOSE CONNECT request" }, body: { fr: `${ref.reference} — ${d.establishment}`, en: `${ref.reference} — ${d.establishment}` }, link: `/admin/connect/quotes/${ref.id}` });
  return { reference: ref.reference, token, path };
}

/** A request, visible with its secret link or by an authorised user (RLS). */
export async function getQuote(reference: string, access: { token?: string | null; userId?: string | null }): Promise<{ quote: QuoteRow; lines: QuoteLine[] } | null> {
  if (!/^DEV-\d{4}-\d{5,}$/.test(reference)) return null;
  const read = async (tx: Tx, byToken: Buffer | null) => {
    const [quote] = await tx<QuoteRow[]>`select ${tx.unsafe(COLS)} from connect_quotes q where q.reference = ${reference} and (${byToken}::bytea is null or q.token_hash = ${byToken})`;
    if (!quote) return null;
    const lines = await tx<QuoteLine[]>`select id, product_id, option_id, label, quantity, unit_cents from connect_quote_lines where quote_id = ${quote.id} order by position`;
    return { quote, lines };
  };
  if (access.token && access.token.length <= 100) {
    const r = await asSystem((tx) => read(tx, sha256(access.token!)));
    if (r) return r;
  }
  return access.userId ? withUser(access.userId, (tx) => read(tx, null)) : null;
}

/** Attach a request made as a visitor to the signed-in user's establishment. Requires the secret link. */
export async function claimQuote(userId: string, reference: string, token: string) {
  await asSystem(async (tx) => {
    const [q] = await tx<QuoteRow[]>`select ${tx.unsafe(COLS)} from connect_quotes q where q.reference = ${reference} and q.token_hash = ${sha256(token)} for update`;
    if (!q) throw new ConnectError("not_found");
    if (q.customer_id) throw new ConnectError("already_claimed");
    const customerId = await ensureCustomer(tx, userId, { establishment: q.establishment, segment: q.segment, vatNumber: q.vat_number, phone: q.phone, billing: q.billing, delivery: q.delivery });
    await tx`update connect_quotes set customer_id = ${customerId}, user_id = ${userId}, updated_at = now() where id = ${q.id}`;
  });
}

/** What still prevents online acceptance of a sent quote (empty = can be accepted). */
export async function acceptanceBlockers(tx: Tx, q: QuoteRow): Promise<string[]> {
  const out: string[] = [];
  const lines = await tx<{ quantity: number; unit_cents: number | null; status: string | null; stock_quantity: number | null; option_id: string | null }[]>`
    select l.quantity, l.unit_cents, p.status, p.stock_quantity, l.option_id from connect_quote_lines l left join connect_products p on p.id = l.product_id where l.quote_id = ${q.id}`;
  const units = lines.filter((l) => l.status !== null && l.option_id === null);
  if (!units.length || units.some((l) => l.status !== "available")) out.push("not_available");
  if (lines.some((l) => l.unit_cents === null) || q.shipping_cents === null || q.indicative) out.push("not_final");
  const [s] = await tx<{ ok: boolean }[]>`select terms_validated as ok from connect_settings`;
  if (!s?.ok) out.push("terms");
  if (!addressComplete(q.billing) || !addressComplete(q.delivery)) out.push("address");
  return out;
}

export async function quoteBlockers(q: QuoteRow) { return asSystem((tx) => acceptanceBlockers(tx, q)); }

/**
 * Accept a sent quote: creates the order (paid by invoice), reserves real stock and, for rentals, drafts the contract.
 * Refused as long as the product is not actually available — whatever the UI shows.
 */
export async function acceptQuote(userId: string, quoteId: string) {
  const visible = await withUser(userId, (tx) => tx<{ customer_id: string | null; ok: boolean }[]>`select customer_id, app.connect_is_buyer(customer_id) as ok from connect_quotes where id = ${quoteId}`);
  if (!visible[0]?.ok) throw new ConnectError("forbidden");
  const r = await asSystem(async (tx) => {
    const [q] = await tx<QuoteRow[]>`select ${tx.unsafe(COLS)} from connect_quotes q where q.id = ${quoteId} for update`;
    if (!q || q.status !== "sent" || !q.customer_id || !q.acquisition) throw new ConnectError("quote_not_open");
    if (q.expired) throw new ConnectError("quote_expired");
    const blockers = await acceptanceBlockers(tx, q);
    if (blockers.length) throw new ConnectError("quote_not_acceptable");
    const lines = await tx<QuoteLine[]>`select id, product_id, option_id, label, quantity, unit_cents from connect_quote_lines where quote_id = ${q.id} order by position`;
    await holdStock(tx, lines);
    const t = totals(q.subtotal_cents, q.shipping_cents!, q.vat_rate);
    const reference = await nextRef(tx, "CMD");
    const [o] = await tx<{ id: string }[]>`insert into connect_orders (reference, customer_id, user_id, quote_id, acquisition, status, payment_method, contact_name, email, phone, vat_number, billing, delivery, currency, vat_rate, subtotal_cents, shipping_cents, tax_cents, total_cents, stock_held)
      values (${reference}, ${q.customer_id}, ${userId}, ${q.id}, ${q.acquisition}, 'confirmed', 'bank_transfer', ${q.contact_name}, ${q.email}, ${q.phone}, ${q.vat_number}, ${tx.json(q.billing)}, ${tx.json(q.delivery)}, ${q.currency}, ${q.vat_rate}, ${q.subtotal_cents}, ${q.shipping_cents}, ${t.taxCents}, ${t.totalCents}, true) returning id`;
    for (const [i, l] of lines.entries()) await tx`insert into connect_order_lines (order_id, product_id, option_id, label, quantity, unit_cents, position) values (${o!.id}, ${l.product_id}, ${l.option_id}, ${l.label}, ${l.quantity}, ${l.unit_cents}, ${i})`;
    await tx`insert into connect_order_events (order_id, status) values (${o!.id}, 'confirmed')`;
    if (q.acquisition === "rental") await tx`insert into connect_contracts (reference, customer_id, order_id, monthly_cents, currency) values (${await nextRef(tx, "LOC")}, ${q.customer_id}, ${o!.id}, ${q.subtotal_cents}, ${q.currency})`;
    await tx`update connect_quotes set status = 'accepted', decided_at = now(), updated_at = now() where id = ${q.id}`;
    await audit({ actorId: userId, action: "connect.quote_accept", entity: "connect_quote", entityId: q.id, metadata: { order: reference } }, tx);
    return { orderId: o!.id, reference, customerId: q.customer_id };
  });
  await notifyTeam({ kind: "connect_order", title: { fr: "Devis accepté", en: "Quote accepted" }, body: { fr: `Commande ${r.reference} créée.`, en: `Order ${r.reference} created.` }, link: `/admin/connect/orders/${r.orderId}` });
  await notifyBuyers(r.customerId, { kind: "connect_order", title: { fr: "Commande enregistrée", en: "Order recorded" }, body: { fr: `Votre commande ${r.reference} est enregistrée. La date de livraison vous sera confirmée par notre équipe.`, en: `Your order ${r.reference} is recorded. Our team will confirm the delivery date.` }, link: `/connect/espace/commandes/${r.orderId}` });
  return r.orderId;
}

export async function declineQuote(userId: string, quoteId: string) {
  const [v] = await withUser(userId, (tx) => tx<{ ok: boolean }[]>`select app.connect_is_buyer(customer_id) as ok from connect_quotes where id = ${quoteId}`);
  if (!v?.ok) throw new ConnectError("forbidden");
  const done = await sql`update connect_quotes set status = 'declined', decided_at = now(), updated_at = now() where id = ${quoteId} and status = 'sent' returning id`;
  if (!done.length) throw new ConnectError("quote_not_open");
  await audit({ actorId: userId, action: "connect.quote_decline", entity: "connect_quote", entityId: quoteId });
}

/** Reserve real stock atomically (product lines only, always in the same order to avoid deadlocks). */
export async function holdStock(tx: Tx, lines: { product_id: string | null; option_id: string | null; quantity: number }[]) {
  for (const l of [...lines].filter((x) => x.product_id && !x.option_id).sort((a, b) => a.product_id!.localeCompare(b.product_id!))) {
    const ok = await tx`update connect_products set stock_quantity = stock_quantity - ${l.quantity}, updated_at = now() where id = ${l.product_id} and status = 'available' and stock_quantity >= ${l.quantity} returning id`;
    if (!ok.length) throw new ConnectError("out_of_stock");
  }
}
