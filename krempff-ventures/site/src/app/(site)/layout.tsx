import Link from "next/link";
import { Logo } from "@/components/logo";
import { Nav } from "@/components/nav";
import { company, TBC } from "@/content/company";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a className="skip" href="#contenu">Aller au contenu</a>
      <header className="head"><div className="wrap head-in"><Link href="/"><Logo /></Link><Nav /></div></header>
      <main id="contenu">{children}</main>
      <footer className="foot"><div className="wrap">
        <div className="foot-top">
          <div><Logo /><p className="slogan">{company.slogan}</p></div>
          <nav aria-label="Pied de page">
            <Link href="/programmes">Programmes</Link><Link href="/methode">Méthode</Link><Link href="/candidater">Candidater</Link>
            <Link href="/ressources">Ressources</Link><Link href="/contact">Contact</Link>
            <Link href="/mentions-legales">Mentions légales</Link><Link href="/confidentialite">Confidentialité</Link>
          </nav>
        </div>
        <p className="fine">KREMPFF VENTURES ne garantit aucun résultat financier. {company.siren ? `${company.brand}, ${company.legalForm}, SIREN ${company.siren}.` : `Société en cours de constitution. Informations légales : ${TBC.toLowerCase()}.`}</p>
      </div></footer>
    </>
  );
}
