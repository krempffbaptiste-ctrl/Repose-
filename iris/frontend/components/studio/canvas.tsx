"use client";
// Annotation canvas. The image and an SVG overlay share one transformed "stage" whose
// coordinate system is the display image in natural pixels, so annotations stay aligned
// under zoom, pan, rotation and resize. Stored coordinates are always normalized [0,1].
import { forwardRef, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import { angleDeg, clamp01, colorOf, formatLength, lengthPx, normalizeBox, translate } from "@/lib/geometry";
import type { Annotation, Calibration, Pt } from "@/lib/types";

export type Tool = "select" | "pan" | "box" | "point" | "arrow" | "line" | "angle" | "polygon" | "measure" | "callout" | "calibrate" | "region";

export interface CanvasHandle {
  zoomBy: (f: number) => void;
  fit: () => void;
  rotate: () => void;
  zoom: number;
}

interface Props {
  src: string;
  width: number;
  height: number;
  annotations: Annotation[];
  calibration: Calibration | null;
  tool: Tool;
  selectedId: string | null;
  region: number[] | null;
  compare: number | null; // before/after split position in [0,1], null = off
  assetUrl: (assetId: string) => string;
  labels: { before: string; after: string };
  onSelect: (id: string | null) => void;
  onMove: (id: string, points: Pt[]) => void;
  onCreate: (type: Tool, points: Pt[]) => void;
  onZoomChange?: (z: number) => void;
}

interface View {
  s: number;
  rot: number;
  px: number;
  py: number;
}

type Drag =
  | { kind: "pan"; sx: number; sy: number; px: number; py: number }
  | { kind: "move"; id: string; start: Pt; orig: Pt[] }
  | { kind: "handle"; id: string; index: number; orig: Pt[] }
  | { kind: "draw"; start: Pt };

const TWO_POINT: Tool[] = ["box", "arrow", "line", "measure", "calibrate", "region"];

export const AnnotationCanvas = forwardRef<CanvasHandle, Props>(function AnnotationCanvas(p, ref) {
  const { width: W, height: H } = p;
  const box = useRef<HTMLDivElement>(null);
  const [vp, setVp] = useState({ w: 800, h: 600 });
  const [view, setView] = useState<View>({ s: 1, rot: 0, px: 0, py: 0 });
  const [drag, setDrag] = useState<Drag | null>(null);
  const [draft, setDraft] = useState<Pt[]>([]); // in-progress shape (normalized)
  const [cursor, setCursor] = useState<Pt | null>(null);
  const [live, setLive] = useState<Record<string, Pt[]>>({}); // points being dragged
  const fitted = useRef(false);

  const fitScale = useCallback(
    (rot: number) => {
      const rw = rot % 180 === 0 ? W : H;
      const rh = rot % 180 === 0 ? H : W;
      return Math.max(0.02, Math.min((vp.w - 24) / rw, (vp.h - 24) / rh));
    },
    [W, H, vp],
  );

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setVp({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    setVp({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    // Fit on first layout and keep fitting on resize until the user zooms/pans.
    if (!fitted.current) setView((v) => ({ ...v, s: fitScale(v.rot), px: 0, py: 0 }));
  }, [fitScale]);

  const onZoomChange = p.onZoomChange;
  useEffect(() => {
    onZoomChange?.(view.s);
  }, [view.s, onZoomChange]);

  useImperativeHandle(
    ref,
    () => ({
      zoom: view.s,
      zoomBy: (f) => {
        fitted.current = true;
        setView((v) => ({ ...v, s: Math.min(40, Math.max(0.02, v.s * f)), px: v.px * f, py: v.py * f }));
      },
      fit: () => {
        fitted.current = false;
        setView((v) => ({ ...v, s: fitScale(v.rot), px: 0, py: 0 }));
      },
      rotate: () => {
        setView((v) => {
          const rot = (v.rot + 90) % 360;
          return { ...v, rot, s: fitted.current ? v.s : fitScale(rot), px: 0, py: 0 };
        });
      },
    }),
    [view.s, fitScale],
  );

  /** Screen point (client coords) -> normalized image coords, inverting the stage transform. */
  const toImage = useCallback(
    (cx: number, cy: number): Pt => {
      const r = box.current!.getBoundingClientRect();
      const dx = cx - r.left - vp.w / 2 - view.px;
      const dy = cy - r.top - vp.h / 2 - view.py;
      const a = (-view.rot * Math.PI) / 180;
      const ux = (dx * Math.cos(a) - dy * Math.sin(a)) / view.s;
      const uy = (dx * Math.sin(a) + dy * Math.cos(a)) / view.s;
      return [clamp01((ux + W / 2) / W), clamp01((uy + H / 2) / H)];
    },
    [view, vp, W, H],
  );

  function onWheel(e: React.WheelEvent) {
    fitted.current = true;
    const r = box.current!.getBoundingClientRect();
    const mx = e.clientX - r.left - vp.w / 2;
    const my = e.clientY - r.top - vp.h / 2;
    const f = Math.exp(-e.deltaY * 0.0015);
    setView((v) => {
      const s = Math.min(40, Math.max(0.02, v.s * f));
      const k = s / v.s;
      return { ...v, s, px: mx - (mx - v.px) * k, py: my - (my - v.py) * k };
    });
  }

  function finishPolygon(dropLast = false) {
    const pts = dropLast ? draft.slice(0, -1) : draft;
    if (p.tool === "polygon" && pts.length >= 3) p.onCreate("polygon", pts);
    setDraft([]);
  }

  function onPointerDown(e: React.PointerEvent) {
    if (e.button === 2) return;
    (e.target as Element).setPointerCapture?.(e.pointerId);
    const pt = toImage(e.clientX, e.clientY);
    if (p.tool === "pan" || e.button === 1 || e.shiftKey) {
      fitted.current = true;
      setDrag({ kind: "pan", sx: e.clientX, sy: e.clientY, px: view.px, py: view.py });
      return;
    }
    const target = (e.target as Element).closest("[data-ann]") as HTMLElement | null;
    const handle = (e.target as Element).closest("[data-handle]") as HTMLElement | null;
    if (p.tool === "select") {
      if (handle) {
        const id = handle.dataset.ann!;
        const a = p.annotations.find((x) => x.id === id);
        if (a) setDrag({ kind: "handle", id, index: Number(handle.dataset.handle), orig: a.points });
        return;
      }
      if (target) {
        const id = target.dataset.ann!;
        const a = p.annotations.find((x) => x.id === id);
        p.onSelect(id);
        if (a) setDrag({ kind: "move", id, start: pt, orig: a.points });
      } else {
        p.onSelect(null);
        fitted.current = true;
        setDrag({ kind: "pan", sx: e.clientX, sy: e.clientY, px: view.px, py: view.py });
      }
      return;
    }
    if (TWO_POINT.includes(p.tool)) {
      setDrag({ kind: "draw", start: pt });
      setDraft([pt, pt]);
    } else if (p.tool === "point" || p.tool === "callout") {
      p.onCreate(p.tool, [pt]);
    } else if (p.tool === "angle") {
      const next = [...draft, pt];
      if (next.length === 3) {
        p.onCreate("angle", next);
        setDraft([]);
      } else setDraft(next);
    } else if (p.tool === "polygon") {
      setDraft([...draft, pt]);
    }
  }

  function onPointerMove(e: React.PointerEvent) {
    const pt = toImage(e.clientX, e.clientY);
    setCursor(pt);
    if (!drag) return;
    if (drag.kind === "pan") {
      setView((v) => ({ ...v, px: drag.px + e.clientX - drag.sx, py: drag.py + e.clientY - drag.sy }));
    } else if (drag.kind === "move") {
      setLive({ [drag.id]: translate(drag.orig, pt[0] - drag.start[0], pt[1] - drag.start[1]) });
    } else if (drag.kind === "handle") {
      const pts = drag.orig.map((q, i) => (i === drag.index ? pt : q)) as Pt[];
      setLive({ [drag.id]: pts });
    } else if (drag.kind === "draw") {
      setDraft([drag.start, pt]);
    }
  }

  function onPointerUp() {
    if (drag?.kind === "move" || drag?.kind === "handle") {
      const pts = live[drag.id];
      if (pts && pts.some((q, i) => q[0] !== drag.orig[i][0] || q[1] !== drag.orig[i][1])) {
        const a = p.annotations.find((x) => x.id === drag.id);
        p.onMove(drag.id, a && ["box", "grid", "heatmap"].includes(a.type) ? normalizeBox(pts[0], pts[1]) : pts);
      }
      // keep the live geometry until the parent state reflects the move (avoids a flicker)
      setTimeout(() => setLive({}), 0);
    } else if (drag?.kind === "draw") {
      const [a, b] = draft;
      if (a && b && lengthPx(a, b, W, H) > 4) p.onCreate(p.tool, p.tool === "box" || p.tool === "region" ? normalizeBox(a, b) : [a, b]);
      setDraft([]);
    }
    setDrag(null);
  }

  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") setDraft([]);
      if (e.key === "Enter") finishPolygon();
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });

  useEffect(() => {
    setDraft([]);
  }, [p.tool]);

  const s = view.s;
  const px = (q: Pt): Pt => [q[0] * W, q[1] * H];
  const fs = 13 / s; // label font size, constant on screen
  const visible = p.annotations.filter((a) => a.visible);

  function Label({ x, y, text, color, above = true }: { x: number; y: number; text: string; color: string; above?: boolean }) {
    if (!text) return null;
    const t = text.length > 48 ? `${text.slice(0, 47)}…` : text;
    const w = t.length * fs * 0.58 + fs;
    const h = fs * 1.5;
    const ty = above ? Math.max(0, y - h - 2 / s) : y + 4 / s;
    const tx = Math.min(Math.max(0, x), W - w);
    return (
      <g pointerEvents="none">
        <rect x={tx} y={ty} width={w} height={h} rx={3 / s} fill="rgba(3,5,11,0.82)" stroke={color} strokeWidth={1} vectorEffect="non-scaling-stroke" />
        <text x={tx + fs / 2} y={ty + h * 0.72} fontSize={fs} fill="#fff" fontFamily="ui-sans-serif, system-ui">
          {t}
        </text>
      </g>
    );
  }

  function shape(a: Annotation, pts: Pt[], selected: boolean) {
    const c = colorOf(a);
    const P = pts.map(px);
    const sw = selected ? 3 : 2;
    const stroke = { stroke: c, strokeWidth: sw, vectorEffect: "non-scaling-stroke" as const, fill: "none" };
    const hit = { stroke: "transparent", strokeWidth: 14, vectorEffect: "non-scaling-stroke" as const, fill: "none" };
    const showLabel = selected || ["box", "callout", "measure", "angle"].includes(a.type);
    switch (a.type) {
      case "box": {
        const [[x1, y1], [x2, y2]] = P;
        return (
          <>
            <rect x={x1} y={y1} width={x2 - x1} height={y2 - y1} {...stroke} fill={selected ? `${c}22` : "transparent"} />
            {showLabel && <Label x={x1} y={y1} text={a.title} color={c} />}
          </>
        );
      }
      case "polygon":
      case "highlight": {
        const d = P.map((q) => q.join(",")).join(" ");
        return (
          <>
            <polygon points={d} {...stroke} fill={a.type === "highlight" ? `${c}55` : selected ? `${c}22` : "transparent"} />
            {showLabel && <Label x={P[0][0]} y={P[0][1]} text={a.title} color={c} />}
          </>
        );
      }
      case "point": {
        const [[x, y]] = P;
        return (
          <>
            <circle cx={x} cy={y} r={9 / s} fill="transparent" />
            <circle cx={x} cy={y} r={6 / s} fill={c} stroke="#fff" strokeWidth={2} vectorEffect="non-scaling-stroke" />
            {showLabel && <Label x={x + 8 / s} y={y} text={a.title} color={c} />}
          </>
        );
      }
      case "line":
      case "arrow":
      case "measure": {
        const [[x1, y1], [x2, y2]] = P;
        const ang = Math.atan2(y2 - y1, x2 - x1);
        const hl = 14 / s;
        const head = `${x2},${y2} ${x2 - hl * Math.cos(ang - 0.45)},${y2 - hl * Math.sin(ang - 0.45)} ${x2 - hl * Math.cos(ang + 0.45)},${y2 - hl * Math.sin(ang + 0.45)}`;
        const tick = 7 / s;
        const nx = -Math.sin(ang) * tick;
        const ny = Math.cos(ang) * tick;
        const text = a.type === "measure" ? formatLength(lengthPx(pts[0], pts[1], W, H), p.calibration) : a.title;
        return (
          <>
            <line x1={x1} y1={y1} x2={x2} y2={y2} {...hit} />
            <line x1={x1} y1={y1} x2={x2} y2={y2} {...stroke} strokeDasharray={a.type === "line" && a.category === "perspective" ? "6 4" : undefined} />
            {a.type === "arrow" && <polygon points={head} fill={c} />}
            {a.type === "measure" && (
              <>
                <line x1={x1 - nx} y1={y1 - ny} x2={x1 + nx} y2={y1 + ny} {...stroke} />
                <line x1={x2 - nx} y1={y2 - ny} x2={x2 + nx} y2={y2 + ny} {...stroke} />
              </>
            )}
            {showLabel && <Label x={(x1 + x2) / 2} y={(y1 + y2) / 2} text={text} color={c} />}
          </>
        );
      }
      case "angle": {
        const [A, B, C] = P;
        const deg = angleDeg(pts[0], pts[1], pts[2], W, H);
        const r = 22 / s;
        const a1 = Math.atan2(A[1] - B[1], A[0] - B[0]);
        const a2 = Math.atan2(C[1] - B[1], C[0] - B[0]);
        let d = a2 - a1;
        while (d <= -Math.PI) d += 2 * Math.PI;
        while (d > Math.PI) d -= 2 * Math.PI;
        const arc = `M ${B[0] + r * Math.cos(a1)} ${B[1] + r * Math.sin(a1)} A ${r} ${r} 0 0 ${d > 0 ? 1 : 0} ${B[0] + r * Math.cos(a2)} ${B[1] + r * Math.sin(a2)}`;
        return (
          <>
            <polyline points={P.map((q) => q.join(",")).join(" ")} {...hit} />
            <polyline points={P.map((q) => q.join(",")).join(" ")} {...stroke} />
            <path d={arc} {...stroke} />
            {(selected || a.created_by !== "engine") && <Label x={B[0] + r} y={B[1]} text={`${isNaN(deg) ? "–" : deg.toFixed(1)}°`} color={c} />}
          </>
        );
      }
      case "grid": {
        const [[x1, y1], [x2, y2]] = P;
        const rows = Number(a.data.rows ?? 3);
        const cols = Number(a.data.cols ?? 3);
        const ls = [];
        for (let i = 1; i < cols; i++) ls.push(<line key={`c${i}`} x1={x1 + ((x2 - x1) * i) / cols} y1={y1} x2={x1 + ((x2 - x1) * i) / cols} y2={y2} {...stroke} strokeWidth={1} strokeOpacity={0.7} />);
        for (let i = 1; i < rows; i++) ls.push(<line key={`r${i}`} x1={x1} y1={y1 + ((y2 - y1) * i) / rows} x2={x2} y2={y1 + ((y2 - y1) * i) / rows} {...stroke} strokeWidth={1} strokeOpacity={0.7} />);
        return <g pointerEvents="none">{ls}</g>;
      }
      case "heatmap": {
        const [[x1, y1], [x2, y2]] = P;
        const id = String(a.data.asset_id ?? "");
        return id ? <image href={p.assetUrl(id)} x={x1} y={y1} width={x2 - x1} height={y2 - y1} preserveAspectRatio="none" opacity={0.75} pointerEvents="none" /> : null;
      }
      case "callout": {
        const [[x, y]] = P;
        return (
          <>
            <circle cx={x} cy={y} r={5 / s} fill={c} stroke="#fff" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
            <Label x={x + 6 / s} y={y} text={a.title} color={c} />
          </>
        );
      }
      case "keypoints": {
        const edges = (a.data.edges as [number, number][] | undefined) ?? [];
        const vis = (a.data.visibility as number[] | undefined) ?? P.map(() => 1);
        return (
          <>
            {edges.map(([i, j], k) =>
              P[i] && P[j] && vis[i] > 0.5 && vis[j] > 0.5 ? <line key={k} x1={P[i][0]} y1={P[i][1]} x2={P[j][0]} y2={P[j][1]} {...stroke} /> : null,
            )}
            {P.map((q, k) => (vis[k] > 0.5 ? <circle key={`p${k}`} cx={q[0]} cy={q[1]} r={3.5 / s} fill="#fff" stroke={c} strokeWidth={1.5} vectorEffect="non-scaling-stroke" /> : null))}
          </>
        );
      }
    }
  }

  const sel = visible.find((a) => a.id === p.selectedId);
  const selPts = sel ? live[sel.id] ?? sel.points : null;
  const editable = sel && !["keypoints", "grid", "heatmap"].includes(sel.type) && sel.points.length <= 64;
  const split = p.compare;

  // draft preview
  let draftEl: React.ReactNode = null;
  if (draft.length) {
    const D = draft.map(px);
    const pr = { stroke: "#22d3ee", strokeWidth: 2, strokeDasharray: "6 4", vectorEffect: "non-scaling-stroke" as const, fill: "none" };
    if (p.tool === "box" || p.tool === "region") {
      const [[x1, y1], [x2, y2]] = normalizeBox(draft[0], draft[1]).map(px);
      draftEl = <rect x={x1} y={y1} width={x2 - x1} height={y2 - y1} {...pr} />;
    } else if (TWO_POINT.includes(p.tool)) {
      draftEl = (
        <>
          <line x1={D[0][0]} y1={D[0][1]} x2={D[1][0]} y2={D[1][1]} {...pr} />
          {(p.tool === "measure" || p.tool === "calibrate") && (
            <Label x={D[1][0] + 8 / s} y={D[1][1]} text={formatLength(lengthPx(draft[0], draft[1], W, H), p.tool === "calibrate" ? null : p.calibration)} color="#22d3ee" />
          )}
        </>
      );
    } else {
      const withCursor = cursor ? [...D, px(cursor)] : D;
      draftEl = (
        <>
          <polyline points={withCursor.map((q) => q.join(",")).join(" ")} {...pr} />
          {D.map((q, i) => (
            <circle key={i} cx={q[0]} cy={q[1]} r={4 / s} fill="#22d3ee" />
          ))}
        </>
      );
    }
  }

  const cursorStyle = p.tool === "pan" || drag?.kind === "pan" ? (drag ? "grabbing" : "grab") : p.tool === "select" ? "default" : "crosshair";

  return (
    <div
      ref={box}
      className="checker relative h-full w-full touch-none select-none overflow-hidden"
      style={{ cursor: cursorStyle }}
      onWheel={onWheel}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerLeave={() => setCursor(null)}
      onDoubleClick={() => p.tool === "polygon" && finishPolygon(true)}
      onContextMenu={(e) => e.preventDefault()}
      data-testid="canvas"
    >
      <div
        className="absolute"
        style={{
          width: W,
          height: H,
          left: vp.w / 2 - W / 2 + view.px,
          top: vp.h / 2 - H / 2 + view.py,
          transform: `rotate(${view.rot}deg) scale(${s})`,
          transformOrigin: "center",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={p.src} alt="" width={W} height={H} draggable={false} className="block h-full w-full" style={{ imageRendering: s > 3 ? "pixelated" : "auto" }} />
        <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} preserveAspectRatio="none" className="absolute inset-0 overflow-visible">
          <defs>
            <clipPath id="after-clip">
              <rect x={(split ?? 0) * W} y={0} width={W} height={H} />
            </clipPath>
          </defs>
          <g clipPath={split !== null ? "url(#after-clip)" : undefined}>
            {visible.map((a) => (
              <g key={a.id} data-ann={a.id} className="ann-enter" style={{ cursor: p.tool === "select" ? "move" : undefined }}>
                {shape(a, live[a.id] ?? a.points, a.id === p.selectedId)}
              </g>
            ))}
          </g>
          {p.region && (
            <rect
              x={p.region[0] * W}
              y={p.region[1] * H}
              width={(p.region[2] - p.region[0]) * W}
              height={(p.region[3] - p.region[1]) * H}
              fill="rgba(34,211,238,0.08)"
              stroke="#22d3ee"
              strokeWidth={2}
              strokeDasharray="4 3"
              vectorEffect="non-scaling-stroke"
              pointerEvents="none"
            />
          )}
          {editable && selPts && p.tool === "select" &&
            selPts.map((q, i) => (
              <rect
                key={i}
                data-ann={sel!.id}
                data-handle={i}
                x={q[0] * W - 5 / s}
                y={q[1] * H - 5 / s}
                width={10 / s}
                height={10 / s}
                fill="#fff"
                stroke="#2f7bff"
                strokeWidth={2}
                vectorEffect="non-scaling-stroke"
                style={{ cursor: "grab" }}
              />
            ))}
          {draftEl}
          {split !== null && (
            <g pointerEvents="none">
              <line x1={split * W} y1={0} x2={split * W} y2={H} stroke="#fff" strokeWidth={2} vectorEffect="non-scaling-stroke" />
              <Label x={split * W - 70 / s} y={18 / s} text={p.labels.before} color="#94a3b8" above={false} />
              <Label x={split * W + 8 / s} y={18 / s} text={p.labels.after} color="#2f7bff" above={false} />
            </g>
          )}
        </svg>
      </div>
      {cursor && (
        <div className="pointer-events-none absolute bottom-2 left-2 rounded bg-void/80 px-2 py-0.5 font-mono text-[11px] text-muted">
          x {Math.round(cursor[0] * W)} · y {Math.round(cursor[1] * H)} px · {Math.round(s * 100)}%
        </div>
      )}
    </div>
  );
});
