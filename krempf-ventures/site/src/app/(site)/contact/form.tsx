"use client";
import Link from "next/link";
import { useActionState } from "react";
import { Field, Honeypot, Submit } from "@/components/form";
import type { FormState } from "@/lib/validation";
import { contact } from "../actions";
export function ContactForm() {
  const [state, action] = useActionState<FormState, FormData>(contact, {});
  const v = (k: string) => state.values?.[k] as string | undefined;
  const e = (k: string) => state.errors?.[k];
  if (state.ok) return <div className="empty" role="status"><h2>Votre message est enregistré</h2><p>Nous vous répondrons à l&apos;adresse que vous avez indiquée.</p></div>;
  return (
    <form action={action} noValidate className="form" key={JSON.stringify(state.values ?? {})}>
      {state.message && <p className="notice bad" role="alert">{state.message}</p>}
      <div className="two"><Field name="name" label="Nom" required autoComplete="name" value={v("name")} error={e("name")} /><Field name="email" label="E-mail" type="email" required autoComplete="email" value={v("email")} error={e("email")} /></div>
      <Field name="subject" label="Sujet" required value={v("subject")} error={e("subject")} />
      <Field name="body" label="Message" rows={6} required value={v("body")} error={e("body")} />
      <Honeypot />
      <div className="field"><label className="check"><input type="checkbox" name="consent" defaultChecked={v("consent") === "on"} aria-invalid={e("consent") ? true : undefined} aria-describedby={e("consent") ? "consent-error" : undefined} /><span>J&apos;accepte que ces informations soient utilisées pour me répondre. <Link href="/confidentialite">Politique de confidentialité</Link></span></label>{e("consent") && <p className="error" id="consent-error">{e("consent")}</p>}</div>
      <Submit>Envoyer le message</Submit>
    </form>
  );
}
