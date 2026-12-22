"use client";
import { startTransition, useActionState, useRef } from "react";
import { useI18n } from "@/i18n/client";
import type { Key } from "@/i18n";
import { importAction, type ImportState } from "@/app/actions";
import { btn, Check, Field, Notice } from "./ui";

/** Check first, import second: the import button only appears for a file without a single error. */
export function ImportForm({ canInvite }: { canInvite: boolean }) {
  const { t } = useI18n(); const ref = useRef<HTMLFormElement>(null);
  const [state, dispatch, pending] = useActionState(async (prev: ImportState, fd: FormData) => (fd.get("mode") === "clear" ? null : importAction(prev, fd)), null);
  const run = (mode: string) => { const fd = new FormData(ref.current!); fd.set("mode", mode); startTransition(() => dispatch(fd)); };
  const r = state?.report; const ready = r && !r.issues.length && r.imported === null;
  return <form ref={ref} onSubmit={(e) => { e.preventDefault(); run("check"); }} className="space-y-4">
    <Field label={t("imp.file")} hint={t("imp.file_hint")}><input className="field" type="file" name="file" accept=".csv,text/csv" required onChange={() => run("clear")} /></Field>
    {canInvite ? <Check name="accounts" label={t("imp.accounts")} /> : <p className="text-sm text-muted">{t("imp.accounts_off")}</p>}
    <div className="flex flex-wrap items-center gap-3"><button type="submit" disabled={pending} className={btn(ready ? "ghost" : "primary")}>{pending ? t("imp.working") : t("imp.check")}</button>
      {ready && <button type="button" disabled={pending} onClick={() => run("import")} className={btn("primary")}>{t("imp.import", { count: r.valid })}</button>}</div>
    <div role="status">
      {state?.error && <Notice tone="bad">{state.error}</Notice>}
      {r?.imported != null && <Notice tone="ok">{t("imp.done", { count: r.imported })}</Notice>}
      {ready && <Notice tone="ok">{t("imp.ready", { count: r.valid })}</Notice>}
      {r && r.issues.length > 0 && <Notice tone="bad" title={t("imp.errors", { count: r.issues.length, total: r.total })}><ul className="mt-2 space-y-1">{r.issues.map((x, i) => <li key={i}>{t("imp.line", { line: x.line })} : {t(`imp.err.${x.code}` as Key, { value: x.value ?? "" })}</li>)}</ul></Notice>}
    </div>
  </form>;
}
