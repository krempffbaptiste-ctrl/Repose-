import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { ActivateForm } from "../forms";
export const metadata: Metadata = { title: "Activer mon accès", referrer: "no-referrer" };
export default async function Page({ searchParams }: { searchParams: Promise<{ jeton?: string }> }) {
  const { jeton = "" } = await searchParams;
  return <div className="auth"><aside><Link href="/"><Logo /></Link></aside><main><h1>Activer mon accès</h1>{jeton ? <ActivateForm token={jeton} /> : <p className="notice bad">Ce lien est incomplet. Ouvrez-le depuis le message que vous avez reçu.</p>}</main></div>;
}
