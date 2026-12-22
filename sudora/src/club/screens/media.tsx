"use client";
import { useState } from "react";
import { useClub } from "../store";
import { ARTICLE_KIND } from "../labels";
import { fullDate } from "../format";
import { A } from "../nav";
import { DemoTag, Empty, Go, Note, PageHead, Photo, Section, Segments, Tag } from "../ui";
import { NotFound } from "./misc";
import type { Article, ArticleKind } from "../types";

const published = (l: Article[]) => l.filter((a) => a.status === "publie").sort((a, b) => b.at.localeCompare(a.at));
export function Media() {
  const s = useClub(); const [k, setK] = useState<"" | ArticleKind>(""); const list = published(s.articles).filter((a) => !k || a.kind === k), [first, ...rest] = list;
  return <><PageHead title="SUDORA Media" intro="Des parcours racontés sans vernis : les décisions, les doutes et les chiffres vérifiés avec les personnes concernées." photo="plateau" />
    <Section><div className="mb-8 flex flex-wrap items-center justify-between gap-4"><Segments label="Format" value={k} onChange={setK} options={[["", "Tout"], ...(Object.entries(ARTICLE_KIND) as [ArticleKind, string][])]} />{list.some((a) => a.demo) && <Note>Exemples de formats. Personnages et propos fictifs.</Note>}</div>
      {first ? <><A to={`/media/${first.id}`} className="group grid items-center gap-6 lg:grid-cols-[1.6fr_1fr] lg:gap-12"><Photo name={first.photo} className="aspect-[16/9] w-full rounded-xl" /><span><span className="text-ink/75">{ARTICLE_KIND[first.kind]}, {fullDate(first.at)}</span><span className="h2 mt-2 block group-hover:text-azur">{first.title}</span><span className="mt-3 block text-lg text-ink/80">{first.summary}</span></span></A>
        <ul className="mt-14 grid gap-x-8 gap-y-12 sm:grid-cols-2">{rest.map((a) => <li key={a.id}><A to={`/media/${a.id}`} className="group block"><Photo name={a.photo} className="aspect-[3/2] w-full rounded-xl" /><span className="mt-3 block text-ink/75">{ARTICLE_KIND[a.kind]}, {fullDate(a.at)}</span><span className="mt-1 block font-display text-2xl font-medium leading-tight group-hover:text-azur">{a.title}</span><span className="mt-2 block text-ink/80">{a.summary}</span></A></li>)}</ul></> : <Empty title="Rien à lire dans ce format pour l’instant" />}</Section>
    <Section title="Votre histoire mérite d’être racontée ?" tone="deep" intro="Les portraits commencent par une conversation au club. Rien n’est publié sans relecture et accord écrit de la personne."><Go to="/inscription" look="ivory">Rejoindre SUDORA</Go></Section></>;
}
export function ArticlePage({ id }: { id: string }) {
  const s = useClub(); const admin = s.members.find((m) => m.id === s.me)?.role === "admin"; const a = s.articles.find((x) => x.id === id && (x.status === "publie" || admin)); if (!a) return <NotFound what="Ce contenu n’existe pas ou n’est pas publié." to="/media" label="Voir SUDORA Media" />;
  const play = a.kind === "podcast" || a.kind === "video";
  return <article className="band"><div className="mx-auto max-w-3xl"><A className="link" to="/media">SUDORA Media</A><div className="mt-6 flex flex-wrap gap-2"><Tag tone="deep">{ARTICLE_KIND[a.kind]}</Tag>{a.status === "brouillon" && <Tag tone="warn">Brouillon</Tag>}{a.demo && <DemoTag label="Contenu fictif" />}</div><h1 className="h1 mt-4">{a.title}</h1><p className="mt-4 text-xl text-ink/80">{a.summary}</p><p className="mt-3 text-ink/70">{fullDate(a.at)}</p></div>
    <Photo name={a.photo} eager className="mx-auto mt-10 aspect-[2/1] w-full max-w-5xl rounded-xl" />
    <div className="mx-auto mt-10 max-w-[65ch] space-y-5 text-lg">{play && (a.mediaUrl ? <a className="btn btn-primary" href={a.mediaUrl} target="_blank" rel="noopener noreferrer">{a.kind === "podcast" ? "Écouter l’épisode" : "Voir la vidéo"}</a> : <p className="rounded-xl bg-sand px-5 py-4 text-base">{a.kind === "podcast" ? "Aucun enregistrement n’est encore disponible." : "Aucune vidéo n’est encore disponible."}</p>)}{a.body.split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)}</div></article>;
}
