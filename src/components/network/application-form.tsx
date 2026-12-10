import type { TFn } from "@/i18n/translate";
import { Field, Input, Select, Textarea } from "@/components/ui/primitives";
import { ActionForm, SubmitButton } from "@/components/forms";
import { submitApplicationAction } from "@/app/franchise/actions";

export function ApplicationForm({ t, kinds, submitLabel }: { t: TFn; kinds: string[]; submitLabel?: string }) {
  return (
    <ActionForm action={submitApplicationAction} className="grid gap-4 md:grid-cols-2">
      {kinds.length > 1 ? (
        <Field label={t("network.form.kind")} htmlFor="kind"><Select id="kind" name="kind">{kinds.map((k) => <option key={k} value={k}>{t(`admin.applications.kinds.${k}`)}</option>)}</Select></Field>
      ) : <input type="hidden" name="kind" value={kinds[0]} />}
      <Field label={t("network.form.fullName")} htmlFor="fullName"><Input id="fullName" name="fullName" required maxLength={120} autoComplete="name" /></Field>
      <Field label={t("network.form.email")} htmlFor="email"><Input id="email" name="email" type="email" required maxLength={254} autoComplete="email" /></Field>
      <Field label={t("network.form.company")} htmlFor="company"><Input id="company" name="company" maxLength={160} autoComplete="organization" /></Field>
      <Field label={t("network.form.country")} htmlFor="country"><Input id="country" name="country" maxLength={80} autoComplete="country-name" /></Field>
      <Field label={t("network.form.city")} htmlFor="city"><Input id="city" name="city" maxLength={120} /></Field>
      <div className="md:col-span-2"><Field label={t("network.form.message")} htmlFor="message"><Textarea id="message" name="message" rows={5} required minLength={10} maxLength={4000} /></Field></div>
      <div className="hidden" aria-hidden><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <label className="flex items-start gap-2 text-sm md:col-span-2"><input type="checkbox" name="consent" required className="mt-0.5 h-4 w-4" />{t("network.form.consent")}</label>
      <div className="md:col-span-2"><SubmitButton>{submitLabel ?? t("network.form.submit")}</SubmitButton></div>
    </ActionForm>
  );
}
