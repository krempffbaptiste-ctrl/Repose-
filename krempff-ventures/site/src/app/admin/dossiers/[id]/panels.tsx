"use client";
import { useActionState } from "react";
import { Field, Submit } from "@/components/form";
import type { FormState } from "@/lib/validation";
import { addResult, inviteEntrepreneur } from "../../actions";
export function InvitePanel({ dossierId, hasAccount }: { dossierId: string; hasAccount: boolean }) {
  const [s, a] = useActionState<FormState, FormData>(inviteEntrepreneur, {});
  return <form action={a}><input type="hidden" name="dossierId" value={dossierId} />
    {s.ok ? <div className="notice"><p>Lien personnel, valable 7 jours et utilisable une fois. Il ne sera plus affiché.</p><p className="copy"><code>{s.ref}</code></p><a className="btn small" href={`mailto:${s.values?.email}?subject=${encodeURIComponent("Votre espace KREMPFF VENTURES")}&body=${encodeURIComponent(`Bonjour ${s.values?.name},\n\nVotre espace entrepreneur est ouvert. Choisissez votre mot de passe avec ce lien, valable 7 jours :\n${s.ref}\n\nÀ bientôt,\nKREMPFF VENTURES`)}`}>Préparer l&apos;e-mail</a></div>
      : <><p className="muted">{hasAccount ? "Un espace est déjà rattaché. Un nouveau lien permet de réinitialiser le mot de passe." : "L'entrepreneur n'a pas encore d'espace."}</p><Submit className="btn small">{hasAccount ? "Créer un nouveau lien" : "Ouvrir l'espace entrepreneur"}</Submit></>}
    {s.message && <p className="notice bad" role="alert">{s.message}</p>}</form>;
}
export function ResultForm({ dossierId }: { dossierId: string }) {
  const [s, a] = useActionState<FormState, FormData>(addResult, {});
  const v = (k: string) => s.values?.[k] as string | undefined;
  return <form action={a} className="form compact" key={JSON.stringify(s)}><input type="hidden" name="dossierId" value={dossierId} />{s.message && <p className="notice bad" role="alert">{s.message}</p>}
    <div className="two"><Field name="indicator" label="Indicateur" required value={v("indicator")} /><Field name="unit" label="Unité" required value={v("unit")} hint="Par exemple : € HT par mois" /><Field name="baseline" label="Valeur de référence" required value={v("baseline")} /><Field name="value" label="Valeur mesurée" required value={v("value")} /></div>
    <Field name="period" label="Période comparée" required value={v("period")} /><Field name="evidence" label="Pièce justificative" required value={v("evidence")} hint="Nature, date et emplacement du document." /><Submit className="btn small">Ajouter le résultat</Submit></form>;
}
