import Link from "next/link";
import type { Session } from "@/server/clock";
import type { Key, T } from "@/i18n";
import { fmtDate, hm, localTime } from "@/lib/time";
import { Badge, Table, Td } from "./ui";
export function SessionsTable({ sessions, t, locale, fixHref }: { sessions: Session[]; t: T; locale: string; fixHref?: (id: string) => string }) {
  return <Table label={t("clock.sessions")} head={[t("ui.date"), t("clock.start"), t("clock.end"), t("clock.break"), t("clock.worked"), t("clock.source"), ""]}>{sessions.map((s) => <tr key={s.id}>
    <Td className="font-medium first-letter:uppercase">{fmtDate(s.work_date, locale, { weekday: "short", day: "numeric", month: "short" })}</Td><Td className="tnum">{localTime(s.started_at, s.timezone)}</Td><Td className="tnum">{s.ended_at ? localTime(s.ended_at, s.timezone) : <Badge tone={s.status === "incomplete" ? "bad" : "info"}>{t(`clock.session.${s.status}` as Key)}</Badge>}</Td>
    <Td className="tnum">{s.break_minutes} min</Td><Td className="tnum font-semibold">{s.minutes === null ? "—" : hm(s.minutes)}</Td><Td>{t(`clock.source.${s.source}` as Key)}</Td><Td>{fixHref && s.status !== "open" && <Link href={fixHref(s.id)} className="inline-flex min-h-11 items-center text-sky underline lg:min-h-0">{t("clock.fix")}</Link>}</Td></tr>)}</Table>;
}
