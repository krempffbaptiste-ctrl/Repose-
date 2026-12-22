"use client";
import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import { Field, Honeypot, Submit } from "@/components/form";
import { MATURITY, PROGRAM_INTEREST, SECTORS } from "@/lib/labels";
import type { FormState } from "@/lib/validation";
import { apply } from "../actions";

export function ApplicationForm({ services, program }: { services: string[]; program?: string }) {
  const [state, action] = useActionState<FormState, FormData>(apply, {});
  const top = useRef<HTMLDivElement>(null);
  useEffect(() => { if (state.message || state.ok) top.current?.focus(); }, [state]);
  const v = (k: string) => state.values?.[k] as string | undefined;
  const e = (k: string) => state.errors?.[k];
  if (state.ok) return (
    <div className="empty" ref={top} tabIndex={-1} role="status"><h2>Votre candidature est enregistrée</h2>
      {state.ref && <p>Référence du dossier : <b>{state.ref}</b>. Notez-la, elle vous sera demandée si vous nous écrivez.</p>}
      <p>Une personne va lire votre dossier. Si nous pouvons vous aider, nous vous proposerons un entretien de diagnostic gratuit. Sinon, nous vous dirons pourquoi.</p></div>);
  const support = (state.values?.support ?? []) as string[];
  return (
    <form action={action} noValidate className="form" key={JSON.stringify(state.values ?? {})}>
      <div ref={top} tabIndex={-1}>{state.message && <p className="notice bad" role="alert">{state.message}</p>}</div>
      <fieldset><legend>Vous</legend><div className="two">
        <Field name="firstName" label="Prénom" required autoComplete="given-name" value={v("firstName")} error={e("firstName")} />
        <Field name="lastName" label="Nom" required autoComplete="family-name" value={v("lastName")} error={e("lastName")} />
        <Field name="email" label="E-mail" type="email" required autoComplete="email" value={v("email")} error={e("email")} />
        <Field name="phone" label="Téléphone" type="tel" autoComplete="tel" value={v("phone")} error={e("phone")} />
        <Field name="location" label="Ville et pays" value={v("location")} error={e("location")} /></div></fieldset>
      <fieldset><legend>Votre projet</legend>
        <Field name="projectName" label="Nom du projet" required value={v("projectName")} error={e("projectName")} hint="Un nom provisoire suffit." />
        <Field name="pitch" label="Présentation du projet" required rows={5} value={v("pitch")} error={e("pitch")} hint="Quel problème, pour qui, et quelle solution ? Ne partagez pas d'informations confidentielles à ce stade." />
        <div className="two">
          <Field name="sector" label="Secteur" required options={SECTORS.map((s) => [s, s] as const)} value={v("sector")} error={e("sector")} />
          <Field name="maturity" label="Stade de développement" required options={Object.entries(MATURITY)} value={v("maturity")} error={e("maturity")} /></div></fieldset>
      <fieldset><legend>Vos objectifs et vos difficultés</legend>
        <Field name="goals" label="Objectifs" required rows={3} value={v("goals")} error={e("goals")} hint="Qu'aimeriez-vous avoir accompli dans 12 mois ?" />
        <Field name="difficulties" label="Difficultés rencontrées" required rows={3} value={v("difficulties")} error={e("difficulties")} hint="Qu'est-ce qui vous bloque aujourd'hui ?" /></fieldset>
      <fieldset><legend>L&apos;accompagnement recherché</legend>
        <Field name="programInterest" label="Programme envisagé" required options={Object.entries(PROGRAM_INTEREST)} value={v("programInterest") ?? program} error={e("programInterest")} />
        <div className="field" role="group" aria-labelledby="support-label"><p id="support-label" className="as-label">Domaines d&apos;aide <span className="optional">(facultatif)</span></p>
          <div className="checks">{services.map((s) => <label key={s}><input type="checkbox" name="support" value={s} defaultChecked={support.includes(s)} />{s}</label>)}</div></div></fieldset>
      <Honeypot />
      <div className="field"><label className="check"><input type="checkbox" name="consent" defaultChecked={v("consent") === "on"} aria-invalid={e("consent") ? true : undefined} aria-describedby={e("consent") ? "consent-error" : undefined} />
        <span>J&apos;accepte que KREMPFF VENTURES utilise ces informations pour étudier ma candidature et me répondre. <Link href="/confidentialite">Politique de confidentialité</Link></span></label>
        {e("consent") && <p className="error" id="consent-error">{e("consent")}</p>}</div>
      <Submit>Envoyer ma candidature</Submit>
    </form>
  );
}
