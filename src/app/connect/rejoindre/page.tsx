import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { ActionForm, SubmitButton } from "@/components/forms";
import { Alert, Container } from "@/components/ui/primitives";
import { requireConnectUser } from "@/server/connect/session";
import { joinAction } from "../espace/actions";

export const metadata: Metadata = { title: "Invitation", robots: { index: false }, referrer: "no-referrer" };
export default async function JoinPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { t } = await getI18n();
  const token = String((await searchParams).token ?? "").slice(0, 100);
  await requireConnectUser(`/connect/rejoindre?token=${encodeURIComponent(token)}`);
  return (
    <Container className="max-w-xl pt-16">
      <h1 className="font-display text-4xl">{t("connect.space.join.title")}</h1>
      {token ? <><p className="mb-8 mt-3 text-muted">{t("connect.space.join.text")}</p><ActionForm action={joinAction}><input type="hidden" name="token" value={token} /><SubmitButton>{t("connect.space.join.accept")}</SubmitButton></ActionForm></> : <div className="mt-6"><Alert tone="warning">{t("connect.space.join.invalid")}</Alert></div>}
    </Container>
  );
}
