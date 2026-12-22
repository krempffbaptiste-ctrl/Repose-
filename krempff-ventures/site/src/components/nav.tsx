"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const LINKS = [["/mission", "Mission"], ["/programmes", "Programmes"], ["/methode", "Méthode"], ["/resultats", "Résultats"], ["/equipe", "Équipe"], ["/ressources", "Ressources"], ["/contact", "Contact"]] as const;

export function Nav() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="nav-toggle" aria-expanded={open} aria-controls="nav" onClick={() => setOpen(!open)}>{open ? "Fermer" : "Menu"}</button>
      <nav id="nav" className={open ? "nav open" : "nav"} aria-label="Navigation principale" onClick={(e) => { if ((e.target as HTMLElement).closest("a")) setOpen(false); }}>
        {LINKS.map(([href, label]) => <Link key={href} href={href} aria-current={path.startsWith(href) ? "page" : undefined}>{label}</Link>)}
        <Link href="/espace" className="nav-space">Espace entrepreneurs</Link>
        <Link href="/candidater" className="btn btn-light">Candidater</Link>
      </nav>
    </>
  );
}
