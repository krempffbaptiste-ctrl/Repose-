import { notFound } from "next/navigation";
import { requireUser } from "@/server/auth";
import { getCourse } from "@/server/academy";
import { getI18n } from "@/i18n/server";
import { ActionForm } from "@/components/forms";
import { Card, Notice, PageHeader } from "@/components/ui";
import { fmtDate } from "@/lib/time";
import { submitCourseAction } from "../../../actions";

export default async function CoursePage({ params }: { params: Promise<{ id: string }> }) {
  const u = await requireUser(); const { id } = await params; const { t, locale } = await getI18n(); const c = /^[0-9a-f-]{36}$/.test(id) ? await getCourse(u, id) : null; if (!c) notFound();
  return <><PageHeader title={c.title} />{c.up_to_date && <div className="mb-4"><Notice tone="ok">{t("aca.completed", { date: fmtDate(c.completed_on!, locale) })}</Notice></div>}
    <Card><p className="max-w-prose leading-relaxed whitespace-pre-line">{c.body}</p></Card>
    {u.employeeId && <Card title={t(c.questions.length ? "aca.quiz" : "aca.finish")} className="mt-4"><ActionForm action={submitCourseAction} submit={t(c.questions.length ? "aca.submit" : "aca.confirm_read")} hidden={{ courseId: c.id, count: String(c.questions.length) }}>
      <div className="space-y-5">{c.questions.map((q, i) => <fieldset key={i}><legend className="mb-1 font-medium">{q.q}</legend>{q.options.map((o, k) => <label key={k} className="flex min-h-11 items-center gap-3 text-sm lg:min-h-8"><input type="radio" name={`q${i}`} value={k} required className="size-5 accent-sky lg:size-4" />{o}</label>)}</fieldset>)}</div></ActionForm></Card>}</>;
}
