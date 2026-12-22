"use client";
import { euro, dayNum, monthShort, hour, weekday, fullDate } from "../format";
import { CATEGORIES, DIVISIONS, VALUES, PROJECTS, VENUE_TYPES } from "../labels";
import { firstCharge, member, seatsLeft, validated } from "../domain";
import { useState } from "react";
import { A, useNav } from "../nav";
import { useClub } from "../store";
import { FOUNDING_GOAL, LIVE, PHOTOS } from "../config";
import { Avatar, DemoTag, Empty, Faq, Go, Note, Photo, Seats, Section, PageHead, Tag } from "../ui";
import { PacaMap } from "../map";
import type { ClubEvent } from "../types";

export function EventRow({ e }: { e: ClubEvent }) {
  const s = useClub(); const { go, href } = useNav(); const to = `/evenements/${e.id}`;
  return <a href={href(to)} onClick={(x) => { x.preventDefault(); go(to); }} className="group grid grid-cols-[4.2rem_1fr] items-center gap-4 border-b border-ink/15 py-5 sm:grid-cols-[4.2rem_9rem_1fr_auto] sm:gap-6">
    <span className="text-center font-display leading-none"><span className="block text-sm font-medium text-ink/70">{weekday(e.date)}</span><span className="my-1 block text-[2.1rem] font-medium tabular-nums">{dayNum(e.date)}</span><span className="block text-sm font-medium text-ink/70">{monthShort(e.date)}</span></span>
    <Photo name={e.photo} className="hidden aspect-[3/2] w-full rounded-lg sm:block" />
    <span><span className="font-display text-lg font-semibold leading-snug group-hover:text-azur">{e.title}</span><span className="mt-1 block text-ink/75">{CATEGORIES[e.category]}, {s.cities.find((c) => c.id === e.cityId)?.name}, {hour(e.start)}{e.priceCents > 0 && `, ${euro(e.priceCents)} en supplément`}</span></span>
    <span className="col-start-2 flex flex-wrap gap-2 sm:col-start-auto sm:justify-end">{e.status === "annule" ? <Tag tone="bad">Annulé</Tag> : <Seats left={seatsLeft(e)} seats={e.seats} />}{e.demo && <DemoTag />}</span></a>;
}

export function Offer({ tone = "light" }: { tone?: "light" | "dark" }) {
  const s = useClub(); const charge = firstCharge(s.today, s.plan.trialDays); const dark = tone === "dark";
  return <div className={dark ? "on-dark rounded-2xl bg-[#18264B] p-6 text-paper sm:p-9" : "rounded-2xl bg-night p-6 text-paper on-dark sm:p-9"}>
    <h3 className="h3">{s.plan.name}</h3>
    <div className="mt-5 grid gap-6 sm:grid-cols-2"><div><p className="font-display text-[3.4rem] font-medium leading-none text-ivory">0 €</p><p className="mt-2">le premier mois, soit {s.plan.trialDays} jours</p></div><div><p className="font-display text-[3.4rem] font-medium leading-none">{euro(s.plan.priceCents)}</p><p className="mt-2">par mois ensuite</p></div></div>
    <p className="mt-6 border-t border-paper/25 pt-5 text-paper/85">En vous inscrivant aujourd’hui, votre première facture tombe le <strong className="text-paper">{fullDate(charge)}</strong>. Résiliez avant cette date et vous ne payez rien. Sans engagement ensuite.</p>
    <div className="mt-6"><Go to="/inscription" look="ivory">Commencer mes 30 jours gratuits</Go></div></div>;
}

const FAQ_BASE: [string, string][] = [
  ["À qui s’adresse SUDORA ?", "Aux entrepreneurs, dirigeants, freelances, investisseurs, créateurs d’entreprise et étudiants porteurs de projet. Il n’y a ni chiffre d’affaires minimum ni ancienneté requise : nous demandons un projet sérieux et l’envie d’échanger."],
  ["SUDORA est-il un espace de coworking ?", "Non. SUDORA est une communauté : des rencontres physiques, des lieux partenaires et des mises en relation. Des sessions de coworking figurent au programme, mais l’adhésion ne donne pas un bureau permanent."],
  ["Pourquoi ma candidature est-elle validée par l’équipe ?", "Pour protéger l’annuaire. Nous vérifions que le projet est réel, jamais votre revenu ni votre ancienneté. En attendant, vous pouvez réserver une rencontre et suivre un projet."],
  ["Puis-je venir si je ne connais personne ?", "C’est le cas le plus courant. À chaque rencontre, l’équipe présente les nouveaux membres et facilite les premiers échanges."],
];
export const FAQ_PRICE: [string, string][] = [
  ["Quand serai-je facturé ?", "La date exacte est affichée avant toute validation, puis dans votre espace membre. Aucun montant n’est prélevé pendant le premier mois."],
  ["Comment résilier ?", "Depuis « Mon abonnement », en deux clics, sans appel ni courrier. Votre accès reste ouvert jusqu’à la fin de la période en cours."],
  ["Y a-t-il des frais en plus ?", "L’adhésion couvre le programme courant. Certaines prestations, comme un repas ou un atelier avec matériel, peuvent être payantes : leur prix est alors affiché sur la fiche, avant la réservation."],
  ["Que se passe-t-il si un paiement échoue ?", "Vous êtes prévenu et pouvez mettre à jour votre carte. Votre accès reste ouvert pendant les nouvelles tentatives."],
  ["Mes données bancaires sont-elles conservées ?", "Non. Le paiement est confié à Stripe : SUDORA ne reçoit et n’enregistre aucun numéro de carte."],
];

/** Index des divisions : la photo suit la ligne survolée ou ciblée au clavier. */
function Divisions() {
  const [on, setOn] = useState(0);
  return <div className="grid gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-16"><ul className="border-t border-ink/15">{DIVISIONS.map((d, i) => <li key={d.name} className="border-b border-ink/15" onMouseEnter={() => setOn(i)} onFocus={() => setOn(i)}><A to={d.to} className="group grid grid-cols-[5.5rem_1fr] items-center gap-5 py-5 lg:block lg:py-6"><Photo name={d.photo} className="aspect-square w-full rounded-lg lg:hidden" /><span><span className="block font-display text-[clamp(1.7rem,3.4vw,2.6rem)] font-medium leading-none transition-colors group-hover:text-azur">{d.name}</span><span className="mt-2 block max-w-[46ch] text-ink/75">{d.line}</span></span></A></li>)}</ul>
    <div className="relative hidden overflow-hidden rounded-2xl bg-night lg:block" aria-hidden="true">{DIVISIONS.map((d, i) => <Photo key={d.name} name={d.photo} className={`absolute inset-0 size-full transition-opacity duration-500 ${i === on ? "opacity-100" : "opacity-0"}`} />)}</div></div>;
}

export function Home() {
  const s = useClub(); const { go } = useNav();
  const next = s.events.filter((e) => e.date >= s.today && e.status === "ouvert").sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5);
  const faces = s.members.filter((m) => m.showcase && m.role === "member" && m.visibility === "members" && validated(s, m.id)).slice(0, 6), words = s.testimonials.filter((x) => x.status === "publie"), hosts = s.venues.filter((v) => v.stage === "confirme");
  return <>
    <section className="on-dark relative isolate overflow-hidden bg-night text-paper"><img src={`${PHOTOS}marseille-soir.jpg`} alt="Marseille au coucher du soleil, une avenue file vers la ville" fetchPriority="high" className="absolute inset-x-0 top-0 -z-20 h-[62%] w-full object-cover object-[50%_60%] lg:left-auto lg:h-full lg:w-[62%]" /><div className="hero-veil absolute inset-0 -z-10" />
      <div className="mx-auto flex min-h-[min(46rem,calc(100dvh-108px))] max-w-[1400px] flex-col justify-end px-[max(5vw,18px)] pb-12 pt-60 lg:justify-center lg:pb-20 lg:pt-20"><div className="rise max-w-[43rem]"><h1 className="font-display text-[clamp(2.4rem,5.6vw,4.7rem)] font-medium [font-variation-settings:'opsz'_20] leading-[1.02] tracking-[-.02em]">Les bonnes rencontres changent la trajectoire d’un projet.</h1>
        <p className="mt-6 max-w-[46ch] text-lg leading-relaxed text-paper/90 sm:text-xl">SUDORA réunit les entrepreneurs, les créateurs et les talents qui veulent construire, développer et réussir ensemble.</p>
        <div className="mt-8 flex flex-wrap gap-3"><Go to="/inscription" look="ivory">Rejoindre SUDORA</Go><Go to="/evenements" look="line">Découvrir les événements</Go><Go to="/accompagnement" look="line">Se faire accompagner</Go></div>
        <p className="mt-6 text-paper/85">Premier mois gratuit, puis {euro(s.plan.priceCents)} par mois. Sans engagement.</p></div></div></section>

    <Section title="Un club, six divisions" tone="white" intro="Une seule adhésion ouvre l’ensemble : rencontrer, apprendre, construire, être entendu."><Divisions /></Section>

    <Section title="Les prochains événements" intro={next.length > 0 && !LIVE ? "Programme fictif, présenté pour la démonstration." : undefined} action={<Go to="/evenements" look="line" small>Tout le calendrier</Go>}>{next.length ? <div className="border-t border-ink/15">{next.map((e) => <EventRow key={e.id} e={e} />)}</div> : <Empty title="Le programme de lancement sera annoncé ici"><Go to="/fondateurs" look="quiet">Être prévenu</Go></Empty>}</Section>

    <section className="on-dark bg-night text-paper"><div className="mx-auto grid max-w-[1400px] items-stretch lg:grid-cols-[1fr_1.1fr]"><div className="px-[max(5vw,18px)] py-16 lg:py-28 lg:pr-16"><h2 className="h2">Une idée mérite mieux qu’un encouragement</h2><p className="mt-5 max-w-[52ch] text-lg text-paper/85">Un référent, une feuille de route, des étapes datées. L’accompagnement peut être compris, au forfait ou rémunéré au succès.</p><p className="mt-4 max-w-[52ch] text-paper/85">Dans ce dernier cas, un contrat distinct fixe le résultat attendu et la part due. Sans contrat signé, aucune commission n’existe.</p><div className="mt-8 flex flex-wrap gap-3"><Go to="/accompagnement" look="ivory">Se faire accompagner</Go><Go to="/business" look="line">Voir les opportunités</Go></div></div><Photo name="mentorat" alt="Deux personnes travaillent ensemble devant un ordinateur" className="min-h-72 h-full max-h-[640px] w-full" /></div></section>

    <Section title="Votre entreprise a un problème à régler ?" tone="mist" intro="SUDORA Business Services qualifie le besoin, sélectionne les prestataires, négocie le cadre et suit la mission. Ouvert à toutes les entreprises, sans adhésion au club."><div className="flex flex-wrap gap-3"><Go to="/services">Découvrir les services</Go><Go to="/services/demande" look="line">Décrire mon besoin</Go></div></Section>

    {(faces.length > 0 || !LIVE) && <Section title="Celles et ceux qui construisent" tone="white" intro={LIVE ? "Des membres qui ont choisi de se présenter ici." : "Profils fictifs. En service, seuls les membres qui l’acceptent apparaissent ici."} action={<Go to="/communaute" look="line" small>Découvrir Network</Go>}><ul className="grid gap-x-10 gap-y-10 md:grid-cols-3">{faces.map((m) => <li key={m.id} className="border-t border-ink/15 pt-6"><div className="flex items-center gap-4"><Avatar m={m} size={60} /><div><h3 className="font-display text-xl font-semibold">{m.firstName} {m.lastName}</h3><p className="text-ink/75">{m.company}</p></div></div><p className="mt-4">{m.bio}</p>{m.demo && <div className="mt-3"><DemoTag label="Profil fictif" /></div>}</li>)}</ul></Section>}

    <Section title="Ce qu’en disent les membres">{words.length ? <ul className="grid gap-12 md:grid-cols-2">{words.slice(0, 4).map((x) => { const m = member(s, x.memberId); return m && <li key={x.id}><blockquote className="font-display text-2xl font-medium leading-snug">{x.text}</blockquote><p className="mt-4 text-ink/75">{m.firstName} {m.lastName}, {m.company}</p>{m.demo && <div className="mt-2"><DemoTag label="Écrit dans la démonstration" /></div>}</li>; })}</ul> : <div className="grid gap-6 border-t border-ink/15 pt-8 md:grid-cols-[1.4fr_1fr] md:items-end"><p className="font-display text-[clamp(1.5rem,3vw,2.2rem)] font-medium leading-snug">Le club démarre. Les premiers témoignages viendront des premiers membres, et de personne d’autre.</p><p className="text-ink/75">Chaque membre peut écrire le sien depuis son espace. Il est relu, puis publié ici avec son accord.</p></div>}</Section>

    <Section title="Des lieux et des partenaires" tone="white" action={<Go to="/partenaires" look="line" small>Devenir partenaire</Go>}><div className="grid items-center gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-16"><Photo name="table-nuit" alt="Une table dressée face à la baie, de nuit" className="aspect-[4/3] w-full rounded-2xl" /><div><p className="text-lg">Restaurants, hôtels, lieux événementiels, sponsors et prestataires. Aucune entreprise n’est présentée comme partenaire sans accord écrit.</p>{hosts.length > 0 ? <ul className="mt-6 border-t border-ink/15">{hosts.map((v) => <li key={v.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/15 py-4"><span><A className="font-display text-xl font-semibold hover:text-azur" to={`/lieux/${v.id}`}>{v.name}</A><span className="block text-ink/75">{VENUE_TYPES[v.type]}</span></span>{v.demo && <DemoTag label="Exemple fictif" />}</li>)}</ul> : <p className="mt-5 text-ink/75">Les premiers partenaires seront annoncés après signature.</p>}<Go to="/lieux" look="quiet" className="mt-4">Voir la carte des lieux</Go></div></div></Section>

    <Section title="Marseille d’abord, toute la région ensuite" tone="deep" intro="Chaque ville aura sa communauté, son calendrier, ses lieux et son responsable local. Choisissez une ville pour ouvrir sa page."><div className="mx-auto max-w-[760px]"><PacaMap cities={s.cities} onSelect={(id) => go(`/villes/${id}`)} /></div></Section>

    <Section title="Une seule adhésion" tone="white"><div className="grid items-center gap-8 lg:grid-cols-[1.2fr_1fr] lg:gap-14"><Offer /><div><p className="text-lg">{FOUNDING_GOAL} places de membres fondateurs ouvrent la première communauté, à Marseille.</p><p className="mt-3 text-ink/75">Ils participeront au choix des formats, des lieux et des thèmes des premiers mois.</p><Go to="/fondateurs" look="quiet" className="mt-3">Rejoindre les 50 premiers</Go></div></div></Section>
    <Section title="Questions fréquentes"><Faq items={[...FAQ_BASE, ...FAQ_PRICE.slice(0, 2)]} /></Section>
  </>;
}

export function Club() {
  return <><PageHead title="Un club ouvert à tous les projets sérieux" intro="SUDORA rassemble les entrepreneurs du Sud autour d’une idée simple : une bonne rencontre fait gagner des mois." photo="marseille-auffes"><Go to="/inscription" look="ivory">Rejoindre SUDORA</Go></PageHead>
    <Section tone="white"><div className="grid gap-12 md:grid-cols-2 md:gap-16"><div><h2 className="h2">Notre vision</h2><p className="mt-4 text-lg">Faire du Sud un endroit où l’on n’entreprend plus seul. À terme, une communauté dans chaque grande ville de la région, reliée par une même plateforme et les mêmes exigences d’accueil.</p></div><div><h2 className="h2">Notre mission</h2><p className="mt-4 text-lg">Organiser des rencontres physiques utiles, dans de beaux lieux, et donner à chaque membre les moyens de trouver la bonne personne : un client, un associé, un fournisseur, un avis.</p></div></div></Section>
    <Section title="Comment ça marche" tone="mist"><ol className="grid gap-x-12 gap-y-8 md:grid-cols-2">{[["Vous présentez votre projet", "Quelques minutes suffisent pour décrire votre activité, vos objectifs et ce que vous cherchez."], ["Vous réservez une rencontre", "Le calendrier affiche les places restantes. Si c’est complet, la liste d’attente se remplit automatiquement dans l’ordre."], ["Vous rencontrez les bonnes personnes", "L’équipe présente les nouveaux venus et prépare les tables selon les besoins exprimés."], ["Vous gardez le lien", "Demandes de connexion et messagerie permettent de poursuivre l’échange, à votre rythme."]].map(([t, d], i) => <li key={t} className="flex gap-5"><svg viewBox="0 0 40 40" className="mt-1 size-10 shrink-0" aria-hidden="true">{i % 2 ? <path d="M0 12a20 20 0 0 0 40 0Z" fill="#0B1530" /> : <path d="M0 28a20 20 0 0 1 40 0Z" fill="#2B4A86" />}</svg><div><h3 className="h3">{t}</h3><p className="mt-1.5 text-ink/80">{d}</p></div></li>)}</ol></Section>
    <Section title="Nos valeurs" tone="deep"><dl className="grid gap-x-14 md:grid-cols-2">{VALUES.map(([t, d]) => <div key={t} className="border-t border-paper/25 py-5"><dt className="font-display text-xl font-semibold text-ivory">{t}</dt><dd className="mt-1.5 text-paper/85">{d}</dd></div>)}</dl></Section>
    <Section title="Une communauté, plusieurs parcours" intro="Un étudiant peut aider un dirigeant, un artisan peut conseiller un investisseur. Le stade du projet n’est jamais un critère d’entrée."><ul className="flex flex-wrap gap-3">{Object.values(PROJECTS).map((p) => <li key={p} className="rounded-full bg-white px-5 py-3 font-medium shadow-sm">{p}</li>)}</ul>
      <div className="mt-10 grid items-center gap-8 md:grid-cols-2"><Photo name="discussion" alt="Deux personnes discutent dans un espace de travail" className="aspect-[3/2] w-full rounded-xl" /><div><h3 className="h3">Un projet de KREMPF GROUP</h3><p className="mt-3 text-ink/80">SUDORA est fondé à Marseille par Baptiste Krempff, au sein de KREMPF GROUP. Le club ouvre par Marseille, avant Aix-en-Provence, Toulon, Nice, Cannes et Avignon.</p></div></div></Section></>;
}

export function Pricing() {
  const s = useClub(); const charge = firstCharge(s.today, s.plan.trialDays), p = euro(s.plan.priceCents);
  const inc = ["Accès à la communauté et à sa messagerie", "Calendrier complet des rencontres", "Réservation des événements, selon les places disponibles", "Annuaire des membres", "Mises en relation professionnelles", "Suivi de vos projets et opportunités entre membres", "Offres négociées avec les lieux partenaires", "Sessions de coworking prévues au programme", "Invitations aux masterclass"];
  return <><PageHead title="Un mois pour essayer, puis un prix unique" intro={`0 € le premier mois (${s.plan.trialDays} jours), puis ${p} par mois. Sans engagement, résiliable à tout moment.`} />
    <Section tone="white"><div className="grid gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-16"><Offer /><div><h2 className="h3">Compris dans l’adhésion</h2><ul className="mt-4 divide-y divide-ink/15 border-y border-ink/15">{inc.map((x) => <li key={x} className="py-3">{x}</li>)}</ul><Note className="mt-4">En supplément, toujours signalé avant de vous engager : dîners, matériel d’atelier, et accompagnements au forfait ou au succès, qui font l’objet d’un contrat distinct.</Note></div></div></Section>
    <Section title="Votre facturation, date par date" intro="Exemple pour une inscription aujourd’hui."><Timeline today={s.today} charge={charge} price={p} /><div className="mt-10 grid gap-8 md:grid-cols-3">{[["Conditions", "Une adhésion par personne. Le mois offert est réservé à la première inscription."], ["Facturation", "Prélèvement mensuel à date anniversaire, par Stripe. Factures téléchargeables depuis votre espace."], ["Résiliation", "En ligne, à tout moment, sans justification. L’accès reste ouvert jusqu’à la fin de la période."]].map(([t, d]) => <div key={t}><h3 className="h3">{t}</h3><p className="mt-2 text-ink/80">{d}</p></div>)}</div><Note className="mt-8">Prix TTC provisoire, à confirmer avec le régime de TVA de la société. Les conditions générales de vente sont un projet non validé juridiquement.</Note></Section>
    <Section title="Questions sur l’abonnement" tone="white"><Faq items={FAQ_PRICE} /></Section></>;
}
export function Timeline({ today, charge, price }: { today: string; charge: string; price: string }) {
  const steps: [string, string, string][] = [["Aujourd’hui", "0 €", `${fullDate(today)}. Votre accès s’ouvre.`], ["Pendant 30 jours", "0 €", "Vous participez librement. Résiliation possible sans frais."], [fullDate(charge), price, "Première facture, puis chaque mois à la même date."]];
  return <ol className="grid gap-0 sm:grid-cols-3">{steps.map(([t, a, d], i) => <li key={t} className="relative border-l-4 border-azur pb-7 pl-6 sm:border-l-0 sm:border-t-4 sm:pb-0 sm:pl-0 sm:pr-6 sm:pt-6"><span aria-hidden="true" className={`absolute -left-[12px] top-0 size-5 rounded-full border-4 border-azur sm:-top-[12px] sm:left-0 ${i === 2 ? "bg-night" : "bg-ivory"}`} /><span className="font-medium">{t}</span><span className="mt-1 block font-display text-3xl font-medium">{a}</span><span className="mt-1 block text-ink/75">{d}</span></li>)}</ol>;
}
