import { Submit } from "@/components/form";
import { Pill } from "@/components/shell";
import { dateTime } from "@/lib/labels";
import { requireAdmin } from "@/server/auth";
import { db } from "@/server/db";
import { handleMessage } from "../actions";
type M = { id: string; name: string; email: string; subject: string; body: string; handled_at: Date | null; created_at: Date };
export default async function Page() {
  await requireAdmin();
  const rows = await db()<M[]>`select * from messages order by handled_at is not null, created_at desc limit 200`;
  return <><h1>Messages</h1>{rows.length ? rows.map((m) => <article className="card" key={m.id}><header className="row"><h2>{m.subject}</h2><Pill tone={m.handled_at ? "ok" : "new"}>{m.handled_at ? "Traité" : "À traiter"}</Pill></header><p className="fine">{m.name}, <a href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject}`)}`}>{m.email}</a>, {dateTime(m.created_at)}</p><p className="pre">{m.body}</p><form action={handleMessage}><input type="hidden" name="id" value={m.id} /><Submit className="btn small ghost">{m.handled_at ? "Remettre à traiter" : "Marquer comme traité"}</Submit></form></article>) : <div className="empty"><h2>Aucun message</h2><p>Les messages du formulaire de contact arriveront ici.</p></div>}</>;
}
