import { csvCell, STAGES, STATUS } from "@/lib/labels";
import { requireAdmin } from "@/server/auth";
import { listDossiers } from "@/server/dossiers";
import { audit } from "@/server/guard";
export async function GET() {
  const u = await requireAdmin();
  const rows = await listDossiers({});
  const head = ["Référence", "Projet", "Prénom", "Nom", "E-mail", "Secteur", "Étape", "Statut", "Pilote", "Accompagné depuis", "Reçu le"];
  const iso = (d: Date | null) => (d ? new Date(d).toISOString().slice(0, 10) : "");
  const csv = [head, ...rows.map((d) => [d.ref, d.project_name, d.first_name, d.last_name, d.email, d.sector, STAGES[d.stage], STATUS[d.status], d.is_pilot ? "oui" : "non", iso(d.accompanied_since), iso(d.created_at)])].map((r) => r.map(csvCell).join(";")).join("\r\n");
  await audit(u.id, "dossiers.export", String(rows.length));
  return new Response("\uFEFF" + csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="dossiers-krempff-ventures.csv"', "Cache-Control": "no-store" } });
}
