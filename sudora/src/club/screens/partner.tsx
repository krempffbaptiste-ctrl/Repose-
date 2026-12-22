"use client";
/** Espace réservé aux partenaires. Chacun ne voit et ne modifie que son entreprise. */
import { useState } from "react";
import { act, useClub } from "../store";
import { audit, current, seatsLeft } from "../domain";
import { suggest } from "../growth";
import { CATEGORIES, PROPOSAL_KIND, PROPOSAL_STATUS, STAGES, VENUE_TYPES } from "../labels";
import { fullDate, hour, longDate, shortDate } from "../format";
import { Btn, Empty, Field, Form, Go, Note, Section, Tag, toast } from "../ui";
import { Shell, type Tab } from "./member";
import { Rows } from "./develop";
import type { Company, PartnerProposal, State, Venue } from "../types";

const TABS: Tab[] = [["", "Vue d’ensemble"], ["fiche", "Ma fiche"], ["evenements", "Événements accueillis"], ["propositions", "Mes propositions"]];
export function PartnerArea({ tab }: { tab: string }) {
  const s = useClub(); const { me, co } = { me: current(s), co: s.companies.find((c) => c.id === current(s)?.companyId) };
  if (me?.role !== "partner" || !co) return <Section><div className="panel mx-auto max-w-lg"><h1 className="h2">Espace partenaire</h1><p className="mt-3">Cet espace est réservé aux entreprises dont le partenariat est en cours. L’accès est ouvert par l’équipe.</p><div className="mt-5 flex flex-wrap gap-3"><Btn onClick={() => act((d) => { d.me = "m-partner"; })}>Entrer comme partenaire (démo)</Btn><Go to="/partenaires" look="line">Devenir partenaire</Go></div></div></Section>;
  const v = s.venues.find((x) => x.id === co.venueId), wait = s.proposals.filter((p) => p.companyId === co.id && p.status === "attente").length;
  return <Shell title={TABS.find(([k]) => k === tab)?.[1] === "Vue d’ensemble" ? co.name : TABS.find(([k]) => k === tab)?.[1] ?? co.name} tabs={TABS} base="/espace-partenaire" tab={tab} action={<Tag tone={co.stage === "confirme" ? "ok" : "mist"}>{STAGES[co.stage]}</Tag>}>
    {tab === "fiche" ? v ? <Sheet key={v.id} v={v} /> : <Empty title="Aucune fiche de lieu rattachée" /> : tab === "evenements" ? <Hosted s={s} v={v} /> : tab === "propositions" ? <Proposals s={s} co={co} /> : <div className="space-y-6"><div className="on-dark grid gap-6 rounded-2xl bg-night p-6 text-paper sm:grid-cols-3 sm:p-8">{([["Événements à venir chez vous", s.events.filter((e) => v && e.venueId === v.id && e.date >= s.today && e.status === "ouvert").length], ["Convives attendus", s.events.filter((e) => v && e.venueId === v.id && e.date >= s.today && e.status === "ouvert").reduce((a, e) => a + e.taken, 0)], ["Propositions à l’étude", wait]] as const).map(([l, n]) => <div key={l}><p className="font-display text-5xl font-medium text-ivory">{n}</p><p className="mt-2 text-paper/85">{l}</p></div>)}</div>
      <div className="panel"><h2 className="h3 mb-4">Votre partenariat</h2><Rows rows={[["Statut", STAGES[co.stage]], ["Depuis", fullDate(co.firstContact)], ["Prochaine étape", `${co.nextAction}, ${shortDate(co.nextDate)}`]]} /><div className="mt-5 flex flex-wrap gap-3"><Go to="/espace-partenaire/propositions">Faire une proposition</Go>{v && <Go to={`/lieux/${v.id}`} look="line">Voir ma page publique</Go>}</div></div><Btn look="line" onClick={() => act((d) => { d.me = null; })}>Me déconnecter</Btn></div>}</Shell>;
}
function Sheet({ v }: { v: Venue }) {
  const [f, setF] = useState({ description: v.description, services: v.services.join("\n") });
  return <Form className="panel max-w-3xl" submit="Enregistrer ma fiche" onSubmit={() => { act((d) => { const x = d.venues.find((y) => y.id === v.id)!; x.description = f.description.trim(); x.services = f.services.split("\n").map((y) => y.trim()).filter(Boolean); audit(d, `Fiche modifiée par le partenaire : ${x.name}`); }); toast("Fiche enregistrée."); }}><Rows rows={[["Nom", v.name], ["Type", VENUE_TYPES[v.type]], ["Adresse", v.address], ["Avantages membres", v.perks.join(", ") || "Aucun"]]} /><Note>Pour changer ces informations, contactez l’équipe. Un avantage s’ajoute par une proposition.</Note><Field label="Présentation" required rows={4} maxLength={800} value={f.description} onChange={(x) => setF({ ...f, description: x })} /><Field label="Services" rows={4} hint="Un par ligne." value={f.services} onChange={(x) => setF({ ...f, services: x })} /></Form>;
}
function Hosted({ s, v }: { s: State; v?: Venue }) {
  const l = s.events.filter((e) => v && e.venueId === v.id).sort((a, b) => b.date.localeCompare(a.date));
  return l.length ? <><Note className="mb-4">Vous voyez le nombre de participants, jamais leurs noms.</Note><ul className="space-y-4">{l.map((e) => <li key={e.id} className="panel flex flex-wrap items-center justify-between gap-4"><div><h2 className="font-display text-xl font-semibold">{e.title}</h2><p className="text-ink/75">{longDate(e.date)}, de {hour(e.start)} à {hour(e.end)}. {CATEGORIES[e.category]}</p></div><Tag tone={e.status === "annule" ? "bad" : e.date < s.today ? "mist" : "ok"}>{e.status === "annule" ? "Annulé" : e.date < s.today ? "Passé" : `${e.taken} inscrits, ${seatsLeft(e)} places libres`}</Tag></li>)}</ul></> : <Empty title="Aucun événement chez vous pour l’instant"><Go to="/espace-partenaire/propositions" look="quiet">Proposer d’en accueillir un</Go></Empty>;
}
function Proposals({ s, co }: { s: State; co: Company }) {
  const [f, setF] = useState({ kind: "accueil" as PartnerProposal["kind"], title: "", body: "" }); const [err, setErr] = useState(""); const l = s.proposals.filter((p) => p.companyId === co.id);
  return <div className="grid gap-8 xl:grid-cols-2"><Form className="panel h-fit" submit="Envoyer la proposition" onSubmit={() => { if (f.title.trim().length < 5 || f.body.trim().length < 10) { setErr("Donnez un titre et quelques détails."); return; } setErr(""); act((d) => suggest(d, co.id, f.kind, f.title, f.body)); setF({ kind: "accueil", title: "", body: "" }); toast("Proposition envoyée."); }}><Field label="Nature" value={f.kind} options={Object.entries(PROPOSAL_KIND)} onChange={(v) => setF({ ...f, kind: v as PartnerProposal["kind"] })} /><Field label="Titre" required maxLength={140} value={f.title} onChange={(v) => setF({ ...f, title: v })} /><Field label="Détails et conditions" required rows={5} maxLength={2000} value={f.body} onChange={(v) => setF({ ...f, body: v })} />{err && <p role="alert" className="font-medium text-bad">{err}</p>}</Form>
    <div className="panel h-fit"><h2 className="h3">Envoyées</h2>{l.length ? <ul className="mt-2 divide-y divide-ink/15">{l.map((p) => <li key={p.id} className="py-3.5"><div className="flex flex-wrap items-start justify-between gap-2"><strong>{p.title}</strong><Tag tone={p.status === "acceptee" ? "ok" : p.status === "refusee" ? "bad" : "mist"}>{PROPOSAL_STATUS[p.status]}</Tag></div><p className="text-ink/80">{p.body}</p><p className="text-sm text-ink/70">{PROPOSAL_KIND[p.kind]}, {shortDate(p.at)}</p></li>)}</ul> : <p className="mt-2 text-ink/75">Aucune proposition pour l’instant.</p>}</div></div>;
}
