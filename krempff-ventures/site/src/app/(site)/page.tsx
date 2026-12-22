import Link from "next/link";
import { FeeSimulator } from "@/components/fee-simulator";
import { method } from "@/content/method";
import { serviceGroups } from "@/content/services";
import { euros } from "@/lib/labels";
import { getOffers } from "@/server/public";

export default async function Home() {
  const offers = await getOffers();
  const scale = offers?.find((o) => o.id === "scale");
  const from = (p: string) => { const l = offers?.filter((o) => o.program === p); return l?.length ? Math.min(...l.map((o) => o.price_cents)) : null; };
  const grow = from("GROW"), sc = from("SCALE");
  return (
    <>
      <section className="hero"><div className="wrap hero-in">
        <div>
          <h1><span>Build value.</span> <span>Create opportunities.</span></h1>
          <p className="lead">KREMPFF VENTURES accompagne les entrepreneurs et les créateurs qui veulent transformer une idée en entreprise viable. Le premier diagnostic est gratuit.</p>
          <div className="actions"><Link className="btn btn-light" href="/candidater">Demander un diagnostic</Link><Link className="link" href="/methode">Voir la méthode</Link></div>
        </div>
        {scale && <div className="hero-sim"><h2>La valeur d&apos;abord, notre part ensuite</h2><FeeSimulator compact rateBp={scale.variable_rate_bp} monthlyCents={scale.price_cents} /></div>}
      </div></section>

      <section className="wrap band">
        <p className="statement" lang="en">We create value before we capture value.</p>
        <p className="measure">C&apos;est notre règle de fonctionnement. Vous recevez un travail utile avant de payer quoi que ce soit. L&apos;abonnement reste facultatif. La part variable ne s&apos;applique que sur un gain constaté, pièces à l&apos;appui.</p>
      </section>

      <section className="wrap band">
        <h2>Trois programmes, une progression</h2>
        <div className="programs">
          <article><h3>START</h3><p className="price">Gratuit</p><p>Un entretien de 45 minutes, puis une synthèse écrite avec trois priorités.</p></article>
          <article><h3>GROW</h3><p className="price">{grow === null ? "Tarif sur demande" : <>Dès {euros(grow)} <small>HT par mois</small></>}</p><p>Un accompagnement régulier, sans durée minimale. Vous arrêtez avec un mois de préavis.</p></article>
          <article><h3>SCALE</h3><p className="price">{sc === null ? "Tarif sur demande" : <>Dès {euros(sc)} <small>HT par mois + part variable</small></>}</p><p>Un accompagnement stratégique dont une partie du prix dépend des résultats mesurés.</p></article>
        </div>
        <p><Link className="link" href="/programmes">Comparer les programmes</Link></p>
      </section>

      <section className="tint"><div className="wrap band">
        <h2>Quatre étapes, avec une décision à chaque passage</h2>
        <ol className="steps">{method.map((m) => <li key={m.id}><Link href={`/methode#${m.id}`}><b>{m.name}</b><span>{m.purpose}</span><small>{m.duration}</small></Link></li>)}</ol>
      </div></section>

      <section className="wrap band split">
        <h2>Ce que nous faisons avec vous</h2>
        <div className="service-names">{serviceGroups.map((g) => <div key={g.title}><h3>{g.title}</h3><ul>{g.services.map((s) => <li key={s.name}>{s.name}</li>)}</ul></div>)}</div>
      </section>

      <section className="wrap band split">
        <h2>Ce que nous ne ferons pas</h2>
        <ul className="plain">
          <li>Promettre un chiffre d&apos;affaires ou un revenu.</li>
          <li>Publier un témoignage ou un résultat que son auteur n&apos;a pas validé.</li>
          <li>Vous garder abonné si nous ne vous sommes plus utiles.</li>
          <li>Donner un conseil juridique ou fiscal à la place d&apos;un professionnel habilité.</li>
        </ul>
      </section>

      <section className="cta"><div className="wrap"><h2>Parlez-nous de votre projet</h2><p>Le formulaire prend une dizaine de minutes. Une personne le lit et vous répond, y compris si la réponse est non.</p><Link className="btn btn-light" href="/candidater">Candidater</Link></div></section>
    </>
  );
}
