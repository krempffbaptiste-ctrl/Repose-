import Link from "next/link";
export default function NotFound() { return <main className="band"><div className="wrap max-w-xl py-16 text-center"><h1 className="h1">Page introuvable</h1><p className="mt-4 text-lg">Cette adresse ne correspond à aucune page.</p><Link className="btn btn-primary mt-7" href="/">Revenir à l’accueil</Link></div></main>; }
