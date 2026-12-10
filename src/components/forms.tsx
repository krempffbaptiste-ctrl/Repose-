"use client";
import { useActionState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/primitives";

type State = { error?: string; ok?: string } | null;

export function SubmitButton({ children, className, variant }: { children: ReactNode; className?: string; variant?: "primary" | "secondary" | "danger" | "accent" }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} aria-busy={pending} className={className} variant={variant}>
      {pending ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden /> : null}
      {children}
    </Button>
  );
}

/** Progressive-enhancement form bound to a server action returning {error|ok}. */
export function ActionForm({ action, children, className }: { action: (s: State, f: FormData) => Promise<State>; children: ReactNode; className?: string }) {
  const [state, formAction] = useActionState(action, null);
  return (
    <form action={formAction} className={className} noValidate={false}>
      {state?.error && <div className="mb-4"><Alert tone="danger">{state.error}</Alert></div>}
      {state?.ok && <div className="mb-4"><Alert tone="success">{state.ok}</Alert></div>}
      {children}
    </form>
  );
}
