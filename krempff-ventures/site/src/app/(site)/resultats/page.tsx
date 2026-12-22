import type { Metadata } from "next";
import Link from "next/link";
import { day, num } from "@/lib/labels";
import { getPublishedResults } from "@/server/public";
export const metadata: Metadata = { title: "Nos résultats documentés", description: "Uniquement des résultats mesurés, vérifiés et publiés avec l'accord du client." };
export default async function Page() {
  const results = await getPublishedResults();
  return (
    <>
      <section className="page-head"><div className="wrap"><h1>Nos résultats documentés</h1><p className="lead">Cette page n&apos;affiche que des résultats mesurés, vérifiés sur pièces et publiés avec l&apos;accord écrit de l&apos;entrepreneur.</p></div></section>
      <section className="wrap band">
        {results === null ? <p className="notice">Les résultats sont momentanément indisponibles.</p>
          : results.length === 0 ? <div className="empty"><h2>Aucun résultat publié pour l&apos;instant</h2><p>KREMPFF VENTURES démarre avec ses trois premiers entrepreneurs pilotes. Leurs résultats paraîtront ici s&apos;ils sont vérifiés et s&apos;ils acceptent de les partager, y compris quand ils sont modestes.</p><Link className="btn" href="/candidater">Devenir entrepreneur pilote</Link></div>
          : <div className="results">{results.map((r) => <article key={r.id}><h2>{r.project_name}</h2><p className="fine">{r.sector}, {r.period}</p><p className="res-ind">{r.indicator}</p><p className="res-val"><span>{num(r.baseline)}</span> → <b>{num(r.value)}</b> {r.unit}</p><p className="fine">Vérifié le {day(r.verified_at)}</p></article>)}</div>}
      </section>
      <section className="tint"><div className="wrap band split"><h2>Comment un résultat arrive ici</h2><ol className="numbered">
        <li><b>Un point de départ daté.</b> La valeur de référence est relevée avant la mission.</li>
        <li><b>Une mesure sur la même base.</b> Même indicateur, même durée, même méthode de calcul.</li>
        <li><b>Une pièce justificative.</b> Relevé comptable, export d&apos;outil ou attestation, conservé au dossier.</li>
        <li><b>L&apos;accord de l&apos;entrepreneur.</b> Il le donne depuis son espace et peut le retirer à tout moment : le résultat disparaît alors du site.</li></ol></div></section>
      <section className="wrap band split"><h2>Ce que ces chiffres ne disent pas</h2><div className="prose"><p>Un résultat passé ne présage pas des suivants. Une progression a toujours plusieurs causes : le travail de l&apos;entrepreneur, le marché, le moment. Nous indiquons ce qui a changé, sans nous en attribuer tout le mérite.</p></div></section>
    </>
  );
}
