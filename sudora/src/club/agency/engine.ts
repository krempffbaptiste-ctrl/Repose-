/** Règles de l’agence : fonctions pures sur un brouillon d’état. Une fonction qui refuse renvoie le motif, en clair. */
import { uid } from "../domain";
import { addDays, addMonths } from "../format";
import { CHECKS, STAGE, TRIGGERS } from "./labels";
import type { Agency, CheckKind, Company, Contact, Control, Deal, DeptId, Doc, Invite, Invoice, Mission, Model, Provider, Quote, Role, Stage } from "./types";

type Why = string | null;
const sum = (l: number[]) => l.reduce((a, b) => a + b, 0);
const find = <T extends { id: string }>(l: T[], id: string | undefined) => l.find((x) => x.id === id);
export const log = (s: Agency, dealId: string, body: string) => { find(s.deals, dealId)?.log.unshift({ at: s.today, body }); };
export const audit = (s: Agency, body: string) => { s.audit.unshift({ at: s.today, body }); };

/* ——— Rentabilité ——— */
export interface Totals { contract: number; cost: number; revenue: number; margin: number; fees: number; result: number; rate: number; vat: number; ttc: number; clientPays: number }
type Priced = Pick<Quote, "model" | "lines" | "pct" | "feesCents" | "vat">;
/** Commission par prestataire : chaque facture de commission est arrondie séparément. */
export function shares(q: Priced): Map<string, number> {
  const m = new Map<string, number>(); for (const l of q.lines) m.set(l.providerId, (m.get(l.providerId) ?? 0) + l.priceCents);
  for (const [k, v] of m) m.set(k, Math.round(v * q.pct / 100)); return m;
}
/** Hors taxes, sauf `ttc`. `revenue` est ce que SUDORA facture : tout le contrat en prestation, sa seule rémunération sinon. */
export function totals(q: Priced): Totals {
  const direct = sum(q.lines.map((l) => l.priceCents)), sub = q.model === "soustraitance", fee = sub ? 0 : sum([...shares(q).values()]);
  const revenue = sub ? direct : fee, cost = sub ? sum(q.lines.map((l) => l.costCents)) : direct, margin = sub ? direct - cost : fee, vat = Math.round(revenue * q.vat / 100);
  return { contract: direct, cost, revenue, margin, fees: q.feesCents, result: margin - q.feesCents, rate: direct ? margin / direct : 0, vat, ttc: revenue + vat, clientPays: direct + (q.model === "mandat" ? fee : 0) };
}
/** Prix de vente qui atteint le taux de marge visé, arrondi à la dizaine d’euros supérieure. */
export const priceFor = (costCents: number, targetPct: number) => targetPct >= 100 ? costCents : Math.ceil(costCents / (1 - targetPct / 100) / 1000 - 1e-9) * 1000;

/* ——— Prestataires ——— */
/** Un contrôle périmé ne vaut plus rien. L’attestation de vigilance expire au bout de six mois. */
export const controlOk = (c: Control, today: string) => (c.status === "ok" && (!c.expires || c.expires >= today)) || c.status === "nonrequis";
export const missingChecks = (p: Provider, today: string) => (Object.keys(CHECKS) as CheckKind[]).filter((k) => !controlOk(p.controls[k], today));
export const verified = (p: Provider, today: string) => missingChecks(p, today).length === 0;
export const blankControls = (): Provider["controls"] => ({ entreprise: { status: "absent", proof: "" }, vigilance: { status: "absent", proof: "" }, references: { status: "absent", proof: "" }, assurance: { status: "absent", proof: "" } });
export function control(s: Agency, providerId: string, kind: CheckKind, status: Control["status"], proof: string, expires = ""): Why {
  const p = find(s.providers, providerId); if (!p) return "Prestataire introuvable.";
  if (["ok", "nonrequis", "refuse"].includes(status) && proof.trim().length < 10) return "Décrivez ce qui a été vérifié, ou le motif (10 caractères au moins).";
  if (status === "nonrequis" && kind === "entreprise") return "L’existence de l’entreprise se vérifie toujours.";
  let end = expires; if (status === "ok" && kind === "assurance" && !end) return "Indiquez la date de fin de validité de l’attestation.";
  if (status === "ok" && kind === "vigilance") { const max = addMonths(s.today, 6); if (!end || end > max) end = max; }
  if (status === "ok" && end && end < s.today) return "Ce document est déjà périmé.";
  p.controls[kind] = { status, proof: proof.trim(), at: s.today, ...(end ? { expires: end } : {}) }; audit(s, `Contrôle ${CHECKS[kind][0].toLowerCase()} de ${p.name} : ${status}`); return null;
}
/** Le prestataire signale un document. Seule l’agence peut le déclarer contrôlé. */
export function submitProof(s: Agency, providerId: string, kind: CheckKind, note: string): Why { const p = find(s.providers, providerId); if (!p || note.trim().length < 5) return "Précisez le document transmis."; if (controlOk(p.controls[kind], s.today)) return "Ce point est déjà contrôlé."; p.controls[kind] = { status: "recu", proof: note.trim(), at: s.today }; return null; }

export interface Match { p: Provider; score: number; why: string[] }
/** Classement explicable : chaque point gagné est écrit. Il aide à choisir, il ne choisit pas. */
export function matches(s: Agency, d: Deal): Match[] {
  const words = `${d.title} ${d.problem} ${d.goal}`.toLowerCase();
  return s.providers.filter((p) => !p.paused && p.depts.includes(d.dept)).map((p) => {
    const why = ["Travaille dans ce pôle"]; let score = 30; const hit = p.skills.filter((k) => words.includes(k.toLowerCase())); const perf = performance(s, p.id);
    if (hit.length) { score += Math.min(20, hit.length * 10); why.push(`Compétences citées : ${hit.join(", ").toLowerCase()}`); }
    if (p.availability === "disponible" && p.from <= s.today) { score += 20; why.push("Disponible maintenant"); } else if (p.availability !== "indisponible") { score += 8; why.push("Disponibilité partielle ou à venir"); }
    if (verified(p, s.today)) { score += 20; why.push("Contrôles à jour"); } if (perf.score) { score += Math.round(perf.score * 2); why.push(`Note moyenne ${perf.score.toFixed(1).replace(".", ",")} sur 5`); }
    return { p, score, why };
  }).sort((a, b) => b.score - a.score || a.p.name.localeCompare(b.p.name));
}
export function performance(s: Agency, providerId: string) {
  const sent = s.invites.filter((i) => i.providerId === providerId && ["acceptee", "refusee"].includes(i.status)), ms = s.missions.filter((m) => find(s.quotes, m.quoteId)?.lines.some((l) => l.providerId === providerId));
  const done = ms.filter((m) => m.status === "validee"), rated = done.filter((m) => m.review), dated = ms.filter((m) => m.deliveredAt);
  return { missions: ms.length, done: done.length, onTime: dated.length ? dated.filter((m) => m.deliveredAt! <= m.end).length / dated.length : null, score: rated.length ? sum(rated.map((m) => m.review!.score)) / rated.length : null, accept: sent.length ? sent.filter((i) => i.status === "acceptee").length / sent.length : null, revenue: sum(ms.flatMap((m) => find(s.quotes, m.quoteId)!.lines.filter((l) => l.providerId === providerId).map((l) => find(s.quotes, m.quoteId)!.model === "soustraitance" ? l.costCents : l.priceCents))) };
}

/* ——— Demandes et pipeline ——— */
export interface Request { company: string; siren?: string; sector: string; city: string; country: string; name: string; role: string; email: string; phone: string; dept: DeptId; title: string; problem: string; goal: string; budgetCents: number; deadline: string; docs: Doc[] }
/** Retrouve la fiche existante plutôt que d’en créer une seconde. Renvoie le contact et la demande. */
export function request(s: Agency, r: Request, origin: Deal["origin"] = "demande"): { contact: Contact; deal: Deal } {
  let contact = s.contacts.find((c) => c.email && c.email.toLowerCase() === r.email.trim().toLowerCase());
  if (!contact) {
    // Une demande du site ne rejoint jamais une fiche sur la seule foi d’un nom : elle donnerait accès au dossier d’une autre entreprise.
    let co = origin === "demande" ? undefined : s.companies.find((c) => (r.siren && c.siren === r.siren) || c.name.toLowerCase() === r.company.trim().toLowerCase());
    if (!co) { co = { id: uid("co"), name: r.company.trim(), siren: r.siren ?? "", sector: r.sector, city: r.city.trim(), country: r.country.trim() || "France", size: "Non précisée", website: "", source: origin === "demande" ? "Demande faite par l’entreprise" : "Saisie par l’équipe", notes: "", at: s.today }; s.companies.unshift(co); }
    contact = { id: uid("ct"), companyId: co.id, name: r.name.trim(), role: r.role.trim(), email: r.email.trim(), phone: r.phone.trim(), decision: false }; s.contacts.unshift(contact);
  }
  const deal: Deal = { id: uid("d"), companyId: contact.companyId, contactId: contact.id, dept: r.dept, title: r.title.trim(), problem: r.problem.trim(), goal: r.goal.trim(), budgetCents: r.budgetCents, deadline: r.deadline, docs: r.docs, stage: "new", origin, log: [{ at: s.today, body: origin === "demande" ? "Demande reçue du client." : "Opportunité créée." }], at: s.today };
  s.deals.unshift(deal); return { contact, deal };
}
export const quotesOf = (s: Agency, dealId: string) => s.quotes.filter((q) => q.dealId === dealId);
/** Ce qui manque pour dire qu’un besoin est qualifié. */
export const unqualified = (s: Agency, d: Deal) => [d.problem.length < 20 && "le problème", !d.goal.trim() && "l’objectif", !d.budgetCents && "le budget", !d.deadline && "l’échéance", !s.contacts.some((c) => c.companyId === d.companyId && c.decision) && "le décideur"].filter(Boolean) as string[];
export function move(s: Agency, dealId: string, to: Stage, reason = ""): Why {
  const d = find(s.deals, dealId); if (!d) return "Demande introuvable."; if (d.stage === to) return null;
  if (d.stage === "won") return "Une affaire gagnée ne change plus d’étape.";
  if (to === "won") return "Une affaire est gagnée quand le client accepte un devis.";
  if (to === "lost" && reason.trim().length < 5) return "Indiquez pourquoi l’affaire est perdue.";
  if (["qualified", "meeting"].includes(to)) { const l = unqualified(s, d); if (l.length) return `Il manque ${l.join(", ")}.`; }
  if (to === "meeting" && !s.meetings.some((m) => m.dealId === dealId)) return "Planifiez d’abord un rendez-vous.";
  if (["proposal", "negotiation"].includes(to) && !quotesOf(s, dealId).some((q) => q.sentAt)) return "Envoyez d’abord un devis.";
  if (to === "lost") { d.lost = reason.trim(); d.closedAt = s.today; for (const q of quotesOf(s, dealId)) if (["brouillon", "envoye"].includes(q.status)) q.status = "remplace"; for (const i of s.invites) if (i.dealId === dealId && i.status === "envoyee") i.status = "retiree"; }
  else if (d.stage === "lost") { delete d.lost; delete d.closedAt; }
  d.stage = to; log(s, dealId, `Étape : ${STAGE[to]}.${to === "lost" ? ` ${reason.trim()}` : ""}`); return null;
}

/* ——— Mise en relation ——— */
export function invite(s: Agency, dealId: string, providerId: string, i: Pick<Invite, "model" | "brief" | "pct" | "trigger" | "until">): Why {
  const d = find(s.deals, dealId), p = find(s.providers, providerId); if (!d || !p || ["won", "lost"].includes(d.stage)) return "Cette demande est close.";
  if (s.invites.some((x) => x.dealId === dealId && x.providerId === providerId && ["envoyee", "acceptee"].includes(x.status))) return "Ce prestataire a déjà été sollicité.";
  if (i.brief.trim().length < 20) return "Décrivez la mission (20 caractères au moins)."; if (i.until < s.today) return "La date limite est passée.";
  if (i.model === "apport" && !(i.pct > 0 && i.pct <= 100)) return "Indiquez le taux de commission proposé.";
  s.invites.unshift({ id: uid("iv"), dealId, providerId, ...i, brief: i.brief.trim(), pct: i.model === "apport" ? i.pct : 0, status: "envoyee", priceCents: 0, days: 0, note: "", at: s.today }); log(s, dealId, `Mission proposée à ${p.name}.`); return null;
}
/** Accepter un apport d’affaires vaut accord écrit sur le taux et le fait qui déclenche la commission. */
export function answerInvite(s: Agency, id: string, ok: boolean, priceCents: number, days: number, note: string, by: "prestataire" | "agence"): Why {
  const i = find(s.invites, id); if (!i || i.status !== "envoyee") return "Cette proposition n’est plus ouverte."; if (i.until < s.today) return "La date limite de réponse est passée.";
  if (ok && !(priceCents > 0)) return "Indiquez votre prix hors taxes."; if (ok && !(days > 0)) return "Indiquez votre délai en jours."; if (by === "agence" && note.trim().length < 10) return "Indiquez comment et quand la réponse a été reçue.";
  Object.assign(i, { status: ok ? "acceptee" : "refusee", priceCents: ok ? Math.round(priceCents) : 0, days: ok ? Math.round(days) : 0, note: note.trim(), by, answeredAt: s.today }); log(s, i.dealId, `${find(s.providers, i.providerId)?.name} ${ok ? "accepte" : "refuse"} la mission.`); return null;
}

export function withdraw(s: Agency, id: string): Why { const i = find(s.invites, id); if (!i || !["envoyee", "acceptee"].includes(i.status)) return "Cette proposition est déjà close."; if (s.quotes.some((q) => q.dealId === i.dealId && ["envoye", "accepte"].includes(q.status) && q.lines.some((l) => l.providerId === i.providerId))) return "Ce prestataire figure dans un devis envoyé."; i.status = "retiree"; log(s, i.dealId, `Proposition retirée : ${find(s.providers, i.providerId)?.name}.`); return null; }

/* ——— Devis ——— */
export function draft(s: Agency, dealId: string, model: Model): Quote {
  const acc = s.invites.filter((i) => i.dealId === dealId && i.status === "acceptee" && i.model === model), g = s.settings, d = find(s.deals, dealId)!; const y = s.today.slice(0, 4);
  const q: Quote = { id: uid("q"), number: `D-${y}-${String(++s.seq.quote).padStart(3, "0")}`, dealId, model, status: "brouillon", lines: acc.map((i) => ({ id: uid("l"), label: d.title, providerId: i.providerId, costCents: i.priceCents, priceCents: model === "soustraitance" ? priceFor(i.priceCents, g.targetMargin) : i.priceCents })), pct: acc[0]?.pct || 10, trigger: acc[0]?.trigger ?? "livraison", feesCents: 0, vat: g.vat, depositPct: g.depositPct, payDays: g.payDays, scope: "", excluded: "", warranty: g.warranty, days: Math.max(30, ...acc.map((i) => i.days)), until: addDays(s.today, 30), at: s.today };
  s.quotes.unshift(q); return q;
}
/** Tout ce qui empêche l’envoi. Liste vide : le devis peut partir. */
export function blockers(s: Agency, q: Quote): string[] {
  const t = totals(q), out: string[] = [], d = find(s.deals, q.dealId); if (q.status !== "brouillon") return ["Ce devis a déjà été envoyé."]; if (!d || ["won", "lost"].includes(d.stage)) return ["Cette demande est close."];
  if (!q.lines.length) out.push("Ajoutez au moins une ligne."); if (q.lines.some((l) => !l.label.trim() || l.priceCents <= 0)) out.push("Chaque ligne a besoin d’un intitulé et d’un prix.");
  for (const l of q.lines) { const i = s.invites.find((x) => x.dealId === q.dealId && x.providerId === l.providerId && x.status === "acceptee" && x.model === q.model), n = find(s.providers, l.providerId)?.name; if (!n) out.push(`« ${l.label} » n’a pas de prestataire.`); else if (!i) out.push(`${n} n’a pas accepté cette mission sous ce modèle de contrat.`); else if (q.model === "apport" && (i.pct !== q.pct || i.trigger !== q.trigger)) out.push(`${n} a accepté ${i.pct} % (${TRIGGERS[i.trigger].toLowerCase()}), pas les conditions de ce devis.`); }
  for (const [pid, agreed] of new Map(s.invites.filter((i) => i.dealId === q.dealId && i.status === "acceptee" && i.model === q.model).map((i) => [i.providerId, i.priceCents]))) { const l = q.lines.filter((x) => x.providerId === pid); if (l.length && sum(l.map((x) => q.model === "soustraitance" ? x.costCents : x.priceCents)) !== agreed) out.push(`Le montant prévu pour ${find(s.providers, pid)?.name} diffère du prix que ce prestataire a accepté.`); }
  if (q.model === "soustraitance" && t.margin < 0) out.push("Le coût dépasse le prix : la marge est négative."); if (q.model === "mandat" && !(q.pct > 0)) out.push("Indiquez le taux d’honoraires.");
  if (q.scope.trim().length < 20) out.push("Décrivez le périmètre (20 caractères au moins)."); if (!q.warranty.trim()) out.push("Précisez les responsabilités et garanties."); if (q.until < s.today) out.push("La date de validité est passée."); if (!(q.days > 0)) out.push("Indiquez une durée.");
  return [...new Set(out)];
}
export function send(s: Agency, id: string): string[] {
  const q = find(s.quotes, id); if (!q) return ["Devis introuvable."]; const b = blockers(s, q); if (b.length) return b;
  for (const o of quotesOf(s, q.dealId)) if (o.id !== id && o.status === "envoye") o.status = "remplace"; q.status = "envoye"; q.sentAt = s.today;
  const d = find(s.deals, q.dealId)!; d.stage = "proposal"; log(s, d.id, `Devis ${q.number} envoyé.`); return [];
}
export const openQuote = (q: Quote, today: string) => q.status === "envoye" && q.until >= today;
/** L’accord du client crée la mission. Saisi par l’agence, il exige la référence du document signé. */
export function accept(s: Agency, id: string, name: string, by: "client" | "agence", proof = ""): Why {
  const q = find(s.quotes, id); if (!q || !openQuote(q, s.today)) return "Ce devis n’est plus ouvert à l’acceptation."; if (name.trim().length < 3) return "Indiquez le nom de la personne qui accepte.";
  if (by === "agence" && proof.trim().length < 10) return "Indiquez la référence du document signé.";
  Object.assign(q, { status: "accepte", acceptedAt: s.today, acceptedBy: name.trim(), proof: by === "client" ? "Accepté dans l’espace client" : proof.trim() });
  const d = find(s.deals, q.dealId)!; d.stage = "won"; d.closedAt = s.today; for (const i of s.invites) if (i.dealId === d.id && i.status === "envoyee") i.status = "retiree"; for (const o of quotesOf(s, d.id)) if (o.id !== id && o.status === "brouillon") o.status = "remplace";
  s.missions.unshift({ id: uid("ms"), dealId: d.id, quoteId: id, status: "preparation", start: s.today, end: addDays(s.today, q.days), steps: [], deliveries: [] }); log(s, d.id, `Devis ${q.number} accepté par ${name.trim()}.`); audit(s, `Devis ${q.number} accepté`); return null;
}
export function discuss(s: Agency, id: string, text: string, refuse: boolean): Why {
  const q = find(s.quotes, id); if (!q || q.status !== "envoye") return "Ce devis n’est plus ouvert."; if (text.trim().length < 5) return "Expliquez votre réponse en quelques mots.";
  q.answer = text.trim(); if (refuse) q.status = "refuse"; const d = find(s.deals, q.dealId)!; d.stage = "negotiation"; log(s, d.id, `${refuse ? "Devis refusé" : "Modification demandée"} : ${text.trim()}`); return null;
}

/* ——— Missions ——— */
export const crew = (s: Agency, m: Mission) => [...new Set(find(s.quotes, m.quoteId)?.lines.map((l) => l.providerId))].map((id) => find(s.providers, id)).filter(Boolean) as Provider[];
export function start(s: Agency, id: string): Why {
  const m = find(s.missions, id); if (!m || m.status !== "preparation") return "Cette mission a déjà commencé.";
  const bad = crew(s, m).filter((p) => !verified(p, s.today)); if (bad.length) return `Contrôles à terminer : ${bad.map((p) => `${p.name} (${missingChecks(p, s.today).map((k) => CHECKS[k][0].toLowerCase()).join(", ")})`).join(" ; ")}.`;
  m.status = "encours"; m.start = s.today; m.end = addDays(s.today, find(s.quotes, m.quoteId)!.days); log(s, m.dealId, "Mission démarrée."); return null;
}
export function deliver(s: Agency, id: string, providerId: string, note: string, url: string): Why {
  const m = find(s.missions, id); if (!m || !["encours", "litige"].includes(m.status) || !crew(s, m).some((p) => p.id === providerId)) return "Livraison impossible pour cette mission."; if (note.trim().length < 5) return "Décrivez ce qui est livré."; if (url && !/^https:\/\/\S+\.\S+/.test(url)) return "Le lien doit commencer par https://";
  m.deliveries.unshift({ id: uid("lv"), at: s.today, providerId, note: note.trim(), url }); log(s, m.dealId, `Livraison de ${find(s.providers, providerId)!.name}.`); return null;
}
/** L’agence vérifie avant de présenter au client. */
export function present(s: Agency, id: string): Why { const m = find(s.missions, id); if (!m || !["encours", "litige"].includes(m.status)) return "La mission n’est pas en cours."; const late = crew(s, m).filter((p) => !m.deliveries.some((x) => x.providerId === p.id)); if (late.length) return `Aucune livraison de ${late.map((p) => p.name).join(", ")}.`; m.status = "livree"; m.deliveredAt = s.today; delete m.dispute; log(s, m.dealId, "Livraison présentée au client."); return null; }
export function validate(s: Agency, id: string, ok: boolean, text: string, by: "client" | "agence"): Why {
  const m = find(s.missions, id); if (!m || m.status !== "livree") return "Aucune livraison à valider."; if ((!ok || by === "agence") && text.trim().length < 10) return ok ? "Indiquez la référence de l’accord du client." : "Expliquez ce qui ne va pas.";
  if (ok) { m.status = "validee"; m.validatedAt = s.today; m.validatedBy = by === "client" ? "Client, dans son espace" : text.trim(); } else { m.status = "litige"; m.dispute = text.trim(); } log(s, m.dealId, ok ? "Livraison validée." : `Livraison contestée : ${text.trim()}`); return null;
}
export function review(s: Agency, id: string, score: number, comment: string): Why { const m = find(s.missions, id); if (!m || m.status !== "validee") return "L’avis se donne après validation."; if (m.review) return "Un avis existe déjà."; if (!(score >= 1 && score <= 5)) return "Choisissez une note."; m.review = { score: Math.round(score), comment: comment.trim(), at: s.today }; return null; }

/* ——— Factures ——— */
export interface Due { key: string; kind: "client" | "commission"; label: string; htCents: number; ready: boolean; why: string; providerId?: string; quote: Quote; done: boolean }
/** Échéancier : ce que SUDORA pourra facturer, et le motif tant que ce n’est pas exigible. */
export function schedule(s: Agency, q: Quote): Due[] {
  if (q.status !== "accepte") return []; const m = s.missions.find((x) => x.quoteId === q.id), t = totals(q); const has = (key: string) => s.invoices.some((i) => i.quoteId === q.id && i.key === key);
  if (q.model === "soustraitance") { const dep = Math.round(t.contract * q.depositPct / 100), out: Due[] = []; if (dep) out.push({ key: "acompte", kind: "client", label: `Acompte de ${q.depositPct} %`, htCents: dep, ready: true, why: "Devis accepté", quote: q, done: has("acompte") }); if (t.contract - dep) out.push({ key: "solde", kind: "client", label: dep ? "Solde" : "Prestation", htCents: t.contract - dep, ready: m?.status === "validee", why: m?.status === "validee" ? "Livraison validée" : "Attend la validation de la livraison", quote: q, done: has("solde") }); return out; }
  const ready = q.trigger === "signature" || (q.trigger === "livraison" ? m?.status === "validee" : !!m?.paidDirectAt), why = ready ? `Condition remplie : ${TRIGGERS[q.trigger].toLowerCase()}` : `Pas encore due : ${TRIGGERS[q.trigger].toLowerCase()}`;
  if (q.model === "mandat") return [{ key: "honoraires", kind: "client", label: "Honoraires d’intermédiation", htCents: t.revenue, ready, why, quote: q, done: has("honoraires") }];
  return [...shares(q)].map(([providerId, htCents]) => ({ key: `commission:${providerId}`, kind: "commission" as const, label: "Commission d’apport d’affaires", htCents, ready, why, providerId, quote: q, done: has(`commission:${providerId}`) }));
}
export function issue(s: Agency, quoteId: string, key: string): Why {
  const q = find(s.quotes, quoteId), d = q && schedule(s, q).find((x) => x.key === key); if (!q || !d) return "Échéance introuvable."; if (d.done) return "Cette échéance est déjà facturée."; if (!d.ready) return `${d.why}.`;
  s.invoices.unshift({ id: uid("f"), number: `F-${s.today.slice(0, 4)}-${String(++s.seq.invoice).padStart(4, "0")}`, kind: d.kind, key, label: d.label, dealId: q.dealId, quoteId, ...(d.providerId ? { providerId: d.providerId } : {}), htCents: d.htCents, vat: q.vat, at: s.today, due: addDays(s.today, q.payDays), status: "emise" }); return null;
}
/** Un prestataire ne peut facturer à SUDORA que le prix accepté, et seulement en sous-traitance. */
export function providerInvoice(s: Agency, missionId: string, providerId: string, number: string, htCents: number, vat: number): Why {
  const m = find(s.missions, missionId), q = m && find(s.quotes, m.quoteId); if (!m || !q || !q.lines.some((l) => l.providerId === providerId)) return "Mission introuvable."; if (q.model !== "soustraitance") return "Sur cette mission, vous facturez directement le client.";
  if (!["livree", "validee"].includes(m.status)) return "La facture se dépose après la livraison."; if (!number.trim()) return "Indiquez le numéro de votre facture."; if (s.invoices.some((i) => i.providerId === providerId && i.kind === "prestataire" && i.number === number.trim())) return "Ce numéro de facture existe déjà.";
  const left = sum(q.lines.filter((l) => l.providerId === providerId).map((l) => l.costCents)) - sum(s.invoices.filter((i) => i.quoteId === q.id && i.providerId === providerId && i.kind === "prestataire" && i.status !== "refusee").map((i) => i.htCents)); if (!(htCents > 0) || htCents > left) return "Le montant dépasse ce qui reste à facturer sur cette mission.";
  s.invoices.unshift({ id: uid("f"), number: number.trim(), kind: "prestataire", key: "achat", label: "Prestation", dealId: m.dealId, quoteId: q.id, providerId, htCents, vat, at: s.today, due: addDays(s.today, 30), status: "recue" }); return null;
}
export function settleInvoice(s: Agency, id: string, to: Invoice["status"]): Why {
  const i = find(s.invoices, id); if (!i) return "Facture introuvable."; const ok: Record<string, string[]> = { emise: ["payee"], recue: ["validee", "refusee"], validee: ["payee"] }; if (!ok[i.status]?.includes(to)) return "Changement impossible.";
  if (to === "validee" && s.missions.find((m) => m.quoteId === i.quoteId)?.status !== "validee") return "Le client n’a pas encore validé la livraison."; i.status = to; if (to === "payee") i.paidAt = s.today; audit(s, `Facture ${i.number} : ${to}`); return null;
}
export const ttc = (i: Pick<Invoice, "htCents" | "vat">) => i.htCents + Math.round(i.htCents * i.vat / 100);
export const late = (i: Invoice, today: string) => i.status === "emise" && i.due < today;

/* ——— Messages ——— */
export const thread = (dealId: string, providerId?: string) => providerId ? `p:${dealId}:${providerId}` : `c:${dealId}`;
/** Seules les personnes du fil peuvent y écrire. */
export function post(s: Agency, dealId: string, body: string, providerId?: string): Why {
  const me = s.me, d = find(s.deals, dealId); if (!me || !d || !body.trim()) return "Message vide ou demande introuvable."; if (me.role === "client" && (providerId || find(s.contacts, me.id)?.companyId !== d.companyId)) return "Accès refusé."; if (me.role === "provider" && (providerId !== me.id || !s.invites.some((i) => i.dealId === dealId && i.providerId === me.id))) return "Accès refusé.";
  s.messages.push({ id: uid("m"), thread: thread(dealId, providerId), from: me.role, body: body.trim().slice(0, 4000), at: `${s.today}T${new Date().toTimeString().slice(0, 5)}`, read: false }); return null;
}
export const unread = (s: Agency, t: string, role: Role) => s.messages.filter((m) => m.thread === t && !m.read && (role === "admin") !== (m.from === "admin")).length;
export function readThread(s: Agency, t: string, role: Role) { for (const m of s.messages) if (m.thread === t && (role === "admin") !== (m.from === "admin")) m.read = true; }

/* ——— RGPD ——— */
export function oppose(s: Agency, companyId: string) { const c = find(s.companies, companyId); if (!c) return; c.optOut = s.today; for (const x of s.contacts) if (x.companyId === companyId) x.optOut ??= s.today; audit(s, `Opposition à la prospection enregistrée : ${c.name}`); }
export const canProspect = (s: Agency, co: Company | undefined, ct?: Contact) => !!co && !co.optOut && !ct?.optOut;
const lastTouch = (s: Agency, id: string) => s.deals.filter((d) => d.companyId === id).flatMap((d) => d.log.map((l) => l.at)).concat(find(s.companies, id)?.at ?? "").sort().at(-1)!;
/** Prospects sans échange depuis trois ans et sans contrat : données à effacer. */
export const stale = (s: Agency) => s.companies.filter((c) => !s.quotes.some((q) => q.status === "accepte" && find(s.deals, q.dealId)?.companyId === c.id) && lastTouch(s, c.id) < addMonths(s.today, -36));
export function eraseCompany(s: Agency, id: string): Why {
  const ds = s.deals.filter((d) => d.companyId === id).map((d) => d.id); if (s.quotes.some((q) => ds.includes(q.dealId) && q.status === "accepte")) return "Un contrat existe : les pièces comptables doivent être conservées.";
  s.messages = s.messages.filter((m) => !ds.includes(m.thread.split(":")[1]!)); for (const k of ["meetings", "invites", "quotes"] as const) (s[k] as { dealId: string }[]) = (s[k] as { dealId: string }[]).filter((x) => !ds.includes(x.dealId)); s.reminders = s.reminders.filter((r) => !r.dealId || !ds.includes(r.dealId));
  s.deals = s.deals.filter((d) => d.companyId !== id); s.contacts = s.contacts.filter((c) => c.companyId !== id); s.companies = s.companies.filter((c) => c.id !== id); audit(s, "Fiche entreprise effacée"); return null;
}

/* ——— Tableau de bord ——— */
export interface Period { from: string; to: string }
export function metrics(s: Agency, p: Period, dep: DeptId | "") {
  const inP = (d?: string) => !!d && d >= p.from && d <= p.to, deals = s.deals.filter((d) => !dep || d.dept === dep), ids = new Set(deals.map((d) => d.id)), won = s.quotes.filter((q) => q.status === "accepte" && ids.has(q.dealId) && inP(q.acceptedAt)), T = won.map(totals);
  const closed = deals.filter((d) => d.closedAt && inP(d.closedAt) && ["won", "lost"].includes(d.stage)), mine = s.invoices.filter((i) => i.kind !== "prestataire" && ids.has(i.dealId)), wait = mine.filter((i) => i.status === "emise");
  return { revenue: sum(T.map((t) => t.revenue)), margin: sum(T.map((t) => t.margin)), result: sum(T.map((t) => t.result)), commissions: sum(won.map((q, i) => q.model === "soustraitance" ? 0 : T[i]!.revenue)), leads: deals.filter((d) => inP(d.at)).length, clients: new Set(won.map((q) => find(s.deals, q.dealId)!.companyId)).size, conversion: closed.length ? closed.filter((d) => d.stage === "won").length / closed.length : null, average: won.length ? Math.round(sum(T.map((t) => t.contract)) / won.length) : null,
    running: s.missions.filter((m) => ids.has(m.dealId) && m.status !== "validee").length, waiting: sum(wait.map(ttc)), waitingCount: wait.length, late: wait.filter((i) => late(i, s.today)).length, cashed: sum(mine.filter((i) => i.status === "payee" && inP(i.paidAt)).map(ttc)), open: deals.filter((d) => !["won", "lost"].includes(d.stage)), won };
}
export function months(s: Agency, dep: DeptId | "", n = 6) { return Array.from({ length: n }, (_, i) => addMonths(`${s.today.slice(0, 7)}-01`, i - n + 1)).map((from) => { const m = metrics(s, { from, to: addDays(addMonths(from, 1), -1) }, dep); return { from, revenue: m.revenue, margin: m.margin }; }); }
