"use client";
import { useEffect, useState, useTransition } from "react";
import { useI18n } from "@/i18n/client";
import type { Key } from "@/i18n";
import { kioskPunchAction } from "@/app/actions";

const KINDS = ["in", "break_start", "break_end", "out"] as const;
/** Shared terminal: nothing about a person stays on screen for more than a few seconds. */
export function KioskPad() {
  const { t } = useI18n();
  const [number, setNumber] = useState(""); const [pin, setPin] = useState(""); const [field, setField] = useState<"number" | "pin">("number");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null); const [pending, start] = useTransition();
  useEffect(() => { if (!msg && !number && !pin) return; const h = setTimeout(() => { setMsg(null); setNumber(""); setPin(""); setField("number"); }, msg ? 6000 : 30000); return () => clearTimeout(h); }, [msg, number, pin]);
  const press = (d: string) => { setMsg(null); if (field === "number") setNumber((v) => (v + d).slice(0, 6)); else setPin((v) => (v + d).slice(0, 6)); };
  const back = () => (field === "number" ? setNumber((v) => v.slice(0, -1)) : setPin((v) => v.slice(0, -1)));
  const send = (kind: (typeof KINDS)[number]) => start(async () => {
    const r = await kioskPunchAction({ number, pin, kind });
    setNumber(""); setPin(""); setField("number");
    setMsg("ok" in r ? { ok: true, text: `${r.ok.firstName} — ${t(`clock.done.${kind}` as Key)}` } : { ok: false, text: r.error });
  });
  const box = (f: "number" | "pin", label: string, value: string) => <button type="button" onClick={() => setField(f)} aria-pressed={field === f} className={`flex-1 rounded-xl border-2 p-3 text-left ${field === f ? "border-sky-light bg-white/10" : "border-white/20"}`}><span className="block text-xs text-sky-light">{label}</span><span className="tnum block min-h-8 text-2xl">{value || "\u00a0"}</span></button>;
  return <div className="mt-6 w-full max-w-md">
    <div className="flex gap-3">{box("number", t("kiosk.number"), number)}{box("pin", t("kiosk.pin"), "•".repeat(pin.length))}</div>
    <div className="mt-4 grid grid-cols-3 gap-3">{["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => <button key={d} type="button" onClick={() => press(d)} className="tnum min-h-16 rounded-xl bg-white/10 text-2xl hover:bg-white/20">{d}</button>)}
      <button type="button" onClick={back} aria-label={t("kiosk.erase")} className="min-h-16 rounded-xl bg-white/10 text-xl hover:bg-white/20">⌫</button><button type="button" onClick={() => press("0")} className="tnum min-h-16 rounded-xl bg-white/10 text-2xl hover:bg-white/20">0</button>
      <button type="button" onClick={() => setField("pin")} className="min-h-16 rounded-xl bg-white/10 text-sm font-semibold hover:bg-white/20">{t("kiosk.next")}</button></div>
    <div className="mt-4 grid grid-cols-2 gap-3">{KINDS.map((k) => <button key={k} type="button" disabled={pending || !number || pin.length !== 6} onClick={() => send(k)} className="min-h-16 rounded-xl bg-white font-semibold text-night hover:bg-sky-soft disabled:opacity-40">{t(`clock.${k}` as Key)}</button>)}</div>
    <p role="status" aria-live="assertive" className={`mt-4 min-h-8 text-center text-lg font-semibold ${msg?.ok ? "text-[#8FE0B5]" : "text-[#FFB4B4]"}`}>{msg?.text}</p>
  </div>;
}
