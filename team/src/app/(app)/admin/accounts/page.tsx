import Link from "next/link";
import { requirePerm } from "@/server/auth";
import { ACCOUNTS_PAGE, listAccounts, listRoles } from "@/server/admin";
import { scopedUnits } from "@/server/org";
import { getI18n } from "@/i18n/server";
import type { Key } from "@/i18n";
import { ActionForm } from "@/components/forms";
import { Badge, btn, Card, Empty, Field, PageHeader, UnitSelect } from "@/components/ui";
import { fmtInstant } from "@/lib/time";
import { accountStatusAction, grantRoleAction, resetMfaAction, revokeRoleAction } from "../../../actions";

export default async function Accounts({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const u = await requirePerm("users.manage"); const { t, locale } = await getI18n(); const sp = await searchParams; const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1); const q = (sp.q ?? "").slice(0, 80);
  const [rows, roles, units] = await Promise.all([listAccounts(u, q, page), listRoles(u), scopedUnits(u, "users.manage")]); const total = rows[0]?.total ?? 0;
  return <><PageHeader title={t("nav.accounts")} sub={t("admin.accounts_text")} />
    <form className="mb-4 flex items-end gap-3"><Field label={t("ui.search")} className="w-full sm:w-72"><input className="field" type="search" name="q" defaultValue={q} /></Field><button className={btn("ghost")}>{t("ui.show")}</button></form>
    <Card>{rows.length ? <ul className="divide-y divide-line">{rows.map((a) => <li key={a.id} className="py-3"><div className="flex flex-wrap items-center gap-x-3 gap-y-1"><span className="font-medium">{a.name ?? a.email}</span><span className="text-sm text-muted">{a.email}</span><Badge tone={a.status === "active" ? "ok" : a.status === "invited" ? "warn" : "bad"}>{t(`account.${a.status}` as Key)}</Badge>{a.mfa_enabled && <Badge tone="info">{t("admin.mfa")}</Badge>}<span className="text-xs text-muted">{a.last_login_at ? t("admin.last_login", { date: fmtInstant(a.last_login_at, locale, u.timezone) }) : t("admin.never")}</span></div>
      <ul className="mt-1 flex flex-wrap gap-2 text-sm">{a.roles.map((r) => <li key={r.id} className="rounded-md bg-canvas px-2 py-1">{t(`role.${r.role}` as Key)} · {r.unit}</li>)}</ul>
      {a.id !== u.id && <details className="mt-1"><summary className="inline-flex min-h-11 cursor-pointer items-center text-sm text-sky underline">{t("admin.manage")}</summary><div className="mt-2 grid gap-4 rounded-lg bg-canvas p-4 lg:grid-cols-2">
        <ActionForm action={grantRoleAction} submit={t("admin.grant")} hidden={{ userId: a.id }}><div className="grid gap-3 sm:grid-cols-3"><Field label={t("profile.role")}><select name="role" className="field">{roles.map((r) => <option key={r.key} value={r.key}>{t(`role.${r.key}` as Key)}</option>)}</select></Field><Field label={t("admin.scope")}><UnitSelect units={units} name="unitId" value={units[0]?.id} required /></Field><Field label={t("admin.until")}><input className="field" type="date" name="until" /></Field></div></ActionForm>
        <div className="space-y-2">{a.roles.map((r) => <ActionForm key={r.id} inline action={revokeRoleAction} submit={t("admin.revoke_role", { role: t(`role.${r.role}` as Key), unit: r.unit })} variant="danger" confirm={t("admin.revoke_confirm")} hidden={{ id: r.id }} />)}
          <ActionForm inline action={accountStatusAction} submit={a.status === "disabled" ? t("admin.enable") : t("admin.disable")} variant={a.status === "disabled" ? "ghost" : "danger"} confirm={a.status === "disabled" ? undefined : t("admin.disable_confirm")} hidden={{ userId: a.id, active: String(a.status === "disabled") }} />{a.mfa_enabled && <ActionForm inline action={resetMfaAction} submit={t("admin.reset_mfa")} variant="ghost" confirm={t("admin.reset_mfa_confirm")} hidden={{ userId: a.id }} />}</div></div></details>}</li>)}</ul> : <Empty>{t("emp.none")}</Empty>}
      {total > ACCOUNTS_PAGE && <div className="mt-4 flex justify-between text-sm">{page > 1 ? <Link className={btn("ghost")} href={`?q=${encodeURIComponent(q)}&page=${page - 1}`}>{t("ui.previous")}</Link> : <span />}<span>{t("ui.page", { page, pages: Math.ceil(total / ACCOUNTS_PAGE) })}</span>{page * ACCOUNTS_PAGE < total ? <Link className={btn("ghost")} href={`?q=${encodeURIComponent(q)}&page=${page + 1}`}>{t("ui.next")}</Link> : <span />}</div>}</Card>
    <Card title={t("admin.matrix")} className="mt-4"><p className="mb-3 text-sm text-muted">{t("admin.matrix_text")}</p><ul className="space-y-3 text-sm">{roles.map((r) => <li key={r.key}><p className="font-medium">{t(`role.${r.key}` as Key)}</p><p className="text-muted">{r.permissions.length ? r.permissions.map((p) => t(`perm.${p}` as Key)).join(" · ") : t("admin.own_only")}</p></li>)}</ul></Card></>;
}
