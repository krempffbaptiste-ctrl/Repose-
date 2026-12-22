import Link from "next/link";
import { Pill } from "@/components/shell";
import { APPT_MODE, APPT_STATUS, dateTime } from "@/lib/labels";
import { requireAdmin } from "@/server/auth";
import { db } from "@/server/db";
import type { Appointment } from "@/server/dossiers";
export default async function Page() {
  await requireAdmin();
  const rows = await db()<(Appointment & { project_name: string })[]>`select a.*, d.project_name from appointments a join dossiers d on d.id = a.dossier_id order by (a.status = 'demande') desc, a.starts_at desc nulls first limit 300`;
  return <><h1>Rendez-vous</h1>{rows.length ? <div className="scroll" tabIndex={0} role="region" aria-label="Rendez-vous"><table className="data"><thead><tr><th>Date</th><th>Projet</th><th>Sujet</th><th>Format</th><th>Statut</th></tr></thead><tbody>{rows.map((a) => <tr key={a.id}><td>{a.starts_at ? dateTime(a.starts_at) : "À fixer"}</td><td><Link href={`/admin/dossiers/${a.dossier_id}`}>{a.project_name}</Link></td><td>{a.topic}</td><td>{APPT_MODE[a.mode]}</td><td><Pill tone={a.status === "confirme" ? "ok" : a.status === "demande" ? "new" : ""}>{APPT_STATUS[a.status]}</Pill></td></tr>)}</tbody></table></div> : <div className="empty"><h2>Aucun rendez-vous</h2><p>Planifiez-en un depuis la fiche d&apos;un dossier.</p></div>}</>;
}
