/* Fictitious data only (names, e-mails under .example, sites labelled "démo"). Refuses to run on a database that already has people. */
try { process.loadEnvFile(".env"); } catch { /* environment only */ }
import { randomBytes } from "node:crypto";

async function main() {
  const { asSystem, sql } = await import("../src/server/db");
  const { hashPassword } = await import("../src/server/crypto");
  const { seal } = await import("../src/server/documents");
  const { addDays, addMonths, isoWeekday, monthStart, shiftInterval, today, weekStart } = await import("../src/lib/time");
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_DEMO_ACCOUNTS !== "true") throw new Error("Demo seed refused in production (set ALLOW_DEMO_ACCOUNTS=true for a demo deployment)");
  const [n] = await sql<{ n: number }[]>`select count(*)::int n from users`;
  if (n!.n > 0) { console.log("Database already populated: seed skipped."); return sql.end(); }
  const password = process.env.DEMO_PASSWORD || randomBytes(12).toString("base64url");
  const hash = await hashPassword(password), pin = await hashPassword("246813");
  const day = today("Europe/Paris"), monday = weekStart(day);

  await asSystem(async (tx) => {
    const unit = async (parent: string | null, type: string, name: string, o: { country?: string; tz?: string; cur?: string; legal?: string } = {}) => {
      const [p] = parent ? await tx<{ country: string; timezone: string; currency: string }[]>`select country, timezone, currency from org_units where id = ${parent}` : [];
      const [r] = await tx<{ id: string }[]>`insert into org_units (parent_id, type, name, legal_name, country, timezone, currency, path, is_demo) values (${parent}, ${type}, ${name}, ${o.legal ?? null}, ${o.country ?? p?.country ?? "FR"}, ${o.tz ?? p?.timezone ?? "Europe/Paris"}, ${o.cur ?? p?.currency ?? "EUR"}, ''::ltree, true) returning id`;
      return r!.id;
    };
    const group = await unit(null, "group", "RIPOSE GROUP (démo)");
    const france = await unit(group, "subsidiary", "Filiale France (démo)", { legal: "Société fictive de démonstration" });
    const uk = await unit(group, "subsidiary", "UK subsidiary (demo)", { country: "GB", tz: "Europe/London", cur: "GBP" });
    const hq = await unit(france, "directorate", "Siège");
    const secu = await unit(france, "branch", "Branche Sécurité"), retail = await unit(france, "branch", "Branche Magasins");
    const idf = await unit(secu, "region", "Région Île-de-France");
    const paris = await unit(idf, "establishment", "Site démo Paris Nord"), lyon = await unit(retail, "establishment", "Magasin démo Lyon");
    const surv = await unit(paris, "department", "Surveillance"), med = await unit(paris, "department", "Médiation");
    const vente = await unit(lyon, "department", "Vente");
    const london = await unit(uk, "establishment", "London demo site");

    const FIRST = ["Camille", "Nadia", "Hugo", "Inès", "Karim", "Louise", "Mathis", "Aïcha", "Théo", "Sofia", "Lucas", "Fatou", "Jules", "Emma", "Yanis", "Chloé", "Omar", "Léa", "Noah", "Manon"];
    const LAST = ["Exemple", "Fictif", "Demoulin", "Testard", "Maquette", "Modèle", "Specimen", "Prototype", "Essai", "Canevas", "Croquis", "Gabarit"];
    let i = 0; const demoEmails = new Map<string, string>();
    const person = async (o: { job: string; family: string; unit: string; manager?: string | null; login?: string; role?: string; roleUnit?: string; type?: string; end?: string | null; weekly?: number; hire?: string }) => {
      const first = FIRST[i % FIRST.length]!, last = LAST[(i * 7 + Math.floor(i / 20)) % LAST.length]!; i++;
      const email = o.login ? `${o.login}@demo.example` : `${first}.${last}.${i}@demo.example`.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
      const [u] = await tx<{ id: string }[]>`insert into users (email, password_hash, status) values (${email}, ${hash}, 'active') returning id`;
      const hire = o.hire ?? addDays(day, -(120 + i * 23)), end = o.end ?? null;
      const [e] = await tx<{ id: string }[]>`insert into employees (user_id, first_name, last_name, job_title, job_family, org_unit_id, manager_id, work_email, hire_date, end_date, is_demo) values (${u!.id}, ${first}, ${last}, ${o.job}, ${o.family}, ${o.unit}, ${o.manager ?? null}, ${email}, ${hire}, ${end}, true) returning id`;
      await tx`insert into contracts (employee_id, type, job_title, weekly_minutes, start_date, end_date) values (${e!.id}, ${o.type ?? "permanent"}, ${o.job}, ${o.weekly ?? 2100}, ${hire}, ${end})`;
      await tx`insert into employee_events (employee_id, kind, effective_on, data) values (${e!.id}, 'hired', ${hire}, ${tx.json({ job: o.job })})`;
      await tx`insert into role_assignments (user_id, role_key, org_unit_id) values (${u!.id}, ${o.role ?? "employee"}, ${o.roleUnit ?? o.unit})`;
      await tx`insert into leave_ledger (employee_id, leave_type, delta, reason) values (${e!.id}, 'paid', 25, 'Solde de démonstration'), (${e!.id}, 'rtt', 6, 'Solde de démonstration')`;
      await tx`insert into employee_pins (employee_id, pin_hash) values (${e!.id}, ${pin})`;
      if (o.login) demoEmails.set(o.login, u!.id);
      return e!.id;
    };
    const M = "management";
    const founder = await person({ job: "Fondateur", family: M, unit: group, login: "fondateur", role: "founder" });
    const ceo = await person({ job: "Direction générale", family: M, unit: group, manager: founder, login: "dg", role: "ceo" });
    const subsidiary = await person({ job: "Direction de filiale", family: M, unit: france, manager: ceo, login: "directeur.filiale", role: "subsidiary_director" });
    await person({ job: "Responsable RH", family: M, unit: hq, manager: subsidiary, login: "rh", role: "hr_manager", roleUnit: france });
    await person({ job: "Gestion de paie", family: "support", unit: hq, manager: subsidiary, login: "paie", role: "payroll_manager", roleUnit: france });
    await person({ job: "Comptabilité", family: "support", unit: hq, manager: subsidiary, login: "comptable", role: "accountant", roleUnit: france });
    const branch = await person({ job: "Direction de branche", family: M, unit: secu, manager: subsidiary, login: "directeur.branche", role: "branch_director" });
    const region = await person({ job: "Direction régionale", family: M, unit: idf, manager: branch, login: "directeur.region", role: "regional_director" });
    const site = await person({ job: "Direction de site", family: M, unit: paris, manager: region, login: "directeur.site", role: "site_director" });
    const lead = await person({ job: "Responsable surveillance", family: M, unit: surv, manager: site, login: "chef.equipe", role: "department_head" });
    await person({ job: "Responsable opérationnel", family: M, unit: paris, manager: site, login: "operations", role: "operations_manager" });
    const store = await person({ job: "Responsable de magasin", family: M, unit: lyon, manager: subsidiary, login: "responsable.magasin", role: "site_director" });
    await person({ job: "Responsable commercial", family: M, unit: retail, manager: subsidiary, login: "commercial", role: "sales_manager" });
    const ukLead = await person({ job: "Site manager", family: M, unit: london, manager: ceo, login: "uk.manager", role: "site_director" });
    const agents = [await person({ job: "Agent de sécurité", family: "security", unit: surv, manager: lead, login: "agent", role: "security_agent" })];
    for (let k = 0; k < 9; k++) agents.push(await person({ job: "Agent de sécurité", family: "security", unit: surv, manager: lead, role: "security_agent", ...(k === 0 ? { type: "fixed_term", end: addDays(day, 41) } : {}), ...(k === 1 ? { weekly: 1440 } : {}) }));
    const meds = [await person({ job: "Médiateur", family: "mediation", unit: med, manager: site, login: "mediateur", role: "mediator" }), await person({ job: "Médiateur", family: "mediation", unit: med, manager: site, role: "mediator" })];
    const sellers = [await person({ job: "Vendeur", family: "sales", unit: vente, manager: store, login: "vendeur", role: "seller" })];
    for (let k = 0; k < 6; k++) sellers.push(await person({ job: "Vendeur", family: "sales", unit: vente, manager: store, role: "seller" }));
    await person({ job: "Assistance", family: "support", unit: hq, manager: subsidiary, login: "collaborateur" });
    for (let k = 0; k < 4; k++) await person({ job: "Security officer", family: "security", unit: london, manager: ukLead, role: "security_agent" });

    // schedule: 3 past weeks (worked), this week published, next week in draft with open shifts
    const plan = async (emp: string | null, u: string, d: string, s: string, e: string, brk: number, status: string, family: string) => {
      const { startsAt, endsAt } = shiftInterval(d, s, e, "Europe/Paris");
      await tx`insert into shifts (org_unit_id, employee_id, job_family, starts_at, ends_at, break_minutes, status, published_at) values (${u}, ${emp}, ${family}, ${startsAt}, ${endsAt}, ${brk}, ${status}, ${status === "published" ? new Date() : null}) on conflict do nothing`;
      const past = endsAt.getTime() < Date.now();
      if (emp && past && !(d === addDays(monday, -4) && emp === agents[2])) {
        const lost = d === addDays(monday, -3) && emp === agents[1]; // one forgotten clock-out to show the anomaly
        const [w] = await tx<{ id: string }[]>`insert into work_sessions (employee_id, org_unit_id, work_date, started_at, ended_at, status, source) values (${emp}, ${u}, ${d}, ${startsAt}, ${lost ? null : endsAt}, ${lost ? "incomplete" : "closed"}, 'kiosk') returning id`;
        if (brk) await tx`insert into work_breaks (session_id, started_at, ended_at) values (${w!.id}, ${new Date(startsAt.getTime() + 4 * 3_600_000)}, ${new Date(startsAt.getTime() + 4 * 3_600_000 + brk * 60_000)})`;
      }
    };
    for (let w = -3; w <= 1; w++) for (let d = 0; d < 7; d++) {
      const date = addDays(monday, w * 7 + d), status = w === 1 ? "draft" : "published";
      for (const [k, a] of agents.entries()) if ((d + k) % 7 < (k === 2 ? 3 : 5)) await plan(a, surv, date, k % 2 ? "13:00" : "07:00", k % 2 ? "20:30" : "14:30", 30, status, "security");
      if (isoWeekday(date) <= 5) for (const m of meds) await plan(m, med, date, "09:00", "17:00", 60, status, "mediation");
      if (isoWeekday(date) <= 6) for (const [k, s] of sellers.entries()) if ((d + k) % 6 < 5) await plan(s, vente, date, "10:00", "18:00", 60, status, "sales");
      if (w === 1 && d < 4) await plan(null, surv, date, "14:00", "20:00", 0, "draft", "security");
    }
    const vac = addDays(monday, 14);
    await tx`insert into leave_requests (employee_id, leave_type, start_date, end_date, days, steps) values (${agents[3]!}, 'paid', ${vac}, ${addDays(vac, 4)}, 5, array['manager'])`;
    await tx`insert into leave_requests (employee_id, leave_type, start_date, end_date, days, steps, status, step, decided_at) values (${agents[4]!}, 'sick', ${addDays(monday, 28)}, ${addDays(monday, 29)}, 2, array['hr'], 'approved', 1, now())`;
    await tx`insert into leave_policies (org_unit_id, leave_type, steps, day_count) values (${group}, 'paid', array['manager'], 'mon_fri'), (${retail}, 'paid', array['manager','hr'], 'mon_sat'), (${group}, 'unpaid', array['manager','hr'], 'mon_fri')`;

    const text = "BT /F1 18 Tf 60 760 Td (Document fictif de demonstration - RIPOSE TEAM) Tj ET";
    const objs = ["<</Type/Catalog/Pages 2 0 R>>", "<</Type/Pages/Kids[3 0 R]/Count 1>>", "<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>", `<</Length ${text.length}>>stream\n${text}\nendstream`, "<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>"];
    let pdf = "%PDF-1.4\n"; const at: number[] = []; objs.forEach((o, k) => { at.push(pdf.length); pdf += `${k + 1} 0 obj${o}endobj\n`; });
    pdf += `xref\n0 6\n0000000000 65535 f \n${at.map((x) => String(x).padStart(10, "0") + " 00000 n \n").join("")}trailer<</Size 6/Root 1 0 R>>\nstartxref\n${pdf.length}\n%%EOF`;
    const bytes = Buffer.from(pdf);
    const { createHash } = await import("node:crypto");
    const doc = async (emp: string | null, u: string, cat: string, title: string, ack: boolean) => { const [d] = await tx<{ id: string }[]>`insert into documents (employee_id, org_unit_id, category, title, filename, mime, size, sha256, requires_ack, uploaded_by) values (${emp}, ${u}, ${cat}, ${title}, 'demo.pdf', 'application/pdf', ${bytes.length}, ${createHash("sha256").update(bytes).digest("hex")}, ${ack}, ${demoEmails.get("rh")!}) returning id`; await tx`insert into document_blobs (document_id, content) values (${d!.id}, ${seal(bytes, d!.id)})`; };
    await doc(null, group, "policy", "Règlement intérieur (exemple fictif)", true);
    await doc(null, group, "procedure", "Que faire en cas d’incident (exemple fictif)", false);
    await doc(agents[0]!, surv, "contract", "Contrat de travail (exemple fictif)", false);
    const news = async (who: string, u: string, channel: string, title: string, body: string, ack: boolean) => tx`insert into announcements (org_unit_id, channel, title, body, requires_ack, author_id) values (${u}, ${channel}, ${title}, ${body}, ${ack}, ${demoEmails.get(who)!})`;
    await news("dg", group, "direction", "Bienvenue sur RIPOSE TEAM", "Votre planning, vos heures, vos congés et vos documents sont maintenant au même endroit.\nCeci est un message de démonstration.", false);
    await news("rh", france, "hr", "Règlement intérieur à lire", "Merci d’en prendre connaissance dans Documents, puis de confirmer votre lecture.\nCeci est un message de démonstration.", true);
    // modules added after the MVP (all fictitious)
    const rh = demoEmails.get("rh")!, month = monthStart(monday);
    await tx`insert into leave_accrual_rules (org_unit_id, leave_type, monthly_days, starts_on, created_by) values (${france}, 'paid', 2.08, ${addMonths(month, -2)}, ${rh})`;
    await tx`insert into courses (org_unit_id, title, body, is_required, validity_months, questions, answer_key, created_by) values
      (${group}, 'Consignes d’évacuation (exemple fictif)', ${"En cas d’alarme, guidez calmement les visiteurs vers la sortie la plus proche.\nN’utilisez jamais les ascenseurs.\nRejoignez le point de rassemblement et signalez toute personne manquante."}, true, 12,
        ${tx.json([{ q: "Que faire en cas d’alarme ?", options: ["Attendre une confirmation", "Guider les visiteurs vers la sortie"] }, { q: "Peut-on prendre l’ascenseur ?", options: ["Oui", "Non"] }])}, array[1,1], ${rh}),
      (${group}, 'Accueillir un client (exemple fictif)', 'Saluez, écoutez, reformulez la demande, puis proposez une solution.', false, null, '[]', '{}', ${rh})`;
    await tx`insert into course_completions (course_id, employee_id, expires_on, score) select c.id, ${agents[1]!}, current_date + 365, 100 from courses c where c.is_required`;
    await tx`insert into certifications (employee_id, title, number, issued_on, expires_on, created_by) values (${agents[0]!}, 'Carte professionnelle (exemple fictif)', 'DEMO-0001', current_date - 1780, current_date + 45, ${rh}), (${agents[1]!}, 'Secourisme (exemple fictif)', 'DEMO-0002', current_date - 200, current_date + 530, ${rh})`;
    const [job] = await tx<{ id: string }[]>`insert into jobs (org_unit_id, title, description, contract_type, created_by) values (${surv}, 'Agent de sécurité de nuit (exemple fictif)', 'Poste fictif de démonstration.', 'permanent', ${rh}) returning id`;
    for (const [first, last, stage] of [["Exemple", "Candidat A", "new"], ["Exemple", "Candidat B", "interview"]] as const) {
      const [c] = await tx<{ id: string }[]>`insert into candidates (job_id, org_unit_id, first_name, last_name, email, source, stage, delete_after, created_by) values (${job!.id}, ${surv}, ${first}, ${last}, ${last.slice(-1).toLowerCase() + "@demo.example"}, 'Cooptation', ${stage}, current_date + 700, ${rh}) returning id`;
      await tx`insert into candidate_events (candidate_id, stage, actor_id) values (${c!.id}, 'new', ${rh})`;
    }
    for (const [name, title, stage, amount] of [["Client fictif Alpha", "Surveillance d’un salon", "negotiation", 1_850_000], ["Client fictif Bêta", "Gardiennage annuel", "quote", 9_600_000], ["Client fictif Gamma", "Médiation d’été", "won", 2_400_000]] as const) {
      const [c] = await tx<{ id: string }[]>`insert into clients (org_unit_id, name, contact_name) values (${france}, ${name}, 'Contact fictif') returning id`;
      await tx`insert into deals (client_id, org_unit_id, currency, title, stage, amount_cents, expected_on, closed_at) values (${c!.id}, ${france}, 'EUR', ${title}, ${stage}, ${amount}, ${addDays(monday, 30)}, ${stage === "won" ? new Date() : null})`;
    }
    await tx`insert into notifications (user_id, kind, params, link) values (${demoEmails.get("agent")!}, 'planning_published', ${tx.json({ week: monday })}, ${"/planning?date=" + monday})`;
  });
  await sql.end();
  console.log(`Fictitious demo ready. Sign in with e.g. agent@demo.example, chef.equipe@demo.example, rh@demo.example, fondateur@demo.example`);
  console.log(process.env.DEMO_PASSWORD ? "Password: the DEMO_PASSWORD you set." : `Password (shown once): ${password}`);
}
main().catch((e) => { console.error(e); process.exit(1); });
