import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Submit } from "@/components/form";
import { Pill, Shell } from "@/components/shell";
import { method } from "@/content/method";
import { APPT_MODE, APPT_STATUS, dateTime, day, MISSION_STATUS, num, STATUS } from "@/lib/labels";
import { requireUser } from "@/server/auth";
import { ownDossiers, related } from "@/server/dossiers";
import { cancelAppointment, publicationConsent } from "./actions";
import { AppointmentForm } from "./forms";
export const metadata: Metadata = { title: "Mon espace" };
export default async function Page() {
  const user = await requireUser();
  if (user.role === "admin") redirect("/admin");
  const dossiers = await ownDossiers(user.id);
  const all = await Promise.all(dossiers.map(async (d) => ({ d, ...(await related(d.id)) })));
  return (
    <Shell user={user} links={[["/ressources", "Ressources"]]}>
      <h1>Bonjour {user.name}</h1>
      {all.length === 0 && <div className="empty"><h2>Aucun dossier associé</h2><p>Écrivez-nous pour que nous rattachions votre candidature à ce compte.</p><Link className="btn" href="/contact">Nous contacter</Link></div>}
      {all.map(({ d, appointments, missions, results }) => {
        const idx = method.findIndex((m) => m.id === d.stage);
        return (
          <section key={d.id} className="dossier">
            <header className="row"><h2>{d.project_name}</h2><Pill>{STATUS[d.status]}</Pill><span className="fine">Dossier {d.ref}, déposé le {day(d.created_at)}</span></header>
            <ol className="track" aria-label="Étape en cours">{method.map((m, i) => <li key={m.id} className={i < idx ? "done" : i === idx ? "now" : ""} aria-current={i === idx ? "step" : undefined}><b>{m.name}</b><span>{m.purpose}</span></li>)}</ol>
            <div className="cols"><div>
              <h3>Missions</h3>{missions.length ? <ul className="list">{missions.map((m) => <li key={m.id}><span>{m.title}{m.due_date && m.status !== "livree" && <small>Prévu le {day(m.due_date)}</small>}{m.delivered_at && <small>Livré le {day(m.delivered_at)}</small>}</span><Pill tone={m.status === "livree" ? "ok" : ""}>{MISSION_STATUS[m.status]}</Pill></li>)}</ul> : <p className="muted">Les missions apparaîtront ici après votre diagnostic.</p>}
              <h3>Résultats</h3>{results.length ? <ul className="list">{results.map((r) => <li key={r.id}><span>{r.indicator} : {num(r.baseline)} → <b>{num(r.value)}</b> {r.unit}<small>{r.period}</small>
                {r.verified_at && <form action={publicationConsent}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="consent" value={r.client_consent_at ? "no" : "yes"} /><p className="hint">{r.client_consent_at ? (r.published ? "Publié sur le site avec le nom de votre projet." : "Vous avez autorisé la publication, avec le nom de votre projet.") : "Autorisez-vous la publication de ce résultat avec le nom de votre projet et votre secteur ?"}</p><Submit className="btn small ghost">{r.client_consent_at ? "Retirer mon accord" : "Autoriser la publication"}</Submit></form>}</span>
                <Pill tone={r.verified_at ? "ok" : ""}>{r.verified_at ? "Vérifié" : "À vérifier"}</Pill></li>)}</ul> : <p className="muted">Aucun résultat mesuré pour l&apos;instant.</p>}
            </div><div>
              <h3>Rendez-vous</h3>{appointments.length ? <ul className="list">{appointments.map((a) => <li key={a.id}><span>{a.topic}<small>{a.starts_at ? dateTime(a.starts_at) : "Date à fixer"}, {APPT_MODE[a.mode].toLowerCase()}</small>{(a.status === "demande" || a.status === "confirme") && <form action={cancelAppointment}><input type="hidden" name="id" value={a.id} /><Submit className="linkish" confirm="Annuler ce rendez-vous ?">Annuler</Submit></form>}</span><Pill tone={a.status === "confirme" ? "ok" : ""}>{APPT_STATUS[a.status]}</Pill></li>)}</ul> : <p className="muted">Aucun rendez-vous.</p>}
              <h3>Demander un rendez-vous</h3><AppointmentForm dossierId={d.id} />
            </div></div>
          </section>);
      })}
    </Shell>
  );
}
