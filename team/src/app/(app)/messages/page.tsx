import Link from "next/link";
import { requireUser } from "@/server/auth";
import { CHANNELS, listAnnouncements, listNotifications } from "@/server/messages";
import { scopedUnits } from "@/server/org";
import { getI18n } from "@/i18n/server";
import { hasKey, type Key } from "@/i18n";
import { ActionForm } from "@/components/forms";
import { Badge, Card, Check, cx, Empty, Field, PageHeader, UnitSelect } from "@/components/ui";
import { fmtInstant, isIsoDate, fmtDate } from "@/lib/time";
import { ackAnnouncementAction, announceAction, deleteAnnouncementAction, readAllAction } from "../../actions";

export default async function Messages() {
  const u = await requireUser(); const { t, locale } = await getI18n();
  const [news, notes, units] = await Promise.all([listAnnouncements(u), listNotifications(u), u.perms.has("announcements.publish") ? scopedUnits(u, "announcements.publish") : []]);
  return <>
    <PageHeader title={t("nav.messages")} sub={t("msg.sub")} />
    <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
      <div className="space-y-4">
        {units.length > 0 && <Card><details><summary className="flex min-h-11 cursor-pointer items-center font-semibold text-sky">{t("msg.new")}</summary><ActionForm action={announceAction} submit={t("msg.publish")} resetOnOk className="mt-3 space-y-3"><div className="grid gap-3 sm:grid-cols-2"><Field label={t("msg.audience")} hint={t("msg.audience_hint")}><UnitSelect units={units} name="unitId" value={units[0]!.id} required /></Field><Field label={t("msg.channel")}><select name="channel" className="field">{CHANNELS.map((c) => <option key={c} value={c}>{t(`channel.${c}` as Key)}</option>)}</select></Field></div>
          <Field label={t("ui.title")}><input className="field" name="title" maxLength={160} required /></Field><Field label={t("msg.body")}><textarea className="field" name="body" maxLength={5000} rows={5} required /></Field><Check name="requiresAck" label={t("msg.require_ack")} /></ActionForm></details></Card>}
        <h2 className="font-semibold">{t("msg.announcements")}</h2>
        {news.length === 0 && <Card><Empty>{t("msg.none")}</Empty></Card>}
        {news.map((a) => <Card key={a.id} id={`a-${a.id}`}><div className="flex flex-wrap items-center gap-2 text-xs text-muted"><Badge tone="info">{t(`channel.${a.channel}` as Key)}</Badge><span>{a.unit_name}</span><span>{fmtInstant(a.published_at, locale, u.timezone)}</span></div>
          <h3 className="mt-2 text-lg font-semibold">{a.title}</h3><p className="mt-1 text-sm leading-relaxed whitespace-pre-line">{a.body}</p>
          <div className="mt-3 flex flex-wrap items-center gap-3">{a.requires_ack && !a.mine && (a.read_at ? <Badge tone="ok">{t("msg.acked", { date: fmtInstant(a.read_at, locale, u.timezone) })}</Badge> : <ActionForm inline action={ackAnnouncementAction} submit={t("msg.ack")} hidden={{ id: a.id }} />)}
            {a.reads !== null && <span className="text-sm text-muted">{t("msg.reads", { reads: a.reads, audience: a.audience ?? 0 })}</span>}{a.mine && <ActionForm inline action={deleteAnnouncementAction} submit={t("ui.delete")} variant="danger" confirm={t("msg.delete_confirm")} hidden={{ id: a.id }} />}</div></Card>)}
      </div>
      <Card title={t("msg.notifications")} action={notes.some((n) => !n.read_at) ? <ActionForm inline action={readAllAction} submit={t("msg.read_all")} variant="ghost" /> : undefined} className="self-start">
        {notes.length ? <ul className="divide-y divide-line">{notes.map((n) => {
          const key = `notif.${n.kind}`; const params = Object.fromEntries(Object.entries(n.params).map(([k, v]) => [k, isIsoDate(v) ? fmtDate(v, locale) : v]));
          const body = <><span className={cx("block text-sm", !n.read_at && "font-semibold")}>{hasKey(key) ? t(key, params) : n.kind}</span><span className="text-xs text-muted">{fmtInstant(n.created_at, locale, u.timezone)}</span></>;
          return <li key={n.id} className="py-2.5">{n.link ? <Link href={n.link} className="block hover:underline">{body}</Link> : body}</li>;
        })}</ul> : <Empty>{t("msg.no_notifications")}</Empty>}</Card>
    </div>
    <p className="mt-6 text-sm"><Link href="/chat" className="inline-flex min-h-11 items-center text-sky underline">{t("nav.chat")}</Link></p>
  </>;
}
