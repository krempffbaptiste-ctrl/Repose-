"use client";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ArrowDown, ArrowUp, Camera, ChevronLeft, ChevronRight, Maximize, Minimize, Moon, MousePointer2, Pause, Play, RotateCcw, RotateCw, Sun, Tag, X } from "lucide-react";
import { STOPS, ZONE_IDS, zoneArea, type AreaId, type StopId, type ZoneId } from "@/lib/store/plan";
import type { Move, StoreEngine, ViewMode } from "./engine";
import "./viewer.css";

/** Universe pages that already exist on the platform. MIND has no equivalent yet, so it has no link. */
const LINKS: Partial<Record<ZoneId, string>> = { welcome: "/explore", rest: "/sleep", food: "/food", wellness: "/wellness" };
const isZone = (v: string | null): v is ZoneId => ZONE_IDS.includes(v as ZoneId);

export type StoreViewerProps = {
  /** Flat translations of the `store` namespace: "viewer.play" → text. */
  strings: Record<string, string>;
  locale: string;
  /** false in the standalone file, where platform pages do not exist */
  links?: boolean;
  /** false where the host page forbids downloads (sandboxed frame): the button is then not offered */
  capture?: boolean;
  className?: string;
};

export default function StoreViewer({ strings, locale, links = true, capture: canCapture = true, className }: StoreViewerProps) {
  const s = useCallback((k: string, vars?: Record<string, string>) => Object.entries(vars ?? {}).reduce((a, [n, v]) => a.replaceAll(`{${n}}`, v), strings[k] ?? k), [strings]);
  const host = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), engine = useRef<StoreEngine | null>(null);
  const labels = useRef<Partial<Record<ZoneId, HTMLButtonElement | null>>>({});
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [mode, setMode] = useState<ViewMode>("walk");
  const [evening, setEvening] = useState(false);
  const [showLabels, setShowLabels] = useState(true);
  const [tour, setTour] = useState(false);
  const [stop, setStop] = useState<StopId | null>(null);
  const [area, setArea] = useState<AreaId | null>(null);
  const [card, setCard] = useState<ZoneId | null>(null);
  const [full, setFull] = useState(false);
  const [caps, setCaps] = useState({ touch: false, fullscreen: false });
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false, live: StoreEngine | null = null;
    setCaps({ touch: matchMedia("(pointer: coarse)").matches, fullscreen: document.fullscreenEnabled === true });
    (async () => {
      const { createEngine } = await import("./engine");
      if (cancelled || !host.current || !canvas.current) return;
      const e = await createEngine(host.current, canvas.current, {
        onStop: (id) => { setStop(id); setCard(isZone(id) ? id : null); setMode("walk"); },
        onTour: setTour,
        onArea: setArea,
        onPick: setCard,
        onLock: (on) => setMessage(on ? "viewer.locked" : null),
        onLabels: (p) => { // written straight to the DOM: this runs on every frame
          for (const id of ZONE_IDS) {
            const el = labels.current[id], at = p[id];
            if (!el) continue;
            el.style.visibility = at ? "visible" : "hidden";
            if (at) el.style.transform = `translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px) translate(-50%, -50%)`;
          }
        },
      }, { reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches });
      if (cancelled) { e.dispose(); return; }
      live = e; engine.current = e;
      setState("ready");
    })().catch((err: unknown) => { console.warn("RIPOSE Store 3D unavailable:", err); if (!cancelled) setState("failed"); });
    const fs = () => setFull(document.fullscreenElement === host.current);
    document.addEventListener("fullscreenchange", fs);
    return () => { cancelled = true; document.removeEventListener("fullscreenchange", fs); live?.dispose(); engine.current = null; };
  }, []);

  const ready = state === "ready";
  const changeMode = (m: ViewMode) => { setMode(m); setStop(null); setCard(null); engine.current?.setMode(m); };
  const capture = async () => {
    const blob = await engine.current?.snapshot();
    if (!blob) { setMessage("viewer.captureFailed"); return; }
    const url = URL.createObjectURL(blob), a = document.createElement("a");
    a.href = url; a.download = `ripose-store-${mode === "walk" ? (stop ?? area ?? "vue") : mode}.png`; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };
  const caption = stop && !isZone(stop) ? s(`viewer.captions.${stop}`) : null;
  const help = mode === "iso" ? "viewer.helpOrbit" : mode === "plan" ? "viewer.helpPlan" : caps.touch ? "viewer.helpTouch" : "viewer.helpDesktop";
  const holdProps = (m: Move) => ({
    onPointerDown: (e: React.PointerEvent) => { e.currentTarget.setPointerCapture(e.pointerId); engine.current?.hold(m, true); },
    onPointerUp: () => engine.current?.hold(m, false), onPointerCancel: () => engine.current?.hold(m, false), onLostPointerCapture: () => engine.current?.hold(m, false),
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
    onKeyDown: (e: React.KeyboardEvent) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); engine.current?.hold(m, true); } },
    onKeyUp: () => engine.current?.hold(m, false), onBlur: () => engine.current?.hold(m, false),
  });
  const icon = (label: string, onClick: () => void, child: ReactNode, pressed?: boolean) => (
    <button type="button" className="rsv-icon" aria-label={label} title={label} aria-pressed={pressed} disabled={!ready} onClick={onClick}>{child}</button>
  );

  return (
    <div ref={host} className={`rsv ${className ?? ""}`} role="region" aria-label={s("viewer.label")} tabIndex={0} data-state={state} data-mode={mode} data-area={area ?? ""} data-stop={stop ?? ""}>
      <canvas ref={canvas} aria-hidden="true" />

      {state === "loading" && <p className="rsv-status" role="status">{s("viewer.loading")}</p>}
      {state === "failed" && <p className="rsv-status" role="alert">{s("viewer.failed")}</p>}

      {ready && showLabels && ZONE_IDS.map((id) => (
        <button key={id} type="button" className="rsv-label" style={{ visibility: "hidden" } as CSSProperties} ref={(el) => { labels.current[id] = el; }} aria-label={s("viewer.open", { zone: s(`areas.${id}`) })} onClick={() => setCard(id)}>{s(`areas.${id}`)}</button>
      ))}

      {state !== "failed" && <>
        <div className="rsv-top">
          <div className="rsv-group" role="group" aria-label={s("viewer.views")}>
            {(["walk", "iso", "plan"] as const).map((m) => <button key={m} type="button" className="rsv-seg" aria-pressed={mode === m} disabled={!ready} onClick={() => changeMode(m)}>{s(`viewer.${m}`)}</button>)}
          </div>
          <div className="rsv-group">
            {icon(s(showLabels ? "viewer.labelsOff" : "viewer.labelsOn"), () => setShowLabels(!showLabels), <Tag aria-hidden />, showLabels)}
            {icon(s(evening ? "viewer.day" : "viewer.evening"), () => { engine.current?.setEvening(!evening); setEvening(!evening); }, evening ? <Sun aria-hidden /> : <Moon aria-hidden />)}
            {!caps.touch && mode === "walk" && icon(s("viewer.lock"), () => { engine.current?.lockPointer().catch(() => setMessage("viewer.lockFailed")); }, <MousePointer2 aria-hidden />)}
            {canCapture && icon(s("viewer.capture"), () => void capture(), <Camera aria-hidden />)}
            {caps.fullscreen && icon(s(full ? "viewer.exitFullscreen" : "viewer.fullscreen"), () => { if (full) void document.exitFullscreen(); else void host.current?.requestFullscreen().catch(() => undefined); }, full ? <Minimize aria-hidden /> : <Maximize aria-hidden />)}
          </div>
        </div>

        {card && (
          <section className="rsv-card" aria-label={s(`areas.${card}`)}>
            <button type="button" className="rsv-icon rsv-close" aria-label={s("viewer.close")} title={s("viewer.close")} onClick={() => setCard(null)}><X aria-hidden /></button>
            <h3>{s(`areas.${card}`)}</h3>
            <p className="rsv-surface">{s("viewer.surface", { m2: zoneArea(card).toLocaleString(locale, { maximumFractionDigits: 1 }) })}</p>
            <p>{s(`zones.${card}.role`)}</p>
            <h4>{s("viewer.equipment")}</h4>
            <ul>{["e1", "e2", "e3", "e4"].map((k) => <li key={k}>{s(`zones.${card}.${k}`)}</li>)}</ul>
            <h4>{s("viewer.services")}</h4>
            <ul>{["s1", "s2", "s3"].map((k) => <li key={k}>{s(`zones.${card}.${k}`)}</li>)}</ul>
            {links && LINKS[card] && <a href={LINKS[card]}>{s("viewer.more")}</a>}
          </section>
        )}

        {caps.touch && mode === "walk" && (
          <div className="rsv-pad" role="group" aria-label={s("viewer.move")}>
            <button type="button" className="rsv-icon" aria-label={s("viewer.forward")} disabled={!ready} {...holdProps("forward")}><ArrowUp aria-hidden /></button>
            <button type="button" className="rsv-icon" aria-label={s("viewer.left")} disabled={!ready} {...holdProps("turnLeft")}><RotateCcw aria-hidden /></button>
            <button type="button" className="rsv-icon" aria-label={s("viewer.back")} disabled={!ready} {...holdProps("back")}><ArrowDown aria-hidden /></button>
            <button type="button" className="rsv-icon" aria-label={s("viewer.right")} disabled={!ready} {...holdProps("turnRight")}><RotateCw aria-hidden /></button>
          </div>
        )}

        <div className="rsv-bottom">
          <p className="rsv-caption" aria-live="polite">{message ? s(message) : caption ?? s(help)}</p>
          <div className="rsv-bar">
            <div className="rsv-group" role="group" aria-label={s("viewer.tour")}>
              {icon(s("viewer.prev"), () => engine.current?.step(-1), <ChevronLeft aria-hidden />)}
              <button type="button" className="rsv-play" disabled={!ready} aria-label={s(tour ? "viewer.pause" : "viewer.play")} onClick={() => { setMessage(null); if (tour) engine.current?.pauseTour(); else engine.current?.playTour(); }}>{tour ? <Pause aria-hidden /> : <Play aria-hidden />}<span>{s("viewer.tour")}</span></button>
              {icon(s("viewer.next"), () => engine.current?.step(1), <ChevronRight aria-hidden />)}
            </div>
            <div className="rsv-stops" role="group" aria-label={s("viewer.goTo")}>
              {STOPS.map((x) => <button key={x.id} type="button" className="rsv-seg" aria-current={stop === x.id ? "step" : undefined} disabled={!ready} onClick={() => { setMessage(null); engine.current?.visit(x.id); }}>{s(`viewer.stops.${x.id}`)}</button>)}
            </div>
          </div>
        </div>
      </>}
    </div>
  );
}
