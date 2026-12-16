/*
 * RIPOSE Essentiel — demo seed for the simple, low-cost tier. ENTIRELY FICTITIOUS.
 * Every location is status 'demo' + is_demo = true and shown as "Démo fictive".
 * Prices are commercial HYPOTHESES (price_rules.is_hypothesis = true), never final offers.
 *
 * Idempotent: it does nothing if Essentiel demo locations already exist, so it can run on a
 * database seeded before the Essentiel tier existed (e.g. the existing demo deployment).
 */
import type postgres from "postgres";
import { createHash } from "node:crypto";

const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const day = (o: string, c: string) => [[o, c]];
const week = (o: string, c: string) => ({ mon: day(o, c), tue: day(o, c), wed: day(o, c), thu: day(o, c), fri: day(o, c), sat: day(o, c), sun: day(o, c) });
const H24 = week("00:00", "24:00");

type Loc = { slug: string; name: string; kind: string; city: string; address: string; lat: number; lng: number; hours: object; services: string[]; dfr: string; den: string };

/** Fictitious Essentiel demo sites. Kinds favour cheap, under-used spaces: car parks, garages, stations, rest areas, retail parks. */
export const ESSENTIEL_LOCATIONS: Loc[] = [
  { slug: "demo-essentiel-lyon-parking", name: "RIPOSE Essentiel Lyon Parking", kind: "parking", city: "Lyon", address: "Parking souterrain fictif — niveau -1", lat: 45.7578, lng: 4.8320, hours: H24,
    services: ["sleep.cabin", "work.desk", "access.toilet", "access.shower", "access.locker_room", "bag.locker", "food.order"],
    dfr: "Démo fictive : des modules simples posés sur quelques places d'un parking souterrain. Dormir, se laver, poser ses affaires, à petit prix.",
    den: "Fictitious demo: simple modules set on a few bays of an underground car park. Sleep, wash, store your things, for little money." },
  { slug: "demo-essentiel-lille-garage", name: "RIPOSE Essentiel Lille Garage", kind: "parking", city: "Lille", address: "Ancien garage fictif — rez-de-chaussée", lat: 50.6365, lng: 3.0635, hours: week("06:00", "23:00"),
    services: ["sleep.cabin", "work.desk", "access.toilet", "access.shower", "bag.locker", "food.order"],
    dfr: "Démo fictive : un ancien garage reconverti en espace de repos simple et calme, en centre-ville.",
    den: "Fictitious demo: a former garage turned into a simple, quiet rest space in the city centre." },
  { slug: "demo-essentiel-marseille-station", name: "RIPOSE Essentiel Marseille Gare", kind: "train_station", city: "Marseille", address: "Gare fictive — sortie nord", lat: 43.3030, lng: 5.3800, hours: week("05:00", "24:00"),
    services: ["sleep.cabin", "access.toilet", "access.shower", "bag.locker", "food.order"],
    dfr: "Démo fictive en gare : une sieste, une douche et une consigne entre deux trains, sans se ruiner.",
    den: "Fictitious station demo: a nap, a shower and a locker between two trains, without breaking the bank." },
  { slug: "demo-essentiel-a7-rest-area", name: "RIPOSE Essentiel Aire A7", kind: "highway_rest_area", city: "Montélimar", address: "Aire fictive — direction Marseille", lat: 44.5580, lng: 4.7500, hours: H24,
    services: ["sleep.cabin", "access.toilet", "access.shower", "access.locker_room", "food.order"],
    dfr: "Démo fictive sur autoroute : pour les routiers et les longs trajets. Une vraie pause, une douche chaude, un café.",
    den: "Fictitious motorway demo: for truck drivers and long journeys. A real break, a hot shower, a coffee." },
  { slug: "demo-essentiel-toulouse-retail", name: "RIPOSE Essentiel Toulouse Zone commerciale", kind: "mall", city: "Toulouse", address: "Zone commerciale fictive — parking extérieur", lat: 43.6045, lng: 1.4440, hours: week("08:00", "22:00"),
    services: ["sleep.cabin", "work.desk", "access.toilet", "access.shower", "bag.locker", "food.order"],
    dfr: "Démo fictive : quelques modules sur le parking d'une zone commerciale. Souffler, recharger, travailler une heure.",
    den: "Fictitious demo: a few modules on a retail-park car park. Take a breather, recharge, work for an hour." },
];

/** Per-site service descriptions: the network-wide ones describe the Signature range (premium bedding, towels...). */
const DESCRIPTIONS: Record<string, { fr: string; en: string }> = {
  "sleep.cabin": { fr: "Cabine simple : un vrai lit, ventilation, prise USB-C et bouton d'appel. Draps changés à chaque passage.", en: "Simple cabin: a real bed, ventilation, USB-C socket and a call button. Sheets changed after every guest." },
  "work.desk": { fr: "Poste simple avec Wi-Fi et prise. 600 min = journée.", en: "Simple desk with Wi-Fi and a power socket. 600 min = day pass." },
  "access.toilet": { fr: "Toilettes propres, nettoyées régulièrement.", en: "Clean toilets, cleaned regularly." },
  "access.shower": { fr: "Douche privée et chaude. Serviette et produits non fournis : apportez les vôtres.", en: "Private hot shower. Towel and toiletries not provided: bring your own." },
  "access.locker_room": { fr: "Vestiaire avec casiers pour se changer.", en: "Changing room with lockers." },
  "food.order": { fr: "Coin snack simple : commandez, payez, retirez avec votre QR code.", en: "Simple snack corner: order, pay, collect with your QR code." },
};

type PriceSeed = { svc: string; dur: number | null; amount: number; unit?: string; cat?: string };
/** Essentiel price HYPOTHESES (EUR cents). Read from price_rules by every page; never hard-coded in components. */
export const ESSENTIEL_PRICES: PriceSeed[] = [
  { svc: "sleep.cabin", dur: 60, amount: 600 }, { svc: "sleep.cabin", dur: 90, amount: 800 }, { svc: "sleep.cabin", dur: 480, amount: 2500 },
  { svc: "work.desk", dur: null, amount: 200, unit: "per_hour" }, { svc: "work.desk", dur: 600, amount: 800 },
  { svc: "access.toilet", dur: 15, amount: 50 },
  { svc: "access.shower", dur: 20, amount: 300 }, { svc: "access.shower", dur: 30, amount: 400 },
  { svc: "access.locker_room", dur: 60, amount: 100 },
  { svc: "bag.locker", dur: 120, amount: 200, cat: "S" }, { svc: "bag.locker", dur: 360, amount: 300, cat: "S" }, { svc: "bag.locker", dur: 1440, amount: 500, cat: "S" },
  { svc: "bag.locker", dur: 120, amount: 300, cat: "M" }, { svc: "bag.locker", dur: 360, amount: 400, cat: "M" }, { svc: "bag.locker", dur: 1440, amount: 700, cat: "M" },
];

/** Simple snack corner: a few cheap basics instead of a full menu. Nutrition values are fictitious. */
const PRODUCTS: [string, string, string, string, number, string[], object][] = [
  ["ES-CAFE", "coffee", "Café filtre", "Filter coffee", 100, [], { kcal: 2 }],
  ["ES-INFU", "tea", "Thé ou infusion", "Tea or herbal tea", 100, [], { kcal: 1 }],
  ["ES-EAU", "drink", "Eau 50 cl", "Water 50 cl", 80, [], { kcal: 0 }],
  ["ES-SOUP", "meal", "Soupe du jour", "Soup of the day", 250, ["celery"], { kcal: 45, protein_g: 1.5, carbs_g: 7, fat_g: 1.2 }],
  ["ES-SAND", "meal", "Sandwich du jour", "Sandwich of the day", 350, ["gluten", "milk"], { kcal: 240, protein_g: 10, carbs_g: 30, fat_g: 8 }],
  ["ES-PATE", "meal", "Pâtes du jour", "Pasta of the day", 450, ["gluten", "eggs"], { kcal: 150, protein_g: 5, carbs_g: 26, fat_g: 3 }],
  ["ES-FRUIT", "fruit", "Fruit de saison", "Seasonal fruit", 60, [], { kcal: 50, carbs_g: 12 }],
  ["ES-BISC", "snack", "Biscuits", "Biscuits", 120, ["gluten", "milk"], { kcal: 450, protein_g: 6, carbs_g: 68, fat_g: 16 }],
];

export async function seedEssentiel(sql: postgres.Sql) {
  const [already] = await sql`select 1 from locations where tier = 'essentiel' limit 1`;
  if (already) return false;
  const [hq] = await sql<{ id: string }[]>`select id from organizations where kind = 'ripose_hq' order by created_at limit 1`;
  if (!hq) throw new Error("seedEssentiel: run the main demo seed first (no RIPOSE organization).");
  const svcIds = Object.fromEntries((await sql<{ key: string; id: string }[]>`select key, id from services`).map((s) => [s.key, s.id]));

  // ---------------------------------------------------------------- snack products (shared catalogue, stocked only in Essentiel sites)
  const productIds: string[] = [];
  for (const [sku, cat, nfr, nen, price, allergens, nutrition] of PRODUCTS) {
    const [p] = await sql<{ id: string }[]>`insert into products (sku, category, name, description, price_cents, allergens, nutrition)
      values (${sku}, ${cat}, ${sql.json({ fr: nfr, en: nen })}, ${sql.json({ fr: "Produit simple de démonstration (gamme Essentiel). Valeurs nutritionnelles indicatives fictives (pour 100 g/ml).", en: "Simple demo product (Essentiel range). Fictitious indicative nutrition values (per 100 g/ml)." })},
        ${price}, ${allergens}, ${sql.json(nutrition)})
      on conflict (sku) do update set sku = excluded.sku returning id`;
    productIds.push(p!.id);
  }

  for (const l of ESSENTIEL_LOCATIONS) {
    const [loc] = await sql<{ id: string }[]>`insert into locations (organization_id, slug, name, kind, tier, status, is_demo, country_code, city, address, lat, lng, timezone, currency, vat_rate, opening_hours, accessibility, description, access_instructions)
      values (${hq.id}, ${l.slug}, ${l.name}, ${l.kind}, 'essentiel', 'demo', true, 'FR', ${l.city}, ${l.address}, ${l.lat}, ${l.lng}, 'Europe/Paris', 'EUR', 0.2,
        ${sql.json(l.hours)}, ${sql.json({ step_free: true, accessible_cabins: 1, accessible_toilets: true, hearing_loop: false, staff_assistance: false })},
        ${sql.json({ fr: l.dfr, en: l.den })},
        ${sql.json({ fr: "Suivez la signalétique RIPOSE Essentiel (adresse fictive de démonstration). Pas d'accueil permanent : un bouton d'appel est présent dans chaque espace.", en: "Follow the RIPOSE Essentiel signage (fictitious demo address). No permanent front desk: every space has a call button." })})
      on conflict (slug) do nothing returning id`;
    if (!loc) continue;
    const lid = loc.id;
    for (const key of l.services) {
      const settings = DESCRIPTIONS[key] ? { description: DESCRIPTIONS[key] } : {};
      await sql`insert into location_services (location_id, service_id, settings) values (${lid}, ${svcIds[key]!}, ${sql.json(settings)})`;
    }

    const add = async (svc: string, code: string, name: string, cat: string, extra: { capacity?: number; accessible?: boolean; amenities?: string[]; clean?: number } = {}) => {
      if (!l.services.includes(svc)) return null;
      const [r] = await sql<{ id: string }[]>`insert into resources (location_id, service_id, code, name, category, capacity, accessible, amenities, floor, clean_every_uses)
        values (${lid}, ${svcIds[svc]!}, ${code}, ${name}, ${cat}, ${extra.capacity ?? 1}, ${extra.accessible ?? false}, ${sql.json(extra.amenities ?? [])}, '0', ${extra.clean ?? null}) returning id`;
      await sql`insert into access_devices (location_id, resource_id, kind, adapter, label, api_key_hash, state)
        values (${lid}, ${r!.id}, ${svc.startsWith("sleep") ? "cabin_controller" : svc.startsWith("bag") ? "locker_lock" : "door_lock"}, 'simulation', ${`${code} — simulation`}, ${sha(`demo-device-${l.slug}-${code}`)}, '{}'::jsonb)`;
      return r!.id;
    };
    // Simple cabins: a real bed, fresh air, a socket and a call button. Nothing more.
    for (let i = 1; i <= 6; i++) {
      const accessible = i === 6;
      const id = await add("sleep.cabin", `E-${String(i).padStart(2, "0")}`, accessible ? `Cabine simple ${i} (accessible)` : `Cabine simple ${i}`, accessible ? "accessible" : "standard",
        { accessible, amenities: ["bed", "ventilation", "usb_c", "sos_button"] });
      if (id) await sql`insert into cabins (resource_id, bed_type, has_private_shower) values (${id}, 'single', false)`;
    }
    for (let i = 1; i <= 4; i++) await add("work.desk", `D-${i}`, `Poste ${i}`, "desk", { amenities: ["wifi", "power"], accessible: i === 1 });
    await add("access.toilet", "WC", "Toilettes", "standard", { capacity: 4, accessible: true, clean: 10 });
    for (let i = 1; i <= 3; i++) await add("access.shower", `S-${i}`, `Douche ${i}`, i === 3 ? "accessible" : "standard", { accessible: i === 3 });
    await add("access.locker_room", "V", "Vestiaire", "standard", { capacity: 12, accessible: true, clean: 25 });
    const sizes: [string, string][] = [["S", "35×45×55"], ["S", "35×45×55"], ["S", "35×45×55"], ["M", "45×55×80"], ["M", "45×55×80"]];
    for (const [i, [sz, dims]] of sizes.entries()) {
      const id = await add("bag.locker", `L-${i + 1}`, `Casier ${i + 1} (${sz})`, sz);
      if (id) await sql`insert into lockers (resource_id, size, dimensions_cm) values (${id}, ${sz}, ${dims})`;
    }
    await sql`insert into access_devices (location_id, kind, adapter, label, api_key_hash) values (${lid}, 'door_lock', 'simulation', 'Entrée — simulation', ${sha(`demo-device-${l.slug}-ENTRY`)})`;

    for (const p of ESSENTIEL_PRICES) {
      if (!l.services.includes(p.svc)) continue;
      await sql`insert into price_rules (service_id, location_id, resource_category, duration_min, unit, amount_cents, currency, is_hypothesis)
        values (${svcIds[p.svc]!}, ${lid}, ${p.cat ?? null}, ${p.dur}, ${p.unit ?? "per_booking"}, ${p.amount}, 'EUR', true)`;
    }
    if (l.services.includes("food.order")) for (const pid of productIds) await sql`insert into inventory (location_id, product_id, quantity) values (${lid}, ${pid}, 30) on conflict do nothing`;
  }

  // ---------------------------------------------------------------- ESSENTIEL plan (HYPOTHESIS), placed right after the free plan
  const [plan] = await sql`select 1 from membership_plans where key = 'essentiel'`;
  if (!plan) {
    await sql`update membership_plans set sort_order = sort_order + 1 where sort_order >= 1`;
    await sql`insert into membership_plans (key, name, audience, price_cents, monthly_credit_cents, discount_pct, included_access, priority_booking, benefits, is_hypothesis, sort_order)
      values ('essentiel', ${sql.json({ fr: "ESSENTIEL", en: "ESSENTIEL" })}, 'general', 490, 0, 5,
        ${sql.json({ toilet: { per_month: 30 }, shower: { per_month: 6 } })}, false,
        ${sql.json({ fr: ["6 douches / mois incluses", "30 accès toilettes / mois", "-5 % sur les réservations"], en: ["6 showers / month included", "30 toilet accesses / month", "5% off bookings"] })},
        true, 1)`;
  }
  return true;
}
