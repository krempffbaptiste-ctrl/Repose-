import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/server/auth";
import { getI18n } from "@/i18n/server";
import { env } from "@/server/env";
import { sql } from "@/server/db";
import { ActionForm } from "@/components/forms";
import { Field, Notice } from "@/components/ui";
import { safeNext } from "@/lib/safe-redirect";
import { loginAction } from "../../actions";

export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string; ready?: string }> }) {
  const sp = await searchParams;
  if (await getCurrentUser()) redirect(safeNext(sp.next));
  const { t } = await getI18n();
  const demo = env.ALLOW_DEMO_ACCOUNTS ? await sql<{ email: string; job_title: string }[]>`select u.email, e.job_title from users u join employees e on e.user_id = u.id where e.is_demo and u.email in ('fondateur@demo.example','rh@demo.example','directeur.site@demo.example','chef.equipe@demo.example','agent@demo.example','paie@demo.example') order by array_position(array['fondateur@demo.example','rh@demo.example','directeur.site@demo.example','chef.equipe@demo.example','agent@demo.example','paie@demo.example'], u.email)` : [];
  return <>
    <h1 className="text-2xl font-semibold">{t("auth.login")}</h1>
    {sp.ready && <div className="mt-4"><Notice tone="ok">{t("auth.password_ready")}</Notice></div>}
    <ActionForm action={loginAction} submit={t("auth.login")} className="mt-6 space-y-4" hidden={{ next: sp.next ?? "/" }}>
      <Field label={t("auth.email")}><input className="field" type="email" name="email" autoComplete="username" required /></Field>
      <Field label={t("auth.password")}><input className="field" type="password" name="password" autoComplete="current-password" required /></Field>
    </ActionForm>
    <Link href="/forgot" className="mt-4 inline-flex min-h-11 items-center text-sm text-sky underline underline-offset-2">{t("auth.forgot")}</Link>
    {demo.length > 0 && <div className="mt-6 rounded-lg border border-line bg-white p-4 text-sm"><p className="font-medium">{t("auth.demo_title")}</p><p className="mt-1 text-muted">{t("auth.demo_text")}</p>
      <ul className="mt-2 space-y-1">{demo.map((d) => <li key={d.email} className="flex flex-wrap justify-between gap-x-3"><code>{d.email}</code><span className="text-muted">{d.job_title}</span></li>)}</ul></div>}
  </>;
}
