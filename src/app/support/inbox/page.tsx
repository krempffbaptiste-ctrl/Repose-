import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { permittedLocationIds, requireUser, hasPerm } from "@/server/auth";
import { sql } from "@/server/db";
import { Badge, Card, Container, EmptyState, PageHeader } from "@/components/ui/primitives";
import { formatDateTime } from "@/lib/utils";
import { redirect } from "next/navigation";

export default async function InboxPage() {
  const user = await requireUser("/support/inbox");
  const { t, locale } = await getI18n();
  const global = await hasPerm(user.id, "support.manage");
  const locs = global ? [] : await permittedLocationIds(user.id, "support.manage");
  if (!global && !locs.length) redirect("/forbidden");
  const rows = await sql<{ id: string; reference: string; subject: string; status: string; category: string; updated_at: Date; location: string | null }[]>`
    select t.id, t.reference, t.subject, t.status, t.category, t.updated_at, l.name as location from support_tickets t left join locations l on l.id = t.location_id
    where t.status in ('open','pending_customer') and (${global} or t.location_id = any(${locs}::uuid[])) order by t.updated_at asc limit 200`;
  return (
    <Container className="py-10">
      <PageHeader title={t("support.page.inbox")} />
      {!rows.length ? <EmptyState title={t("support.page.inboxEmpty")} /> : <Card className="divide-y divide-border">{rows.map((r) => (
        <Link key={r.id} href={`/support/tickets/${r.id}`} className="flex flex-wrap items-center gap-2 p-4 hover:bg-surface-2">
          <span className="min-w-0 flex-1"><span className="font-medium">{r.subject}</span><span className="block text-xs text-muted">{r.reference} · {t(`support.categories.${r.category}`)} · {r.location ?? "—"} · {formatDateTime(r.updated_at, locale)}</span></span>
          <Badge tone={r.status === "open" ? "warning" : "neutral"}>{t(`support.page.status.${r.status}`)}</Badge>
        </Link>))}</Card>}
    </Container>
  );
}
