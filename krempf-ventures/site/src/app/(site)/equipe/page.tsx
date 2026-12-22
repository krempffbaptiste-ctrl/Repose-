import type { Metadata } from "next";
import Link from "next/link";
import { company } from "@/content/company";
export const metadata: Metadata = { title: "Notre équipe" };
const ROLES = [
  ["Conseil en développement commercial", "Anime les étapes Build et Grow. Expérience concrète de la vente exigée."],
  ["Marketing et création", "Produit les socles de marque et les campagnes des entrepreneurs accompagnés."],
  ["Automatisation et outils", "Conçoit les automatisations et vérifie leur gain réel."],
];
const EXPERTS = [["Avocat en droit des affaires", "statuts, contrats, propriété intellectuelle"], ["Expert-comptable", "prévisionnels, fiscalité, attestations de marge"], ["Assureur professionnel", "responsabilité civile professionnelle"]];
export default function Page() {
  return (
    <>
      <section className="page-head"><div className="wrap"><h1>Notre équipe</h1><p className="lead">Nous démarrons avec une équipe réduite. Cette page présente les personnes en poste et les rôles à pourvoir, sans gonfler l&apos;effectif.</p></div></section>
      <section className="wrap band split"><h2>En poste</h2><article className="person"><h3>{company.founder}</h3><p>Fondateur. Dirige l&apos;agence, mène les diagnostics et suit chaque entrepreneur pilote.</p></article></section>
      <section className="wrap band split"><h2>Rôles à pourvoir</h2><div><dl className="defs">{ROLES.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl><p>Les premières collaborations se feront en mission indépendante. <Link className="link" href="/contact">Proposer votre profil</Link></p></div></section>
      <section className="wrap band split"><h2>Professionnels à associer</h2><div><p className="measure">Certaines interventions relèvent de professions réglementées. Aucun partenariat n&apos;est signé à ce jour. Nous recherchons :</p><dl className="defs">{EXPERTS.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl></div></section>
    </>
  );
}
