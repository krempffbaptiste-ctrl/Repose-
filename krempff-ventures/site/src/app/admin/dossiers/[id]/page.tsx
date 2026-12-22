import { notFound } from "next/navigation";
import { z } from "zod";
import { Field, Submit } from "@/components/form";
import { Pill } from "@/components/shell";
import { APPT_MODE, APPT_STATUS, dateTime, day, MATURITY, MISSION_STATUS, num, PROGRAM_INTEREST, STAGES, STATUS, type Stage } from "@/lib/labels";
import { requireAdmin } from "@/server/auth";
import { getDossier, related } from "@/server/dossiers";
import { getOffers } from "@/server/public";
import { addAppointment, addMission, deleteDossier, openStage, resultAction, saveAppointment, saveDossier, saveMission } from "../../actions";
import { InvitePanel, ResultForm } from "./panels";
const iso = (d: Date | null) => (d ? new Date(d).toISOString().slice(0, 10) : "");
export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ erreur?: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const d = await getDossier(id);
  if (!d) notFound();
  const [{ appointments, missions, results }, offers, { erreur }] = await Promise.all([related(id), getOffers(), searchParams]);
  const Ids = ({ row }: { row: string }) => <><input type="hidden" name="id" value={row} /><input type="hidden" name="dossierId" value={id} /></>;
  return (
    <>
      <header className="row"><h1>{d.project_name}</h1><Pill tone={d.status === "accompagne" ? "ok" : ""}>{STATUS[d.status]}</Pill><span className="fine">{d.ref}, reçu le {day(d.created_at)}{d.accompanied_since && `, accompagné depuis le ${day(d.accompanied_since)}`}</span></header>
      <div className="cols wide-left"><div>
        <section className="card"><h2>Candidature</h2><dl className="defs">
          <div><dt>Entrepreneur</dt><dd>{d.first_name} {d.last_name}{d.location && `, ${d.location}`}</dd></div><div><dt>Contact</dt><dd><a href={`mailto:${d.email}`}>{d.email}</a>{d.phone && `, ${d.phone}`}</dd></div>
          <div><dt>Secteur et stade</dt><dd>{d.sector}, {MATURITY[d.maturity as keyof typeof MATURITY].toLowerCase()}</dd></div><div><dt>Présentation</dt><dd className="pre">{d.pitch}</dd></div><div><dt>Objectifs</dt><dd className="pre">{d.goals}</dd></div><div><dt>Difficultés</dt><dd className="pre">{d.difficulties}</dd></div>
          <div><dt>Recherche</dt><dd>{PROGRAM_INTEREST[d.program_interest as keyof typeof PROGRAM_INTEREST]}{d.support.length > 0 && <>. {d.support.join(", ")}</>}</dd></div></dl></section>
        <section className="card"><h2>Missions</h2>
          {(Object.keys(STAGES) as Stage[]).map((s) => { const ms = missions.filter((m) => m.stage === s); return ms.length > 0 && <div key={s}><h3>{STAGES[s]}</h3><ul className="list">{ms.map((m) => <li key={m.id}><form action={saveMission} className="inline"><Ids row={m.id} /><span>{m.title}</span><select name="status" aria-label={`Statut de ${m.title}`} defaultValue={m.status} key={m.status}>{Object.entries(MISSION_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select><input type="date" name="due" aria-label={`Échéance de ${m.title}`} defaultValue={iso(m.due_date)} /><Submit className="btn small ghost">Enregistrer</Submit></form></li>)}</ul></div>; })}
          {!missions.length && <p className="muted">Aucune mission. Ajoutez les livrables de l&apos;étape en cours pour démarrer.</p>}
          <form action={openStage} className="inline"><input type="hidden" name="dossierId" value={id} /><input type="hidden" name="stage" value={d.stage} /><Submit className="btn small">Ajouter les livrables de l&apos;étape {STAGES[d.stage]}</Submit></form>
          <details><summary>Ajouter une mission sur mesure</summary><form action={addMission} className="form compact"><input type="hidden" name="dossierId" value={id} /><input type="hidden" name="stage" value={d.stage} /><Field name="title" label="Intitulé" required /><Field name="due" label="Échéance" type="date" /><Submit className="btn small">Ajouter la mission</Submit></form></details></section>
        <section className="card"><h2>Résultats</h2>{results.length ? <ul className="list">{results.map((r) => <li key={r.id}><span>{r.indicator} : {num(r.baseline)} → <b>{num(r.value)}</b> {r.unit}<small>{r.period}. Pièce : {r.evidence}</small>
          <form action={resultAction} className="inline"><Ids row={r.id} />{!r.verified_at && <button className="btn small ghost" name="do" value="verify">Marquer comme vérifié</button>}{r.verified_at && !r.client_consent_at && <small>En attente de l&apos;accord de l&apos;entrepreneur, à donner depuis son espace.</small>}{r.verified_at && r.client_consent_at && !r.published && <button className="btn small" name="do" value="publish">Publier sur le site</button>}{r.published && <button className="btn small ghost" name="do" value="unpublish">Retirer du site</button>}<button className="linkish" name="do" value="delete">Supprimer</button></form></span><Pill tone={r.verified_at ? "ok" : ""}>{r.published ? "Publié" : r.verified_at ? "Vérifié" : "À vérifier"}</Pill></li>)}</ul> : <p className="muted">Aucun résultat mesuré.</p>}
          <details><summary>Ajouter un résultat</summary><ResultForm dossierId={id} /></details></section>
      </div><div>
        <section className="card"><h2>Suivi</h2><form action={saveDossier} className="form compact"><input type="hidden" name="id" value={id} />
          <Field name="status" label="Statut" required options={Object.entries(STATUS)} value={d.status} /><Field name="stage" label="Étape" required options={Object.entries(STAGES)} value={d.stage} />
          <div className="field"><label htmlFor="offerId">Offre souscrite</label><select id="offerId" name="offerId" defaultValue={d.offer_id ?? ""} key={d.offer_id}><option value="">Aucune</option>{offers?.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select></div>
          <label className="check"><input type="checkbox" name="isPilot" defaultChecked={d.is_pilot} /><span>Entrepreneur pilote</span></label>
          <Field name="notes" label="Notes internes" rows={5} value={d.admin_notes} hint="Jamais visibles par l'entrepreneur, mais communicables s'il exerce son droit d'accès." /><Submit className="btn small">Enregistrer le suivi</Submit></form></section>
        <section className="card"><h2>Rendez-vous</h2>{appointments.length ? <ul className="list">{appointments.map((a) => <li key={a.id}><span>{a.topic}<small>{a.starts_at ? dateTime(a.starts_at) : "Date à fixer"}, {APPT_MODE[a.mode].toLowerCase()}</small>{a.message && <small>{a.message}</small>}
          {(a.status === "demande" || a.status === "confirme") && <form action={saveAppointment} className="inline"><Ids row={a.id} />{a.status === "demande" ? <><input type="datetime-local" name="startsAt" aria-label="Date et heure" /><button className="btn small" name="status" value="confirme">Confirmer</button></> : <button className="btn small ghost" name="status" value="realise">Marquer réalisé</button>}<button className="linkish" name="status" value="annule">Annuler</button></form>}</span><Pill tone={a.status === "confirme" ? "ok" : ""}>{APPT_STATUS[a.status]}</Pill></li>)}</ul> : <p className="muted">Aucun rendez-vous.</p>}
          <details><summary>Planifier un rendez-vous</summary><form action={addAppointment} className="form compact"><input type="hidden" name="dossierId" value={id} /><Field name="topic" label="Sujet" required /><Field name="mode" label="Format" required options={Object.entries(APPT_MODE)} value="visio" /><Field name="startsAt" label="Date et heure (Paris)" type="datetime-local" required /><Submit className="btn small">Planifier</Submit></form></details></section>
        <section className="card"><h2>Accès</h2><InvitePanel dossierId={id} hasAccount={!!d.user_id} /></section>
        <section className="card"><h2>Effacement</h2><details open={erreur === "ref"}><summary>Supprimer ce dossier</summary><form action={deleteDossier} className="form compact">{erreur === "ref" && <p className="notice bad" role="alert">La référence saisie ne correspond pas. Rien n&apos;a été supprimé.</p>}<input type="hidden" name="id" value={id} /><p className="muted">Supprime définitivement la candidature, les rendez-vous, les missions, les résultats et le compte associé.</p><Field name="ref" label={`Saisissez ${d.ref} pour confirmer`} required /><Submit className="btn small danger">Supprimer définitivement</Submit></form></details></section>
      </div></div>
    </>
  );
}
