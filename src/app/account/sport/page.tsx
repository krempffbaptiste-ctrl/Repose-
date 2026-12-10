import { getI18n } from "@/i18n/server";
import { requireUser } from "@/server/auth";
import { withUser } from "@/server/db";
import { Alert, Badge, Card, EmptyState, Field, Input, PageHeader, Select, Textarea } from "@/components/ui/primitives";
import { ActionForm, SubmitButton } from "@/components/forms";
import { localDateStr } from "@/lib/time";
import { addGoalAction, addWorkoutAction, deleteGoalAction, updateGoalAction } from "../actions";

export default async function SportPage() {
  const user = await requireUser("/account/sport");
  const { t } = await getI18n();
  const { goals, workouts } = await withUser(user.id, async (tx) => ({
    goals: await tx<{ id: string; title: string; target_value: string; unit: string; current_value: string; due_date: string | null }[]>`select id, title, target_value::text, unit, current_value::text, due_date::text from fitness_goals where user_id = ${user.id} order by created_at`,
    workouts: await tx<{ id: string; kind: string; performed_at: Date; duration_min: number; intensity: string | null; notes: string | null }[]>`select id, kind, performed_at, duration_min, intensity, notes from workouts where user_id = ${user.id} order by performed_at desc limit 30`,
  }));
  const weekAgo = Date.now() - 7 * 86_400_000;
  const week = workouts.filter((w) => w.performed_at.getTime() >= weekAgo);
  const today = localDateStr(new Date(), "UTC");
  return (
    <>
      <PageHeader title={t("account.sport.title")} description={t("account.sport.intro")} />
      <Alert>{t("account.sport.disclaimer")}</Alert>
      <div className="mt-6 grid grid-cols-2 gap-3">
        <Card className="p-5"><p className="text-xs text-muted">{t("account.sport.week")}</p><p className="font-display text-3xl">{t("account.sport.minutes", { n: week.reduce((a, w) => a + w.duration_min, 0) })}</p></Card>
        <Card className="p-5"><p className="text-xs text-muted">{t("account.sport.week")}</p><p className="font-display text-3xl">{t("account.sport.sessions", { n: week.length })}</p></Card>
      </div>

      <h2 className="mb-3 mt-8 font-display text-xl">{t("account.sport.goals")}</h2>
      {goals.length ? <ul className="space-y-3">{goals.map((g) => {
        const pct = Math.min(100, Math.round((Number(g.current_value) / Number(g.target_value)) * 100));
        return (
          <li key={g.id}><Card className="p-4">
            <div className="flex flex-wrap items-center gap-3"><p className="flex-1 font-medium">{g.title}</p><span className="text-sm text-muted">{Number(g.current_value)} / {Number(g.target_value)} {g.unit}{g.due_date ? ` · ${g.due_date}` : ""}</span></div>
            <div className="mt-2 h-2 rounded-full bg-surface-2" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={g.title}><div className="h-2 rounded-full bg-accent" style={{ width: `${pct}%` }} /></div>
            <div className="mt-3 flex flex-wrap gap-2">
              <form action={updateGoalAction} className="flex gap-2"><input type="hidden" name="goalId" value={g.id} /><Input name="current" type="number" step="any" min={0} defaultValue={Number(g.current_value)} className="w-28" aria-label={t("account.sport.current")} /><SubmitButton variant="secondary">{t("account.sport.update")}</SubmitButton></form>
              <form action={deleteGoalAction}><input type="hidden" name="goalId" value={g.id} /><SubmitButton variant="secondary">{t("common.actions.delete")}</SubmitButton></form>
            </div>
          </Card></li>
        );
      })}</ul> : <EmptyState title={t("account.sport.noGoals")} />}
      <Card className="mt-4 p-5">
        <h3 className="font-medium">{t("account.sport.addGoal")}</h3>
        <ActionForm action={addGoalAction} className="mt-3 grid gap-3 sm:grid-cols-4">
          <Field label={t("account.sport.goalTitle")} htmlFor="title"><Input id="title" name="title" required maxLength={120} /></Field>
          <Field label={t("account.sport.target")} htmlFor="target"><Input id="target" name="target" type="number" step="any" min={0} required /></Field>
          <Field label={t("account.sport.unit")} htmlFor="unit"><Input id="unit" name="unit" required maxLength={20} placeholder="km" /></Field>
          <Field label={t("account.sport.due")} htmlFor="due"><Input id="due" name="due" type="date" /></Field>
          <div className="sm:col-span-4"><SubmitButton>{t("common.actions.create")}</SubmitButton></div>
        </ActionForm>
      </Card>

      <h2 className="mb-3 mt-8 font-display text-xl">{t("account.sport.workouts")}</h2>
      <Card className="p-5">
        <h3 className="font-medium">{t("account.sport.addWorkout")}</h3>
        <ActionForm action={addWorkoutAction} className="mt-3 grid gap-3 sm:grid-cols-4">
          <Field label={t("account.sport.kind")} htmlFor="kind"><Input id="kind" name="kind" required maxLength={60} /></Field>
          <Field label={t("common.labels.date")} htmlFor="date"><Input id="date" name="date" type="date" required defaultValue={today} max={today} /></Field>
          <Field label={t("account.sport.durationMin")} htmlFor="duration"><Input id="duration" name="duration" type="number" min={1} max={1440} required /></Field>
          <Field label={t("account.sport.intensity")} htmlFor="intensity"><Select id="intensity" name="intensity" defaultValue="moderate">{["low", "moderate", "high"].map((k) => <option key={k} value={k}>{t(`account.sport.intensities.${k}`)}</option>)}</Select></Field>
          <div className="sm:col-span-4"><Field label={t("account.sport.notes")} htmlFor="notes"><Textarea id="notes" name="notes" rows={2} maxLength={1000} /></Field></div>
          <div className="sm:col-span-4"><SubmitButton>{t("common.actions.save")}</SubmitButton></div>
        </ActionForm>
      </Card>
      {workouts.length ? <Card className="mt-4 divide-y divide-border">{workouts.map((w) => <div key={w.id} className="flex flex-wrap justify-between gap-2 p-3 text-sm"><span className="font-medium">{w.kind}</span><span className="text-muted">{w.performed_at.toISOString().slice(0, 10)} · {w.duration_min} min{w.intensity ? ` · ${t(`account.sport.intensities.${w.intensity}`)}` : ""}</span></div>)}</Card> : <div className="mt-4"><EmptyState title={t("account.sport.noWorkouts")} /></div>}

      <Card className="mt-8 p-5"><div className="flex items-center gap-2"><h2 className="font-display text-xl">{t("account.sport.connectors")}</h2><Badge>{t("common.comingSoon")}</Badge></div><p className="mt-2 text-sm text-muted">{t("account.sport.connectorsText")}</p></Card>
    </>
  );
}
