import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { resources } from "@/content/resources";
type P = { params: Promise<{ slug: string }> };
const find = async (p: P) => { const { slug } = await p.params; return resources.find((r) => r.slug === slug); };
export async function generateMetadata(p: P): Promise<Metadata> { const r = await find(p); return r ? { title: r.title, description: r.summary } : {}; }
export default async function Page(p: P) {
  const r = await find(p);
  if (!r) notFound();
  return (
    <article>
      <header className="page-head"><div className="wrap"><p><Link href="/ressources">Toutes les ressources</Link></p><h1>{r.title}</h1><p className="lead">{r.summary}</p></div></header>
      <div className="wrap band prose reading">{r.body.map((b, i) => "h" in b ? <h2 key={i}>{b.h}</h2> : "p" in b ? <p key={i}>{b.p}</p> : "ul" in b ? <ul key={i}>{b.ul.map((x) => <li key={x}>{x}</li>)}</ul> : <p key={i} className="notice">{b.note}</p>)}
        <p><Link className="btn" href="/candidater">Demander un diagnostic gratuit</Link></p></div>
    </article>
  );
}
