import type { Metadata } from "next";
import Link from "next/link";
import { company, TBC } from "@/content/company";
export const metadata: Metadata = { title: "Politique de confidentialité" };
export default function Page() {
  return (
    <>
      <section className="page-head"><div className="wrap"><h1>Politique de confidentialité</h1></div></section>
      <div className="wrap band prose reading">
        <p className="notice">Projet de politique, à faire valider par un professionnel avant la mise en ligne publique.</p>
        <h2>Qui est responsable</h2><p>{company.brand}. Adresse : {company.address ?? <i>{TBC.toLowerCase()}</i>}. Contact : {company.email ?? <Link href="/contact">formulaire de contact</Link>}.</p>
        <h2>Quelles données, pour quoi faire</h2><ul><li><b>Candidature</b> : identité, coordonnées, présentation du projet. Sert à étudier votre demande, à votre initiative, avant un éventuel contrat.</li><li><b>Contact</b> : nom, e-mail, message. Sert à vous répondre, sur la base de notre intérêt légitime.</li><li><b>Espace entrepreneur</b> : compte, rendez-vous, missions, résultats. Sert à exécuter le contrat.</li><li><b>Publication d&apos;un résultat</b> : uniquement avec votre accord, que vous pouvez retirer depuis votre espace.</li><li><b>Sécurité</b> : adresse IP utilisée pour limiter les abus, supprimée à la purge suivante.</li></ul>
        <h2>Combien de temps</h2><ul><li>Candidature sans suite et message : trois ans au plus après le dernier contact.</li><li>Dossier d&apos;accompagnement : durée du contrat, puis archivage pendant les délais légaux de prescription.</li><li>Factures : dix ans.</li></ul>
        <h2>Qui y accède</h2><p>L&apos;équipe de KREMPFF VENTURES et ses prestataires techniques, dont l&apos;hébergeur ({company.host ?? <i>{TBC.toLowerCase()}</i>}). Vos données ne sont ni vendues ni louées.</p>
        <h2>Vos droits</h2><p>Vous pouvez demander l&apos;accès, la rectification, l&apos;effacement, la limitation ou la portabilité de vos données, et vous opposer à leur traitement. Écrivez-nous en indiquant la référence de votre dossier. En cas de désaccord, vous pouvez saisir la CNIL sur cnil.fr.</p>
        <h2>Cookies</h2><p>Le site ne dépose aucun cookie publicitaire ni de mesure d&apos;audience. Un seul cookie, strictement nécessaire, maintient votre connexion à l&apos;espace entrepreneurs.</p>
      </div>
    </>
  );
}
