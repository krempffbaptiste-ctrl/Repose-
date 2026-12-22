import { randomBytes } from "node:crypto";
import type postgres from "postgres";

/**
 * RIPOSE CONNECT demo space — ENTIRELY FICTITIOUS, `is_demo = true`, labelled in the UI and excluded from revenue.
 * Idempotent: also adds the space to a demo database that was seeded before RIPOSE CONNECT existed.
 */
export async function seedConnect(sql: postgres.Sql) {
  const [owner] = await sql<{ id: string }[]>`select id from users where email = 'corporate@demo.ripose.ai' and is_demo`;
  const [member] = await sql<{ id: string }[]>`select id from users where email = 'client@demo.ripose.ai' and is_demo`;
  if (!owner || !member) return;
  if ((await sql`select 1 from connect_customers where is_demo limit 1`).length) return;
  await sql.begin(async (tx) => {
    const address = { line1: "1 rue de la Démonstration", line2: "", postalCode: "69000", city: "Lyon", country: "FR" };
    const delivery = { ...address, type: "premises", floor: "2", access: "", elevator: "yes", parking: "", receptionContact: "", slots: "", installation: true };
    const [c] = await tx<{ id: string }[]>`insert into connect_customers (name, segment, billing, delivery, is_demo) values ('Entreprise Démo SAS (fictive)', 'company', ${tx.json(address)}, ${tx.json(delivery)}, true) returning id`;
    await tx`insert into connect_members (customer_id, user_id, role) values (${c!.id}, ${owner.id}, 'owner'), (${c!.id}, ${member.id}, 'member')`;
    const products = await tx<{ id: string; slug: string; name: string; purchase_price_cents: number }[]>`select id, slug, name, purchase_price_cents from connect_products order by sort_order`;
    const [a, b] = products;
    if (!a || !b) return;
    const [u1] = await tx<{ id: string }[]>`insert into connect_units (customer_id, product_id, label, site, room, is_demo) values (${c!.id}, ${a.id}, 'Cocon Démo 1', 'Siège (fictif)', 'Salle de repos, 2e étage', true) returning id`;
    await tx`insert into connect_units (customer_id, product_id, label, site, room, is_demo) values (${c!.id}, ${b.id}, 'Cocon Démo 2', 'Siège (fictif)', 'Espace calme, 3e étage', true)`;
    const ref = async (p: string) => `${p}-${new Date().getFullYear()}-${(await tx<{ n: string }[]>`select nextval('connect_ref_seq')::text as n`)[0]!.n.padStart(5, "0")}`;
    const [q] = await tx<{ id: string }[]>`insert into connect_quotes (reference, kind, acquisition, customer_id, user_id, establishment, segment, contact_name, email, billing, delivery, subtotal_cents, has_unpriced, indicative, token_hash, is_demo)
      values (${await ref("DEV")}, 'quote', 'purchase', ${c!.id}, ${owner.id}, 'Entreprise Démo SAS (fictive)', 'company', 'RH Démo', 'corporate@demo.ripose.ai', ${tx.json(address)}, ${tx.json(delivery)}, ${b.purchase_price_cents * 2}, false, true, ${randomBytes(32)}, true) returning id`;
    await tx`insert into connect_quote_lines (quote_id, product_id, label, quantity, unit_cents) values (${q!.id}, ${b.id}, ${b.name}, 2, ${b.purchase_price_cents})`;
    await tx`insert into connect_service_requests (reference, customer_id, unit_id, user_id, category, description, is_demo) values (${await ref("SAV")}, ${c!.id}, ${u1!.id}, ${owner.id}, 'question', 'Exemple fictif : quel produit utiliser pour nettoyer l''assise ?', true)`;
  });
  console.log("RIPOSE CONNECT demo space added (fictitious).");
}
