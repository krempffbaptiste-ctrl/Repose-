import { getI18n } from "@/i18n/server";
import { sql } from "@/server/db";
import { sha256 } from "@/server/crypto";
import { AuthShell } from "../shell";
import { Alert } from "@/components/ui/primitives";

export default async function VerifyPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { t } = await getI18n();
  const { token } = await searchParams;
  let ok = false;
  if (token && token.length < 100) {
    const [r] = await sql<{ user_id: string }[]>`update auth_tokens set used_at = now() where token_hash = ${sha256(token)} and purpose = 'verify_email' and used_at is null and expires_at > now() returning user_id`;
    if (r) { await sql`update users set email_verified_at = now() where id = ${r.user_id}`; ok = true; }
  }
  return <AuthShell title="RIPOSE ID"><Alert tone={ok ? "success" : "danger"}>{ok ? t("auth.verify.ok") : t("auth.verify.invalid")}</Alert></AuthShell>;
}
