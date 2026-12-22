import "server-only";
import { elevated, withUser } from "./db";
import type { CurrentUser } from "./auth";
import { DomainError } from "./errors";

export const CHANNELS = ["direction", "hr", "sales", "operations", "site", "training", "support"] as const;
export type Announcement = { id: string; channel: string; title: string; body: string; unit_name: string; published_at: Date; requires_ack: boolean; read_at: Date | null; mine: boolean; reads: number | null; audience: number | null };
export const listAnnouncements = (u: CurrentUser, limit = 50) => withUser(u.id, async (tx) => {
  const rows = await tx<Announcement[]>`select a.id, a.channel, a.title, a.body, o.name unit_name, a.published_at, a.requires_ack, a.author_id = app.uid() mine,
    (select at from announcement_reads r where r.announcement_id = a.id and r.user_id = app.uid()) read_at,
    case when a.author_id = app.uid() and a.requires_ack then (select count(*)::int from announcement_reads r where r.announcement_id = a.id) end "reads",
    case when a.author_id = app.uid() and a.requires_ack then (select count(*)::int from employees e join org_units d on d.id = e.org_unit_id where d.path <@ o.path and e.status = 'active' and e.user_id is not null) end audience
    from announcements a join org_units o on o.id = a.org_unit_id order by a.published_at desc limit ${limit}`;
  return rows;
});
export async function publishAnnouncement(u: CurrentUser, i: { unitId: string; channel: string; title: string; body: string; requiresAck: boolean }) {
  return withUser(u.id, async (tx) => {
    const [a] = await tx<{ id: string }[]>`insert into announcements (org_unit_id, channel, title, body, requires_ack, author_id) values (${i.unitId}, ${i.channel}, ${i.title}, ${i.body}, ${i.requiresAck}, ${u.id}) returning id`;
    await tx`select app.audit('announcement.publish', 'announcement', ${a!.id}, ${i.unitId}, ${tx.json({ title: i.title })})`;
    // one set-based insert, whatever the size of the audience
    const r = await elevated(tx, (s) => s`insert into notifications (user_id, kind, params, link) select e.user_id, 'announcement', ${s.json({ title: i.title })}, '/messages'
      from employees e join org_units o on o.id = e.org_unit_id join org_units t on t.id = ${i.unitId} join users x on x.id = e.user_id where o.path <@ t.path and e.status = 'active' and x.status = 'active' and x.id <> ${u.id}`);
    return r.count;
  });
}
export const ackAnnouncement = (u: CurrentUser, id: string) => withUser(u.id, async (tx) => { await tx`insert into announcement_reads (announcement_id, user_id) values (${id}, ${u.id}) on conflict do nothing`; });
export async function deleteAnnouncement(u: CurrentUser, id: string) {
  await withUser(u.id, async (tx) => {
    const [a] = await tx<{ org_unit_id: string; title: string }[]>`delete from announcements where id = ${id} returning org_unit_id, title`;
    if (!a) throw new DomainError("forbidden");
    await tx`select app.audit('announcement.delete', 'announcement', ${id}, ${a.org_unit_id}, ${tx.json({ title: a.title })})`;
  });
}
export const listNotifications = (u: CurrentUser, limit = 60) => withUser(u.id, (tx) => tx<{ id: string; kind: string; params: Record<string, string | number>; link: string | null; created_at: Date; read_at: Date | null }[]>`select id, kind, params, link, created_at, read_at from notifications order by created_at desc limit ${limit}`);
export const markAllRead = (u: CurrentUser) => withUser(u.id, async (tx) => { await tx`update notifications set read_at = now() where user_id = ${u.id} and read_at is null`; });
/** Counters of the navigation, in one round trip. */
export const badges = (u: CurrentUser) => withUser(u.id, async (tx) => (await tx<{ notifications: number; tasks: number; chats: number }[]>`
  select (select count(*)::int from notifications where user_id = app.uid() and read_at is null) notifications, (select count(*)::int from tasks where status = 'open') tasks,
    (select count(*)::int from conversation_members m join conversations c on c.id = m.conversation_id where m.user_id = app.uid() and c.last_at > m.last_read_at) chats`)[0]!);
