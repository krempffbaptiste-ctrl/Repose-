"use client";
import { useEffect, useState } from "react";
import { act, useClub } from "../store";
import { canSee, current, hasAccess, link, member, notify, send, stamp, uid, validated } from "../domain";
import { PROJECTS, SECTORS, SKILLS } from "../labels";
import { shortDate } from "../format";
import { A, useNav } from "../nav";
import { Avatar, Btn, cx, DemoTag, Empty, Field, Form, Go, Modal, Note, PageHead, Photo, Section, Tag, toast } from "../ui";
import { NotFound } from "./misc";
import { CompanyCard } from "./develop";
import type { Member } from "../types";

export function ConnectButton({ m }: { m: Member }) {
  const s = useClub(); const { go } = useNav(); const [open, setOpen] = useState(false); const [note, setNote] = useState(""); const l = link(s, s.me!, m.id);
  if (l?.status === "accepted") return <Btn look="line" small onClick={() => go(`/espace-membre/messages/${m.id}`)}>Écrire un message</Btn>;
  if (l && l.from === s.me) return <span className="flex flex-wrap items-center gap-2"><Tag>Demande envoyée</Tag>{m.demo && <Btn look="quiet" onClick={() => act((d) => { link(d, d.me!, m.id)!.status = "accepted"; notify(d, d.me!, "Demande acceptée", `${m.firstName} ${m.lastName} fait partie de vos connexions.`); })}>Simuler l’acceptation</Btn>}</span>;
  if (l) return <Go to="/espace-membre/connexions" look="line" small>Répondre à sa demande</Go>;
  return <><Btn small onClick={() => setOpen(true)}>Demander à échanger</Btn><Modal open={open} onClose={() => setOpen(false)} title={`Écrire à ${m.firstName}`}><Form submit="Envoyer la demande" onSubmit={() => { act((d) => { d.connections.push({ id: uid("c"), from: d.me!, to: m.id, status: "pending", note: note.trim(), at: d.today }); }); setOpen(false); toast("Demande envoyée."); }}><Field label="Pourquoi souhaitez-vous échanger ?" rows={4} maxLength={400} value={note} onChange={setNote} hint="Un motif précis augmente vos chances de réponse." /></Form></Modal></>;
}

export function Directory() {
  const s = useClub(); const me = current(s)!; const [q, setQ] = useState(""); const [f, setF] = useState({ city: "", sector: "", skill: "", project: "" }); const n = q.trim().toLowerCase();
  const list = s.members.filter((m) => m.id !== me.id && canSee(s, me.id, m) && (!f.city || m.cityId === f.city) && (!f.sector || m.sector === f.sector) && (!f.skill || m.skills.includes(f.skill)) && (!f.project || m.projectType === f.project) && (!n || [m.firstName, m.lastName, m.company, m.bio, ...m.skills, ...m.needs].join(" ").toLowerCase().includes(n)));
  const any = (l: string[], t: string): [string, string][] => [["", t], ...l.map((x): [string, string] => [x, x])];
  return <><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"><div className="sm:col-span-2"><Field label="Rechercher" type="search" required value={q} onChange={setQ} placeholder="Un nom, un métier, un besoin" /></div><Field label="Ville" value={f.city} onChange={(v) => setF({ ...f, city: v })} options={[["", "Toutes"], ...s.cities.map((c): [string, string] => [c.id, c.name])]} /><Field label="Secteur" value={f.sector} onChange={(v) => setF({ ...f, sector: v })} options={any(SECTORS, "Tous")} /><Field label="Compétence" value={f.skill} onChange={(v) => setF({ ...f, skill: v })} options={any(SKILLS, "Toutes")} /><Field label="Type de projet" value={f.project} onChange={(v) => setF({ ...f, project: v })} options={[["", "Tous"], ...Object.entries(PROJECTS)]} /></div>
    <p className="my-5 text-ink/75" aria-live="polite">{list.length} profil{list.length > 1 ? "s" : ""} visible{list.length > 1 ? "s" : ""}. Les profils de démonstration sont fictifs.</p>
    {list.length ? <ul className="grid gap-5 md:grid-cols-2">{list.map((m) => <MemberCard key={m.id} m={m} />)}</ul> : <Empty title="Aucun membre ne correspond">Retirez un filtre ou essayez un autre mot.</Empty>}</>;
}
export function MemberCard({ m }: { m: Member }) {
  const s = useClub();
  return <li className="panel flex flex-col"><div className="flex items-center gap-4"><Avatar m={m} size={56} /><div><A to={`/communaute/${m.id}`} className="font-display text-lg font-semibold hover:text-azur">{m.firstName} {m.lastName}</A><p className="text-ink/75">{m.company}, {s.cities.find((c) => c.id === m.cityId)?.name}</p></div></div><p className="mt-4">{m.bio}</p>{m.needs[0] && <p className="mt-3"><span className="text-ink/70">Cherche : </span>{m.needs[0]}</p>}<div className="mb-5 mt-3 flex flex-wrap gap-1.5">{m.skills.map((x) => <Tag key={x}>{x}</Tag>)}{m.demo && <DemoTag label="Profil fictif" />}</div><div className="mt-auto"><ConnectButton m={m} /></div></li>;
}

export function Community() {
  const s = useClub(); const ok = validated(s, s.me) && member(s, s.me!)?.role === "member", wait = hasAccess(s, s.me) && !ok;
  return <><PageHead title="SUDORA Network" intro={wait ? "L’annuaire s’ouvrira dès que l’équipe aura validé votre candidature." : ok ? "Trouvez la personne qui peut faire avancer votre projet, et celle que vous pouvez aider." : "Un annuaire réservé aux membres, une messagerie professionnelle, et le contrôle complet de votre visibilité."} photo={ok ? undefined : "afterwork"}>{ok ? <Go to="/espace-membre/profil" look="line" small>Modifier mon profil</Go> : wait ? <Go to="/espace-membre" look="ivory">Retour à mon espace</Go> : <><Go to="/inscription" look="ivory">Rejoindre la communauté</Go><Go to="/connexion" look="line">Me connecter</Go></>}</PageHead>
    <Section>{ok ? <Directory /> : <div className="grid items-center gap-10 md:grid-cols-2"><Photo name="groupe" alt="Quatre personnes travaillent autour d’une table" className="aspect-[3/2] w-full rounded-xl" /><dl className="divide-y divide-ink/15 border-y border-ink/15">{[["Cherchez par besoin réel", "Secteur, ville, compétence, type de projet : l’annuaire va droit au but."], ["Demandez avant d’écrire", "La messagerie s’ouvre quand les deux personnes ont accepté l’échange."], ["Choisissez qui vous voit", "Tous les membres, vos connexions seulement, ou personne. Votre e-mail reste masqué par défaut."]].map(([t, d]) => <div key={t} className="py-4"><dt className="font-display text-lg font-semibold">{t}</dt><dd className="mt-1 text-ink/80">{d}</dd></div>)}</dl></div>}</Section></>;
}

export function MemberPage({ id }: { id: string }) {
  const s = useClub(); const m = member(s, id); if (!s.me || !validated(s, s.me)) return <Community />; if (!m || !canSee(s, s.me, m)) return <NotFound what="Ce profil n’existe pas ou n’est pas visible." to="/communaute" label="Revenir à l’annuaire" />;
  const linked = link(s, s.me, id)?.status === "accepted";
  return <section className="band"><div className="wrap max-w-4xl"><A className="link" to="/communaute">L’annuaire</A><div className="mt-6 flex flex-wrap items-center gap-6"><Avatar m={m} size={104} /><div><h1 className="h1">{m.firstName} {m.lastName}</h1><p className="mt-2 text-lg text-ink/75">{m.company}, {s.cities.find((c) => c.id === m.cityId)?.name}</p></div></div><div className="mt-5 flex flex-wrap gap-2"><Tag tone="deep">{m.sector}</Tag><Tag>{PROJECTS[m.projectType]}</Tag>{m.demo && <DemoTag label="Profil fictif" />}</div><p className="mt-6 text-lg">{m.bio}</p><dl className="mt-8 grid gap-8 sm:grid-cols-3">{([["Compétences", m.skills], ["Objectifs", m.goals], ["Besoins", m.needs]] as const).map(([t, l]) => <div key={t}><dt className="h3">{t}</dt><dd className="mt-2">{l.length ? <ul className="space-y-1">{l.map((x) => <li key={x}>{x}</li>)}</ul> : "Non précisé"}</dd></div>)}</dl>{m.showEmail && linked && <p className="mt-6">E-mail : {m.email}</p>}<CompanyCard m={m} /><div className="mt-8">{m.id === s.me ? <Go to="/espace-membre/profil" small>Modifier mon profil</Go> : <ConnectButton m={m} />}</div></div></section>;
}

export function Messages({ to }: { to?: string }) {
  const s = useClub(); const { go } = useNav(); const me = s.me!; const [text, setText] = useState("");
  const people = s.connections.filter((c) => c.status === "accepted" && (c.from === me || c.to === me)).map((c) => member(s, c.from === me ? c.to : c.from)).filter((m): m is Member => !!m);
  const thread = (id: string) => s.messages.filter((g) => (g.from === me && g.to === id) || (g.from === id && g.to === me)); const cur = people.find((m) => m.id === to);
  const open = (id: string) => go(`/espace-membre/messages/${id}`); const unread = !!cur && thread(cur.id).some((g) => g.from === cur.id && !g.read);
  useEffect(() => { if (unread && to) act((d) => { for (const g of d.messages) if (g.from === to && g.to === me) g.read = true; }); }, [unread, to, me]);
  if (!people.length) return <Empty title="Aucune conversation"><Go to="/communaute" look="quiet">Trouver des membres</Go></Empty>;
  return <div className="grid gap-5 lg:grid-cols-[17rem_1fr]"><ul className={cx("space-y-1", cur && "max-lg:hidden")}>{people.map((m) => { const t = thread(m.id), un = t.some((g) => g.from === m.id && !g.read); return <li key={m.id}><button type="button" onClick={() => open(m.id)} aria-pressed={cur?.id === m.id} className={cx("flex w-full items-center gap-3 rounded-xl p-3 text-left hover:bg-sand", cur?.id === m.id && "bg-sand")}><Avatar m={m} size={42} /><span className="flex-1"><span className="block font-semibold">{m.firstName} {m.lastName}</span><span className="block truncate text-sm text-ink/70">{t.at(-1)?.body ?? "Nouvelle connexion"}</span></span>{un && <Tag tone="ok">Nouveau</Tag>}</button></li>; })}</ul>
    {cur ? <div className="panel flex min-h-[26rem] flex-col"><div className="mb-4 flex items-center justify-between gap-3 border-b border-ink/15 pb-3"><A className="font-display text-lg font-semibold hover:text-azur" to={`/communaute/${cur.id}`}>{cur.firstName} {cur.lastName}</A><Btn look="quiet" className="lg:hidden" onClick={() => go("/espace-membre/messages")}>Conversations</Btn></div><ol className="flex-1 space-y-3" aria-live="polite">{thread(cur.id).map((g) => <li key={g.id} className={cx("max-w-[85%] w-fit rounded-2xl px-4 py-2.5", g.from === me ? "ml-auto bg-night text-paper" : "bg-sand")}><p className="whitespace-pre-wrap break-words">{g.body}</p><p className="mt-1 text-xs opacity-75">{shortDate(g.at)}, {g.at.slice(11)}</p></li>)}</ol>
      <form className="mt-5 flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); if (act((d) => send(d, me, cur.id, text))) setText(""); }}><label htmlFor="msg" className="sr-only">Votre message</label><textarea id="msg" rows={2} maxLength={2000} className="input" placeholder="Votre message" value={text} onChange={(e) => setText(e.target.value)} /><Btn type="submit" disabled={!text.trim()}>Envoyer</Btn></form>{cur.demo && <div className="mt-3 flex flex-wrap items-center gap-x-3"><Note>Profil fictif : personne ne lit ces messages.</Note><Btn look="quiet" onClick={() => act((d) => { d.messages.push({ id: uid("g"), from: cur.id, to: me, body: "Merci pour votre message ! On en parle au prochain petit-déjeuner ? (réponse simulée)", at: stamp(d), read: true }); })}>Simuler une réponse</Btn></div>}</div> : <div className="max-lg:hidden"><Empty title="Choisissez une conversation" /></div>}</div>;
}
