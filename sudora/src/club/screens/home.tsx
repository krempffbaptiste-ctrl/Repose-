"use client";
import { euro, dayNum, monthShort, hour, weekday, fullDate } from "../format";
import { CATEGORIES, VALUES, PROJECTS } from "../labels";
import { firstCharge, seatsLeft } from "../domain";
import { useNav } from "../nav";
import { useClub } from "../store";
import { FOUNDING_GOAL, LIVE } from "../config";
import { DemoTag, Empty, Faq, Go, Note, Photo, Seats, Section, PageHead, Tag } from "../ui";
import { PacaMap } from "../map";
import type { ClubEvent } from "../types";

export function EventRow({ e }: { e: ClubEvent }) {
  const s = useClub(); const { go, href } = useNav(); const to = `/evenements/${e.id}`;
  return <a href={href(to)} onClick={(x) => { x.preventDefault(); go(to); }} className="group grid grid-cols-[4.2rem_1fr] items-center gap-4 border-b border-ink/15 py-5 sm:grid-cols-[4.2rem_9rem_1fr_auto] sm:gap-6">
    <span className="text-center font-display leading-none"><span className="block text-sm font-medium text-ink/70">{weekday(e.date)}</span><span className="my-1 block text-[2.1rem] font-extrabold tabular-nums">{dayNum(e.date)}</span><span className="block text-sm font-medium text-ink/70">{monthShort(e.date)}</span></span>
    <Photo name={e.photo} className="hidden aspect-[3/2] w-full rounded-lg sm:block" />
    <span><span className="font-display text-lg font-bold leading-snug group-hover:text-petrol">{e.title}</span><span className="mt-1 block text-ink/75">{CATEGORIES[e.category]}, {s.cities.find((c) => c.id === e.cityId)?.name}, {hour(e.start)}{e.priceCents > 0 && `, ${euro(e.priceCents)} en supplément`}</span></span>
    <span className="col-start-2 flex flex-wrap gap-2 sm:col-start-auto sm:justify-end">{e.status === "annule" ? <Tag tone="bad">Annulé</Tag> : <Seats left={seatsLeft(e)} seats={e.seats} />}{e.demo && <DemoTag />}</span></a>;
}

export function Offer({ tone = "light" }: { tone?: "light" | "dark" }) {
  const s = useClub(); const charge = firstCharge(s.today, s.plan.trialMonths); const dark = tone === "dark";
  return <div className={dark ? "on-dark rounded-2xl bg-[#0B443E] p-6 text-paper sm:p-9" : "rounded-2xl bg-deep p-6 text-paper on-dark sm:p-9"}>
    <h3 className="h3">{s.plan.name}</h3>
    <div className="mt-5 grid gap-6 sm:grid-cols-2"><div><p className="font-display text-[3.4rem] font-extrabold leading-none text-aqua">0 €</p><p className="mt-2">le premier mois</p></div><div><p className="font-display text-[3.4rem] font-extrabold leading-none">{euro(s.plan.priceCents)}</p><p className="mt-2">par mois ensuite</p></div></div>
    <p className="mt-6 border-t border-paper/25 pt-5 text-paper/85">En vous inscrivant aujourd’hui, votre première facture tombe le <strong className="text-paper">{fullDate(charge)}</strong>. Résiliez avant cette date et vous ne payez rien. Sans engagement ensuite.</p>
    <div className="mt-6"><Go to="/inscription" look="aqua">Commencer mon mois gratuit</Go></div></div>;
}

const FAQ_BASE: [string, string][] = [
  ["À qui s’adresse SUDORA ?", "Aux entrepreneurs, dirigeants, freelances, investisseurs, créateurs d’entreprise et étudiants porteurs de projet. Il n’y a ni chiffre d’affaires minimum ni ancienneté requise : nous demandons un projet sérieux et l’envie d’échanger."],
  ["SUDORA est-il un espace de coworking ?", "Non. SUDORA est une communauté : des rencontres physiques, des lieux partenaires et des mises en relation. Des sessions de coworking figurent au programme, mais l’adhésion ne donne pas un bureau permanent."],
  ["Puis-je venir si je ne connais personne ?", "C’est le cas le plus courant. À chaque rencontre, l’équipe présente les nouveaux membres et facilite les premiers échanges."],
];
export const FAQ_PRICE: [string, string][] = [
  ["Quand serai-je facturé ?", "La date exacte est affichée avant toute validation, puis dans votre espace membre. Aucun montant n’est prélevé pendant le premier mois."],
  ["Comment résilier ?", "Depuis « Mon abonnement », en deux clics, sans appel ni courrier. Votre accès reste ouvert jusqu’à la fin de la période en cours."],
  ["Y a-t-il des frais en plus ?", "L’adhésion couvre le programme courant. Certaines prestations, comme un repas ou un atelier avec matériel, peuvent être payantes : leur prix est alors affiché sur la fiche, avant la réservation."],
  ["Que se passe-t-il si un paiement échoue ?", "Vous êtes prévenu et pouvez mettre à jour votre carte. Votre accès reste ouvert pendant les nouvelles tentatives."],
  ["Mes données bancaires sont-elles conservées ?", "Non. Le paiement est confié à Stripe : SUDORA ne reçoit et n’enregistre aucun numéro de carte."],
];

export function Home() {
  const s = useClub(); const { go } = useNav();
  const next = s.events.filter((e) => e.date >= s.today && e.status === "ouvert").sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5);
  return <>
    <section className="on-dark overflow-hidden bg-deep text-paper"><div className="mx-auto grid max-w-[1400px] items-center gap-10 pl-[max(5vw,18px)] pt-10 max-lg:pr-[max(5vw,18px)] lg:grid-cols-[1fr_1.05fr] lg:gap-6 lg:pr-[max(3vw,16px)] lg:pt-0">
      <div className="rise py-2 lg:py-20"><h1 className="font-display text-[clamp(2.15rem,5vw,4.1rem)] font-extrabold leading-[1.02] tracking-[-.025em]">ENTREPRENDRE EST UNE AVENTURE COLLECTIVE.</h1>
        <p className="mt-6 max-w-[34ch] text-xl leading-snug text-paper/85">Rencontrez les bonnes personnes. Faites avancer vos projets.</p>
        <div className="mt-8 flex flex-wrap gap-3"><Go to="/inscription" look="aqua">Rejoindre SUDORA</Go><Go to="/evenements" look="line">Découvrir les événements</Go></div>
        <p className="mt-6 text-paper/80">Premier mois gratuit, puis {euro(s.plan.priceCents)} par mois. Sans engagement.</p></div>
      <div className="pb-12 lg:py-14"><Photo name="marseille-fort" eager alt="Le fort Saint-Jean et l’entrée du Vieux-Port de Marseille" className="dome aspect-[2/1] w-[74%]" /><Photo name="echange" eager alt="Des personnes échangent lors d’une rencontre" className="bowl ml-auto mt-2 aspect-[2/1] w-[74%]" /></div>
    </div></section>

    <Section title="Un club, des tables, des gens qui avancent" tone="white"><div className="grid gap-10 md:grid-cols-[1.1fr_1fr] md:gap-16"><div className="space-y-4 text-lg"><p>Entreprendre isole. SUDORA réunit, dans une même ville, celles et ceux qui montent un projet, dirigent une entreprise, exercent en indépendant ou investissent.</p><p>On se retrouve en petit groupe, dans des lieux choisis, autour d’un petit-déjeuner, d’un atelier ou d’une matinée de travail. Entre deux rencontres, l’annuaire et la messagerie gardent le fil.</p><Go to="/le-club" look="quiet">Découvrir le club</Go></div>
      <dl className="divide-y divide-ink/15 border-y border-ink/15">{[["Des rencontres préparées", "Des groupes à taille humaine et un programme connu à l’avance."], ["Un annuaire utile", "Secteur, compétences, besoins : vous savez à qui parler, et pourquoi."], ["Des lieux négociés", "Restaurants, cafés et espaces de travail avec des avantages réservés aux membres."], ["Des masterclass", "Vente, finance, intelligence artificielle : une compétence concrète par séance."]].map(([t, d]) => <div key={t} className="py-4"><dt className="font-display text-lg font-bold">{t}</dt><dd className="mt-1 text-ink/75">{d}</dd></div>)}</dl></div></Section>

    <Section title="Les prochaines rencontres" intro={next.length > 0 && !LIVE ? "Programme fictif, présenté pour la démonstration." : undefined} action={<Go to="/evenements" look="line" small>Tout le calendrier</Go>}>{next.length ? <div className="border-t border-ink/15">{next.map((e) => <EventRow key={e.id} e={e} />)}</div> : <Empty title="Le programme de lancement sera annoncé ici"><Go to="/fondateurs" look="quiet">Être prévenu</Go></Empty>}</Section>

    <section className="on-dark bg-deep text-paper"><div className="mx-auto grid max-w-[1400px] items-center lg:grid-cols-[1.15fr_1fr]"><Photo name="terrasse" alt="Une terrasse de restaurant dressée face à l’eau" className="aspect-[4/3] h-full w-full lg:aspect-auto lg:min-h-[480px]" /><div className="px-[max(5vw,18px)] py-14 lg:pl-16"><h2 className="h2">Des lieux où l’on a envie de rester</h2><p className="mt-4 max-w-[52ch] text-paper/85">Nous construisons un réseau de cafés, restaurants, hôtels et espaces de travail. Chaque fiche indique clairement où en est la discussion : prospecté ou confirmé. Aucun établissement n’est présenté comme partenaire sans accord écrit.</p><div className="mt-7 flex flex-wrap gap-3"><Go to="/lieux" look="aqua">Voir la carte</Go><Go to="/partenaires" look="line">Proposer mon établissement</Go></div></div></div></section>

    <Section title="Marseille d’abord, toute la région ensuite" tone="deep" intro="Chaque ville aura sa communauté, son calendrier, ses lieux et son responsable local. Choisissez une ville pour ouvrir sa page."><div className="mx-auto max-w-[760px]"><PacaMap cities={s.cities} onSelect={(id) => go(`/villes/${id}`)} /></div></Section>

    <Section title="Une seule formule, tout le club" tone="white"><div className="grid items-center gap-8 lg:grid-cols-[1.2fr_1fr] lg:gap-14"><Offer /><div><p className="text-lg">{FOUNDING_GOAL} places de membres fondateurs ouvrent la première communauté, à Marseille.</p><p className="mt-3 text-ink/75">Ils participeront au choix des formats, des lieux et des thèmes des premiers mois. Le club démarre : il n’y a encore ni témoignage ni chiffre à afficher, et nous ne publierons que les vrais.</p><Go to="/fondateurs" look="quiet" className="mt-3">Rejoindre les 50 premiers</Go></div></div></Section>
    <Section title="Questions fréquentes"><Faq items={[...FAQ_BASE, ...FAQ_PRICE.slice(0, 2)]} /></Section>
  </>;
}

export function Club() {
  return <><PageHead title="Un club ouvert à tous les projets sérieux" intro="SUDORA rassemble les entrepreneurs du Sud autour d’une idée simple : une bonne rencontre fait gagner des mois." photo="marseille-auffes"><Go to="/inscription" look="aqua">Rejoindre SUDORA</Go></PageHead>
    <Section tone="white"><div className="grid gap-12 md:grid-cols-2 md:gap-16"><div><h2 className="h2">Notre vision</h2><p className="mt-4 text-lg">Faire du Sud un endroit où l’on n’entreprend plus seul. À terme, une communauté dans chaque grande ville de la région, reliée par une même plateforme et les mêmes exigences d’accueil.</p></div><div><h2 className="h2">Notre mission</h2><p className="mt-4 text-lg">Organiser des rencontres physiques utiles, dans de beaux lieux, et donner à chaque membre les moyens de trouver la bonne personne : un client, un associé, un fournisseur, un avis.</p></div></div></Section>
    <Section title="Comment ça marche" tone="mist"><ol className="grid gap-x-12 gap-y-8 md:grid-cols-2">{[["Vous présentez votre projet", "Quelques minutes suffisent pour décrire votre activité, vos objectifs et ce que vous cherchez."], ["Vous réservez une rencontre", "Le calendrier affiche les places restantes. Si c’est complet, la liste d’attente se remplit automatiquement dans l’ordre."], ["Vous rencontrez les bonnes personnes", "L’équipe présente les nouveaux venus et prépare les tables selon les besoins exprimés."], ["Vous gardez le lien", "Demandes de connexion et messagerie permettent de poursuivre l’échange, à votre rythme."]].map(([t, d], i) => <li key={t} className="flex gap-5"><svg viewBox="0 0 40 40" className="mt-1 size-10 shrink-0" aria-hidden="true">{i % 2 ? <path d="M0 12a20 20 0 0 0 40 0Z" fill="#062F2B" /> : <path d="M0 28a20 20 0 0 1 40 0Z" fill="#087E70" />}</svg><div><h3 className="h3">{t}</h3><p className="mt-1.5 text-ink/80">{d}</p></div></li>)}</ol></Section>
    <Section title="Nos valeurs" tone="deep"><dl className="grid gap-x-14 md:grid-cols-2">{VALUES.map(([t, d]) => <div key={t} className="border-t border-paper/25 py-5"><dt className="font-display text-xl font-bold text-aqua">{t}</dt><dd className="mt-1.5 text-paper/85">{d}</dd></div>)}</dl></Section>
    <Section title="Une communauté, plusieurs parcours" intro="Un étudiant peut aider un dirigeant, un artisan peut conseiller un investisseur. Le stade du projet n’est jamais un critère d’entrée."><ul className="flex flex-wrap gap-3">{Object.values(PROJECTS).map((p) => <li key={p} className="rounded-full bg-white px-5 py-3 font-medium shadow-sm">{p}</li>)}</ul>
      <div className="mt-10 grid items-center gap-8 md:grid-cols-2"><Photo name="discussion" alt="Deux personnes discutent dans un espace de travail" className="aspect-[3/2] w-full rounded-xl" /><div><h3 className="h3">Un projet de KREMPF GROUP</h3><p className="mt-3 text-ink/80">SUDORA est fondé à Marseille par Baptiste Krempff, au sein de KREMPF GROUP. Le club ouvre par Marseille, avant Aix-en-Provence, Toulon, Nice, Cannes et Avignon.</p></div></div></Section></>;
}

export function Pricing() {
  const s = useClub(); const charge = firstCharge(s.today, s.plan.trialMonths), p = euro(s.plan.priceCents);
  const inc = ["Accès à la communauté et à sa messagerie", "Calendrier complet des rencontres", "Réservation des événements, selon les places disponibles", "Annuaire des membres", "Mises en relation professionnelles", "Offres négociées avec les lieux partenaires", "Sessions de coworking prévues au programme", "Invitations aux masterclass"];
  return <><PageHead title="Un mois pour essayer, puis un prix unique" intro={`0 € le premier mois, puis ${p} par mois. Sans engagement, résiliable à tout moment.`} />
    <Section tone="white"><div className="grid gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-16"><Offer /><div><h2 className="h3">Compris dans l’adhésion</h2><ul className="mt-4 divide-y divide-ink/15 border-y border-ink/15">{inc.map((x) => <li key={x} className="py-3">{x}</li>)}</ul><Note className="mt-4">En supplément, toujours signalé avant réservation : repas, matériel d’atelier et prestations sur mesure.</Note></div></div></Section>
    <Section title="Votre facturation, date par date" intro="Exemple pour une inscription aujourd’hui."><Timeline today={s.today} charge={charge} price={p} /><div className="mt-10 grid gap-8 md:grid-cols-3">{[["Conditions", "Une adhésion par personne. Le mois offert est réservé à la première inscription."], ["Facturation", "Prélèvement mensuel à date anniversaire, par Stripe. Factures téléchargeables depuis votre espace."], ["Résiliation", "En ligne, à tout moment, sans justification. L’accès reste ouvert jusqu’à la fin de la période."]].map(([t, d]) => <div key={t}><h3 className="h3">{t}</h3><p className="mt-2 text-ink/80">{d}</p></div>)}</div><Note className="mt-8">Prix TTC provisoire, à confirmer avec le régime de TVA de la société. Les conditions générales de vente sont un projet non validé juridiquement.</Note></Section>
    <Section title="Questions sur l’abonnement" tone="white"><Faq items={FAQ_PRICE} /></Section></>;
}
export function Timeline({ today, charge, price }: { today: string; charge: string; price: string }) {
  const steps: [string, string, string][] = [["Aujourd’hui", "0 €", `${fullDate(today)}. Votre accès s’ouvre.`], ["Pendant un mois", "0 €", "Vous participez librement. Résiliation possible sans frais."], [fullDate(charge), price, "Première facture, puis chaque mois à la même date."]];
  return <ol className="grid gap-0 sm:grid-cols-3">{steps.map(([t, a, d], i) => <li key={t} className="relative border-l-4 border-petrol pb-7 pl-6 sm:border-l-0 sm:border-t-4 sm:pb-0 sm:pl-0 sm:pr-6 sm:pt-6"><span aria-hidden="true" className={`absolute -left-[12px] top-0 size-5 rounded-full border-4 border-petrol sm:-top-[12px] sm:left-0 ${i === 2 ? "bg-deep" : "bg-aqua"}`} /><span className="font-medium">{t}</span><span className="mt-1 block font-display text-3xl font-extrabold">{a}</span><span className="mt-1 block text-ink/75">{d}</span></li>)}</ol>;
}
