"use client";
import { useState } from "react";
import { VENUE_TYPES } from "../labels";
import { useClub } from "../store";
import { A } from "../nav";
import { DemoTag, Empty, Field, Go, Note, PageHead, Photo, Section, Tag } from "../ui";
import { MarseilleMap } from "../map";
import { EventRow } from "./home";
import { NotFound } from "./misc";
import type { Venue } from "../types";

export const VenueStatus = ({ v }: { v: Venue }) => v.stage === "confirme" ? <Tag tone="deep">Confirmé</Tag> : <Tag tone="outline">Prospecté, sans accord</Tag>;
export function Venues() {
  const s = useClub(); const [type, setType] = useState(""); const [st, setSt] = useState(""); const [city, setCity] = useState("marseille"); const [sel, setSel] = useState("v-quai");
  const list = s.venues.filter((v) => (!type || v.type === type) && (!city || v.cityId === city) && (!st || (st === "confirme") === (v.stage === "confirme"))); const cur = list.find((v) => v.id === sel) ?? list[0];
  return <><PageHead title="Nos lieux, sans faux-semblant" intro="Un lieu est « confirmé » lorsqu’un accord est signé. Tous les autres sont des établissements envisagés, affichés comme tels." photo="terrasse" />
    <Section><div className="mb-6 grid gap-4 sm:grid-cols-3"><Field label="Ville" value={city} onChange={setCity} options={[["", "Toutes les villes"], ...s.cities.map((c): [string, string] => [c.id, c.name])]} /><Field label="Type de lieu" value={type} onChange={setType} options={[["", "Tous les types"], ...Object.entries(VENUE_TYPES)]} /><Field label="Statut" value={st} onChange={setSt} options={[["", "Tous les statuts"], ["confirme", "Confirmés"], ["prospect", "Prospectés"]]} /></div>
      {s.venues.some((v) => v.demo) && <Note className="mb-5">Tous ces établissements sont inventés pour la démonstration. SUDORA n’a, à ce jour, aucun partenaire confirmé.</Note>}
      <div className="grid gap-8 lg:grid-cols-[1.35fr_1fr]"><MarseilleMap venues={list.filter((v) => v.cityId === "marseille")} selected={cur?.id} onSelect={setSel} />
        {cur ? <article className="panel !p-0 overflow-hidden" aria-live="polite"><Photo name={cur.photos[0]!} className="aspect-[2/1] w-full" /><div className="p-6"><div className="flex flex-wrap gap-2"><VenueStatus v={cur} />{cur.demo && <DemoTag label="Lieu fictif" />}</div><h2 className="h3 mt-3">{cur.name}</h2><p className="text-ink/75">{VENUE_TYPES[cur.type]}. {cur.address}</p><p className="mt-3">{cur.description}</p><Go to={`/lieux/${cur.id}`} small className="mt-5">Ouvrir la fiche</Go></div></article> : <Empty title="Aucun lieu avec ces filtres">Modifiez la ville, le type ou le statut.</Empty>}</div>
      <ul className="mt-10 border-t border-ink/15">{list.map((v) => <li key={v.id}><A to={`/lieux/${v.id}`} className="group grid grid-cols-[5.5rem_1fr] items-center gap-4 border-b border-ink/15 py-4 sm:grid-cols-[8rem_1fr_auto]"><Photo name={v.photos[0]!} className="aspect-[3/2] w-full rounded-lg" /><span><span className="font-display text-lg font-semibold group-hover:text-azur">{v.name}</span><span className="block text-ink/75">{VENUE_TYPES[v.type]}, {v.address}</span></span><span className="col-start-2 sm:col-start-auto"><VenueStatus v={v} /></span></A></li>)}</ul></Section>
    <Section title="Vous tenez un établissement ?" tone="deep" intro="Accueillez des groupes de professionnels aux heures qui vous conviennent."><Go to="/partenaires" look="ivory">Devenir partenaire</Go></Section></>;
}
export function VenuePage({ id }: { id: string }) {
  const s = useClub(); const v = s.venues.find((x) => x.id === id); if (!v) return <NotFound what="Ce lieu n’est pas au répertoire." to="/lieux" label="Voir les lieux" />;
  const ev = s.events.filter((e) => e.venueId === id && e.date >= s.today && e.status === "ouvert"); const ok = v.stage === "confirme";
  return <><section className="band"><div className="wrap"><A className="link" to="/lieux">Tous les lieux</A><div className="mt-5 flex gap-3 overflow-x-auto">{v.photos.map((p) => <Photo key={p} name={p} eager className="aspect-[3/2] w-full max-w-[620px] shrink-0 rounded-xl max-sm:w-[86%]" />)}</div><div className="mt-7 flex flex-wrap gap-2"><VenueStatus v={v} />{v.demo && <DemoTag label="Lieu fictif" />}</div><h1 className="h1 mt-4">{v.name}</h1><p className="mt-2 text-lg text-ink/75">{VENUE_TYPES[v.type]}. {v.address}</p>
    <div className="mt-8 grid gap-10 lg:grid-cols-2"><div><p className="text-lg">{v.description}</p><h2 className="h3 mt-8">Services</h2><ul className="mt-3 flex flex-wrap gap-2">{v.services.map((x) => <li key={x}><Tag>{x}</Tag></li>)}</ul><h2 className="h3 mt-8">Avantages pour les membres</h2>{ok ? <ul className="mt-3 list-disc pl-5">{v.perks.map((x) => <li key={x}>{x}</li>)}</ul> : <p className="mt-3 text-ink/75">Aucun avantage tant que l’accord n’est pas signé.</p>}<Note className="mt-6">Photos d’illustration issues de banques d’images.</Note></div><div>{v.cityId === "marseille" ? <MarseilleMap venues={[v]} selected={v.id} onSelect={() => {}} /> : <Empty title="Carte à venir pour cette ville" />}<a className="link mt-3 inline-block" target="_blank" rel="noreferrer" href={`https://www.openstreetmap.org/?mlat=${v.lat}&mlon=${v.lon}#map=15/${v.lat}/${v.lon}`}>Voir le quartier sur OpenStreetMap</a></div></div></div></section>
    <Section title="Rencontres prévues ici" tone="white">{ev.length ? <div className="border-t border-ink/15">{ev.map((e) => <EventRow key={e.id} e={e} />)}</div> : <p className="text-ink/75">Aucune rencontre programmée dans ce lieu.</p>}</Section></>;
}
