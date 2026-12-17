"use client";
// RGB + luminance histogram: thin lines, legend, hover readout (dataviz rules).
import { useState } from "react";

const SERIES = [
  { key: "r", label: "R", color: "#ef4444" },
  { key: "g", label: "G", color: "#22c55e" },
  { key: "b", label: "B", color: "#3b82f6" },
  { key: "luma", label: "Y", color: "#e5e7eb" },
] as const;

export function Histogram({ data }: { data: { r: number[]; g: number[]; b: number[]; luma: number[]; bins: number } }) {
  const [hover, setHover] = useState<number | null>(null);
  const [off, setOff] = useState<Set<string>>(new Set());
  const W = 300;
  const H = 110;
  const n = data.bins;
  const max = Math.max(1e-9, ...SERIES.flatMap((s) => data[s.key]));
  const x = (i: number) => (i / (n - 1)) * W;
  const y = (v: number) => H - (v / max) * (H - 6);
  const path = (vals: number[]) => vals.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("");
  const binWidth = 256 / n;
  const total = Math.max(1, data.luma.reduce((a, b) => a + b, 0));
  return (
    <div>
      <div className="mb-1.5 flex flex-wrap gap-2 text-[11px]">
        {SERIES.map((s) => (
          <button
            key={s.key}
            type="button"
            onClick={() => setOff((o) => {
              const c = new Set(o);
              if (c.has(s.key)) c.delete(s.key);
              else c.add(s.key);
              return c;
            })}
            className="flex items-center gap-1 text-muted hover:text-text"
            aria-pressed={!off.has(s.key)}
          >
            <span className="inline-block h-0.5 w-3 rounded" style={{ background: s.color, opacity: off.has(s.key) ? 0.25 : 1 }} />
            <span className={off.has(s.key) ? "line-through" : ""}>{s.label}</span>
          </button>
        ))}
      </div>
      <div className="relative">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="h-28 w-full"
          preserveAspectRatio="none"
          onPointerMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            setHover(Math.max(0, Math.min(n - 1, Math.round(((e.clientX - r.left) / r.width) * (n - 1)))));
          }}
          onPointerLeave={() => setHover(null)}
          role="img"
          aria-label="RGB histogram"
        >
          <line x1={0} y1={H} x2={W} y2={H} stroke="#1c2744" strokeWidth={1} vectorEffect="non-scaling-stroke" />
          {SERIES.filter((s) => !off.has(s.key)).map((s) => (
            <path key={s.key} d={path(data[s.key])} fill="none" stroke={s.color} strokeWidth={1.5} strokeOpacity={s.key === "luma" ? 0.7 : 0.9} vectorEffect="non-scaling-stroke" />
          ))}
          {hover !== null && <line x1={x(hover)} y1={0} x2={x(hover)} y2={H} stroke="#94a3b8" strokeWidth={1} strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />}
        </svg>
        {hover !== null && (
          <div
            className="pointer-events-none absolute top-0 rounded border border-line bg-void/95 px-2 py-1 text-[11px] tabular-nums"
            style={{ left: `${Math.min(70, (hover / (n - 1)) * 100)}%` }}
          >
            <div className="text-muted">
              {Math.round(hover * binWidth)}–{Math.round((hover + 1) * binWidth) - 1}
            </div>
            {SERIES.map((s) => (
              <div key={s.key} className="flex items-center gap-1.5">
                <span className="inline-block h-0.5 w-2.5" style={{ background: s.color }} />
                {s.label} {((data[s.key][hover] / total) * 100).toFixed(2)}%
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="flex justify-between text-[10px] text-muted">
        <span>0</span>
        <span>128</span>
        <span>255</span>
      </div>
    </div>
  );
}
