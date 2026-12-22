"use client";
import { useActionState } from "react";
import { Field, Submit } from "@/components/form";
import { APPT_MODE } from "@/lib/labels";
import type { FormState } from "@/lib/validation";
import { activate, askAppointment, signIn } from "./actions";

export function SignInForm() {
  const [s, a] = useActionState<FormState, FormData>(signIn, {});
  return <form action={a} className="form">{s.message && <p className="notice bad" role="alert">{s.message}</p>}
    <Field name="email" label="E-mail" type="email" required autoComplete="username" value={s.values?.email as string} />
    <Field name="password" label="Mot de passe" type="password" required autoComplete="current-password" /><Submit>Se connecter</Submit></form>;
}
export function ActivateForm({ token }: { token: string }) {
  const [s, a] = useActionState<FormState, FormData>(activate, {});
  return <form action={a} className="form">{s.message && <p className="notice bad" role="alert">{s.message}</p>}<input type="hidden" name="token" value={token} />
    <Field name="password" label="Nouveau mot de passe" type="password" required autoComplete="new-password" hint="12 caractères au minimum. Une phrase fonctionne bien." error={s.errors?.password} />
    <Field name="confirm" label="Confirmer le mot de passe" type="password" required autoComplete="new-password" error={s.errors?.confirm} /><Submit>Activer mon accès</Submit></form>;
}
export function AppointmentForm({ dossierId }: { dossierId: string }) {
  const [s, a] = useActionState<FormState, FormData>(askAppointment, {});
  return <form action={a} className="form compact"><input type="hidden" name="dossierId" value={dossierId} />
    <Field name="topic" label="Sujet" required maxLength={160} /><Field name="mode" label="Format" required options={Object.entries(APPT_MODE)} value="visio" />
    <Field name="message" label="Vos disponibilités" rows={2} maxLength={1000} hint="Deux ou trois créneaux qui vous conviennent." /><Submit>Demander un rendez-vous</Submit>
    {s.message && <p className={s.ok ? "notice" : "notice bad"} role="status">{s.message}</p>}</form>;
}
