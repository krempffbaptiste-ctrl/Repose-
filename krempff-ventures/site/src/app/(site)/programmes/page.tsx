import type { Metadata } from "next";
import Link from "next/link";
import { FeeSimulator } from "@/components/fee-simulator";
import { serviceGroups } from "@/content/services";
import { euros, num } from "@/lib/labels";
import { getOffers } from "@/server/public";
export const metadata: Metadata = { title: "Nos programmes", description: "START gratuit, GROW en abonnement facultatif, SCALE avec part variable plafonnée. Tarifs et formule publics." };

const DETAILS: Record<string, string[]> = {
  start: ["Entretien de 45 minutes", "Synthèse écrite de deux pages", "Trois priorités classées", "Aucune obligation de poursuivre"],
  grow: ["Une séance de 60 minutes par mois", "Suivi des missions dans votre espace", "Réponse écrite sous 3 jours ouvrés", "Préavis d'arrêt : un mois"],
  "grow-plus": ["Deux séances de 60 minutes par mois", "Une demi-journée de production par mois", "Tableau de bord mensuel", "Préavis d'arrêt : un mois"],
  scale: ["Environ 12 heures de travail par mois", "Revue trimestrielle des résultats", "Part variable sur le gain constaté, avec plafond", "Convention relue par votre conseil"],
};
export default async function Page() {
  const offers = await getOffers();
  const scale = offers?.find((o) => o.id === "scale");
  return (
    <>
      <section className="page-head"><div className="wrap"><h1>Nos programmes</h1><p className="lead">Commencez par le diagnostic gratuit. Vous décidez ensuite, avec la synthèse en main, si vous voulez aller plus loin.</p></div></section>
      <section className="wrap band">
        {offers ? <><div className="offers">{offers.map((o) => (
          <article key={o.id}><h2>{o.name}</h2>
            <p className="price">{o.billing === "free" ? "Gratuit" : <>{euros(o.price_cents)} <small>HT par mois, soit {euros(o.price_cents * 1.2, 2)} TTC</small></>}</p>
            {o.variable_rate_bp > 0 && <p className="price-var">+ {num(o.variable_rate_bp / 100)} % du gain attribuable, plafonné</p>}
            <p>{o.summary}.</p><ul>{DETAILS[o.id]?.map((d) => <li key={d}>{d}</li>)}</ul>
            <Link className="btn" href={`/candidater?programme=${o.program}`}>{o.program === "START" ? "Demander un diagnostic" : `Candidater à ${o.program}`}</Link></article>))}</div>
          {offers.some((o) => o.is_hypothesis) && <p className="fine">Tarifs de lancement indicatifs, susceptibles d&apos;évoluer après la phase pilote. Prix TTC calculés avec une TVA de 20 %. Le prix applicable est celui de votre devis signé.</p>}</>
          : <p className="notice">Les tarifs sont momentanément indisponibles. <Link href="/contact">Écrivez-nous</Link> pour les recevoir.</p>}
      </section>
      <section className="tint" id="part-variable"><div className="wrap band split">
        <div><h2>La part variable, calculée devant vous</h2><div className="prose"><p>Elle ne s&apos;applique qu&apos;au programme SCALE, et seulement sur la marge brute gagnée en plus.</p><ul>
          <li><b>Référence</b> : la marge brute de vos 12 mois précédents, attestée par votre expert-comptable.</li>
          <li><b>Part attribuable</b> : le pourcentage du gain lié à la mission, fixé par écrit avant de commencer.</li>
          <li><b>Plafond</b> : un montant maximal annuel, inscrit au contrat.</li>
          <li><b>Contrôle</b> : calcul trimestriel sur pièces. Un trop-perçu donne lieu à un avoir.</li>
          <li><b>Pas de gain, pas de part variable.</b> La part fixe reste due.</li></ul></div></div>
        {scale && <FeeSimulator rateBp={scale.variable_rate_bp} monthlyCents={scale.price_cents} />}
      </div></section>
      <section className="wrap band"><h2>Les services mobilisés</h2>
        {serviceGroups.map((g) => <div className="svc-group" key={g.title}><h3>{g.title}</h3><div>{g.services.map((s) => (
          <article key={s.name}><h4>{s.name}</h4><p>{s.text}</p><p className="svc-meta"><span>Vous obtenez : {s.output.toLowerCase()}.</span> <span>Étapes : {s.stages}.</span></p>{s.limit && <p className="limit">{s.limit}</p>}</article>))}</div></div>)}
      </section>
    </>
  );
}
