"use client";
import { useEffect, useState, useTransition } from "react";
import { Lightbulb, Thermometer, Fan, Music, AlarmClock, BellRing, Siren, Moon } from "lucide-react";
import { cabinAssistanceAction, cabinStateAction } from "../actions";
import type { CabinState } from "@/server/adapters/iot";

type L = Record<string, string>;
export function CabinPanel({ itemId, initial, endsAt, sounds, labels: allLabels, timeZone }: { itemId: string; initial: CabinState; endsAt: string; sounds: string[]; labels: Record<string, string | L>; timeZone: string }) {
  const labels = allLabels as L & { sounds: L };
  const [state, setState] = useState(initial);
  const [msg, setMsg] = useState<string | null>(null);
  const [left, setLeft] = useState(() => Math.max(0, new Date(endsAt).getTime() - Date.now()));
  const [pending, start] = useTransition();
  useEffect(() => { const id = setInterval(() => setLeft(Math.max(0, new Date(endsAt).getTime() - Date.now())), 1000); return () => clearInterval(id); }, [endsAt]);
  const h = Math.floor(left / 3600000), m = Math.floor((left % 3600000) / 60000), s = Math.floor((left % 60000) / 1000);
  const send = (patch: Partial<CabinState>) => {
    setState((p) => ({ ...p, ...patch }));
    start(async () => { const r = await cabinStateAction(itemId, patch); setMsg(r.ok ? labels.applied! : labels.error!); });
  };
  const help = (kind: "assistance" | "sos") => {
    if (kind === "sos" && !window.confirm(labels.sosConfirm)) return;
    start(async () => { const r = await cabinAssistanceAction(itemId, kind); if (r.ok) setMsg(kind === "sos" ? labels.sosSent! : labels.assistanceSent!); });
  };
  const alarmLocal = state.alarmAt ? new Intl.DateTimeFormat("fr", { hour: "2-digit", minute: "2-digit", timeZone, hourCycle: "h23" }).format(new Date(state.alarmAt)) : "";
  const card = "rounded-[1.25rem] border border-border bg-surface p-5";
  return (
    <div className="space-y-4">
      <div className="rounded-[1.5rem] ambience-sleep p-6 text-ivory">
        <p className="text-xs uppercase tracking-[0.18em] text-sand">{labels.remaining}</p>
        <p className="mt-1 font-mono text-5xl tabular-nums" aria-live="off">{String(h).padStart(2, "0")}:{String(m).padStart(2, "0")}:{String(s).padStart(2, "0")}</p>
      </div>
      {msg && <p role="status" className="rounded-xl bg-accent-soft p-3 text-sm text-accent">{msg}</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        <section className={card} aria-labelledby="l-light">
          <h2 id="l-light" className="flex items-center gap-2 font-semibold"><Lightbulb className="h-4 w-4" aria-hidden />{labels.light} · {state.light}%</h2>
          <input aria-labelledby="l-light" type="range" min={0} max={100} step={5} value={state.light} onChange={(e) => setState({ ...state, light: +e.target.value })} onPointerUp={() => send({ light: state.light })} onKeyUp={() => send({ light: state.light })} className="mt-3 w-full accent-[var(--primary)]" />
          <div className="mt-3 flex gap-2" role="group" aria-label={labels.colorTemp}>
            {(["warm", "neutral", "cool"] as const).map((c) => <button key={c} type="button" aria-pressed={state.colorTemp === c} onClick={() => send({ colorTemp: c })} className={`flex-1 rounded-full border px-3 py-1.5 text-sm ${state.colorTemp === c ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}>{labels[c]}</button>)}
          </div>
        </section>
        <section className={card} aria-labelledby="l-temp">
          <h2 id="l-temp" className="flex items-center gap-2 font-semibold"><Thermometer className="h-4 w-4" aria-hidden />{labels.temperature} · {state.temperatureC.toFixed(1)} °C</h2>
          <div className="mt-3 flex items-center gap-3">
            <button type="button" aria-label="-0.5 °C" onClick={() => send({ temperatureC: Math.max(18, state.temperatureC - 0.5) })} className="h-10 w-10 rounded-full border border-border text-lg">−</button>
            <div className="h-2 flex-1 rounded-full bg-surface-2"><div className="h-2 rounded-full bg-sand" style={{ width: `${((state.temperatureC - 18) / 6) * 100}%` }} /></div>
            <button type="button" aria-label="+0.5 °C" onClick={() => send({ temperatureC: Math.min(24, state.temperatureC + 0.5) })} className="h-10 w-10 rounded-full border border-border text-lg">+</button>
          </div>
          <h3 className="mt-4 flex items-center gap-2 text-sm font-medium"><Fan className="h-4 w-4" aria-hidden />{labels.ventilation}</h3>
          <div className="mt-2 flex gap-2" role="group" aria-label={labels.ventilation}>
            {[0, 1, 2, 3].map((v) => <button key={v} type="button" aria-pressed={state.ventilation === v} onClick={() => send({ ventilation: v as CabinState["ventilation"] })} className={`flex-1 rounded-full border py-1.5 text-sm ${state.ventilation === v ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}>{v}</button>)}
          </div>
        </section>
        <section className={card} aria-labelledby="l-sound">
          <h2 id="l-sound" className="flex items-center gap-2 font-semibold"><Music className="h-4 w-4" aria-hidden />{labels.sound}</h2>
          <div className="mt-3 grid grid-cols-2 gap-2" role="group" aria-labelledby="l-sound">
            {sounds.map((snd) => <button key={snd} type="button" aria-pressed={state.sound === snd} onClick={() => send({ sound: snd })} className={`rounded-full border px-3 py-1.5 text-sm ${state.sound === snd ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}>{labels.sounds[snd] ?? snd}</button>)}
          </div>
          <label className="mt-3 block text-sm">{labels.volume} · {state.volume}%
            <input type="range" min={0} max={100} step={5} value={state.volume} onChange={(e) => setState({ ...state, volume: +e.target.value })} onPointerUp={() => send({ volume: state.volume })} onKeyUp={() => send({ volume: state.volume })} className="mt-1 w-full" />
          </label>
        </section>
        <section className={card} aria-labelledby="l-alarm">
          <h2 id="l-alarm" className="flex items-center gap-2 font-semibold"><AlarmClock className="h-4 w-4" aria-hidden />{labels.alarm}</h2>
          <label className="mt-3 block text-sm">{labels.alarmAt}
            <input type="time" defaultValue={alarmLocal} onChange={(e) => {
              if (!e.target.value) return send({ alarmAt: null });
              const end = new Date(endsAt); const [hh, mm] = e.target.value.split(":").map(Number);
              const local = new Date(end); local.setHours(hh!, mm!, 0, 0);
              if (local > end) local.setDate(local.getDate() - 1);
              send({ alarmAt: local.toISOString() });
            }} className="mt-1 h-11 w-full rounded-xl border border-border bg-surface px-3" />
          </label>
          <label className="mt-3 flex items-center gap-2 text-sm"><Moon className="h-4 w-4" aria-hidden /><input type="checkbox" checked={state.doNotDisturb} onChange={(e) => send({ doNotDisturb: e.target.checked })} /> {labels.dnd}</label>
        </section>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <button type="button" disabled={pending} onClick={() => help("assistance")} className="flex h-12 items-center justify-center gap-2 rounded-full border border-border bg-surface font-medium"><BellRing className="h-4 w-4" aria-hidden />{labels.assistance}</button>
        <button type="button" disabled={pending} onClick={() => help("sos")} className="flex h-12 items-center justify-center gap-2 rounded-full bg-danger font-semibold text-white dark:text-ink"><Siren className="h-4 w-4" aria-hidden />{labels.sos}</button>
      </div>
    </div>
  );
}
