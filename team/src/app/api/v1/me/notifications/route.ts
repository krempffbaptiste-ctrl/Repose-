import { apiUser, handle } from "@/server/api";
import { listNotifications, markAllRead } from "@/server/messages";
export const GET = (req: Request) => handle(async () => ({ notifications: (await listNotifications(await apiUser(req))).map((n) => ({ id: n.id, kind: n.kind, params: n.params, link: n.link, createdAt: n.created_at, readAt: n.read_at })) }));
export const POST = (req: Request) => handle(async () => { await markAllRead(await apiUser(req)); return { ok: true }; });
