"use client";
import { useState } from "react";
import { CATEGORIES, BOOKING } from "../labels";
import { addMonths, euro, fullDate, hour, iso, longDate, monthYear, parse } from "../format";
import { act, useClub } from "../store";
import { book, bookingOf, cancelBooking, hasAccess, seatsLeft } from "../domain";
import { A, useNav } from "../nav";
import { Btn, Confirm, cx, DemoTag, Empty, Field, Go, Modal, Note, PageHead, Photo, Seats, Section, Segments, Tag, toast } from "../ui";
import type { Booking, ClubEvent, EventCategory } from "../types";
import { EventRow } from "./home";
import { NotFound } from "./misc";

export function Events({ cityId }: { cityId?: string }) {
  const s = useClub(); const [view, setView] = useState<"liste" | "calendrier">("liste"); const [city, setCity] = useState(cityId ?? ""); const [cat, setCat] = useState("");
  const list = s.events.filter((e) => (!city || e.cityId === city) && (!cat || e.category === cat)).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
  const upcoming = list.filter((e) => e.date >= s.today); const mine = s.me ? s.bookings.filter((b) => b.memberId === s.me && b.kind === "event") : [];
  return <><PageHead title="SUDORA Events" intro="Afterworks, business dinners, conférences, petits-déjeuners : choisissez, réservez, venez." photo="grande-table"><Go to="/lieux" look="line">Voir les lieux</Go></PageHead>
    <Section><div className="mb-6 flex flex-wrap items-end gap-4"><div className="w-full sm:w-52"><Field label="Ville" value={city} onChange={setCity} options={[["", "Toutes les villes"], ...s.cities.map((c): [string, string] => [c.id, c.name])]} /></div><div className="w-full sm:w-60"><Field label="Catégorie" value={cat} onChange={setCat} options={[["", "Toutes les catégories"], ...Object.entries(CATEGORIES)]} /></div><Segments label="Affichage" value={view} onChange={setView} options={[["liste", "Liste"], ["calendrier", "Calendrier"]]} />{(city || cat) && <Btn look="quiet" onClick={() => { setCity(""); setCat(""); }}>Effacer les filtres</Btn>}</div>
      {s.events.some((e) => e.demo) && <Note className="mb-4">Événements fictifs, créés pour la démonstration. Aucune de ces rencontres n’est programmée.</Note>}
      {view === "calendrier" ? <Calendar events={list} today={s.today} /> : upcoming.length ? <div className="border-t border-ink/15">{upcoming.map((e) => <EventRow key={e.id} e={e} />)}</div> : <Empty title="Aucune rencontre ne correspond">Élargissez les filtres ou <A className="link" to="/fondateurs">demandez à être prévenu</A> du prochain programme.</Empty>}
    </Section>
    {mine.length > 0 && <Section title="Mes inscriptions" tone="white" action={<Go to="/espace-membre/reservations" look="line" small>Gérer mes réservations</Go>}><ul className="divide-y divide-ink/15">{mine.map((b) => { const e = s.events.find((x) => x.id === b.eventId); return e && <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><span><A className="link" to={`/evenements/${e.id}`}>{e.title}</A><span className="block text-ink/70">{fullDate(e.date)}</span></span><Tag tone={b.status === "confirmed" ? "ok" : "mist"}>{BOOKING[b.status]}</Tag></li>; })}</ul></Section>}</>;
}

function Calendar({ events, today }: { events: ClubEvent[]; today: string }) {
  const [month, setMonth] = useState(`${today.slice(0, 7)}-01`); const [day, setDay] = useState("");
  const first = parse(month), lead = (first.getDay() + 6) % 7, days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const on = (d: string) => events.filter((e) => e.date === d); const inMonth = events.filter((e) => e.date.startsWith(month.slice(0, 7))); const shown = day ? on(day) : inMonth;
  const move = (n: number) => { setMonth(addMonths(month, n)); setDay(""); };
  return <div className="grid gap-8 lg:grid-cols-[1.3fr_1fr]"><div className="panel"><div className="mb-4 flex items-center justify-between"><Btn look="line" small aria-label="Mois précédent" onClick={() => move(-1)}>←</Btn><h2 className="h3" aria-live="polite">{monthYear(month)}</h2><Btn look="line" small aria-label="Mois suivant" onClick={() => move(1)}>→</Btn></div>
    <div className="grid grid-cols-7 gap-1 text-center">{["lun", "mar", "mer", "jeu", "ven", "sam", "dim"].map((d) => <span key={d} className="py-1 text-sm text-ink/70">{d}</span>)}{Array.from({ length: lead }, (_, i) => <span key={`x${i}`} />)}{Array.from({ length: days }, (_, i) => { const d = iso(new Date(first.getFullYear(), first.getMonth(), i + 1)); const ev = on(d); return <button key={d} type="button" disabled={!ev.length} aria-pressed={day === d} aria-label={`${fullDate(d)}${ev.length ? `, ${ev.length} rencontre${ev.length > 1 ? "s" : ""}` : ""}`} onClick={() => setDay(day === d ? "" : d)} className={cx("relative grid aspect-square min-h-11 w-full place-items-center rounded-lg text-[1.02rem] tabular-nums", ev.length ? "bg-night font-bold text-ivory hover:bg-azur hover:text-white" : "text-ink/70", day === d && "ring-4 ring-ivory", d === today && !ev.length && "ring-2 ring-azur")}>{i + 1}{ev.length > 1 && <span className="absolute bottom-1 right-1.5 text-xs">×{ev.length}</span>}</button>; })}</div></div>
    <div><h3 className="h3">{day ? longDate(day) : `En ${monthYear(month)}`}</h3>{shown.length ? <ul className="mt-3 divide-y divide-ink/15">{shown.map((e) => <li key={e.id} className="py-4"><A className="font-display text-lg font-semibold hover:text-azur" to={`/evenements/${e.id}`}>{e.title}</A><p className="text-ink/75">{fullDate(e.date)}, {hour(e.start)}. {CATEGORIES[e.category]}</p></li>)}</ul> : <p className="mt-3 text-ink/75">Aucune rencontre ce mois-ci avec ces filtres.</p>}</div></div>;
}

/** Bloc de réservation partagé par les événements et les masterclass. */
export function BookingBox({ kind, item }: { kind: Booking["kind"]; item: { id: string; title: string; date: string; start: string; seats: number; taken: number; priceCents: number; status?: "ouvert" | "annule" } }) {
  const s = useClub(); const { go } = useNav(); const [done, setDone] = useState<"" | "confirmed" | "waitlist">(""); const [ask, setAsk] = useState<Parameters<typeof Confirm>[0]["ask"]>(null);
  const left = seatsLeft(item), mine = bookingOf(s, kind, item.id, s.me), past = item.date < s.today, off = item.status === "annule";
  const reserve = () => { const r = act((d) => (d.me ? book(d, kind, item.id, d.me) : "denied" as const)); if (r === "denied") toast("La réservation n’a pas pu être enregistrée."); else setDone(r); };
  const undo = () => mine && setAsk({ title: "Annuler cette réservation ?", body: <p>Votre place sera proposée à la première personne en liste d’attente.</p>, yes: "Annuler ma réservation", run: () => { act((d) => cancelBooking(d, mine.id)); toast("Réservation annulée."); } });
  return <aside className="panel h-fit lg:sticky lg:top-28"><p className="font-display text-xl font-semibold">{longDate(item.date)}</p><p className="mt-1 text-ink/75">{hour(item.start)}</p>
    <div className="my-4 flex flex-wrap gap-2">{off ? <Tag tone="bad">Annulé</Tag> : past ? <Tag>Terminé</Tag> : <Seats left={left} seats={item.seats} />}<Tag tone={item.priceCents ? "warn" : "ok"}>{item.priceCents ? `${euro(item.priceCents)} en supplément` : "Compris dans l’adhésion"}</Tag></div>
    {off || past ? <p>{off ? "Cette rencontre n’aura pas lieu." : "Cette rencontre est passée."}</p>
      : mine ? <><p className="mb-3 font-medium">{mine.status === "waitlist" ? "Vous êtes en liste d’attente." : "Votre place est réservée."}</p><Btn look="line" className="w-full" onClick={undo}>{mine.status === "waitlist" ? "Quitter la liste d’attente" : "Annuler ma réservation"}</Btn></>
        : hasAccess(s, s.me) ? <Btn className="w-full" onClick={reserve}>{left ? "Réserver ma place" : "Rejoindre la liste d’attente"}</Btn>
          : <><p className="mb-3 text-ink/80">{s.me ? "Un abonnement ouvert est nécessaire pour réserver." : "La réservation est ouverte aux membres du club."}</p><Go to={s.me ? "/espace-membre/abonnement" : "/inscription"} className="w-full">{s.me ? "Voir mon abonnement" : "Rejoindre SUDORA"}</Go>{!s.me && <Go to="/connexion" look="quiet" className="mt-2 w-full">J’ai déjà un compte</Go>}</>}
    {item.priceCents > 0 && !past && !off && <Note className="mt-3">Démonstration : le supplément n’est pas encaissé.</Note>}
    <Modal open={!!done} onClose={() => setDone("")} title={done === "waitlist" ? "Vous êtes sur la liste d’attente" : "Votre place est réservée"}><p>{item.title}, {longDate(item.date)} à {hour(item.start)}.</p><p className="mt-3 text-ink/75">{done === "waitlist" ? "Si une place se libère, elle est attribuée dans l’ordre d’inscription et vous recevez une notification." : "La réservation apparaît dans votre espace membre. Si vous ne pouvez plus venir, annulez-la pour libérer la place."}</p><div className="mt-6 flex flex-wrap gap-3"><Btn onClick={() => { setDone(""); go("/espace-membre/reservations"); }}>Voir mes réservations</Btn><Btn look="line" onClick={() => setDone("")}>Fermer</Btn></div></Modal><Confirm ask={ask} onClose={() => setAsk(null)} /></aside>;
}

export function EventPage({ id }: { id: string }) {
  const s = useClub(); const e = s.events.find((x) => x.id === id); if (!e) return <NotFound what="Cette rencontre n’existe pas ou plus." to="/evenements" label="Voir le calendrier" />;
  const v = s.venues.find((x) => x.id === e.venueId), city = s.cities.find((c) => c.id === e.cityId); const venueOk = v?.stage === "confirme";
  return <section className="band"><div className="wrap"><A className="link" to="/evenements">Toutes les rencontres</A><div className="mt-5 grid gap-10 lg:grid-cols-[1.7fr_1fr]"><article><Photo name={e.photo} eager className="aspect-[2/1] w-full rounded-xl" /><div className="mt-6 flex flex-wrap gap-2"><Tag tone="deep">{CATEGORIES[e.category as EventCategory]}</Tag>{e.demo && <DemoTag label="Événement fictif" />}</div><h1 className="h1 mt-4">{e.title}</h1><p className="mt-5 max-w-[65ch] text-lg">{e.description}</p>
    <dl className="mt-8 grid gap-x-10 border-t border-ink/15 sm:grid-cols-2">{[["Horaires", `De ${hour(e.start)} à ${hour(e.end)}`], ["Ville", city?.name], ["Adresse", e.address], ["Lieu", v ? <><A className="link" to={`/lieux/${v.id}`}>{v.name}</A>{!venueOk && <span className="block text-sm text-ink/70">Lieu envisagé, sans accord confirmé</span>}</> : "À confirmer"]].map(([k, d]) => <div key={String(k)} className="border-b border-ink/15 py-3.5"><dt className="text-sm text-ink/70">{k}</dt><dd className="font-medium">{d}</dd></div>)}</dl></article><BookingBox kind="event" item={e} /></div></div></section>;
}
