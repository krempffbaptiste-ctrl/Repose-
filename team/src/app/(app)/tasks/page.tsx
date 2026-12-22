import Link from "next/link";
import { requireUser } from "@/server/auth";
import { listTasks } from "@/server/workflows";
import { getI18n } from "@/i18n/server";
import type { Key } from "@/i18n";
import { ActionForm } from "@/components/forms";
import { Badge, Card, Empty, PageHeader, Tabs } from "@/components/ui";
import { fmtDate, today } from "@/lib/time";
import { taskAction } from "../../actions";

export default async function Tasks({ searchParams }: { searchParams: Promise<{ done?: string }> }) {
  const u = await requireUser(); const { t, locale } = await getI18n(); const done = (await searchParams).done === "1"; const day = today(u.timezone);
  const tasks = await listTasks(u, done ? "done" : "open");
  return <><PageHeader title={t("nav.tasks")} sub={t("task.sub")} /><Tabs label={t("nav.tasks")} items={[{ href: "/tasks", label: t("task.open"), active: !done }, { href: "/tasks?done=1", label: t("task.done"), active: done }]} />
    <Card>{tasks.length ? <ul className="divide-y divide-line">{tasks.map((k) => <li key={k.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><p className="font-medium">{t(`step.${k.step_id}` as Key)}</p><p className="text-sm text-muted">{!k.mine && k.name && (u.perms.has("employees.read") ? <Link className="text-sky underline" href={`/hr/employees/${k.employee_id}`}>{k.name}</Link> : k.name)} {t("task.due", { date: fmtDate(k.due_on, locale) })}</p></div>
      <div className="flex items-center gap-2">{!done && k.due_on < day && <Badge tone="bad">{t("task.late")}</Badge>}<ActionForm inline action={taskAction} submit={done ? t("task.reopen") : t("task.complete")} variant={done ? "ghost" : "primary"} hidden={{ id: k.id, done: String(!done) }} /></div></li>)}</ul> : <Empty>{done ? t("task.none_done") : t("task.none")}</Empty>}</Card></>;
}
