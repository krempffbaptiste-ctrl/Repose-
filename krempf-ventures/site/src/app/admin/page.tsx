import Link from "next/link";
import { dateTime, day, MILESTONES, STAGES, STATUS, type Stage, type Status } from "@/lib/labels";
import { requireAdmin } from "@/server/auth";
import { dashboard } from "@/server/dossiers";
export default async function Page() {
  await requireAdmin();
  const d = await dashboard();
  const next = MILESTONES.find((m) => d.accompanied < m.n) ?? MILESTONES[MILESTONES.length - 1]!;
  const n = (s: Status) => d.counts.find((c) => c.status === s)?.n ?? 0;
  return (
    <>
      <h1>Tableau de bord</h1>
      <section className="goal"><p><b>{d.accompanied}</b> entrepreneur{d.accompanied > 1 ? "s" : ""} accompagné{d.accompanied > 1 ? "s" : ""}, dont {d.pilots} pilote{d.pilots > 1 ? "s" : ""}. Prochain jalon : {next.n}.</p>
        <ol className="milestones">{MILESTONES.map((m) => <li key={m.n} className={d.accompanied >= m.n ? "done" : ""}><b>{m.n}</b> {m.label}<progress value={Math.min(d.accompanied, m.n)} max={m.n} aria-label={`Jalon ${m.n}`} /></li>)}</ol></section>
      <section><h2>Dossiers par statut</h2><ul className="counts">{(Object.keys(STATUS) as Status[]).map((s) => <li key={s}><Link href={`/admin/dossiers?statut=${s}`}><b>{n(s)}</b>{STATUS[s]}</Link></li>)}</ul>
        <h2>Accompagnements en cours par étape</h2><ul className="counts">{(Object.keys(STAGES) as Stage[]).map((s) => <li key={s}><Link href={`/admin/dossiers?statut=accompagne&etape=${s}`}><b>{d.stages.find((x) => x.stage === s)?.n ?? 0}</b>{STAGES[s]}</Link></li>)}</ul></section>
      <div className="cols three">
        <section><h2>À traiter</h2><ul className="list">{n("nouveau") > 0 && <li><Link href="/admin/dossiers?statut=nouveau">{n("nouveau")} candidature(s) à lire</Link></li>}{d.unread > 0 && <li><Link href="/admin/messages">{d.unread} message(s) sans réponse</Link></li>}{d.requests.map((a) => <li key={a.id}><Link href={`/admin/dossiers/${a.dossier_id}`}>Rendez-vous demandé : {a.project_name}<small>{a.topic}</small></Link></li>)}</ul>{!n("nouveau") && !d.unread && !d.requests.length && <p className="muted">Rien en attente.</p>}</section>
        <section><h2>Prochains rendez-vous</h2>{d.upcoming.length ? <ul className="list">{d.upcoming.map((a) => <li key={a.id}><Link href={`/admin/dossiers/${a.dossier_id}`}>{a.project_name}<small>{dateTime(a.starts_at!)}, {a.topic}</small></Link></li>)}</ul> : <p className="muted">Aucun rendez-vous confirmé.</p>}</section>
        <section><h2>Missions en retard</h2>{d.late.length ? <ul className="list">{d.late.map((m) => <li key={m.id}><Link href={`/admin/dossiers/${m.dossier_id}`}>{m.title}<small>{m.project_name}, prévu le {day(m.due_date!)}</small></Link></li>)}</ul> : <p className="muted">Aucun retard.</p>}</section>
      </div>
    </>
  );
}
