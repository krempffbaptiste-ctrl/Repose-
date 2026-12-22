import Link from "next/link";
import { Logo } from "./logo";
import { signOut } from "@/app/espace/actions";
import type { User } from "@/server/auth";
export function Shell({ user, links, children }: { user: User; links: [string, string][]; children: React.ReactNode }) {
  return (
    <div className="app">
      <header className="head"><div className="wrap head-in"><Link href="/"><Logo /></Link>
        <nav className="app-nav" aria-label="Espace">{links.map(([h, l]) => <Link key={h} href={h}>{l}</Link>)}<span className="who">{user.name}</span><form action={signOut}><button className="linkish">Se déconnecter</button></form></nav></div></header>
      <main className="wrap app-main">{children}</main>
    </div>
  );
}
export const Pill = ({ tone = "", children }: { tone?: string; children: React.ReactNode }) => <span className={`pill ${tone}`}>{children}</span>;
