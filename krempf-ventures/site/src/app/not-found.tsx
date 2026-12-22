import Link from "next/link";
export default function NotFound() { return <main className="wrap band"><h1>Page introuvable</h1><p>Cette adresse ne correspond à aucune page du site.</p><p><Link className="btn" href="/">Revenir à l&apos;accueil</Link></p></main>; }
