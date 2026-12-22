import type { Metadata } from "next";
import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { ActionForm, SubmitButton } from "@/components/forms";
import { Container, Field, Textarea } from "@/components/ui/primitives";
import { ConsentField, ContactFields } from "@/components/connect/form-fields";
import { PageIntro } from "@/components/connect/ui";
import { cn } from "@/lib/utils";
import { getCurrentUser } from "@/server/auth";
import { requestAction } from "../actions";

const KINDS = { contact: "contact", demo: "demo", rappel: "callback" } as const;
export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("connect.contact.title"), description: t("connect.contact.lead") };
}
export default async function ContactPage({ searchParams }: { searchParams: Promise<{ sujet?: string }> }) {
  const { t } = await getI18n();
  const { sujet } = await searchParams;
  const user = await getCurrentUser();
  const kind = KINDS[sujet as keyof typeof KINDS] ?? "contact";
  return (
    <Container className="max-w-4xl">
      <PageIntro title={t("connect.contact.title")} lead={t("connect.contact.lead")} />
      <nav aria-label={t("connect.contact.kind")} className="mt-10 flex flex-wrap gap-2">
        {Object.entries(KINDS).map(([slug, k]) => <Link key={k} href={`/connect/contact?sujet=${slug}`} scroll={false} aria-current={k === kind ? "page" : undefined} className={cn("rounded-full border px-5 py-2.5 text-sm font-medium", k === kind ? "border-accent bg-accent-soft text-accent" : "border-border hover:bg-surface-2")}>{t(`connect.contact.kinds.${k}`)}</Link>)}
      </nav>
      {kind === "demo" && <p className="mt-5 max-w-2xl text-sm text-muted">{t("connect.contact.demoNote")}</p>}
      <ActionForm key={kind} action={requestAction} className="relative mt-8 space-y-6">
        <input type="hidden" name="kind" value={kind} />
        <div className="space-y-4"><ContactFields t={t} phoneRequired={kind === "callback"} defaults={{ email: user?.email, name: user?.displayName }} /></div>
        <Field label={`${t("connect.form.message")}${kind === "contact" ? " *" : ""}`} htmlFor="message"><Textarea id="message" name="message" required={kind === "contact"} minLength={kind === "contact" ? 10 : undefined} maxLength={4000} /></Field>
        <ConsentField t={t} />
        <SubmitButton>{t("connect.contact.submit")}</SubmitButton>
      </ActionForm>
    </Container>
  );
}
