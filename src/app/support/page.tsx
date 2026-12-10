import type { Metadata } from "next";
import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { getCurrentUser, hasPerm } from "@/server/auth";
import { withUser } from "@/server/db";
import { myBookings } from "@/server/account";
import { Alert, Badge, Card, Container, EmptyState, Field, Input, PageHeader, Select, Textarea } from "@/components/ui/primitives";
import { ActionForm, SubmitButton } from "@/components/forms";
import { FaqList } from "@/components/faq-list";
import { formatDateTime } from "@/lib/utils";
import { createTicketAction } from "./actions";

const CATS = ["question", "booking", "access_problem", "refund", "lost_item", "technical", "billing", "privacy", "human_contact"];

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("support.page.title"), description: t("support.page.description") };
}

export default async function SupportPage({ searchParams }: { searchParams: Promise<{ category?: string; booking?: string }> }) {
  const { t, locale } = await getI18n();
  const sp = await searchParams;
  const user = await getCurrentUser();
  const [tickets, bookings, isStaff] = user ? await Promise.all([
    withUser(user.id, (tx) => tx<{ id: string; reference: string; subject: string; status: string; category: string; updated_at: Date }[]>`
      select id, reference, subject, status, category, updated_at from support_tickets where user_id = ${user.id} order by updated_at desc limit 50`),
    myBookings(user.id), hasPerm(user.id, "support.manage"),
  ]) : [[], [], false];
  const cat = CATS.includes(sp.category ?? "") ? sp.category : "question";
  return (
    <Container className="py-10">
      <PageHeader title={t("support.page.title")} description={t("support.page.description")}>
        {isStaff && <Link href="/support/inbox" className="underline underline-offset-4">{t("support.page.inbox")}</Link>}
      </PageHeader>
      <Alert tone="warning">{t("support.page.urgent")}</Alert>
      <div className="mt-8 grid gap-8 lg:grid-cols-[1.1fr_1fr]">
        <Card className="p-6">
          <h2 className="font-display text-2xl">{t("support.page.newTicket")}</h2>
          {!user && <p className="mt-2 text-sm text-muted">{t("support.page.loginHint")} <Link className="underline" href="/auth/login?next=/support">{t("common.nav.login")}</Link></p>}
          <ActionForm action={createTicketAction} className="mt-4 grid gap-4">
            <Field label={t("support.page.category")} htmlFor="category"><Select id="category" name="category" defaultValue={cat}>{CATS.map((c) => <option key={c} value={c}>{t(`support.categories.${c}`)}</option>)}</Select></Field>
            {!user && <Field label={t("support.page.email")} htmlFor="email"><Input id="email" name="email" type="email" required autoComplete="email" maxLength={254} /></Field>}
            {user && bookings.length > 0 && <Field label={t("support.page.booking")} htmlFor="bookingId"><Select id="bookingId" name="bookingId" defaultValue={sp.booking ?? ""}><option value="">—</option>{bookings.slice(0, 20).map((b) => <option key={b.id} value={b.id}>{b.reference} · {b.location_name}</option>)}</Select></Field>}
            <Field label={t("support.page.subject")} htmlFor="subject"><Input id="subject" name="subject" required minLength={3} maxLength={200} /></Field>
            <Field label={t("support.page.message")} htmlFor="message"><Textarea id="message" name="message" required minLength={5} maxLength={5000} rows={6} /></Field>
            <div><SubmitButton>{t("support.page.submit")}</SubmitButton></div>
          </ActionForm>
          <div className="mt-6 space-y-2 text-sm text-muted"><p>{t("support.page.lostText")}</p><p>{t("support.page.refundText")}</p><p><strong>{t("support.page.human")}.</strong> {t("support.page.humanText")}</p></div>
        </Card>
        <div className="space-y-8">
          {user && <section>
            <h2 className="mb-3 font-display text-2xl">{t("support.page.myTickets")}</h2>
            {tickets.length ? <Card className="divide-y divide-border">{tickets.map((tk) => (
              <Link key={tk.id} href={`/support/tickets/${tk.id}`} className="flex flex-wrap items-center gap-2 p-4 hover:bg-surface-2">
                <span className="min-w-0 flex-1"><span className="font-medium">{tk.subject}</span><span className="block text-xs text-muted">{tk.reference} · {t(`support.categories.${tk.category}`)} · {formatDateTime(tk.updated_at, locale)}</span></span>
                <Badge tone={tk.status === "pending_customer" ? "warning" : tk.status === "resolved" ? "success" : "neutral"}>{t(`support.page.status.${tk.status}`)}</Badge>
              </Link>))}</Card> : <EmptyState title={t("support.page.noTickets")} />}
          </section>}
          <section><h2 className="mb-3 font-display text-2xl">{t("support.page.chatTitle")}</h2><FaqList limit={8} /></section>
        </div>
      </div>
    </Container>
  );
}
