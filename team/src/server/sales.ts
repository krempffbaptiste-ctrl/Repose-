import "server-only";
import { withUser } from "./db";
import type { CurrentUser } from "./auth";
import { DomainError } from "./errors";

export const DEAL_STAGES = ["lead", "quote", "negotiation", "won", "lost"] as const;
export type Client = { id: string; name: string; registration_number: string | null; contact_name: string | null; contact_email: string | null; contact_phone: string | null; unit_name: string; mine: boolean };
export type Deal = { id: string; client_name: string; title: string; stage: string; amount_cents: number; currency: string; expected_on: string | null; unit_name: string; mine: boolean };
export const salesBoard = (u: CurrentUser) => withUser(u.id, async (tx) => ({
  clients: await tx<Client[]>`select c.*, o.name unit_name, app.has_perm('sales.manage', c.org_unit_id) mine from clients c join org_units o on o.id = c.org_unit_id where c.is_active order by c.name limit 500`,
  deals: await tx<Deal[]>`select d.id, c.name client_name, d.title, d.stage, d.amount_cents::float8 amount_cents, d.currency, d.expected_on, o.name unit_name, app.has_perm('sales.manage', d.org_unit_id) mine from deals d join clients c on c.id = d.client_id join org_units o on o.id = d.org_unit_id
    where d.closed_at is null or d.closed_at > now() - interval '12 months' order by d.expected_on nulls last, d.created_at limit 500`,
  totals: await tx<{ stage: string; currency: string; n: number; amount: number }[]>`select stage, currency, count(*)::int n, sum(amount_cents)::float8 amount from deals where closed_at is null or closed_at > now() - interval '12 months' group by 1, 2`,
}));
export async function createClient(u: CurrentUser, i: { unitId: string; name: string; registrationNumber: string | null; contactName: string | null; contactEmail: string | null; contactPhone: string | null }) {
  await withUser(u.id, async (tx) => {
    const [c] = await tx<{ id: string }[]>`insert into clients (org_unit_id, name, registration_number, contact_name, contact_email, contact_phone, created_by) values (${i.unitId}, ${i.name}, ${i.registrationNumber}, ${i.contactName}, ${i.contactEmail}, ${i.contactPhone}, ${u.id}) returning id`;
    await tx`select app.audit('client.create', 'client', ${c!.id}, ${i.unitId}, ${tx.json({ name: i.name })})`;
  });
}
export async function createDeal(u: CurrentUser, i: { clientId: string; title: string; amountCents: number; expectedOn: string | null }) {
  await withUser(u.id, async (tx) => {
    const r = await tx`insert into deals (client_id, org_unit_id, currency, title, amount_cents, expected_on, owner_id) select c.id, o.id, o.currency, ${i.title}, ${i.amountCents}, ${i.expectedOn}, ${u.id} from clients c join org_units o on o.id = c.org_unit_id where c.id = ${i.clientId}`;
    if (r.count !== 1) throw new DomainError("not_found");
  });
}
export async function moveDeal(u: CurrentUser, id: string, stage: string) {
  await withUser(u.id, async (tx) => {
    const [d] = await tx<{ org_unit_id: string }[]>`update deals set stage = ${stage}, closed_at = ${stage === "won" || stage === "lost" ? new Date() : null} where id = ${id} returning org_unit_id`;
    if (!d) throw new DomainError("forbidden");
    await tx`select app.audit('deal.stage', 'deal', ${id}, ${d.org_unit_id}, ${tx.json({ stage })})`;
  });
}
