import type { Metadata } from "next";
import Link from "next/link";
export const metadata: Metadata = { title: "Notre mission", description: "Rendre l'accompagnement entrepreneurial accessible, transparent et orienté vers les résultats." };
export default function Page() {
  return (
    <>
      <section className="page-head"><div className="wrap"><h1>Construire des entreprises réelles, utiles et durables</h1><p className="lead">Beaucoup de projets s&apos;arrêtent faute de méthode, de regard extérieur ou de premiers clients. Nous voulons que cet appui soit accessible à ceux qui n&apos;ont ni réseau ni budget de conseil.</p></div></section>
      <section className="wrap band split"><h2>Notre mission</h2><div className="prose"><p>Accompagner des entrepreneurs, des créateurs et des personnes qui ont du potentiel pour transformer leurs idées en entreprises viables.</p><p>Viable a un sens précis pour nous : des clients qui paient, une marge positive et une trésorerie qui permet de tenir.</p></div></section>
      <section className="wrap band split"><h2>Nos engagements</h2><dl className="defs">
        <div><dt>Accessible</dt><dd>Le diagnostic est gratuit et n&apos;engage à rien. L&apos;abonnement est facultatif et sans durée minimale.</dd></div>
        <div><dt>Transparent</dt><dd>Nos tarifs, notre formule de part variable et nos limites sont publics.</dd></div>
        <div><dt>Orienté vers les résultats</dt><dd>Chaque étape a des livrables et des indicateurs. Quand un indicateur n&apos;avance pas, on change d&apos;approche.</dd></div>
        <div><dt>Honnête</dt><dd>Nous disons quand un projet ne nous paraît pas viable, et pourquoi. Nous ne garantissons aucun résultat financier.</dd></div>
      </dl></section>
      <section className="wrap band split"><h2>Notre ambition</h2><div className="prose"><p>Devenir un studio entrepreneurial international, reconnu pour sa capacité à repérer des talents, à structurer des idées et à créer de la valeur. KREMPFF VENTURES a vocation à rejoindre KREMPFF GROUP lorsque ce groupe sera constitué.</p><p>Nous commençons petit : trois entrepreneurs pilotes, puis dix clients. La suite dépendra de ce que ces premiers accompagnements auront prouvé.</p><p><Link className="link" href="/resultats">Comment nous documentons nos résultats</Link></p></div></section>
    </>
  );
}
