import Link from "next/link";
import type { TFn } from "@/i18n/translate";
import { Field, Input, Select } from "@/components/ui/primitives";
import { SEGMENTS } from "@/lib/connect";

/** Contact block of the short forms (server-rendered, uncontrolled). */
export function ContactFields({ t, phoneRequired, defaults }: { t: TFn; phoneRequired?: boolean; defaults?: { segment?: string; email?: string; name?: string } }) {
  return (
    <>
      <p className="text-sm text-muted">{t("connect.form.required")}</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={`${t("connect.form.establishment")} *`} htmlFor="establishment"><Input id="establishment" name="establishment" required minLength={2} maxLength={160} autoComplete="organization" /></Field>
        <Field label={t("connect.form.segment")} htmlFor="segment"><Select id="segment" name="segment" defaultValue={defaults?.segment ?? "company"}>{SEGMENTS.map((s) => <option key={s} value={s}>{t(`connect.form.segments.${s}`)}</option>)}</Select></Field>
        <Field label={`${t("connect.form.contactName")} *`} htmlFor="contactName"><Input id="contactName" name="contactName" required minLength={2} maxLength={120} autoComplete="name" defaultValue={defaults?.name} /></Field>
        <Field label={`${t("connect.form.email")} *`} htmlFor="email"><Input id="email" name="email" type="email" required maxLength={254} autoComplete="email" defaultValue={defaults?.email} /></Field>
        <Field label={`${t("connect.form.phone")}${phoneRequired ? " *" : ""}`} htmlFor="phone"><Input id="phone" name="phone" type="tel" pattern="[+0-9 ().\-]{6,30}" required={phoneRequired} autoComplete="tel" /></Field>
      </div>
      {/* honeypot: invisible to people, filled by simple bots */}
      <div className="absolute -left-[9999px]" aria-hidden="true"><label>{t("connect.form.website")}<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
    </>
  );
}
export function ConsentField({ t }: { t: TFn }) {
  return (
    <div className="flex items-start gap-3 text-sm"><input id="consent" type="checkbox" name="consent" required className="mt-1 h-4 w-4 shrink-0" />
      <p><label htmlFor="consent">{t("connect.form.consent")} *</label> <Link href="/connect/confidentialite" target="_blank" className="underline">{t("connect.form.privacyLink")}</Link></p></div>
  );
}
