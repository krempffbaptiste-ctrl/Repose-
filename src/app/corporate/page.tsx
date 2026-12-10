import { errKey } from "@/i18n/errors";
import type { Metadata } from "next";
import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { requireUser } from "@/server/auth";
import { BookingError } from "@/server/booking";
import { K_ANONYMITY, corporateDashboard, myCorporateUsage, myMemberships } from "@/server/corporate";
import { Alert, Badge, Card, Container, EmptyState, Input, Label, PageHeader } from "@/components/ui/primitives";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn, formatDateTime, formatMoney, minorUnitDigits } from "@/lib/utils";
import { inviteAction, updateMemberAction } from "./actions";

export const metadata: Metadata = { robots: { index: false } };

type SP = { id?: string; error?: string; invited?: string; updated?: string; joined?: string };

export default async function CorporatePage({ searchParams }: { searchParams: Promise<SP> }) {
  const user = await requireUser("/corporate");
  const sp = await searchParams;
  const { t, locale } = await getI18n();
  const memberships = await myMemberships(user.id);
  if (!memberships.length) {
    return <Container className="py-10"><PageHeader eyebrow={t("business.eyebrow")} title={t("business.corporate.title")} />
      <EmptyState title={t("business.corporate.none")} description={t("business.corporate.noneText")} action={<Link href="/business" className={buttonVariants({ variant: "secondary" })}>{t("business.eyebrow")}</Link>} /></Container>;
  }
  const current = memberships.find((m) => m.corporate_account_id === sp.id) ?? memberships[0]!;
  const money = (c: number) => formatMoney(c, current.currency, locale);
  const major = (c: number | null) => (c == null ? "" : String(c / 10 ** minorUnitDigits(current.currency)));

  let dashboard: Awaited<ReturnType<typeof corporateDashboard>> | null = null;
  if (current.role === "admin") {
    try { dashboard = await corporateDashboard(user.id, current.corporate_account_id); }
    catch (e) { if (!(e instanceof BookingError)) throw e; }
  }
  const usage = await myCorporateUsage(user.id, current.corporate_account_id);

  return (
    <Container className="py-10">
      <PageHeader eyebrow={t("business.eyebrow")} title={current.name} description={current.role === "admin" ? t("business.corporate.admin") : t("business.corporate.member")}>
        {current.is_demo && <Badge tone="warning">{t("business.corporate.demo")}</Badge>}
      </PageHeader>
      <div className="space-y-3">
        {sp.error && <Alert tone="danger">{t(errKey(sp.error))}</Alert>}
        {sp.invited && <Alert tone="success">{t("business.corporate.invite.sent")}</Alert>}
        {sp.updated && <Alert tone="success">{t("business.corporate.updated")}</Alert>}
        {sp.joined && <Alert tone="success">{t("business.join.done")}</Alert>}
      </div>

      {memberships.length > 1 && (
        <nav aria-label={t("business.corporate.choose")} className="mt-6 flex flex-wrap gap-2">
          {memberships.map((m) => <Link key={m.corporate_account_id} href={`/corporate?id=${m.corporate_account_id}`} aria-current={m === current ? "page" : undefined} className={buttonVariants({ variant: m === current ? "primary" : "secondary", size: "sm" })}>{m.name}</Link>)}
        </nav>
      )}

      {usage && (
        <Card className="mt-6 p-6">
          <h2 className="font-display text-2xl">{t("business.corporate.you.title")}</h2>
          <p className="mt-3 text-lg">{usage.allowanceCents == null ? t("business.corporate.you.unlimited") : t("business.corporate.you.left", { left: money(Math.max(0, usage.allowanceCents - usage.spentCents)), allowance: money(usage.allowanceCents) })}</p>
          <p className="mt-1 text-sm text-muted">{t("business.corporate.you.spent", { amount: money(usage.spentCents) })} · {t("business.corporate.you.how")}</p>
          <Link href="/book" className={cn(buttonVariants(), "mt-4")}>{t("business.corporate.you.book")}</Link>
        </Card>
      )}

      {dashboard && (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <Card className="p-5"><p className="text-sm text-muted">{t("business.corporate.balance")}</p><p className="mt-1 font-display text-3xl">{money(dashboard.account.credit_balance_cents)}</p><p className="mt-2 text-xs text-muted">{t("business.corporate.topUpSoon")}</p></Card>
            <Card className="p-5"><p className="text-sm text-muted">{t("business.corporate.budget")}</p><p className="mt-1 font-display text-3xl">{dashboard.account.monthly_budget_cents == null ? t("business.corporate.noBudget") : money(dashboard.account.monthly_budget_cents)}</p></Card>
            <Card className="p-5"><p className="text-sm text-muted">{t("business.corporate.billing")}</p><p className="mt-1 break-all">{dashboard.account.billing_email}</p></Card>
          </div>

          <Card className="mt-6 overflow-x-auto p-6">
            <h2 className="font-display text-2xl">{t("business.corporate.members")}</h2>
            <table className="mt-4 w-full min-w-[640px] text-sm">
              <thead className="text-left text-muted"><tr><th className="py-2">{t("business.corporate.email")}</th><th>{t("business.corporate.role")}</th><th>{t("business.corporate.status")}</th><th>{t("business.corporate.spent")}</th><th>{t("business.corporate.allowance")}</th><th><span className="sr-only">{t("business.corporate.remove")}</span></th></tr></thead>
              <tbody>
                {dashboard.members.map((m) => (
                  <tr key={m.user_id ?? m.email ?? ""} className="border-t border-border align-middle">
                    <td className="py-3"><div>{m.name ?? "—"}</div><div className="text-muted">{m.email}</div></td>
                    <td>{m.role === "admin" ? t("business.corporate.admin") : t("business.corporate.member")}</td>
                    <td>{t(`business.corporate.statuses.${m.status}`)}</td>
                    <td>{money(m.month_spend)}</td>
                    <td>
                      {m.user_id ? (
                        <form action={updateMemberAction} className="flex items-center gap-2">
                          <input type="hidden" name="corp" value={current.corporate_account_id} /><input type="hidden" name="member" value={m.user_id} /><input type="hidden" name="currency" value={current.currency} />
                          <Label htmlFor={`al-${m.user_id}`} className="sr-only">{t("business.corporate.allowance")}</Label>
                          <Input id={`al-${m.user_id}`} name="allowance" inputMode="decimal" defaultValue={major(m.monthly_allowance_cents)} placeholder={t("business.corporate.unlimited")} className="w-28" />
                          <Button type="submit" size="sm" variant="secondary">{t("business.corporate.save")}</Button>
                        </form>
                      ) : "—"}
                    </td>
                    <td>
                      {m.user_id && m.user_id !== user.id && (
                        <form action={updateMemberAction}>
                          <input type="hidden" name="corp" value={current.corporate_account_id} /><input type="hidden" name="member" value={m.user_id} /><input type="hidden" name="op" value="remove" />
                          <Button type="submit" size="sm" variant="ghost" aria-label={t("business.corporate.removeConfirm", { email: m.email ?? "" })}>{t("business.corporate.remove")}</Button>
                        </form>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>

          <div className="mt-6 grid gap-6 md:grid-cols-2">
            <Card className="p-6">
              <h2 className="font-display text-2xl">{t("business.corporate.invite.title")}</h2>
              <form action={inviteAction} className="mt-4 space-y-3">
                <input type="hidden" name="corp" value={current.corporate_account_id} /><input type="hidden" name="currency" value={current.currency} />
                <div><Label htmlFor="inv-email">{t("business.corporate.invite.email")}</Label><Input id="inv-email" name="email" type="email" required maxLength={254} autoComplete="off" /></div>
                <div><Label htmlFor="inv-allowance">{t("business.corporate.invite.allowance")}</Label><Input id="inv-allowance" name="allowance" inputMode="decimal" placeholder={t("business.corporate.unlimited")} /></div>
                <Button type="submit">{t("business.corporate.invite.submit")}</Button>
              </form>
              {dashboard.invitations.length > 0 && (
                <>
                  <h3 className="mt-6 font-medium">{t("business.corporate.invite.pending")}</h3>
                  <ul className="mt-2 space-y-1 text-sm">{dashboard.invitations.map((i) => <li key={i.id}>{i.email} · <span className="text-muted">{t("business.corporate.invite.expires", { date: formatDateTime(i.expires_at, locale, undefined, { dateStyle: "medium" }) })}</span></li>)}</ul>
                </>
              )}
            </Card>

            <Card className="p-6">
              <h2 className="font-display text-2xl">{t("business.corporate.insights.title")}</h2>
              <p className="mt-1 text-xs text-muted">{t("business.privacy.p2", { k: K_ANONYMITY })} {t("business.corporate.insights.healthExcluded")}</p>
              {dashboard.insights.byUniverse.length === 0 ? <p className="mt-4 text-sm">{t("business.corporate.insights.none", { k: K_ANONYMITY })}</p> : (
                <table className="mt-4 w-full text-sm">
                  <thead className="text-left text-muted"><tr><th className="py-1">{t("business.corporate.insights.universe")}</th><th>{t("business.corporate.insights.bookings")}</th><th>{t("business.corporate.insights.people")}</th><th>{t("business.corporate.insights.spend")}</th></tr></thead>
                  <tbody>{dashboard.insights.byUniverse.map((r) => <tr key={r.universe} className="border-t border-border"><td className="py-1">{t(`common.universes.${r.universe}`)}</td><td>{r.bookings}</td><td>{r.people}</td><td>{money(r.spend)}</td></tr>)}</tbody>
                </table>
              )}
              {dashboard.insights.suppressedUniverses > 0 && <p className="mt-2 text-xs text-muted">{t("business.corporate.insights.suppressed", { n: dashboard.insights.suppressedUniverses, k: K_ANONYMITY })}</p>}
              {dashboard.insights.byHour.length > 0 && (
                <>
                  <h3 className="mt-4 font-medium">{t("business.corporate.insights.when")}</h3>
                  <ul className="mt-2 space-y-1 text-sm">{dashboard.insights.byHour.map((r) => <li key={r.bucket}>{t(`business.corporate.insights.buckets.${r.bucket}`)} — {r.bookings} · {r.people} {t("business.corporate.insights.people").toLowerCase()}</li>)}</ul>
                </>
              )}
            </Card>
          </div>
        </>
      )}
    </Container>
  );
}
