import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { requireUser } from "@/server/auth";
import { Alert, Card, Container, PageHeader } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";
import { acceptInvitationAction } from "../actions";

export const metadata: Metadata = { robots: { index: false }, referrer: "no-referrer" };

export default async function JoinCorporatePage({ searchParams }: { searchParams: Promise<{ token?: string; invalid?: string }> }) {
  const sp = await searchParams;
  await requireUser(sp.token ? `/corporate/join?token=${encodeURIComponent(sp.token)}` : "/corporate");
  const { t } = await getI18n();
  return (
    <Container className="max-w-xl py-10">
      <PageHeader eyebrow={t("business.eyebrow")} title={t("business.join.title")} />
      {sp.invalid || !sp.token ? <Alert tone="danger">{t("business.join.invalid")}</Alert> : (
        <Card className="p-6">
          <p>{t("business.join.text")}</p>
          <form action={acceptInvitationAction} className="mt-6"><input type="hidden" name="token" value={sp.token} /><Button type="submit">{t("business.join.accept")}</Button></form>
        </Card>
      )}
    </Container>
  );
}
