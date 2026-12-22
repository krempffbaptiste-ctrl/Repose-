"use client";
import { useState } from "react";
import { THEMES } from "../labels";
import { useClub } from "../store";
import { euro, hour, shortDate } from "../format";
import { seatsLeft } from "../domain";
import { A } from "../nav";
import { DemoTag, Empty, Go, Note, PageHead, Photo, Seats, Section, Tag } from "../ui";
import { BookingBox } from "./events";
import { NotFound } from "./misc";
import { TrackList } from "./business";

export function Academy() {
  const s = useClub(); const [t, setT] = useState(""); const list = s.masterclasses.filter((m) => !t || m.theme === t).sort((a, b) => a.date.localeCompare(b.date));
  return <><PageHead title="SUDORA Academy" intro="Sept parcours pour créer, structurer et développer une activité. Et des séances en petit groupe pour travailler sur votre propre cas." photo="mentorat"><Go to="/accompagnement" look="ivory">Se faire accompagner</Go></PageHead>
    <Section title="Les parcours" tone="white" intro="Chaque parcours se termine par un document que vous pouvez utiliser."><TrackList /></Section>
    <Section title="Les masterclass"><div role="group" aria-label="Thématiques" className="flex flex-wrap gap-2"><button type="button" className="chip" aria-pressed={!t} onClick={() => setT("")}>Toutes</button>{THEMES.map((x) => <button key={x} type="button" className="chip" aria-pressed={t === x} onClick={() => setT(t === x ? "" : x)}>{x}</button>)}</div>
      {list.some((m) => m.demo) && <Note className="mt-5">Programme fictif. Les intervenants seront annoncés après leur accord.</Note>}
      {list.length ? <ul className="mt-6 grid gap-x-8 gap-y-10 sm:grid-cols-2">{list.map((m) => <li key={m.id}><A to={`/academy/${m.id}`} className="group block"><Photo name={m.photo} className="aspect-[2/1] w-full rounded-xl" /><span className="mt-3 flex flex-wrap gap-2"><Tag tone="deep">{m.theme}</Tag><Seats left={seatsLeft(m)} seats={m.seats} />{m.demo && <DemoTag />}</span><span className="mt-2.5 block font-display text-xl font-semibold leading-snug group-hover:text-azur">{m.title}</span><span className="mt-1 block text-ink/75">{shortDate(m.date)}, {hour(m.start)}, {m.durationMin} minutes. {m.priceCents ? `${euro(m.priceCents)} en supplément` : "Compris"}</span></A></li>)}</ul> : <div className="mt-6"><Empty title="Pas encore de séance sur ce thème" /></div>}</Section></>;
}
export function MasterclassPage({ id }: { id: string }) {
  const s = useClub(); const m = s.masterclasses.find((x) => x.id === id); if (!m) return <NotFound what="Cette masterclass n’existe pas ou plus." to="/academy" label="Voir le programme" />;
  return <section className="band"><div className="wrap"><A className="link" to="/academy">Tout le programme</A><div className="mt-5 grid gap-10 lg:grid-cols-[1.7fr_1fr]"><article><Photo name={m.photo} eager className="aspect-[2/1] w-full rounded-xl" /><div className="mt-6 flex flex-wrap gap-2"><Tag tone="deep">{m.theme}</Tag><Tag>{m.level}</Tag>{m.demo && <DemoTag label="Séance fictive" />}</div><h1 className="h1 mt-4">{m.title}</h1><p className="mt-5 text-lg">{m.summary}</p><h2 className="h3 mt-9">Programme</h2><ul className="mt-3 divide-y divide-ink/15 border-y border-ink/15">{m.programme.map((x) => <li key={x} className="py-3.5 font-medium">{x}</li>)}</ul><h2 className="h3 mt-9">Intervenant</h2><p className="mt-2 text-ink/80">{m.speaker}. Son nom et son parcours seront publiés après son accord.</p></article><BookingBox kind="masterclass" item={m} /></div></div></section>;
}
