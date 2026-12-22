import type { Metadata } from "next";
import Link from "next/link";
import { resources } from "@/content/resources";
export const metadata: Metadata = { title: "Ressources et formations", description: "Des fiches pratiques gratuites pour entrepreneurs." };
const WORKSHOPS = [["Mener ses entretiens clients", "2 heures, en groupe de 6"], ["Construire son prévisionnel", "3 heures, en groupe de 6"], ["Automatiser une première tâche", "2 heures, en groupe de 6"]];
export default function Page() {
  return (
    <>
      <section className="page-head"><div className="wrap"><h1>Ressources et formations</h1><p className="lead">Des fiches courtes, gratuites et sans inscription. Elles reprennent les outils que nous utilisons pendant les accompagnements.</p></div></section>
      <section className="wrap band split"><h2>Fiches pratiques</h2><ul className="articles">{resources.map((r) => <li key={r.slug}><Link href={`/ressources/${r.slug}`}><h3>{r.title}</h3><p>{r.summary}</p><small>{r.stage}, {r.minutes} min de lecture</small></Link></li>)}</ul></section>
      <section className="tint"><div className="wrap band split"><h2>Ateliers en préparation</h2><div><dl className="defs">{WORKSHOPS.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}. Bientôt disponible, les inscriptions ne sont pas ouvertes.</dd></div>)}</dl><p className="fine">Ces ateliers ne sont pas des formations professionnelles finançables. Une déclaration d&apos;activité et la certification Qualiopi seraient nécessaires pour cela.</p></div></div></section>
    </>
  );
}
