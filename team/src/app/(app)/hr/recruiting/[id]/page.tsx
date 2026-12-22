import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePerm } from "@/server/auth";
import { getJob, STAGES } from "@/server/recruiting";
import { getI18n } from "@/i18n/server";
import type { Key } from "@/i18n";
import { ActionForm } from "@/components/forms";
import { Badge, btn, Card, Empty, Field, PageHeader, type Tone } from "@/components/ui";
import { fmtDate, fmtInstant } from "@/lib/time";
import { applicantAction, eraseApplicantAction, jobStatusAction, moveApplicantAction } from "../../../../actions";

const TONE: Record<string, Tone> = { new: "neutral", interview: "info", offer: "warn", hired: "ok", rejected: "bad" };
export default async function JobPage({ params }: { params: Promise<{ id: string }> }) {
  const u = await requirePerm("recruiting.manage"); const { id } = await params; const { t, locale } = await getI18n(); const d = /^[0-9a-f-]{36}$/.test(id) ? await getJob(u, id) : null; if (!d) notFound(); const open = d.job.status === "open";
  return <><PageHeader title={d.job.title} sub={`${d.job.unit_name} · ${t(`contract.${d.job.contract_type}` as Key)}`}><ActionForm inline action={jobStatusAction} submit={t(open ? "rec.close" : "rec.reopen")} variant="ghost" hidden={{ id, open: String(!open) }} /></PageHeader>
    {d.job.description && <p className="mb-4 max-w-prose text-sm whitespace-pre-line">{d.job.description}</p>}<div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
    <div className="space-y-4">{d.candidates.length === 0 && <Card><Empty>{t("rec.no_candidates")}</Empty></Card>}{d.candidates.map((c) => <Card key={c.id} title={`${c.first_name} ${c.last_name}`} action={<Badge tone={TONE[c.stage]}>{t(`rec.stage.${c.stage}` as Key)}</Badge>}>
      <p className="text-sm text-muted">{[c.email, c.phone, c.source].filter(Boolean).join(" · ")}</p><p className="text-xs text-muted">{t("rec.erased_on", { date: fmtDate(c.delete_after, locale) })}</p>
      <ul className="mt-2 space-y-1 border-l-2 border-line pl-3 text-sm">{d.events.filter((e) => e.candidate_id === c.id).slice(0, 6).map((e, i) => <li key={i}><span className="text-muted">{fmtInstant(e.at, locale, u.timezone, { dateStyle: "medium" })}</span> {e.stage && t(`rec.stage.${e.stage}` as Key)}{e.stage && e.note && " : "}{e.note}</li>)}</ul>
      <ActionForm action={moveApplicantAction} submit={t("ui.save")} variant="ghost" hidden={{ id: c.id }} className="mt-3"><div className="grid gap-3 sm:grid-cols-[1fr_2fr]"><Field label={t("rec.step")}><select name="stage" defaultValue={c.stage} className="field">{STAGES.map((s) => <option key={s} value={s}>{t(`rec.stage.${s}` as Key)}</option>)}</select></Field><Field label={t("rec.note")}><input className="field" name="note" maxLength={2000} /></Field></div></ActionForm>
      <div className="mt-3 flex flex-wrap items-center gap-3">{c.stage === "hired" && u.perms.has("employees.manage") && <Link className={btn("primary")} href={`/hr/employees/new?candidate=${c.id}`}>{t("rec.create_file")}</Link>}<ActionForm inline action={eraseApplicantAction} submit={t("rec.erase")} variant="danger" confirm={t("rec.erase_confirm")} hidden={{ id: c.id }} /></div></Card>)}</div>
    {open && <Card title={t("rec.add")} className="self-start"><ActionForm action={applicantAction} submit={t("ui.add")} resetOnOk hidden={{ jobId: id }} className="space-y-3"><div className="grid grid-cols-2 gap-3"><Field label={t("emp.first_name")}><input className="field" name="firstName" maxLength={80} required /></Field><Field label={t("emp.last_name")}><input className="field" name="lastName" maxLength={80} required /></Field></div><Field label={t("rec.email")}><input className="field" type="email" name="email" /></Field><Field label={t("rec.phone")}><input className="field" name="phone" maxLength={40} /></Field><Field label={t("rec.source")}><input className="field" name="source" maxLength={120} /></Field><Field label={t("rec.keep")} hint={t("rec.keep_hint")}><input className="field" type="number" name="keepMonths" min={1} max={24} defaultValue={24} required /></Field></ActionForm></Card>}</div></>;
}
