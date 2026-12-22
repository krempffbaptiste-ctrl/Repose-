import "server-only";
import { withUser } from "./db";
import type { CurrentUser } from "./auth";
import { DomainError } from "./errors";

/** Private conversations: RLS shows them to their members only. No role, not even the founder's, can read the others. */
export type Conversation = { id: string; title: string | null; names: string[]; last_at: Date; unread: boolean; preview: string | null };
export const listConversations = (u: CurrentUser) => withUser(u.id, (tx) => tx<Conversation[]>`select c.id, c.title, c.last_at, c.last_at > m.last_read_at unread,
    (select array_agg(p.name order by p.name) from app.conversation_people() p where p.conversation_id = c.id and p.user_id <> app.uid()) names,
    (select case when x.deleted_at is null then left(x.body, 90) end from chat_messages x where x.conversation_id = c.id order by x.id desc limit 1) preview
  from conversations c join conversation_members m on m.conversation_id = c.id and m.user_id = app.uid() order by c.last_at desc limit 100`);
export const directory = (u: CurrentUser, q: string) => withUser(u.id, (tx) => tx<{ user_id: string; name: string; job_title: string }[]>`select * from app.directory(${q.trim() || null})`);
export const startConversation = (u: CurrentUser, users: string[], title: string | null) => withUser(u.id, async (tx) => (await tx<{ id: string }[]>`select app.start_conversation(${users}::uuid[], ${title}) id`)[0]!.id);
export const openConversation = (u: CurrentUser, id: string) => withUser(u.id, async (tx) => {
  const [c] = await tx<{ id: string; title: string | null }[]>`select id, title from conversations where id = ${id}`;
  if (!c) return null;
  const people = await tx<{ user_id: string; name: string }[]>`select user_id, name from app.conversation_people() where conversation_id = ${id} order by name`;
  const messages = await tx<{ id: string; author_id: string | null; body: string | null; at: Date }[]>`select * from (select id, author_id, case when deleted_at is null then body end body, at from chat_messages where conversation_id = ${id} order by id desc limit 200) x order by id`;
  await tx`update conversation_members set last_read_at = now() where conversation_id = ${id} and user_id = app.uid()`;
  return { ...c, people, messages };
});
export async function sendMessage(u: CurrentUser, id: string, body: string) {
  await withUser(u.id, async (tx) => {
    await tx`insert into chat_messages (conversation_id, author_id, body) values (${id}, ${u.id}, ${body})`;
    await tx`update conversation_members set last_read_at = now() where conversation_id = ${id} and user_id = app.uid()`;
  });
}
/** The text is really erased, not just hidden. */
export async function deleteMessage(u: CurrentUser, id: string) {
  await withUser(u.id, async (tx) => { if ((await tx`update chat_messages set body = '-', deleted_at = now() where id = ${id} and author_id = app.uid() and deleted_at is null`).count !== 1) throw new DomainError("forbidden"); });
}
