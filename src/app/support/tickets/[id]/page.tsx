import { notFound } from "next/navigation";
import { getI18n } from "@/i18n/server";
import { hasPerm, requireUser } from "@/server/auth";
import { sql } from "@/server/db";
import { Badge, Card, Container, PageHeader, Textarea } from "@/components/ui/primitives";
import { ActionForm, SubmitButton } from "@/components/forms";
import { formatDateTime } from "@/lib/utils";
import { replyAction, setTicketStatusAction } from "../../actions";

export default async function TicketPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const user = await requireUser(`/support/tickets/${id}`);
  const { t, locale } = await getI18n();
  // explicit authorization (owner or support.manage for the ticket's location) before reading with system privileges
  const [tk] = await sql<{ id: string; reference: string; subject: string; status: string; category: string; user_id: string | null; location_id: string | null; contact_email: string | null; created_at: Date }[]>`
    select id, reference, subject, status, category, user_id, location_id, contact_email, created_at from support_tickets where id = ${id}`;
  if (!tk) notFound();
  const staff = (await hasPerm(user.id, "support.manage", tk.location_id)) || (await hasPerm(user.id, "support.manage"));
  if (tk.user_id !== user.id && !staff) notFound();
  const msgs = await sql<{ is_staff: boolean; body: string; created_at: Date; author_id: string | null }[]>`select is_staff, body, created_at, author_id from support_messages where ticket_id = ${id} order by created_at`;
  return (
    <Container className="max-w-3xl py-10">
      <PageHeader eyebrow={t(`support.categories.${tk.category}`)} title={tk.subject} description={t("support.page.ticket", { ref: tk.reference })}>
        <Badge>{t(`support.page.status.${tk.status}`)}</Badge>
      </PageHeader>
      {staff && tk.contact_email && <p className="mb-4 text-sm text-muted">{tk.contact_email}</p>}
      <ol className="space-y-3">
        {msgs.map((m, i) => (
          <li key={i}><Card className={`p-4 ${m.is_staff ? "border-accent/40 bg-accent/5" : ""}`}>
            <p className="text-xs text-muted">{m.is_staff ? t("support.page.staff") : m.author_id === user.id ? t("support.page.you") : tk.contact_email ?? "—"} · {formatDateTime(m.created_at, locale)}</p>
            <p className="mt-2 whitespace-pre-wrap text-sm">{m.body}</p>
          </Card></li>
        ))}
      </ol>
      {tk.status !== "closed" && <ActionForm action={replyAction} className="mt-6 space-y-3">
        <input type="hidden" name="ticketId" value={tk.id} />
        <Textarea name="body" rows={4} required maxLength={5000} aria-label={t("support.page.reply")} />
        <SubmitButton>{t("support.page.reply")}</SubmitButton>
      </ActionForm>}
      <form action={setTicketStatusAction} className="mt-4">
        <input type="hidden" name="ticketId" value={tk.id} />
        <input type="hidden" name="status" value={tk.status === "resolved" ? "open" : "resolved"} />
        <SubmitButton variant="secondary">{tk.status === "resolved" ? t("support.page.reopen") : t("support.page.resolve")}</SubmitButton>
      </form>
    </Container>
  );
}
