"use client";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";

/** Client error boundary: no stack traces or internals are shown to users. Bilingual because messages are server-side. */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error.digest ?? "error"); }, [error]);
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <h1 className="font-display text-3xl">Une erreur est survenue · Something went wrong</h1>
      <p className="mt-3 text-muted">Réessayez dans un instant. Si le problème persiste, contactez l'assistance. · Please try again. If it persists, contact support.</p>
      {error.digest && <p className="mt-2 text-xs text-muted">Ref. {error.digest}</p>}
      <div className="mt-6 flex justify-center gap-3"><Button onClick={reset}>Réessayer · Retry</Button><a className="underline underline-offset-4 self-center" href="/support">Assistance · Support</a></div>
    </div>
  );
}
