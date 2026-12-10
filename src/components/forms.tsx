"use client";
import { createContext, startTransition, useActionState, useContext, useEffect, useRef, type FormEvent, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/primitives";

type State = { error?: string; ok?: string } | null;

/** Pending state of an ActionForm submitted through a transition (useFormStatus does not see it). */
const PendingCtx = createContext(false);

export function SubmitButton({ children, className, variant }: { children: ReactNode; className?: string; variant?: "primary" | "secondary" | "danger" | "accent" }) {
  const status = useFormStatus();
  const inTransition = useContext(PendingCtx);
  const pending = status.pending || inTransition;
  return (
    <Button type="submit" disabled={pending} aria-busy={pending} className={className} variant={variant}>
      {pending ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden /> : null}
      {children}
    </Button>
  );
}

/**
 * Progressive-enhancement form bound to a server action returning {error|ok}.
 * With JavaScript, submission goes through a transition so React does NOT reset the fields:
 * on error the user keeps what they typed; on success the form is cleared.
 */
export function ActionForm({ action, children, className }: { action: (s: State, f: FormData) => Promise<State>; children: ReactNode; className?: string }) {
  const [state, formAction, isPending] = useActionState(action, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) ref.current?.reset();
  }, [state]);
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
    startTransition(() => formAction(data));
  };
  return (
    <form ref={ref} action={formAction} onSubmit={onSubmit} className={className} noValidate={false}>
      {state?.error && <div className="mb-4"><Alert tone="danger">{state.error}</Alert></div>}
      {state?.ok && <div className="mb-4"><Alert tone="success">{state.ok}</Alert></div>}
      <PendingCtx.Provider value={isPending}>{children}</PendingCtx.Provider>
    </form>
  );
}
