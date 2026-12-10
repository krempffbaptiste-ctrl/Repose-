import { z } from "zod";
import { getCurrentUser } from "@/server/auth";
import { withUser } from "@/server/db";

const schema = z.object({ endpoint: z.string().url().startsWith("https://").max(1000), keys: z.object({ p256dh: z.string().max(200), auth: z.string().max(100) }) });

export async function POST(req: Request) {
  const u = await getCurrentUser();
  if (!u) return new Response("Unauthorized", { status: 401 });
  if (req.headers.get("origin") && new URL(req.headers.get("origin")!).host !== req.headers.get("host")) return new Response("Forbidden", { status: 403 });
  const p = schema.safeParse(await req.json().catch(() => null));
  if (!p.success) return new Response("Bad request", { status: 400 });
  await withUser(u.id, (tx) => tx`insert into push_subscriptions (user_id, endpoint, keys) values (${u.id}, ${p.data.endpoint}, ${tx.json(p.data.keys)})
    on conflict (endpoint) do update set keys = excluded.keys where push_subscriptions.user_id = ${u.id}`);
  return Response.json({ ok: true, sending: false });
}
