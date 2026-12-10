import { getI18n } from "@/i18n/server";
import { sql } from "@/server/db";
import { myPerms, searchUsers } from "@/server/admin";
import { Alert, Badge, Card, EmptyState, Input, PageHeader, Select } from "@/components/ui/primitives";
import { ActionForm, SubmitButton } from "@/components/forms";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/utils";
import { guard } from "../guard";
import { grantRoleAction, revokeRoleAction, userStatusAction } from "../actions";

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { user } = await guard(["users.manage"], "/admin/users");
  const { t, locale } = await getI18n();
  const q = ((await searchParams).q ?? "").slice(0, 100);
  const [users, roles, locs, orgs] = await Promise.all([
    searchUsers(user.id, q),
    sql<{ key: string; label: Record<string, string> }[]>`select key, label from roles where key <> 'customer' order by key`,
    sql<{ id: string; name: string }[]>`select id, name from locations order by name`,
    sql<{ id: string; name: string }[]>`select id, name from organizations order by name`,
  ]);
  const canSuper = (await myPerms(user.id, ["roles.superadmin"])).size > 0;
  return (
    <>
      <PageHeader title={t("admin.users.title")} description={t("admin.users.superadminNote")} />
      <form method="get" className="mb-4 flex gap-2"><Input name="q" defaultValue={q} placeholder={t("admin.users.search")} aria-label={t("admin.users.search")} className="max-w-sm" /><Button type="submit" variant="secondary">{t("common.actions.search")}</Button></form>
      {!users.length ? <EmptyState title={t("admin.users.noResult")} /> : (
        <div className="space-y-3">
          {users.map((u) => (
            <Card key={u.id} className="p-4">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-medium">{u.display_name ?? "—"}</p><span className="text-sm text-muted">{u.email}</span>
                {u.is_demo && <Badge tone="sand">{t("admin.users.demo")}</Badge>}
                <Badge tone={u.status === "active" ? "success" : "danger"}>{u.status}</Badge>
                <span className="ml-auto text-xs text-muted">{formatDateTime(u.created_at, locale)}</span>
              </div>
              <ul className="mt-3 flex flex-wrap gap-2">
                {u.roles.map((r) => (
                  <li key={r.id}>
                    <ActionForm action={revokeRoleAction} className="flex items-center gap-1 rounded-full border border-border py-0.5 pl-3 pr-1 text-xs">
                      <input type="hidden" name="assignmentId" value={r.id} />
                      <span>{r.role_key}{r.location ? ` @ ${r.location}` : r.organization ? ` @ ${r.organization}` : ` (${t("admin.users.global")})`}</span>
                      <button type="submit" className="rounded-full px-2 py-1 hover:bg-surface-2" aria-label={`${t("admin.users.revoke")} ${r.role_key}`}>×</button>
                    </ActionForm>
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex flex-wrap items-start gap-3">
                <ActionForm action={grantRoleAction} className="flex flex-wrap items-center gap-2">
                  <input type="hidden" name="userId" value={u.id} />
                  <Select name="role" aria-label={t("admin.users.role")} className="h-9 w-44">{roles.filter((r) => canSuper || !["admin", "superadmin"].includes(r.key)).map((r) => <option key={r.key} value={r.key}>{r.label[locale] ?? r.label.en ?? r.key}</option>)}</Select>
                  <Select name="scope" aria-label={t("admin.users.scope")} className="h-9 w-56">
                    <option value="">{t("admin.users.global")}</option>
                    {locs.map((l) => <option key={l.id} value={`loc:${l.id}`}>{l.name}</option>)}
                    {orgs.map((o) => <option key={o.id} value={`org:${o.id}`}>{o.name}</option>)}
                  </Select>
                  <SubmitButton variant="secondary">{t("admin.users.grant")}</SubmitButton>
                </ActionForm>
                {u.id !== user.id && <ActionForm action={userStatusAction}><input type="hidden" name="userId" value={u.id} /><input type="hidden" name="status" value={u.status === "active" ? "suspended" : "active"} /><SubmitButton variant={u.status === "active" ? "danger" : "secondary"}>{u.status === "active" ? t("admin.users.suspend") : t("admin.users.reactivate")}</SubmitButton></ActionForm>}
              </div>
            </Card>
          ))}
        </div>
      )}
      <div className="mt-6"><Alert>{t("admin.audit.intro")}</Alert></div>
    </>
  );
}
