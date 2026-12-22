import Link from "next/link";
import { requirePerm } from "@/server/auth";
import { auditLog } from "@/server/admin";
import { getI18n } from "@/i18n/server";
import { btn, Card, Empty, Field, PageHeader, Table, Td } from "@/components/ui";
import { fmtInstant } from "@/lib/time";
const ACTIONS = ["account", "announcement", "contract", "document", "employee", "gdpr", "kiosk", "labor_rules", "leave", "mfa", "planning", "role", "task", "time", "unit", "workflow"];
export default async function Audit({ searchParams }: { searchParams: Promise<{ action?: string; before?: string }> }) {
  const u = await requirePerm("audit.read"); const { t, locale } = await getI18n(); const sp = await searchParams; const action = ACTIONS.includes(sp.action ?? "") ? sp.action! : ""; const rows = await auditLog(u, { action, before: /^\d{1,15}$/.test(sp.before ?? "") ? Number(sp.before) : null });
  return <><PageHeader title={t("nav.audit")} sub={t("audit.text")} /><form className="mb-4 flex items-end gap-3"><Field label={t("audit.action")}><select name="action" className="field" defaultValue={action}><option value="">{t("ui.all")}</option>{ACTIONS.map((a) => <option key={a}>{a}</option>)}</select></Field><button className={btn("ghost")}>{t("ui.show")}</button></form>
    <Card>{rows.length ? <Table label={t("nav.audit")} head={[t("ui.date"), t("audit.actor"), t("audit.action"), t("audit.subject"), t("audit.details")]}>{rows.map((r) => <tr key={r.id}><Td className="whitespace-nowrap">{fmtInstant(r.at, locale, u.timezone, { dateStyle: "short", timeStyle: "medium" })}</Td><Td>{r.actor ?? t("audit.system")}</Td><Td><code className="text-xs">{r.action}</code></Td><Td>{r.subject ?? r.entity}</Td><Td className="max-w-md truncate text-xs text-muted"><span title={JSON.stringify(r.data)}>{Object.keys(r.data).length ? JSON.stringify(r.data) : "—"}</span></Td></tr>)}</Table> : <Empty>{t("audit.none")}</Empty>}{rows.length === 100 && <Link href={`?action=${action}&before=${rows.at(-1)!.id}`} className={`${btn("ghost")} mt-4`}>{t("audit.older")}</Link>}</Card></>;
}
