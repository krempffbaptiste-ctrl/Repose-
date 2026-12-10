import { getI18n } from "@/i18n/server";
import { requireUser } from "@/server/auth";
import { withUser } from "@/server/db";
import { locales, localeNames } from "@/i18n/config";
import { Alert, Card, Field, Input, PageHeader, Select } from "@/components/ui/primitives";
import { ActionForm, SubmitButton } from "@/components/forms";
import { updateProfileAction } from "../actions";

const ZONES = ["Europe/Paris", "Europe/London", "Europe/Zurich", "Europe/Berlin", "Europe/Madrid", "Europe/Rome", "America/New_York", "America/Los_Angeles", "Asia/Dubai", "Asia/Tokyo", "Asia/Shanghai", "UTC"];

export default async function ProfilePage() {
  const user = await requireUser("/account/profile");
  const { t } = await getI18n();
  const [p] = await withUser(user.id, (tx) => tx<{ first_name: string | null; last_name: string | null; display_name: string | null; locale: string; currency: string; timezone: string; preferences: { quiet?: boolean; accessible?: boolean }; phone: string | null; phone_verified_at: Date | null }[]>`
    select p.first_name, p.last_name, p.display_name, p.locale, p.currency, p.timezone, p.preferences, u.phone, u.phone_verified_at from profiles p join users u on u.id = p.user_id where p.user_id = ${user.id}`);
  return (
    <>
      <PageHeader title={t("account.profile.title")} />
      <Card className="p-6">
        <ActionForm action={updateProfileAction} className="grid gap-4 md:grid-cols-2">
          <Field label={t("account.profile.firstName")} htmlFor="firstName"><Input id="firstName" name="firstName" defaultValue={p?.first_name ?? ""} maxLength={80} autoComplete="given-name" /></Field>
          <Field label={t("account.profile.lastName")} htmlFor="lastName"><Input id="lastName" name="lastName" defaultValue={p?.last_name ?? ""} maxLength={80} autoComplete="family-name" /></Field>
          <Field label={t("account.profile.displayName")} htmlFor="displayName"><Input id="displayName" name="displayName" defaultValue={p?.display_name ?? ""} maxLength={80} /></Field>
          <Field label={t("account.profile.phone")} htmlFor="phone" hint={t("account.profile.phoneVerify")}><Input id="phone" name="phone" type="tel" defaultValue={p?.phone ?? ""} maxLength={30} autoComplete="tel" /></Field>
          <Field label={t("account.profile.locale")} htmlFor="locale"><Select id="locale" name="locale" defaultValue={p?.locale}>{locales.map((l) => <option key={l} value={l}>{localeNames[l]}</option>)}</Select></Field>
          <Field label={t("account.profile.currency")} htmlFor="currency"><Select id="currency" name="currency" defaultValue={p?.currency}>{["EUR", "CHF", "GBP", "USD", "AED", "JPY"].map((c) => <option key={c}>{c}</option>)}</Select></Field>
          <Field label={t("account.profile.timezone")} htmlFor="timezone"><Select id="timezone" name="timezone" defaultValue={p?.timezone}>{ZONES.map((z) => <option key={z}>{z}</option>)}</Select></Field>
          <fieldset className="md:col-span-2"><legend className="mb-2 text-sm font-medium">{t("account.profile.prefs")}</legend>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="quiet" defaultChecked={p?.preferences.quiet} className="h-4 w-4" />{t("account.profile.quiet")}</label>
            <label className="mt-2 flex items-center gap-2 text-sm"><input type="checkbox" name="accessible" defaultChecked={p?.preferences.accessible} className="h-4 w-4" />{t("account.profile.accessibleNeeds")}</label>
          </fieldset>
          <div className="md:col-span-2"><SubmitButton>{t("common.actions.save")}</SubmitButton></div>
        </ActionForm>
      </Card>
      <div className="mt-6"><Alert title={t("account.profile.avatar")}>{t("account.profile.avatarText")}</Alert></div>
    </>
  );
}
