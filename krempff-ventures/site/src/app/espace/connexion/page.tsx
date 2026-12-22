import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/logo";
import { currentUser } from "@/server/auth";
import { SignInForm } from "../forms";
export const metadata: Metadata = { title: "Connexion" };
export default async function Page() {
  const u = await currentUser();
  if (u) redirect(u.role === "admin" ? "/admin" : "/espace");
  return <div className="auth"><aside><Link href="/"><Logo /></Link><p>Votre dossier, vos rendez-vous, vos missions et vos résultats au même endroit.</p></aside><main><h1>Espace entrepreneurs</h1><SignInForm /><p className="fine">L&apos;accès est ouvert par notre équipe après l&apos;étude de votre candidature. Mot de passe oublié : demandez un nouveau lien via la page <Link href="/contact">contact</Link>. Pas encore de dossier : <Link href="/candidater">candidatez</Link>.</p></main></div>;
}
