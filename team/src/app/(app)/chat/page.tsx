import Link from "next/link";
import { requireUser } from "@/server/auth";
import { directory, listConversations } from "@/server/chat";
import { getI18n } from "@/i18n/server";
import { ActionForm } from "@/components/forms";
import { Badge, btn, Card, cx, Empty, Field, PageHeader } from "@/components/ui";
import { fmtInstant } from "@/lib/time";
import { startChatAction } from "../../actions";

export default async function Chat({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const u = await requireUser(); const { t, locale } = await getI18n(); const q = ((await searchParams).q ?? "").slice(0, 80); const [list, people] = await Promise.all([listConversations(u), directory(u, q)]);
  return <><PageHeader title={t("nav.chat")} sub={t("chat.sub")} /><div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
    <Card title={t("chat.conversations")}>{list.length ? <ul className="divide-y divide-line">{list.map((c) => <li key={c.id}><Link href={`/chat/${c.id}`} className="flex min-h-14 items-center justify-between gap-3 py-2 hover:underline"><span className="min-w-0"><span className={cx("block truncate", c.unread ? "font-semibold" : "font-medium")}>{c.title ?? c.names?.join(", ") ?? "—"}</span><span className="block truncate text-sm text-muted">{c.preview ?? "…"}</span></span><span className="shrink-0 text-right text-xs text-muted">{fmtInstant(c.last_at, locale, u.timezone, { dateStyle: "short", timeStyle: "short" })}{c.unread && <span className="mt-1 block"><Badge tone="info">{t("chat.new")}</Badge></span>}</span></Link></li>)}</ul> : <Empty>{t("chat.none")}</Empty>}</Card>
    <Card title={t("chat.start")} className="self-start"><form className="mb-3 flex items-end gap-2"><Field label={t("chat.search")} className="grow"><input className="field" name="q" defaultValue={q} maxLength={80} /></Field><button className={btn("ghost")}>{t("ui.search")}</button></form>
      {people.length ? <ActionForm action={startChatAction} submit={t("chat.write")}><ul className="max-h-72 overflow-y-auto border-y border-line" tabIndex={0} aria-label={t("chat.people")}>{people.map((p) => <li key={p.user_id}><label className="flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" name="user" value={p.user_id} className="size-5 accent-sky lg:size-4" /><span>{p.name}<span className="block text-xs text-muted">{p.job_title}</span></span></label></li>)}</ul><Field label={t("chat.title")} hint={t("chat.title_hint")} className="mt-3"><input className="field" name="title" maxLength={120} /></Field></ActionForm> : <Empty>{t("chat.nobody")}</Empty>}</Card></div>
    <p className="mt-4 text-xs text-muted">{t("chat.privacy")}</p></>;
}
