"use client";
import { useEffect, useState } from "react";
import { act, useClub } from "../store";
import { firstCharge, member, priceFor, startTrial, subOf, uid, notify } from "../domain";
import { slug } from "../seed";
import { euro, fullDate } from "../format";
import { GOALS, PROJECTS, SECTORS, SKILLS, THEMES } from "../labels";
import { A, useNav } from "../nav";
import { Btn, Check, cx, Field, Form, Go, isEmail, Note, Picks, Section } from "../ui";
import { Timeline } from "./home";
import type { ProjectType } from "../types";

const STEPS = ["Vous", "Activité", "Projet", "Objectifs", "Compte", "Offre", "Paiement"];
const BLANK = { step: 0, firstName: "", lastName: "", phone: "", cityId: "marseille", sector: SECTORS[0]!, projectType: "creation" as ProjectType, company: "", bio: "", needs: "", skills: [] as string[], goals: [] as string[], interests: [] as string[], email: "", referral: "", promo: "", terms: false, billing: false };
const KEY = "sudora-inscription";

export function Join() {
  const s = useClub(); const { go } = useNav(); const [f, setF] = useState(BLANK); const [pw, setPw] = useState(""); const [err, setErr] = useState<Record<string, string>>({}); const [state, setState] = useState<"" | "busy" | "failed">("");
  // Brouillon conservé dans ce navigateur, sans le mot de passe.
  useEffect(() => { try { const d = localStorage.getItem(KEY); if (d) setF({ ...BLANK, ...JSON.parse(d) }); } catch { /* pas de brouillon */ } }, []);
  const put = (p: Partial<typeof BLANK>) => setF((o) => { const nf = { ...o, ...p }; try { localStorage.setItem(KEY, JSON.stringify(nf)); } catch { /* stockage indisponible */ } return nf; });
  const set = (k: keyof typeof BLANK) => (v: string) => put({ [k]: v });
  // Un brouillon postérieur à la création du compte n’a de sens que si ce compte est toujours connecté.
  const step = f.step > 4 && !s.me ? 4 : f.step; const go2 = (n: number) => { setErr({}); put({ step: n }); window.scrollTo({ top: 0 }); };
  const { promo, cents } = priceFor(s, f.promo), charge = firstCharge(s.today, s.plan.trialMonths), full = euro(s.plan.priceCents);

  const next = () => {
    const e: Record<string, string> = {};
    if (step === 0) { if (!f.firstName.trim()) e.firstName = "Indiquez votre prénom."; if (!f.lastName.trim()) e.lastName = "Indiquez votre nom."; }
    if (step === 1 && !f.company.trim()) e.company = "Indiquez votre entreprise ou le nom de votre projet.";
    if (step === 2 && f.bio.trim().length < 20) e.bio = "Une ou deux phrases suffisent (20 caractères au moins).";
    if (step === 3 && !f.goals.length) e.goals = "Choisissez au moins un objectif.";
    if (step === 4) { if (!isEmail(f.email)) e.email = "Indiquez une adresse e-mail valide."; else if (s.members.some((m) => m.email === f.email.trim() && m.id !== s.me)) e.email = "Un compte existe déjà avec cette adresse."; if (pw.length < 12) e.pw = "Douze caractères au moins."; if (f.referral && !s.members.some((m) => m.referralCode === f.referral.trim().toUpperCase())) e.referral = "Ce code de parrainage est inconnu."; if (!f.terms) e.terms = "Votre accord est nécessaire pour créer le compte."; }
    if (step === 5) { if (f.promo && !promo) e.promo = "Ce code n’est pas valable."; if (!f.billing) e.billing = "Confirmez avoir compris les conditions de facturation."; }
    setErr(e); if (Object.keys(e).length) return;
    if (step === 4) act((d) => { const id = d.me && !member(d, d.me)?.demo ? d.me : uid("m"); const old = member(d, id); d.members = d.members.filter((m) => m.id !== id); const by = d.members.find((m) => m.referralCode === f.referral.trim().toUpperCase());
      d.members.push({ id, firstName: f.firstName.trim(), lastName: f.lastName.trim(), email: f.email.trim(), cityId: f.cityId, sector: f.sector, bio: f.bio.trim(), company: f.company.trim(), projectType: f.projectType, skills: f.skills, goals: f.goals, needs: f.needs.trim() ? [f.needs.trim()] : [], interests: f.interests, visibility: "members", showEmail: false, role: "member", suspended: false, joined: d.today, referralCode: old?.referralCode ?? `${slug(f.firstName).toUpperCase().slice(0, 10)}-${id.slice(-4).toUpperCase()}`, demo: false, ...(by ? { referredBy: by.id } : {}) });
      if (!subOf(d, id)) d.subs.push({ memberId: id, status: "incomplete", startedAt: d.today, trialEnd: d.today, periodEnd: d.today, cancelAtPeriodEnd: false }); d.me = id; });
    go2(step + 1);
  };
  const pay = async (ok: boolean) => { setState("busy"); await new Promise((r) => setTimeout(r, 700)); if (!ok) { setState("failed"); return; } act((d) => { if (!d.me) return; startTrial(d, d.me, f.promo || undefined); notify(d, d.me, "Bienvenue chez SUDORA", "Votre mois gratuit commence. Réservez votre première rencontre."); }); try { localStorage.removeItem(KEY); } catch { /* rien à effacer */ } go("/espace-membre"); };

  if (s.me && ["trialing", "active", "past_due"].includes(subOf(s, s.me)?.status ?? "") && !state) return <Section><div className="panel mx-auto max-w-xl"><h1 className="h2">Vous êtes déjà membre</h1><p className="mt-3">Vous êtes connecté en tant que {member(s, s.me)?.firstName}. Déconnectez-vous pour essayer l’inscription.</p><div className="mt-6 flex flex-wrap gap-3"><Go to="/espace-membre">Mon espace</Go><Btn look="line" onClick={() => act((d) => { d.me = null; })}>Me déconnecter</Btn></div></div></Section>;
  return <section className="band !pt-8"><div className="mx-auto max-w-2xl"><h1 className="h2">Rejoindre SUDORA</h1>
    <div className="mt-5" role="progressbar" aria-valuemin={1} aria-valuemax={7} aria-valuenow={step + 1} aria-label={`Étape ${step + 1} sur 7 : ${STEPS[step]}`}><div className="flex gap-1.5">{STEPS.map((x, i) => <span key={x} className={cx("h-2 flex-1 rounded-full", i <= step ? "bg-petrol" : "bg-[#CBD6D1]")} />)}</div><p className="mt-2 text-ink/75">Étape {step + 1} sur 7, {STEPS[step]!.toLowerCase()}</p></div>
    <div className="panel mt-5">
      {step < 6 ? <Form key={step} onSubmit={next} submit={["Continuer", "Continuer", "Continuer", "Continuer", "Créer mon compte", "Continuer vers le paiement"][step]!}>
        {step === 0 && <><div className="grid gap-5 sm:grid-cols-2"><Field label="Prénom" required autoComplete="given-name" value={f.firstName} onChange={set("firstName")} error={err.firstName} /><Field label="Nom" required autoComplete="family-name" value={f.lastName} onChange={set("lastName")} error={err.lastName} /></div><Field label="Téléphone" type="tel" inputMode="tel" autoComplete="tel" value={f.phone} onChange={set("phone")} hint="Utilisé seulement en cas de changement de dernière minute." /></>}
        {step === 1 && <><Field label="Ville" value={f.cityId} onChange={set("cityId")} options={s.cities.map((c): [string, string] => [c.id, c.name])} /><Field label="Votre situation" value={f.projectType} onChange={(v) => put({ projectType: v as ProjectType })} options={Object.entries(PROJECTS)} /><Field label="Secteur d’activité" value={f.sector} onChange={set("sector")} options={SECTORS} /><Field label="Entreprise ou nom du projet" required autoComplete="organization" value={f.company} onChange={set("company")} error={err.company} /></>}
        {step === 2 && <><Field label="Présentez votre projet" required rows={5} maxLength={600} value={f.bio} onChange={set("bio")} error={err.bio} hint="Ce texte apparaîtra dans l’annuaire. Vous pourrez le modifier." /><Field label="Que cherchez-vous en ce moment ?" rows={2} maxLength={200} value={f.needs} onChange={set("needs")} /><Picks label="Vos compétences" options={SKILLS} value={f.skills} onChange={(v) => put({ skills: v })} max={5} /></>}
        {step === 3 && <><Picks label="Vos objectifs" options={GOALS} value={f.goals} onChange={(v) => put({ goals: v })} max={4} />{err.goals && <p className="font-medium text-bad">{err.goals}</p>}<Picks label="Vos centres d’intérêt" options={THEMES} value={f.interests} onChange={(v) => put({ interests: v })} /></>}
        {step === 4 && <><Note>Démonstration : utilisez une adresse et un mot de passe inventés. Le mot de passe n’est ni enregistré ni transmis.</Note><Field label="E-mail" required type="email" autoComplete="email" value={f.email} onChange={set("email")} error={err.email} /><Field label="Mot de passe" required type="password" autoComplete="new-password" value={pw} onChange={setPw} error={err.pw} hint="Douze caractères au moins." /><Field label="Code de parrainage" value={f.referral} onChange={set("referral")} error={err.referral} /><div><Check checked={f.terms} onChange={(v) => put({ terms: v })}>J’accepte les <A className="link" to="/cgu">conditions d’utilisation</A> et j’ai lu la <A className="link" to="/confidentialite">politique de confidentialité</A>.</Check>{err.terms && <p className="text-sm font-medium text-bad">{err.terms}</p>}</div></>}
        {step === 5 && <><div><h2 className="h3">Votre premier mois est gratuit</h2><p className="mt-1 text-ink/80">{s.plan.name} : 0 € aujourd’hui, puis {promo ? `${euro(cents)} par mois pendant ${promo.months} mois et ${full} par mois ensuite` : `${full} par mois`}, sans engagement.</p></div><Timeline today={s.today} charge={charge} price={euro(cents)} /><Field label="Code promotionnel" value={f.promo} onChange={set("promo")} error={err.promo} hint={promo ? `Code appliqué : ${promo.discountPct} % de remise pendant ${promo.months} mois après l’essai.` : undefined} /><div><Check checked={f.billing} onChange={(v) => put({ billing: v })}>J’ai compris que mon abonnement se renouvelle automatiquement à partir du <strong>{fullDate(charge)}</strong>, sauf résiliation avant cette date. J’accepte les <A className="link" to="/cgv">conditions de vente</A>.</Check>{err.billing && <p className="text-sm font-medium text-bad">{err.billing}</p>}</div></>}
      </Form> : <div className="space-y-5"><h2 className="h3">Autoriser le renouvellement</h2><dl className="divide-y divide-ink/15 border-y border-ink/15"><div className="flex justify-between gap-4 py-3"><dt>À payer aujourd’hui</dt><dd className="font-display text-xl font-extrabold">0 €</dd></div><div className="flex justify-between gap-4 py-3"><dt>Le {fullDate(charge)}, puis chaque mois</dt><dd className="font-display text-xl font-extrabold">{euro(cents)}</dd></div></dl>
        <div className="rounded-xl bg-mist p-5"><p className="font-display font-bold">Simulation du paiement</p><p className="mt-1 text-ink/80">En service, cette étape ouvre la page sécurisée de Stripe pour enregistrer votre carte. Ici, aucune carte n’est demandée et aucun paiement n’est effectué.</p></div>
        {state === "failed" && <p role="alert" className="font-medium text-bad">Autorisation refusée (simulation). Votre inscription reste incomplète : vous pouvez réessayer.</p>}
        <Btn className="w-full" disabled={state === "busy"} onClick={() => pay(true)}>{state === "busy" ? "Vérification en cours…" : "S’abonner avec obligation de paiement après l’essai"}</Btn><Btn look="quiet" className="w-full" disabled={state === "busy"} onClick={() => pay(false)}>Simuler un refus de la carte</Btn></div>}
      {step > 0 && step !== 5 && <Btn look="quiet" className="mt-3" onClick={() => go2(step - 1)}>Étape précédente</Btn>}
    </div><p className="mt-5 text-center text-ink/75">Déjà membre ? <A className="link" to="/connexion">Se connecter</A></p></div></section>;
}

export function Login() {
  const s = useClub(); const { go } = useNav(); const [email, setEmail] = useState(""); const [err, setErr] = useState("");
  const enter = (id: string, to: string) => { act((d) => { d.me = id; }); go(to); }; const own = s.members.filter((m) => !m.demo);
  if (s.me) return <Section><div className="panel mx-auto max-w-lg"><h1 className="h2">Vous êtes connecté</h1><p className="mt-3">Compte : {member(s, s.me)?.firstName} {member(s, s.me)?.lastName}</p><div className="mt-6 flex flex-wrap gap-3"><Go to={member(s, s.me)?.role === "admin" ? "/admin" : "/espace-membre"}>Continuer</Go><Btn look="line" onClick={() => act((d) => { d.me = null; })}>Me déconnecter</Btn></div></div></Section>;
  return <Section><div className="mx-auto max-w-4xl"><h1 className="h1">Connexion</h1><p className="mt-4 text-lg">Choisissez un accès de démonstration. Aucun mot de passe n’est demandé, car aucune donnée réelle n’est protégée ici.</p><div className="mt-8 grid gap-5 md:grid-cols-2"><div className="panel"><h2 className="h3">Espace membre</h2><p className="mt-2 mb-5 text-ink/80">Camille, porteuse d’un projet fictif, en période d’essai.</p><Btn onClick={() => enter("m-demo", "/espace-membre")}>Entrer comme membre</Btn></div><div className="panel"><h2 className="h3">Administration</h2><p className="mt-2 mb-5 text-ink/80">Le tableau de bord du fondateur, avec des données fictives.</p><Btn onClick={() => enter("m-admin", "/admin")}>Entrer comme administrateur</Btn></div></div>
    {own.length > 0 && <Form className="panel mt-5" submit="Retrouver mon compte" onSubmit={() => { const m = own.find((x) => x.email.toLowerCase() === email.trim().toLowerCase()); if (m) enter(m.id, "/espace-membre"); else setErr("Aucun compte de ce navigateur ne correspond."); }}><Field label="E-mail du compte créé dans cette démonstration" type="email" required value={email} onChange={setEmail} error={err} /></Form>}<p className="mt-6">Pas encore membre ? <A className="link" to="/inscription">Commencer mon mois gratuit</A></p></div></Section>;
}
