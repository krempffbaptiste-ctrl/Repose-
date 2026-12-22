import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { ActionForm, SubmitButton } from "@/components/forms";
import { Badge, Card, Field, Input, Select } from "@/components/ui/primitives";
import { requireBuyer } from "@/server/connect/session";
import { team } from "@/server/connect/space";
import { inviteAction, removeMemberAction } from "../actions";

export async function generateMetadata(): Promise<Metadata> { return { title: (await getI18n()).t("connect.space.users.title") }; }
export default async function UsersPage() {
  const { t } = await getI18n();
  const { user, current } = await requireBuyer();
  const rows = await team(user.id, current.customer_id), owner = current.role === "owner", k = "connect.space.users";
  return (
    <>
      <h1 className="font-display text-4xl">{t(`${k}.title`)}</h1><p className="mt-3 max-w-2xl text-muted">{t(`${k}.text`)}</p>
      <ul className="mt-8 divide-y divide-border border-y border-border">{rows.map((m) => (
        <li key={m.user_id} className="flex flex-wrap items-center justify-between gap-3 py-4"><div className="min-w-0"><p className="font-medium">{m.display_name ?? m.email}</p><p className="truncate text-sm text-muted">{m.email}</p></div><div className="flex items-center gap-3"><Badge>{t(`${k}.roles.${m.role}`)}</Badge>
          {m.role !== "owner" && m.user_id !== user.id && (owner || m.role === "member") && <ActionForm action={removeMemberAction}><input type="hidden" name="userId" value={m.user_id} /><SubmitButton variant="secondary" className="h-9">{t(`${k}.remove`)}<span className="sr-only"> — {m.display_name ?? m.email}</span></SubmitButton></ActionForm>}</div></li>))}</ul>
      <Card className="mt-10 max-w-xl p-6"><h2 className="font-display text-2xl">{t(`${k}.invite`)}</h2>
        <ActionForm action={inviteAction} className="mt-5 space-y-4"><Field label={t(`${k}.email`)} htmlFor="email"><Input id="email" name="email" type="email" required maxLength={254} /></Field>
          <Field label={t(`${k}.role`)} htmlFor="role"><Select id="role" name="role"><option value="member">{t(`${k}.roles.member`)}</option>{owner && <option value="manager">{t(`${k}.roles.manager`)}</option>}</Select></Field><SubmitButton>{t(`${k}.send`)}</SubmitButton></ActionForm></Card>
    </>
  );
}
