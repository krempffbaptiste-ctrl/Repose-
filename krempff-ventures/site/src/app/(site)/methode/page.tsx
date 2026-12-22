import type { Metadata } from "next";
import { method } from "@/content/method";
export const metadata: Metadata = { title: "Notre méthode", description: "Discover, Build, Grow, Scale : livrables, indicateurs, outils et calendrier de chaque étape." };
export default function Page() {
  return (
    <>
      <section className="page-head"><div className="wrap"><h1>Notre méthode</h1><p className="lead">Quatre étapes. Chacune a ses livrables, ses indicateurs et une condition de passage. On n&apos;avance pas parce que le temps a passé, on avance parce que quelque chose est prouvé.</p>
        <nav className="jump" aria-label="Étapes">{method.map((m) => <a key={m.id} href={`#${m.id}`}>{m.name}</a>)}</nav></div></section>
      {method.map((m, i) => (
        <section key={m.id} id={m.id} className={i % 2 ? "tint" : undefined}><div className="wrap band stage">
          <header><h2>{m.name}</h2><p className="stage-purpose">{m.purpose}</p><p className="stage-meta">{m.duration}, programme {m.program}</p><p>{m.intro}</p></header>
          <div className="stage-body">
            <h3>Livrables</h3><dl className="defs">{m.deliverables.map((d) => <div key={d.title}><dt>{d.title}</dt><dd>{d.detail}</dd></div>)}</dl>
            <h3>Indicateurs</h3><dl className="defs">{m.indicators.map((d) => <div key={d.name}><dt>{d.name}</dt><dd>{d.target}</dd></div>)}</dl>
            <h3>Calendrier</h3><dl className="defs">{m.calendar.map((d) => <div key={d.when}><dt>{d.when}</dt><dd>{d.what}</dd></div>)}</dl>
            <h3>Outils</h3><p>{m.tools.join(", ")}.</p>
            <p className="gate"><b>Condition de passage.</b> {m.gate}</p>
          </div>
        </div></section>))}
      <section className="wrap band"><p className="fine">Les cibles sont des repères de travail fixés par KREMPFF VENTURES. Elles seront révisées après la phase pilote et ne constituent pas un engagement de résultat.</p></section>
    </>
  );
}
