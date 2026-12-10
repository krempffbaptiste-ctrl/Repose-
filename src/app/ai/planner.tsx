"use client";
import { useActionState, useState } from "react";
import Link from "next/link";
import { BedDouble, Briefcase, Dumbbell, Flower2, Luggage, ShowerHead, Sparkles, Toilet, Utensils, Phone, Users } from "lucide-react";
import { Alert, Badge, Card, Label, Select, Textarea } from "@/components/ui/primitives";
import { SubmitButton } from "@/components/forms";
import { buttonVariants } from "@/components/ui/button";
import { formatMoney, formatTime, tr } from "@/lib/utils";
import { planAction, confirmPlanAction, type PlanState } from "./actions";

type L = Record<string, string> & { issues: Record<string, string>; kinds: Record<string, string> };
const ICON = { sleep: BedDouble, shower: ShowerHead, toilet: Toilet, food: Utensils, work: Briefcase, meeting: Users, phone: Phone, wellness: Flower2, massage: Sparkles, sport: Dumbbell, locker: Luggage } as const;
const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));

export function AiPlanner({ l, locale, locations, signedIn }: { l: L; locale: string; locations: { slug: string; name: string }[]; signedIn: boolean }) {
  const [state, action] = useActionState<PlanState, FormData>(planAction, null);
  const [q, setQ] = useState("");
  const plan = state?.plan;
  const items = plan?.steps.filter((s) => s.bookable && s.serviceId).map((s) => ({ serviceId: s.serviceId, resourceId: s.resourceId, classSessionId: s.classSessionId, startsAt: s.start, durationMin: s.durationMin })) ?? [];
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_1.1fr]">
      <Card className="p-6">
        <form action={action} className="space-y-4">
          <div>
            <Label htmlFor="q">{l.label}</Label>
            <Textarea id="q" name="q" rows={5} maxLength={1000} required value={q} onChange={(e) => setQ(e.target.value)} placeholder={l.placeholder} />
            <button type="button" className="mt-2 text-sm underline underline-offset-4" onClick={() => setQ(l.placeholder!)}>{l.example}</button>
          </div>
          <div>
            <Label htmlFor="location">{l.location}</Label>
            <Select id="location" name="location" defaultValue=""><option value="">{l.autoLocation}</option>{locations.map((x) => <option key={x.slug} value={x.slug}>{x.name}</option>)}</Select>
          </div>
          <SubmitButton>{l.submit}</SubmitButton>
          <p className="text-xs text-muted">{l.privacy}</p>
        </form>
      </Card>

      <div aria-live="polite" className="space-y-4">
        {state?.medical && <Alert tone="warning">{l.medical} <Link href="/health" className="underline">{l.healthLink}</Link></Alert>}
        {state?.error && state.error !== "empty" && <Alert tone="warning">{l[state.error]}</Alert>}
        {state?.provider && <p className="text-xs text-muted">{state.provider === "local" ? l.providerLocal : l.providerExternal}</p>}
        {plan && (
          <Card className="p-6">
            <div className="flex flex-wrap items-baseline gap-2"><h2 className="font-display text-2xl">{l.plan}</h2><span className="text-muted">{fill(l.at!, { name: plan.location.name })}</span>{plan.location.demo && <Badge tone="sand">{l.demo}</Badge>}</div>
            {plan.placeMatch !== "selected" && <p className="mt-1 text-sm text-muted">{plan.placeMatch === "recognised" ? l.placeRecognised : fill(plan.placeMatch === "inferred" ? l.placeInferred! : l.placeAuto!, { name: plan.location.name })}</p>}
            <ol className="mt-5 space-y-3">
              {plan.steps.map((s, i) => {
                const Icon = ICON[s.kind];
                return (
                  <li key={i} className="flex gap-3 rounded-2xl border border-border p-3">
                    <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-2"><Icon className="h-4 w-4" aria-hidden /></span>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{l.kinds[s.kind]}{s.serviceName ? ` — ${tr(s.serviceName, locale)}` : ""}{s.resourceName ? ` · ${s.resourceName}` : ""}</p>
                      {s.durationMin > 0 && s.issue !== "after_deadline" && <p className="text-sm text-muted">{formatTime(s.start, locale, plan.location.timezone)} → {formatTime(s.end, locale, plan.location.timezone)} · {s.durationMin} min</p>}
                      {s.issue && <p className="text-sm text-muted">{l.issues[s.issue]} {s.issue === "order_menu" && <Link className="underline" href={`/food?location=${plan.location.slug}`}>{l.openMenu}</Link>}</p>}
                    </div>
                    {s.priceCents != null && <span className="text-sm font-medium">{formatMoney(s.priceCents, plan.location.currency, locale)}</span>}
                  </li>
                );
              })}
            </ol>
            {plan.deadlineAt && plan.endsAt && <div className="mt-4"><Alert tone={plan.fitsDeadline ? "success" : "warning"}>{plan.fitsDeadline ? fill(l.deadlineOk!, { end: formatTime(plan.endsAt, locale, plan.location.timezone), margin: Math.round((new Date(plan.deadlineAt).getTime() - new Date(plan.endsAt).getTime()) / 60_000) - 30 }) : fill(l.deadlineKo!, { deadline: formatTime(plan.deadlineAt, locale, plan.location.timezone) })}</Alert></div>}
            <div className="mt-5 flex items-baseline justify-between border-t border-border pt-4"><span>{l.total}</span><span className="font-display text-2xl">{formatMoney(plan.totalCents, plan.location.currency, locale)}</span></div>
            <p className="mt-1 text-xs text-muted">{l.totalNote}</p>
            {items.length > 0 && (signedIn ? (
              <form action={confirmPlanAction} className="mt-5">
                <input type="hidden" name="payload" value={JSON.stringify({ locationId: plan.location.id, items })} />
                <SubmitButton>{l.confirm}</SubmitButton>
                <p className="mt-2 text-xs text-muted">{l.confirmNote}</p>
              </form>
            ) : <Link href="/auth/login?next=/ai" className={buttonVariants({ className: "mt-5" })}>{l.loginToConfirm}</Link>)}
          </Card>
        )}
      </div>
    </div>
  );
}
