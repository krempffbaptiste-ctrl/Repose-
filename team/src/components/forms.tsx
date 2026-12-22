"use client";
import { startTransition, useActionState, useRef, type ReactNode } from "react";
import { useI18n } from "@/i18n/client";
import { btn, cx } from "./ui";
import type { ActionState } from "@/lib/action-state";

type Action = (prev: ActionState, fd: FormData) => Promise<ActionState>;
/** Form bound to a server action: shows the outcome next to the button and keeps what was typed when it fails. */
export function ActionForm({ action, children, submit, variant = "primary", confirm, className, hidden, resetOnOk, inline, decision }: {
  action: Action; children?: ReactNode; submit?: ReactNode; /** Approve / reject pair instead of a single button. */ decision?: boolean; variant?: "primary" | "ghost" | "danger" | "light"; confirm?: string; className?: string; hidden?: Record<string, string>; resetOnOk?: boolean; inline?: boolean;
}) {
  const { t } = useI18n();
  const ref = useRef<HTMLFormElement>(null);
  const [state, dispatch, pending] = useActionState(async (prev: ActionState, fd: FormData) => {
    const r = await action(prev, fd);
    if (r?.ok && resetOnOk) ref.current?.reset();
    return r;
  }, null);
  return <form ref={ref} action={dispatch} className={className} onSubmit={(e) => {
    e.preventDefault(); // manual dispatch: React would otherwise clear the fields, even after an error
    if (confirm && !window.confirm(confirm)) return;
    const fd = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
    startTransition(() => dispatch(fd));
  }}>
    {hidden && Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
    {children}
    <div className={cx(!inline && "mt-4", "flex flex-wrap items-center gap-3")}>
      {decision ? <>
        <button type="submit" name="decision" value="approve" disabled={pending} className={btn("primary")}>{t("ui.approve")}</button>
        <button type="submit" name="decision" value="reject" disabled={pending} className={btn("danger")}>{t("ui.reject")}</button>
      </> : <button type="submit" disabled={pending} className={btn(variant)}>{pending ? t("ui.saving") : submit}</button>}
      <span role="status" className="text-sm">{state?.error && <span className="font-medium text-bad">{state.error}</span>}{state?.ok && <span className="font-medium text-ok">{state.ok}</span>}</span>
    </div>
    {state?.data?.secret && <div className="mt-3 rounded-lg bg-warn-soft p-3 text-sm text-warn"><p className="font-medium">{state.data.secretLabel}</p><code className="mt-1 block select-all break-all text-ink">{state.data.secret}</code></div>}
  </form>;
}
export function PrintButton() { const { t } = useI18n(); return <button type="button" className={btn("ghost")} onClick={() => window.print()}>{t("ui.print")}</button>; }
