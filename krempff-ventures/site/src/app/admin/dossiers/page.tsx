import Link from "next/link";
import { Pill } from "@/components/shell";
import { day, MATURITY, STAGES, STATUS } from "@/lib/labels";
import { requireAdmin } from "@/server/auth";
import { listDossiers } from "@/server/dossiers";
export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; statut?: string; etape?: string }> }) {
  await requireAdmin();
  const { q = "", statut = "", etape = "" } = await searchParams;
  const rows = await listDossiers({ q, status: statut, stage: etape });
  return (
    <>
      <div className="row"><h1>Dossiers</h1><a className="btn small ghost" href="/admin/export">Exporter en CSV</a></div>
      <form className="filters"><label>Recherche<input name="q" defaultValue={q} /></label><label>Statut<select name="statut" defaultValue={statut}><option value="">Tous</option>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label><label>Étape<select name="etape" defaultValue={etape}><option value="">Toutes</option>{Object.entries(STAGES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label><button className="btn small">Filtrer</button></form>
      {rows.length ? <div className="scroll" tabIndex={0} role="region" aria-label="Liste des dossiers"><table className="data"><thead><tr><th>Projet</th><th>Entrepreneur</th><th>Secteur</th><th>Stade</th><th>Étape</th><th>Statut</th><th>Reçu le</th></tr></thead><tbody>{rows.map((d) => <tr key={d.id}><td><Link href={`/admin/dossiers/${d.id}`}>{d.project_name}</Link><small>{d.ref}{d.is_pilot && ", pilote"}</small></td><td>{d.first_name} {d.last_name}</td><td>{d.sector}</td><td>{MATURITY[d.maturity as keyof typeof MATURITY]}</td><td>{STAGES[d.stage]}</td><td><Pill tone={d.status === "accompagne" ? "ok" : d.status === "nouveau" ? "new" : ""}>{STATUS[d.status]}</Pill></td><td>{day(d.created_at)}</td></tr>)}</tbody></table></div>
        : <div className="empty"><h2>Aucun dossier</h2><p>{q || statut || etape ? "Aucun dossier ne correspond à ces filtres." : "Les candidatures envoyées depuis le site apparaîtront ici."}</p></div>}
    </>
  );
}
