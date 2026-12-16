/*
 * Demo seed — ENTIRELY FICTITIOUS data. Every location is is_demo = true and labelled
 * "Démo fictive" in the UI. No real partner, person, certification or health data.
 * Run: npm run db:seed   (refuses to run when NODE_ENV=production)
 * Demo passwords: DEMO_PASSWORD env var, or a random one printed once.
 */
import postgres from "postgres";
import { loadEnvConfig } from "@next/env";
import { createHash, randomBytes } from "node:crypto";
import { hashPassword, randomToken } from "../src/server/crypto";
import { seedEssentiel } from "./seed-essentiel";

loadEnvConfig(process.cwd()); // same .env files as the app (never overrides platform variables)
// A production build only seeds the fictitious demo data for an explicit demo deployment.
if (process.env.NODE_ENV === "production" && process.env.ALLOW_DEMO_ACCOUNTS !== "true") {
  console.log("Production without ALLOW_DEMO_ACCOUNTS=true: demo data not seeded.");
  process.exit(0);
}
if (process.env.NODE_ENV === "production" && (process.env.DEMO_PASSWORD ?? "").length < 10) {
  throw new Error("Set DEMO_PASSWORD (10+ characters) in the platform settings: it becomes the password of the demo accounts.");
}
const sql = postgres(process.env.DATABASE_URL_UNPOOLED || process.env.POSTGRES_URL_NON_POOLING || process.env.DATABASE_URL || process.env.POSTGRES_URL || "postgres://postgres@localhost:5432/ripose", { onnotice: () => {} });
const DEMO_PASSWORD = process.env.DEMO_PASSWORD ?? randomToken(12);

const H24 = { mon: [["00:00", "24:00"]], tue: [["00:00", "24:00"]], wed: [["00:00", "24:00"]], thu: [["00:00", "24:00"]], fri: [["00:00", "24:00"]], sat: [["00:00", "24:00"]], sun: [["00:00", "24:00"]] };
const day = (o: string, c: string) => [[o, c]];
const CAMPUS = { mon: day("07:00", "22:00"), tue: day("07:00", "22:00"), wed: day("07:00", "22:00"), thu: day("07:00", "22:00"), fri: day("07:00", "22:00"), sat: day("09:00", "19:00") };
const CITY = { mon: day("06:00", "23:00"), tue: day("06:00", "23:00"), wed: day("06:00", "23:00"), thu: day("06:00", "23:00"), fri: day("06:00", "23:00"), sat: day("07:00", "23:00"), sun: day("08:00", "21:00") };

type Svc = { key: string; universe: string; mode: string; durations: number[]; buffer: number; fr: string; en: string; dfr: string; den: string; pfr?: string; pen?: string };
const SERVICES: Svc[] = [
  { key: "sleep.cabin", universe: "sleep", mode: "slot", durations: [60, 90, 480], buffer: 15, fr: "Cabine de repos", en: "Rest cabin", dfr: "Cabine insonorisée avec literie premium, éclairage circadien et réveil doux.", den: "Soundproofed cabin with premium bedding, circadian lighting and gentle wake-up." },
  { key: "work.desk", universe: "work", mode: "slot", durations: [60, 120, 240, 600], buffer: 5, fr: "Poste de travail", en: "Workstation", dfr: "Poste individuel avec Wi-Fi, prises et éclairage de travail. 600 min = pass journée.", den: "Individual desk with Wi-Fi, power and task lighting. 600 min = day pass." },
  { key: "work.phone_booth", universe: "work", mode: "slot", durations: [30, 60], buffer: 5, fr: "Cabine téléphonique", en: "Phone booth", dfr: "Cabine acoustique pour appels et visioconférences.", den: "Acoustic booth for calls and video meetings." },
  { key: "work.meeting_room", universe: "work", mode: "slot", durations: [60, 120, 240], buffer: 10, fr: "Salle de réunion", en: "Meeting room", dfr: "Salle équipée d'écran et de visioconférence.", den: "Room with screen and video conferencing." },
  { key: "wellness.meditation", universe: "wellness", mode: "session", durations: [], buffer: 0, fr: "Méditation guidée", en: "Guided meditation", dfr: "Séance collective de méditation de pleine conscience.", den: "Group mindfulness meditation session.", pfr: "Pratique de bien-être, ne remplace pas un suivi médical ou psychologique.", pen: "Wellbeing practice; does not replace medical or psychological care." },
  { key: "wellness.breathing", universe: "wellness", mode: "session", durations: [], buffer: 0, fr: "Respiration & gestion du stress", en: "Breathing & stress management", dfr: "Techniques de respiration et de relaxation.", den: "Breathing and relaxation techniques.", pfr: "Déconseillé en cas de pathologie respiratoire non stabilisée : demandez l'avis de votre médecin.", pen: "Not advised with unstabilised respiratory conditions: ask your doctor." },
  { key: "wellness.yoga", universe: "wellness", mode: "session", durations: [], buffer: 0, fr: "Yoga & mobilité", en: "Yoga & mobility", dfr: "Cours collectif tous niveaux.", den: "All-levels group class.", pfr: "Signalez toute blessure, grossesse ou douleur à l'intervenant avant la séance.", pen: "Tell the instructor about any injury, pregnancy or pain before class." },
  { key: "wellness.massage", universe: "wellness", mode: "slot", durations: [30, 60], buffer: 15, fr: "Massage bien-être", en: "Wellbeing massage", dfr: "Massage de relaxation non thérapeutique.", den: "Non-therapeutic relaxation massage.", pfr: "Massage de bien-être sans visée thérapeutique. Contre-indiqué notamment en cas de fièvre, phlébite, lésion cutanée.", pen: "Non-therapeutic. Contraindicated with fever, phlebitis, skin lesions among others." },
  { key: "wellness.sauna", universe: "wellness", mode: "slot", durations: [30, 45], buffer: 15, fr: "Sauna", en: "Sauna", dfr: "Sauna privatif.", den: "Private sauna.", pfr: "Contre-indiqué en cas de troubles cardiovasculaires, grossesse, consommation d'alcool. Hydratez-vous.", pen: "Contraindicated with cardiovascular conditions, pregnancy, alcohol. Stay hydrated." },
  { key: "wellness.light_therapy", universe: "wellness", mode: "slot", durations: [20, 30], buffer: 5, fr: "Luminothérapie", en: "Light therapy", dfr: "Séance de lumière vive pour le confort et la vigilance.", den: "Bright-light session for comfort and alertness.", pfr: "Déconseillée en cas de pathologie oculaire ou de traitement photosensibilisant.", pen: "Not advised with eye conditions or photosensitising medication." },
  { key: "sport.open_gym", universe: "sport", mode: "session", durations: [], buffer: 0, fr: "Accès salle de sport", en: "Gym access", dfr: "Créneau d'accès libre musculation & cardio.", den: "Open gym slot: weights & cardio.", pfr: "Échauffez-vous et adaptez l'intensité à votre condition physique.", pen: "Warm up and adapt intensity to your fitness level." },
  { key: "sport.class", universe: "sport", mode: "session", durations: [], buffer: 0, fr: "Cours collectif", en: "Group class", dfr: "Pilates, HIIT, mobilité, préparation physique.", den: "Pilates, HIIT, mobility, conditioning." },
  { key: "sport.coaching", universe: "sport", mode: "session", durations: [], buffer: 0, fr: "Coaching individuel", en: "Personal coaching", dfr: "Séance individuelle avec un coach.", den: "One-to-one session with a coach." },
  { key: "access.toilet", universe: "access", mode: "instant_access", durations: [15], buffer: 0, fr: "Toilettes", en: "Toilets", dfr: "Toilettes premium entretenues en continu.", den: "Premium toilets, continuously maintained." },
  { key: "access.shower", universe: "access", mode: "slot", durations: [20, 30], buffer: 10, fr: "Douche", en: "Shower", dfr: "Douche privative, serviettes et produits fournis.", den: "Private shower, towels and amenities included." },
  { key: "access.locker_room", universe: "access", mode: "instant_access", durations: [60], buffer: 0, fr: "Vestiaire", en: "Locker room", dfr: "Vestiaire avec casiers temporaires.", den: "Changing room with temporary lockers." },
  { key: "bag.locker", universe: "bag", mode: "slot", durations: [120, 360, 1440], buffer: 0, fr: "Consigne à bagages", en: "Luggage locker", dfr: "Casier sécurisé, ouverture par QR code ou PIN.", den: "Secure locker, opened by QR code or PIN." },
  { key: "health.consultation", universe: "health", mode: "appointment", durations: [], buffer: 0, fr: "Consultation praticien", en: "Practitioner appointment", dfr: "Rendez-vous avec un professionnel dont les qualifications ont été vérifiées.", den: "Appointment with a professional whose qualifications were verified." },
  { key: "food.order", universe: "food", mode: "order", durations: [], buffer: 0, fr: "Click & collect", en: "Click & collect", dfr: "Commandez, payez, retirez avec votre QR code.", den: "Order, pay, collect with your QR code." },
];

type Loc = { slug: string; name: string; kind: string; status: string; country: string; city: string; address: string; lat: number; lng: number; tz: string; currency: string; vat: number; hours: object; services: string[]; dfr: string; den: string; orgKey: string };
const LOCATIONS: Loc[] = [
  { slug: "demo-paris-airport", name: "RIPOSE Paris Airport Hub", kind: "airport", status: "demo", country: "FR", city: "Paris", address: "Terminal fictif — zone internationale", lat: 49.0097, lng: 2.5479, tz: "Europe/Paris", currency: "EUR", vat: 0.2, hours: H24, orgKey: "hq",
    services: SERVICES.map((s) => s.key), dfr: "Établissement de démonstration fictif : l'écosystème RIPOSE complet pour les voyageurs en correspondance.", den: "Fictitious demo location: the full RIPOSE ecosystem for connecting travellers." },
  { slug: "demo-paris-station", name: "RIPOSE Paris Station", kind: "train_station", status: "demo", country: "FR", city: "Paris", address: "Hall fictif — niveau mezzanine", lat: 48.8443, lng: 2.3744, tz: "Europe/Paris", currency: "EUR", vat: 0.2, hours: CITY, orgKey: "hq",
    services: ["sleep.cabin", "work.desk", "work.phone_booth", "work.meeting_room", "access.toilet", "access.shower", "bag.locker", "food.order"], dfr: "Démo fictive en gare : repos express, travail et consigne.", den: "Fictitious station demo: express rest, work and lockers." },
  { slug: "demo-lyon-campus", name: "RIPOSE Lyon Campus", kind: "campus", status: "demo", country: "FR", city: "Lyon", address: "Campus fictif — bâtiment C", lat: 45.7797, lng: 4.8722, tz: "Europe/Paris", currency: "EUR", vat: 0.2, hours: CAMPUS, orgKey: "franchise",
    services: ["work.desk", "work.phone_booth", "work.meeting_room", "sport.open_gym", "sport.class", "sport.coaching", "wellness.meditation", "wellness.yoga", "wellness.breathing", "health.consultation", "access.toilet", "access.locker_room", "access.shower", "food.order", "sleep.cabin"], dfr: "Démo fictive sur un campus : étude, sport, récupération. Opérée par une franchise de démonstration.", den: "Fictitious campus demo: study, sport, recovery. Run by a demo franchise." },
  { slug: "demo-a6-rest-area", name: "RIPOSE A6 Rest Stop", kind: "highway_rest_area", status: "demo", country: "FR", city: "Beaune", address: "Aire fictive — direction Lyon", lat: 47.0244, lng: 4.8389, tz: "Europe/Paris", currency: "EUR", vat: 0.2, hours: H24, orgKey: "hq",
    services: ["sleep.cabin", "access.toilet", "access.shower", "food.order"], dfr: "Démo fictive sur autoroute : une sieste de sécurité avant de reprendre la route.", den: "Fictitious motorway demo: a safety nap before getting back on the road." },
  { slug: "demo-geneva-center", name: "RIPOSE Geneva Centre", kind: "city_center", status: "demo", country: "CH", city: "Genève", address: "Rue fictive 12", lat: 46.2044, lng: 6.1432, tz: "Europe/Zurich", currency: "CHF", vat: 0.081, hours: CITY, orgKey: "hq",
    services: ["sleep.cabin", "work.desk", "wellness.massage", "wellness.sauna", "wellness.light_therapy", "health.consultation", "food.order"], dfr: "Démo fictive en centre-ville, en francs suisses.", den: "Fictitious city-centre demo, priced in Swiss francs." },
  { slug: "demo-london-station", name: "RIPOSE London Station", kind: "train_station", status: "demo", country: "GB", city: "London", address: "Fictitious concourse, upper level", lat: 51.5319, lng: -0.1263, tz: "Europe/London", currency: "GBP", vat: 0.2, hours: CITY, orgKey: "hq",
    services: ["sleep.cabin", "work.desk", "work.phone_booth", "access.toilet", "access.shower", "bag.locker"], dfr: "Démo fictive à Londres, en livres sterling.", den: "Fictitious London demo, priced in pounds sterling." },
  { slug: "demo-dubai-airport", name: "RIPOSE Dubai Airport", kind: "airport", status: "preparing", country: "AE", city: "Dubai", address: "Fictitious terminal", lat: 25.2532, lng: 55.3657, tz: "Asia/Dubai", currency: "AED", vat: 0.05, hours: H24, orgKey: "hq",
    services: ["sleep.cabin", "access.shower"], dfr: "Exemple fictif d'établissement « en préparation » (non réservable).", den: "Fictitious example of a location “in preparation” (not bookable)." },
  { slug: "demo-tokyo-center", name: "RIPOSE Tokyo Marunouchi", kind: "city_center", status: "preparing", country: "JP", city: "Tokyo", address: "Fictitious building", lat: 35.6812, lng: 139.7671, tz: "Asia/Tokyo", currency: "JPY", vat: 0.1, hours: CITY, orgKey: "hq",
    services: ["sleep.cabin", "work.desk"], dfr: "Exemple fictif « en préparation » (non réservable).", den: "Fictitious “in preparation” example (not bookable)." },
];

// minor units; fx factor for demo pricing in other currencies
const FX: Record<string, number> = { EUR: 1, CHF: 1, GBP: 0.9, AED: 4, JPY: 1.6 /* x100 => yen */ };
type PriceSeed = { svc: string; dur: number | null; amount: number; unit?: string; cat?: string };
const PRICES: PriceSeed[] = [
  { svc: "sleep.cabin", dur: 60, amount: 1500 }, { svc: "sleep.cabin", dur: 90, amount: 2300 }, { svc: "sleep.cabin", dur: 480, amount: 8500 },
  { svc: "sleep.cabin", dur: 60, amount: 1900, cat: "premium" }, { svc: "sleep.cabin", dur: 90, amount: 2900, cat: "premium" }, { svc: "sleep.cabin", dur: 480, amount: 10500, cat: "premium" },
  { svc: "work.desk", dur: null, amount: 600, unit: "per_hour" }, { svc: "work.desk", dur: 600, amount: 2900 },
  { svc: "work.phone_booth", dur: 30, amount: 500 }, { svc: "work.phone_booth", dur: 60, amount: 900 },
  { svc: "work.meeting_room", dur: null, amount: 3500, unit: "per_hour" },
  { svc: "wellness.meditation", dur: null, amount: 1500 }, { svc: "wellness.breathing", dur: null, amount: 1500 }, { svc: "wellness.yoga", dur: null, amount: 1800 },
  { svc: "wellness.massage", dur: 30, amount: 3900 }, { svc: "wellness.massage", dur: 60, amount: 6900 },
  { svc: "wellness.sauna", dur: 30, amount: 1500 }, { svc: "wellness.sauna", dur: 45, amount: 2000 },
  { svc: "wellness.light_therapy", dur: 20, amount: 1200 }, { svc: "wellness.light_therapy", dur: 30, amount: 1600 },
  { svc: "sport.open_gym", dur: null, amount: 1000 }, { svc: "sport.class", dur: null, amount: 1800 }, { svc: "sport.coaching", dur: null, amount: 5500 },
  { svc: "access.toilet", dur: 15, amount: 100 }, { svc: "access.shower", dur: 20, amount: 800 }, { svc: "access.shower", dur: 30, amount: 1100 }, { svc: "access.locker_room", dur: 60, amount: 200 },
  { svc: "bag.locker", dur: 120, amount: 500, cat: "S" }, { svc: "bag.locker", dur: 360, amount: 900, cat: "S" }, { svc: "bag.locker", dur: 1440, amount: 1500, cat: "S" },
  { svc: "bag.locker", dur: 120, amount: 700, cat: "M" }, { svc: "bag.locker", dur: 360, amount: 1200, cat: "M" }, { svc: "bag.locker", dur: 1440, amount: 2000, cat: "M" },
  { svc: "bag.locker", dur: 120, amount: 900, cat: "L" }, { svc: "bag.locker", dur: 360, amount: 1500, cat: "L" }, { svc: "bag.locker", dur: 1440, amount: 2500, cat: "L" },
];

const sha = (s: string) => createHash("sha256").update(s).digest("hex");

async function main() {
  const existing = await sql`select 1 from locations limit 1`;
  if (existing.length) {
    // Databases seeded before the Essentiel tier existed get its demo sites added once.
    if (await seedEssentiel(sql)) console.log("RIPOSE Essentiel demo sites added (fictitious).");
    console.log("Database already seeded. Use npm run db:reset to start over."); await sql.end(); return;
  }

  const [hq] = await sql`insert into organizations (name, kind, country_code, is_demo) values ('RIPOSE (démo)', 'ripose_hq', 'FR', true) returning id`;
  const [fr] = await sql`insert into organizations (name, kind, country_code, parent_id, is_demo) values ('Franchise Démo Rhône (fictive)', 'franchise', 'FR', ${hq!.id}, true) returning id`;
  const [corpOrg] = await sql`insert into organizations (name, kind, country_code, is_demo) values ('Entreprise Démo SAS (fictive)', 'corporate', 'FR', true) returning id`;
  const [partnerOrg] = await sql`insert into organizations (name, kind, country_code, status, is_demo) values ('Partenaire Voyage Démo (fictif)', 'partner', 'FR', 'prospect', true) returning id`;
  await sql`insert into franchises (organization_id, territory, license_number, royalty_pct, marketing_fee_pct, status, contract_start, quality_score)
    values (${fr!.id}, 'Rhône (démo)', 'DEMO-LIC-001', 6, 2, 'active', current_date - 200, 92)`;
  const orgs: Record<string, string> = { hq: hq!.id, franchise: fr!.id };

  const svcIds: Record<string, string> = {};
  for (const [i, s] of SERVICES.entries()) {
    const [r] = await sql`insert into services (key, universe, name, description, precautions, booking_mode, durations_min, cleaning_buffer_min, sort_order)
      values (${s.key}, ${s.universe}, ${sql.json({ fr: s.fr, en: s.en })}, ${sql.json({ fr: s.dfr, en: s.den })}, ${sql.json(s.pfr ? { fr: s.pfr, en: s.pen! } : {})},
        ${s.mode}, ${s.durations}, ${s.buffer}, ${i}) returning id`;
    svcIds[s.key] = r!.id;
  }

  const locIds: Record<string, string> = {};
  const resIds: Record<string, string[]> = {};
  for (const l of LOCATIONS) {
    const [loc] = await sql`insert into locations (organization_id, slug, name, kind, status, is_demo, country_code, city, address, lat, lng, timezone, currency, vat_rate, opening_hours, accessibility, description, access_instructions, support_phone)
      values (${orgs[l.orgKey]!}, ${l.slug}, ${l.name}, ${l.kind}, ${l.status}, true, ${l.country}, ${l.city}, ${l.address}, ${l.lat}, ${l.lng}, ${l.tz}, ${l.currency}, ${l.vat},
        ${sql.json(l.hours)}, ${sql.json({ step_free: true, accessible_cabins: 1, accessible_toilets: true, hearing_loop: l.kind === "airport", staff_assistance: true })},
        ${sql.json({ fr: l.dfr, en: l.den })}, ${sql.json({ fr: "Accès indiqué par la signalétique RIPOSE (adresse fictive de démonstration).", en: "Follow RIPOSE signage (fictitious demo address)." })}, null) returning id`;
    const lid = loc!.id as string;
    locIds[l.slug] = lid;
    for (const key of l.services) await sql`insert into location_services (location_id, service_id) values (${lid}, ${svcIds[key]!})`;

    const add = async (svc: string, code: string, name: string, cat: string, extra: { capacity?: number; accessible?: boolean; amenities?: string[]; clean?: number } = {}) => {
      if (!l.services.includes(svc)) return null;
      const [r] = await sql`insert into resources (location_id, service_id, code, name, category, capacity, accessible, amenities, floor, clean_every_uses)
        values (${lid}, ${svcIds[svc]!}, ${code}, ${name}, ${cat}, ${extra.capacity ?? 1}, ${extra.accessible ?? false}, ${sql.json(extra.amenities ?? [])}, '0', ${extra.clean ?? null}) returning id`;
      (resIds[`${l.slug}:${svc}`] ??= []).push(r!.id);
      await sql`insert into access_devices (location_id, resource_id, kind, adapter, label, api_key_hash, state)
        values (${lid}, ${r!.id}, ${svc.startsWith("sleep") ? "cabin_controller" : svc.startsWith("bag") ? "locker_lock" : "door_lock"}, 'simulation', ${`${code} — simulation`}, ${sha(`demo-device-${l.slug}-${code}`)}, '{}'::jsonb)`;
      return r!.id as string;
    };
    for (let i = 1; i <= 4; i++) {
      const cat = i === 4 ? "accessible" : i === 3 ? "premium" : "standard";
      const id = await add("sleep.cabin", `C-${String(i).padStart(2, "0")}`, `Cabine ${i}`, cat, { accessible: cat === "accessible", amenities: ["bed", "usb_c", "circadian_light", "sound", "ventilation", "sos_button", ...(cat === "premium" ? ["shower", "workspace"] : [])] });
      if (id) await sql`insert into cabins (resource_id, bed_type, has_private_shower) values (${id}, ${cat === "premium" ? "double" : "single"}, ${cat === "premium"})`;
    }
    for (let i = 1; i <= 6; i++) await add("work.desk", `D-${String(i).padStart(2, "0")}`, `Poste ${i}`, "desk", { amenities: ["wifi", "power", "monitor", "printing"], accessible: i === 1 });
    for (let i = 1; i <= 2; i++) await add("work.phone_booth", `P-${i}`, `Cabine téléphonique ${i}`, "phone_booth", { amenities: ["wifi", "acoustic", "video"] });
    await add("work.meeting_room", "M-1", "Salle Orion", "meeting_room", { capacity: 8, amenities: ["wifi", "screen", "video", "whiteboard"], accessible: true });
    await add("work.meeting_room", "M-2", "Salle Lyra (visio)", "visio", { capacity: 4, amenities: ["wifi", "screen", "video"] });
    await add("access.toilet", "WC", "Espace toilettes", "standard", { capacity: 6, accessible: true, clean: 10 });
    for (let i = 1; i <= 3; i++) await add("access.shower", `S-${i}`, `Douche ${i}`, i === 3 ? "accessible" : "standard", { accessible: i === 3, amenities: ["towels", "amenities", "hair_dryer"] });
    await add("access.locker_room", "V", "Vestiaires", "standard", { capacity: 20, accessible: true, clean: 25 });
    const sizes: [string, string][] = [["S", "35×45×55"], ["S", "35×45×55"], ["M", "45×55×80"], ["M", "45×55×80"], ["L", "60×60×100"]];
    for (const [i, [sz, dims]] of sizes.entries()) {
      const id = await add("bag.locker", `L-${i + 1}`, `Casier ${i + 1} (${sz})`, sz);
      if (id) await sql`insert into lockers (resource_id, size, dimensions_cm) values (${id}, ${sz}, ${dims})`;
    }
    await add("wellness.massage", "W-1", "Salle de massage", "standard", { amenities: ["table", "music"] });
    await add("wellness.sauna", "W-2", "Sauna", "standard");
    await add("wellness.light_therapy", "W-3", "Salle lumière", "standard");
    // location-level sanitary entrance door (instant access)
    await sql`insert into access_devices (location_id, kind, adapter, label, api_key_hash) values (${lid}, 'door_lock', 'simulation', 'Entrée principale — simulation', ${sha(`demo-device-${l.slug}-ENTRY`)})`;

    const fx = FX[l.currency] ?? 1;
    for (const p of PRICES) {
      if (!l.services.includes(p.svc)) continue;
      await sql`insert into price_rules (service_id, location_id, resource_category, duration_min, unit, amount_cents, currency, is_hypothesis)
        values (${svcIds[p.svc]!}, ${lid}, ${p.cat ?? null}, ${p.dur}, ${p.unit ?? "per_booking"}, ${Math.round(p.amount * fx)}, ${l.currency}, true)`;
    }
    if (l.kind === "campus") {
      // establishment rule example: free toilets on campus
      await sql`insert into price_rules (service_id, location_id, duration_min, amount_cents, currency, priority, is_hypothesis) values (${svcIds["access.toilet"]!}, ${lid}, 15, 0, 'EUR', 10, true)`;
    }
  }

  // ---------------------------------------------------------------- coaches & class sessions (next 7 days)
  const coach = async (field: string, name: string, specialties: string[], certs: string[]) => {
    const [c] = await sql`insert into coaches (field, display_name, bio, specialties, certifications, verification_status, languages, is_demo)
      values (${field}, ${name}, ${sql.json({ fr: "Profil fictif de démonstration.", en: "Fictitious demo profile." })}, ${specialties}, ${sql.json(certs.map((n) => ({ name: n, verified: true, demo: true })))}, 'verified', ${["fr", "en"]}, true) returning id`;
    return c!.id as string;
  };
  const coachA = await coach("sport", "Coach Démo Alex", ["strength", "conditioning", "mobility"], ["Diplôme d'État fictif (démo)"]);
  const coachB = await coach("wellness", "Intervenante Démo Sam", ["meditation", "yoga", "breathing"], ["Certification yoga fictive (démo)"]);
  const lyon = locIds["demo-lyon-campus"]!, cdg = locIds["demo-paris-airport"]!;
  const sessionsFor = async (locId: string, svc: string, title: { fr: string; en: string }, hours: number[], capacity: number, coachId: string | null, durMin = 60) => {
    for (let d = 0; d < 7; d++) for (const h of hours) {
      await sql`insert into class_sessions (location_id, service_id, coach_id, title, starts_at, ends_at, capacity)
        values (${locId}, ${svcIds[svc]!}, ${coachId}, ${sql.json(title)},
          date_trunc('day', now() at time zone 'Europe/Paris') at time zone 'Europe/Paris' + make_interval(days => ${d}, hours => ${h}),
          date_trunc('day', now() at time zone 'Europe/Paris') at time zone 'Europe/Paris' + make_interval(days => ${d}, hours => ${h}, mins => ${durMin}), ${capacity})`;
    }
  };
  await sessionsFor(lyon, "sport.open_gym", { fr: "Accès libre salle", en: "Open gym" }, [7, 9, 12, 17, 19], 25, null);
  await sessionsFor(lyon, "sport.class", { fr: "Pilates", en: "Pilates" }, [12], 14, coachA, 45);
  await sessionsFor(lyon, "sport.class", { fr: "HIIT préparation physique", en: "HIIT conditioning" }, [18], 16, coachA, 45);
  await sessionsFor(lyon, "sport.coaching", { fr: "Coaching individuel", en: "Personal coaching" }, [8, 16], 1, coachA);
  await sessionsFor(lyon, "wellness.meditation", { fr: "Méditation de midi", en: "Midday meditation" }, [13], 12, coachB, 30);
  await sessionsFor(lyon, "wellness.yoga", { fr: "Yoga mobilité", en: "Mobility yoga" }, [8, 19], 15, coachB);
  await sessionsFor(lyon, "wellness.breathing", { fr: "Atelier gestion du stress", en: "Stress management workshop" }, [17], 12, coachB, 45);
  await sessionsFor(cdg, "sport.open_gym", { fr: "Accès libre salle (voyageurs)", en: "Open gym (travellers)" }, [6, 10, 14, 18, 21], 15, null);
  await sessionsFor(cdg, "wellness.meditation", { fr: "Méditation anti-jet-lag", en: "Jet-lag meditation" }, [9, 15], 10, coachB, 30);
  await sessionsFor(cdg, "wellness.yoga", { fr: "Yoga du voyageur", en: "Traveller yoga" }, [7, 17], 10, coachB, 45);

  // ---------------------------------------------------------------- food
  const products: [string, string, string, string, number, string[], object][] = [
    ["PZ-MARG", "pizza", "Pizza RIPOSE Margherita", "RIPOSE Margherita pizza", 1290, ["gluten", "milk"], { kcal: 250, protein_g: 11, carbs_g: 32, fat_g: 9 }],
    ["PZ-VEG", "pizza", "Pizza RIPOSE Légumes grillés", "RIPOSE Grilled veggie pizza", 1390, ["gluten", "milk"], { kcal: 230, protein_g: 9, carbs_g: 31, fat_g: 8 }],
    ["SL-QUI", "salad", "Salade quinoa & légumes", "Quinoa & vegetable salad", 1090, ["sesame"], { kcal: 140, protein_g: 5, carbs_g: 18, fat_g: 5 }],
    ["ML-BOWL", "meal", "Bowl équilibré poulet & riz", "Chicken & rice bowl", 1190, ["soy"], { kcal: 160, protein_g: 12, carbs_g: 19, fat_g: 4 }],
    ["FR-APP", "fruit", "Pomme", "Apple", 120, [], { kcal: 52, protein_g: 0.3, carbs_g: 14, fat_g: 0.2 }],
    ["FR-MIX", "dried_fruit", "Mélange fruits secs & noix", "Nuts & dried fruit mix", 450, ["nuts", "peanuts"], { kcal: 520, protein_g: 15, carbs_g: 40, fat_g: 33 }],
    ["DR-WAT", "drink", "Eau minérale 50 cl", "Mineral water 50 cl", 250, [], { kcal: 0 }],
    ["CF-ESP", "coffee", "Espresso", "Espresso", 250, [], { kcal: 2 }],
    ["CF-LAT", "coffee", "Latte", "Latte", 450, ["milk"], { kcal: 60, protein_g: 3.2 }],
    ["TE-GRN", "tea", "Thé vert", "Green tea", 350, [], { kcal: 1 }],
    ["SN-BAR", "snack", "Barre de céréales", "Cereal bar", 290, ["gluten", "nuts"], { kcal: 420, protein_g: 7, carbs_g: 60, fat_g: 15 }],
    ["SP-PRO", "sport", "Boisson protéinée", "Protein drink", 490, ["milk"], { kcal: 70, protein_g: 8, carbs_g: 6, fat_g: 1 }],
  ];
  for (const [sku, cat, nfr, nen, price, allergens, nutrition] of products) {
    const [p] = await sql`insert into products (sku, category, name, description, price_cents, allergens, nutrition)
      values (${sku}, ${cat}, ${sql.json({ fr: nfr, en: nen })}, ${sql.json({ fr: "Produit de démonstration. Valeurs nutritionnelles indicatives fictives (pour 100 g/ml).", en: "Demo product. Fictitious indicative nutrition values (per 100 g/ml)." })}, ${price}, ${allergens}, ${sql.json(nutrition)}) returning id`;
    for (const l of LOCATIONS.filter((x) => x.services.includes("food.order") && x.currency === "EUR"))
      await sql`insert into inventory (location_id, product_id, quantity) values (${locIds[l.slug]!}, ${p!.id}, ${sku === "SP-PRO" ? 2 : 25})`;
  }

  // ---------------------------------------------------------------- membership plans (HYPOTHESES)
  const plans: [string, string, number, number, number, object, boolean, string[], string[], number][] = [
    ["free", "general", 0, 0, 0, {}, false, ["Paiement à l'utilisation", "RIPOSE ID & Wallet", "Points de fidélité"], ["Pay as you go", "RIPOSE ID & Wallet", "Loyalty points"], 0],
    ["plus", "general", 1990, 1000, 5, { toilet: { per_month: 20 } }, false, ["10 € de crédits / mois", "-5 % sur les réservations", "20 accès toilettes / mois"], ["€10 credits / month", "5% off bookings", "20 toilet accesses / month"], 1],
    ["premium", "general", 4990, 3000, 10, { toilet: { per_month: 40 }, shower: { per_month: 4 } }, true, ["30 € de crédits / mois", "-10 %", "40 accès toilettes, 4 douches / mois", "Réservation prioritaire"], ["€30 credits / month", "10% off", "40 toilet, 4 shower accesses / month", "Priority booking"], 2],
    ["business", "business", 9990, 7000, 15, { toilet: { per_month: 60 }, shower: { per_month: 8 } }, true, ["70 € de crédits / mois", "-15 % espaces de travail", "Facturation entreprise"], ["€70 credits / month", "15% off workspaces", "Company invoicing"], 3],
    ["elite", "general", 19990, 16000, 20, { toilet: { per_month: 120 }, shower: { per_month: 20 }, locker_room: { per_month: 30 } }, true, ["160 € de crédits / mois", "-20 %", "Quotas sanitaires étendus (plafonnés)", "Assistance prioritaire"], ["€160 credits / month", "20% off", "Extended (capped) sanitary quotas", "Priority support"], 4],
    ["student", "student", 990, 500, 10, { toilet: { per_month: 30 } }, false, ["Sur justificatif étudiant", "5 € de crédits / mois", "-10 %"], ["Student proof required", "€5 credits / month", "10% off"], 5],
    ["sport", "sport", 2990, 0, 10, { locker_room: { per_month: 20 }, shower: { per_month: 12 } }, false, ["-10 % salle et cours", "12 douches & 20 vestiaires / mois"], ["10% off gym & classes", "12 showers & 20 locker rooms / month"], 6],
  ];
  for (const [key, audience, price, credits, disc, access, prio, bfr, ben, order] of plans) {
    await sql`insert into membership_plans (key, name, audience, price_cents, monthly_credit_cents, discount_pct, included_access, priority_booking, benefits, is_hypothesis, sort_order)
      values (${key}, ${sql.json({ fr: key.toUpperCase(), en: key.toUpperCase() })}, ${audience}, ${price}, ${credits}, ${disc}, ${sql.json(access)}, ${prio}, ${sql.json({ fr: bfr, en: ben })}, true, ${order})`;
  }
  await sql`insert into promo_codes (code, kind, value, max_redemptions) values ('BIENVENUE10', 'percent', 10, 1000)`;

  // ---------------------------------------------------------------- demo users (secured, flagged is_demo)
  const hash = await hashPassword(DEMO_PASSWORD);
  const user = async (email: string, first: string, last: string, roles: [string, string | null, string | null][] = []) => {
    const [u] = await sql`insert into users (email, password_hash, email_verified_at, is_demo) values (${email}, ${hash}, now(), true) returning id`;
    await sql`insert into profiles (user_id, first_name, last_name, display_name) values (${u!.id}, ${first}, ${last}, ${first})`;
    await sql`insert into consent_records (user_id, purpose, granted, policy_version) values (${u!.id}, 'terms', true, '2026-12'), (${u!.id}, 'privacy', true, '2026-12')`;
    await sql`insert into loyalty_accounts (user_id) values (${u!.id})`;
    for (const [role, loc, org] of roles) await sql`insert into role_assignments (user_id, role_key, location_id, organization_id) values (${u!.id}, ${role}, ${loc}, ${org})`;
    return u!.id as string;
  };
  const client = await user("client@demo.ripose.ai", "Camille", "Démo");
  await user("founder@demo.ripose.ai", "Fondateur", "Démo", [["superadmin", null, null]]);
  await user("admin@demo.ripose.ai", "Admin", "Démo", [["admin", null, null]]);
  await user("manager@demo.ripose.ai", "Manager", "Démo", [["location_manager", cdg, null]]);
  await user("frontdesk@demo.ripose.ai", "Accueil", "Démo", [["front_desk", cdg, null]]);
  await user("cleaner@demo.ripose.ai", "Nettoyage", "Démo", [["cleaner", cdg, null]]);
  await user("tech@demo.ripose.ai", "Technicien", "Démo", [["technician", cdg, null]]);
  await user("security@demo.ripose.ai", "Sécurité", "Démo", [["security", cdg, null]]);
  await user("accountant@demo.ripose.ai", "Comptable", "Démo", [["accountant", null, null]]);
  await user("franchisee@demo.ripose.ai", "Franchisé", "Démo", [["franchisee", null, fr!.id]]);
  const partnerUser = await user("partner@demo.ripose.ai", "Partenaire", "Démo", [["partner", null, partnerOrg!.id]]);
  void partnerUser;
  const pracUser = await user("practitioner@demo.ripose.ai", "Praticien", "Démo", [["practitioner", null, null]]);
  const coachUser = await user("coach@demo.ripose.ai", "Coach", "Démo", [["coach", null, null]]);
  await sql`update coaches set user_id = ${coachUser} where id = ${coachA}`;
  const corpAdmin = await user("corporate@demo.ripose.ai", "RH", "Démo");

  // ---------------------------------------------------------------- practitioners (fictitious, demo-verified)
  const prac = async (userId: string | null, profession: string, name: string, loc: string, fee: number, langs: string[]) => {
    const [p] = await sql`insert into practitioners (user_id, profession, display_name, bio, languages, location_id, fee_cents, verification_status, is_demo)
      values (${userId}, ${profession}, ${name}, ${sql.json({ fr: "Profil fictif de démonstration — aucune personne réelle.", en: "Fictitious demo profile — not a real person." })}, ${langs}, ${loc}, ${fee}, 'verified', true) returning id`;
    await sql`insert into practitioner_verifications (practitioner_id, document_kind, registry_ref, status, reviewed_at, notes) values (${p!.id}, 'professional_registry', 'DEMO-000000', 'verified', now(), 'Vérification simulée (démo)')`;
    for (let wd = 1; wd <= 5; wd++) await sql`insert into practitioner_availability (practitioner_id, location_id, weekday, start_time, end_time) values (${p!.id}, ${loc}, ${wd}, '09:00', '17:00')`;
    return p!.id as string;
  };
  await prac(pracUser, "physiotherapist", "Kinésithérapeute Démo", lyon, 5000, ["fr", "en"]);
  await prac(null, "psychomotor_therapist", "Psychomotricien·ne Démo", lyon, 5500, ["fr"]);
  await prac(null, "dietitian", "Diététicien·ne Démo", locIds["demo-geneva-center"]!, 7000, ["fr", "en", "de"]);
  await prac(null, "psychologist", "Psychologue Démo", cdg, 6000, ["fr", "en", "es"]);
  await prac(null, "adapted_physical_activity", "Enseignant·e APA Démo", lyon, 4000, ["fr"]);

  // ---------------------------------------------------------------- corporate, partner (prospect), ops samples
  const [corp] = await sql`insert into corporate_accounts (organization_id, name, billing_email, credit_balance_cents, monthly_budget_cents, is_demo)
    values (${corpOrg!.id}, 'Entreprise Démo SAS (fictive)', 'billing@demo.ripose.ai', 50000, 200000, true) returning id`;
  await sql`insert into corporate_members (corporate_account_id, user_id, role) values (${corp!.id}, ${corpAdmin}, 'admin')`;
  await sql`insert into corporate_members (corporate_account_id, user_id, role, monthly_allowance_cents) values (${corp!.id}, ${client}, 'member', 15000)`;
  await sql`insert into partners (organization_id, name, kind, status, is_demo, commission_pct, api_key_hash) values (${partnerOrg!.id}, 'Partenaire Voyage Démo (fictif, non signé)', 'travel_agency', 'prospect', true, 8, ${sha("demo-partner-key")})`;
  await sql`insert into spare_parts (location_id, sku, name, quantity, min_quantity) values (${cdg}, 'LED-STRIP', 'Bandeau LED cabine', 6, 4), (${cdg}, 'FAN-80', 'Ventilateur 80 mm', 1, 3), (${cdg}, 'LOCK-BAT', 'Pile serrure', 12, 10)`;
  await sql`insert into maintenance_tasks (location_id, kind, priority, title, description, scheduled_for) values (${cdg}, 'preventive', 'normal', 'Contrôle mensuel ventilation cabines', 'Vérifier filtres et débit (démo).', now() + interval '2 days')`;
  for (const [month, cat, amount] of [[0, "rent", 1200000], [0, "staff", 900000], [0, "energy", 150000], [0, "cleaning", 200000], [0, "maintenance", 60000]] as const) {
    await sql`insert into cost_entries (location_id, period_month, category, amount_cents) values (${cdg}, date_trunc('month', now() - make_interval(months => ${month}))::date, ${cat}, ${amount})`;
  }

  await seedEssentiel(sql);

  console.log("\nDemo data seeded (fictitious).");
  console.log(`Demo accounts: client@ / founder@ / admin@ / manager@ / frontdesk@ / cleaner@ / tech@ / security@ / accountant@ / franchisee@ / partner@ / practitioner@ / coach@ / corporate@ demo.ripose.ai`);
  console.log(process.env.DEMO_PASSWORD ? "Password: value of DEMO_PASSWORD" : `Generated demo password (shown once): ${DEMO_PASSWORD}`);
  console.log(`Demo device API keys follow the pattern demo-device-<location-slug>-<code> (simulation only).`);
  void randomBytes;
  await sql.end();
}
main().catch(async (e) => { console.error(e); await sql.end(); process.exit(1); });
