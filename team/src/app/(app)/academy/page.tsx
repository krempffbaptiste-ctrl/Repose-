import Link from "next/link";
import { requireUser } from "@/server/auth";
import { myAcademy } from "@/server/academy";
import { getI18n } from "@/i18n/server";
import { Badge, Card, Empty, PageHeader } from "@/components/ui";
import { addDays, fmtDate, today } from "@/lib/time";

export default async function Academy() {
  const u = await requireUser(); const { t, locale } = await getI18n(); const a = await myAcademy(u); const day = today(u.timezone);
  return <><PageHeader title={t("nav.academy")} sub={t("aca.sub")} /><div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
    <Card title={t("aca.courses")}>{a.courses.length ? <ul className="divide-y divide-line">{a.courses.map((c) => <li key={c.id}><Link href={`/academy/${c.id}`} className="flex min-h-14 flex-wrap items-center justify-between gap-3 py-2 hover:underline"><span><span className="block font-medium">{c.title}</span><span className="text-sm text-muted">{c.completed_on ? t("aca.completed", { date: fmtDate(c.completed_on, locale) }) : t("aca.not_done")}{c.expires_on && ` · ${t("aca.valid_until", { date: fmtDate(c.expires_on, locale) })}`}</span></span>{c.up_to_date ? <Badge tone="ok">{t("aca.ok")}</Badge> : c.is_required ? <Badge tone="warn">{t("aca.required")}</Badge> : <Badge>{t("aca.optional")}</Badge>}</Link></li>)}</ul> : <Empty>{t("aca.none")}</Empty>}</Card>
    <Card title={t("aca.certs")} className="self-start">{a.certifications.length ? <ul className="divide-y divide-line text-sm">{a.certifications.map((c) => <li key={c.id} className="flex items-center justify-between gap-3 py-3"><span><span className="block font-medium">{c.title}</span><span className="text-muted">{[c.number, c.expires_on && t("aca.valid_until", { date: fmtDate(c.expires_on, locale) })].filter(Boolean).join(" · ")}</span></span>{c.expires_on && <Badge tone={c.expires_on < day ? "bad" : c.expires_on <= addDays(day, 60) ? "warn" : "ok"}>{t(c.expires_on < day ? "aca.expired" : c.expires_on <= addDays(day, 60) ? "aca.soon" : "aca.ok")}</Badge>}</li>)}</ul> : <Empty>{t("aca.no_certs")}</Empty>}</Card></div></>;
}
