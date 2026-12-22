import type { Metadata } from "next";
import Link from "next/link";
import { company } from "@/content/company";
import { ContactForm } from "./form";
export const metadata: Metadata = { title: "Contact" };
export default function Page() {
  return (
    <>
      <section className="page-head"><div className="wrap"><h1>Contact</h1><p className="lead">Partenariat, presse, question sur un programme. Pour présenter un projet, utilisez plutôt le <Link href="/candidater">formulaire de candidature</Link>.</p></div></section>
      <section className="wrap band split"><div><h2>Écrire à l&apos;agence</h2>{company.email && <p><a href={`mailto:${company.email}`}>{company.email}</a></p>}{company.phone && <p>{company.phone}</p>}{company.address && <p>{company.address}</p>}</div><ContactForm /></section>
    </>
  );
}
