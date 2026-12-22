import type { Doc } from "@/server/documents";
import type { Key, T } from "@/i18n";
import { ackDocumentAction, archiveDocumentAction } from "@/app/actions";
import { fmtDate } from "@/lib/time";
import { ActionForm } from "./forms";
import { Badge, Empty } from "./ui";
export function DocList({ docs, t, locale, ack, archive }: { docs: Doc[]; t: T; locale: string; ack?: boolean; archive?: boolean }) {
  if (!docs.length) return <Empty>{t("doc.none")}</Empty>;
  return <ul className="divide-y divide-line">{docs.map((d) => <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5"><div className="min-w-0"><a href={`/api/documents/${d.id}`} className="inline-flex min-h-11 items-center font-medium text-sky underline underline-offset-2 lg:min-h-0">{d.title}</a><p className="text-xs text-muted">{t(`doc.cat.${d.category}` as Key)} · {Math.max(1, Math.round(d.size / 1024))} Ko · {fmtDate(d.created_at.toISOString().slice(0, 10), locale)}{d.expires_on && ` · ${t("doc.expires", { date: fmtDate(d.expires_on, locale) })}`}</p></div>
    <div className="flex items-center gap-2">{ack && d.requires_ack && (d.acked ? <Badge tone="ok">{t("doc.acked")}</Badge> : <ActionForm inline action={ackDocumentAction} submit={t("doc.ack")} hidden={{ id: d.id }} />)}{archive && <ActionForm inline action={archiveDocumentAction} submit={t("ui.archive")} variant="ghost" confirm={t("doc.archive_confirm")} hidden={{ id: d.id }} />}</div></li>)}</ul>;
}
