import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/server/auth";
import { openConversation } from "@/server/chat";
import { getI18n } from "@/i18n/server";
import { AutoRefresh } from "@/components/auto-refresh";
import { ActionForm } from "@/components/forms";
import { Card, cx, Empty, Field, PageHeader } from "@/components/ui";
import { fmtInstant } from "@/lib/time";
import { deleteChatAction, sendChatAction } from "../../../actions";

export default async function Conversation({ params }: { params: Promise<{ id: string }> }) {
  const u = await requireUser(); const { id } = await params; const { t, locale } = await getI18n(); const c = /^[0-9a-f-]{36}$/.test(id) ? await openConversation(u, id) : null; if (!c) notFound();
  const names = new Map(c.people.map((p) => [p.user_id, p.name])); const others = c.people.filter((p) => p.user_id !== u.id).map((p) => p.name).join(", ");
  return <><PageHeader title={c.title ?? others} sub={c.title ? others : undefined}><Link href="/chat" className="inline-flex min-h-11 items-center text-sm text-sky underline">{t("chat.back")}</Link></PageHeader><Card>
    <ol className="max-h-[55vh] space-y-3 overflow-y-auto" tabIndex={0} aria-label={t("chat.messages")}>{c.messages.length === 0 && <li><Empty>{t("chat.empty")}</Empty></li>}{c.messages.map((m) => { const mine = m.author_id === u.id; return <li key={m.id} className={cx("flex flex-col", mine ? "items-end" : "items-start")}><span className="text-xs text-muted">{!mine && `${names.get(m.author_id ?? "") ?? "—"} · `}{fmtInstant(m.at, locale, u.timezone, { dateStyle: "short", timeStyle: "short" })}</span>
      <p className={cx("mt-0.5 max-w-[85%] rounded-xl px-3 py-2 text-sm break-words whitespace-pre-line", m.body === null ? "bg-canvas text-muted italic" : mine ? "bg-sky text-white" : "bg-sky-soft")}>{m.body ?? t("chat.deleted")}</p>{mine && m.body !== null && <details className="text-xs"><summary className="min-h-6 cursor-pointer text-muted">{t("chat.options")}</summary><ActionForm inline action={deleteChatAction} submit={t("ui.delete")} variant="danger" hidden={{ id: m.id }} /></details>}</li>; })}</ol><AutoRefresh seconds={10} last={c.messages.at(-1)?.id ?? ""} />
    <ActionForm action={sendChatAction} submit={t("ui.send")} resetOnOk hidden={{ id }} className="mt-4 border-t border-line pt-4"><Field label={t("chat.message")}><textarea className="field" name="body" rows={2} maxLength={4000} required /></Field></ActionForm></Card></>;
}
