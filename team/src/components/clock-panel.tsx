"use client";
import { useActionState, useEffect, useState } from "react";
import { useI18n } from "@/i18n/client";
import type { Key } from "@/i18n";
import { punchAction } from "@/app/actions";
import { hm, localTime } from "@/lib/time";
import { btn } from "./ui";

type Kind = "in" | "out" | "break_start" | "break_end";
export function ClockPanel({ state, timezone }: { state: { state: "off" | "working" | "break"; since: Date | null }; timezone: string }) {
  const { t } = useI18n();
  const [res, dispatch, pending] = useActionState(punchAction, null);
  const [now, setNow] = useState<number | null>(null); // rendered only in the browser: no hydration mismatch
  useEffect(() => { const f = () => setNow(Date.now()); f(); const h = setInterval(f, 30_000); return () => clearInterval(h); }, []);
  const kinds: Kind[] = state.state === "off" ? ["in"] : state.state === "working" ? ["out", "break_start"] : ["break_end", "out"];
  return <div>
    <p className="text-sm text-sky-light">{t("clock.status")}</p>
    <p className="mt-1 text-2xl font-semibold">{t(`clock.state.${state.state}` as Key)}</p>
    <p className="tnum min-h-5 text-sm">{state.since && <>{t("clock.since", { time: localTime(state.since, timezone) })}{now !== null && ` · ${hm(Math.max(0, Math.floor((now - state.since.getTime()) / 60_000)))}`}</>}</p>
    <form action={dispatch} className="mt-3 flex flex-wrap gap-2">{kinds.map((k, i) => <button key={k} name="kind" value={k} disabled={pending} className={i === 0 ? btn("light") : "min-h-11 rounded-lg border border-white/40 px-4 text-sm font-semibold hover:bg-white/10 disabled:opacity-50"}>{t(`clock.${k}` as Key)}</button>)}</form>
    <p role="status" className="mt-2 min-h-5 text-sm">{res?.error ?? res?.ok}</p>
  </div>;
}
