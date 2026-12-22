import type { Metadata } from "next";
import { PROGRAM_INTEREST } from "@/lib/labels";
import { SERVICE_NAMES } from "@/lib/validation";
import { ApplicationForm } from "./form";
export const metadata: Metadata = { title: "Candidater", description: "Présentez votre projet et demandez un diagnostic gratuit." };
export default async function Page({ searchParams }: { searchParams: Promise<{ programme?: string }> }) {
  const { programme } = await searchParams;
  return (
    <>
      <section className="page-head"><div className="wrap"><h1>Candidater</h1><p className="lead">Présentez votre projet comme vous l&apos;expliqueriez à quelqu&apos;un qui ne connaît pas votre métier. Comptez une dizaine de minutes.</p></div></section>
      <section className="wrap band"><ApplicationForm services={SERVICE_NAMES} program={programme && programme in PROGRAM_INTEREST ? programme : undefined} /></section>
    </>
  );
}
