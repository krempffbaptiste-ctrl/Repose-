import type { Metadata } from "next";
import { company, TBC } from "@/content/company";
export const metadata: Metadata = { title: "Mentions légales" };
export default function Page() {
  const rows: [string, string | null][] = [["Dénomination", company.brand], ["Directeur de la publication", company.founder], ["Forme juridique", company.legalForm], ["Capital social", company.capital], ["Siège social", company.address], ["SIREN et RCS", company.siren], ["TVA intracommunautaire", company.vat], ["E-mail", company.email], ["Téléphone", company.phone], ["Hébergeur", company.host], ["Assurance professionnelle", company.insurer], ["Médiateur de la consommation", company.mediator]];
  return (
    <>
      <section className="page-head"><div className="wrap"><h1>Mentions légales</h1></div></section>
      <section className="wrap band">{rows.some(([, v]) => !v) && <p className="notice">Page en préparation. Elle doit être complétée et relue par un professionnel avant toute mise en ligne publique.</p>}
        <table className="ledger wide"><caption className="sr">Éditeur du site</caption><tbody>{rows.map(([k, v]) => <tr key={k}><th scope="row">{k}</th><td>{v ?? <i>{TBC}</i>}</td></tr>)}</tbody></table>
        <div className="prose"><h2>Propriété intellectuelle</h2><p>Les textes, le logo et l&apos;identité visuelle de ce site sont protégés. Toute reproduction demande un accord écrit préalable.</p><h2>Limites du service</h2><p>Les informations publiées ne constituent ni un conseil juridique, ni un conseil fiscal, ni un conseil en investissement. KREMPFF VENTURES ne garantit aucun résultat financier.</p></div></section>
    </>
  );
}
