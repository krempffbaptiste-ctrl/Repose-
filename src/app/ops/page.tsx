import { getI18n } from "@/i18n/server";
import { redirect } from "next/navigation";
import { hasPerm, requireUser } from "@/server/auth";
import { myPerms } from "@/server/admin";
import { OPS_NAV } from "./nav";
import { activeStaffGrants, resourcesAt, servicesForLocation, todaysBookings } from "@/server/ops";
import { Badge, Card, EmptyState, Field, Input, PageHeader, Select } from "@/components/ui/primitives";
import { ActionForm, SubmitButton } from "@/components/forms";
import { formatTime, tr } from "@/lib/utils";
import { LocationPicker, opsContext } from "./shared";
import { checkInAction, issueAccessAction, revokeAccessAction } from "./actions";

export default async function FrontDesk({ searchParams }: { searchParams: Promise<{ loc?: string }> }) {
  // staff without front-desk rights (cleaners, technicians…) land on their own section instead of /forbidden
  const me = await requireUser("/ops");
  const perms = await myPerms(me.id, [...new Set(OPS_NAV.flatMap(([, , p]) => p))]);
  if (!perms.has("bookings.read") && !perms.has("access.manage")) {
    const first = OPS_NAV.find(([, , need]) => need.some((p) => perms.has(p)));
    redirect(first ? first[1] : "/forbidden");
  }
  const { user, locations, current } = await opsContext(["bookings.read", "access.manage"], "/ops", (await searchParams).loc);
  const { t, locale } = await getI18n();
  const [canRead, canAccess, canManage] = await Promise.all([hasPerm(user.id, "bookings.read", current.id), hasPerm(user.id, "access.manage", current.id), hasPerm(user.id, "bookings.manage", current.id)]);
  const [bookings, grants, services, resources] = await Promise.all([
    canRead ? todaysBookings(user.id, current.id, current.timezone) : Promise.resolve([]),
    canAccess ? activeStaffGrants(user.id, current.id) : Promise.resolve([]),
    canAccess ? servicesForLocation(current.id) : Promise.resolve([]),
    canAccess ? resourcesAt(current.id) : Promise.resolve([]),
  ]);
  const tz = current.timezone;
  return (
    <>
      <PageHeader eyebrow={current.name} title={t("ops.desk.title")} />
      <LocationPicker t={t} locations={locations} current={current} />
      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <section>
          {!canRead ? null : !bookings.length ? <EmptyState title={t("ops.desk.empty")} /> : (
            <Card className="divide-y divide-border">{bookings.map((b) => (
              <div key={b.id} className="flex flex-wrap items-center gap-3 p-4 text-sm">
                <div className="w-24 font-medium tabular-nums">{formatTime(b.first_start, locale, tz)}–{formatTime(b.last_end, locale, tz)}</div>
                <div className="min-w-0 flex-1"><p className="font-medium">{b.customer ? `${b.customer} · ` : ""}<span className="text-xs text-muted">{t("ops.desk.ref")} {b.reference}</span></p>
                  <p className="text-muted">{b.items.map((i) => `${tr(i.service, locale)}${i.resource ? ` · ${i.resource}` : ""}`).join(" + ")}</p></div>
                <Badge tone={b.status === "checked_in" ? "success" : b.status === "pending_payment" ? "warning" : "neutral"}>{t(`common.bookingStatus.${b.status}`)}</Badge>
                {canManage && b.status === "confirmed" && <ActionForm action={checkInAction}><input type="hidden" name="bookingId" value={b.id} /><SubmitButton variant="secondary">{t("ops.desk.checkIn")}</SubmitButton></ActionForm>}
              </div>))}</Card>
          )}
        </section>
        {canAccess && (
          <aside className="space-y-4">
            <Card className="p-5">
              <h2 className="font-display text-lg">{t("ops.desk.issue")}</h2>
              <p className="mt-1 text-sm text-muted">{t("ops.desk.issueText")}</p>
              <ActionForm action={issueAccessAction} className="mt-4 space-y-3">
                <input type="hidden" name="locationId" value={current.id} />
                <Field label={t("ops.desk.service")} htmlFor="serviceId"><Select id="serviceId" name="serviceId">{services.filter((s) => s.booking_mode !== "order" && s.booking_mode !== "appointment").map((s) => <option key={s.id} value={s.id}>{tr(s.name, locale)}</option>)}</Select></Field>
                <Field label={t("ops.desk.resource")} htmlFor="resourceId"><Select id="resourceId" name="resourceId"><option value="">{t("ops.desk.anyResource")}</option>{resources.filter((r) => r.status === "available").map((r) => <option key={r.id} value={r.id}>{r.code} · {r.name}{r.accessible ? " (PMR)" : ""}</option>)}</Select></Field>
                <Field label={t("ops.desk.minutes")} htmlFor="minutes"><Input id="minutes" name="minutes" type="number" min={5} max={240} defaultValue={15} /></Field>
                <Field label={t("ops.desk.reason")} htmlFor="reason"><Select id="reason" name="reason"><option value="accessibility">{t("ops.desk.reasons.accessibility")}</option><option value="staff">{t("ops.desk.reasons.staff")}</option></Select></Field>
                <SubmitButton>{t("common.actions.confirm")}</SubmitButton>
              </ActionForm>
            </Card>
            {grants.length > 0 && (
              <Card className="p-5">
                <h2 className="font-display text-lg">{t("ops.desk.active")}</h2>
                <ul className="mt-3 space-y-2 text-sm">{grants.map((g) => (
                  <li key={g.id} className="flex items-center gap-2"><span className="flex-1">{t(`access.kind.${g.kind}`)} · {t(`ops.desk.reasons.${g.issued_via}`)} · {t("ops.desk.until", { time: formatTime(g.valid_until, locale, tz) })}</span>
                    <ActionForm action={revokeAccessAction}><input type="hidden" name="grantId" value={g.id} /><SubmitButton variant="secondary">{t("ops.desk.revoke")}</SubmitButton></ActionForm></li>))}</ul>
              </Card>
            )}
          </aside>
        )}
      </div>
    </>
  );
}
