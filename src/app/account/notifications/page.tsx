import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { requireUser } from "@/server/auth";
import { withUser } from "@/server/db";
import { Badge, Card, EmptyState, PageHeader } from "@/components/ui/primitives";
import { ActionForm, SubmitButton } from "@/components/forms";
import { PushOptIn } from "@/components/push-opt-in";
import { formatDateTime, tr } from "@/lib/utils";
import { markAllReadAction, notificationPrefsAction } from "../actions";

export default async function NotificationsPage() {
  const user = await requireUser("/account/notifications");
  const { t, locale } = await getI18n();
  const { list, prefs } = await withUser(user.id, async (tx) => ({
    list: await tx<{ id: string; category: string; title: Record<string, string>; body: Record<string, string>; link: string | null; read_at: Date | null; created_at: Date }[]>`
      select id, category, title, body, link, read_at, created_at from notifications where user_id = ${user.id} order by created_at desc limit 100`,
    prefs: (await tx<{ notification_prefs: { email?: boolean; push?: boolean; marketing?: boolean } }[]>`select notification_prefs from profiles where user_id = ${user.id}`)[0]?.notification_prefs ?? {},
  }));
  return (
    <>
      <PageHeader title={t("account.notifications.title")} />
      <Card className="p-6">
        <h2 className="font-display text-xl">{t("account.notifications.channels")}</h2>
        <ActionForm action={notificationPrefsAction} className="mt-4 space-y-3 text-sm">
          <p className="text-muted">{t("account.privacy.consentText")}</p>
          <label className="flex items-center gap-2"><input type="checkbox" name="email" defaultChecked={prefs.email !== false} className="h-4 w-4" />{t("account.notifications.email")}</label>
          <label className="flex items-center gap-2"><input type="checkbox" name="push" defaultChecked={!!prefs.push} className="h-4 w-4" />{t("account.notifications.push")}</label>
          <label className="flex items-center gap-2 opacity-60"><input type="checkbox" name="sms" disabled className="h-4 w-4" />{t("account.notifications.sms")} — {t("account.notifications.smsNotConfigured")}</label>
          <label className="flex items-center gap-2 border-t border-border pt-3"><input type="checkbox" name="marketing" defaultChecked={!!prefs.marketing} className="h-4 w-4" />{t("account.notifications.marketing")}</label>
          <SubmitButton>{t("common.actions.save")}</SubmitButton>
        </ActionForm>
        <div className="mt-6 border-t border-border pt-4"><PushOptIn labels={{ enable: t("account.notifications.enablePush"), hint: t("account.notifications.pushHint"), unavailable: t("account.notifications.pushUnavailable") }} /></div>
      </Card>
      <div className="mb-3 mt-8 flex items-center justify-between"><h2 className="font-display text-xl">{t("account.notifications.title")}</h2>
        {list.some((n) => !n.read_at) && <form action={markAllReadAction}><SubmitButton variant="secondary">{t("account.notifications.markRead")}</SubmitButton></form>}</div>
      {!list.length ? <EmptyState title={t("account.notifications.empty")} /> : (
        <Card className="divide-y divide-border">
          {list.map((n) => {
            const inner = <div className="flex gap-3 p-4"><span aria-hidden className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.read_at ? "bg-transparent" : "bg-accent"}`} /><div className="min-w-0 flex-1"><p className="font-medium">{tr(n.title, locale)} {n.category === "marketing" && <Badge>{t("account.notifications.marketing")}</Badge>}</p><p className="text-sm text-muted">{tr(n.body, locale)}</p><p className="mt-1 text-xs text-muted">{formatDateTime(n.created_at, locale)}</p></div></div>;
            return <div key={n.id}>{n.link?.startsWith("/") ? <Link href={n.link} className="block hover:bg-surface-2">{inner}</Link> : inner}</div>;
          })}
        </Card>
      )}
    </>
  );
}
