import { ALCOVES, AREAS, BOOKSHELF, DESK, DOORS, FOOD_BACK, FOOD_COUNTER, HYDRATION, KIOSK, LOUNGERS, MIND_DESK, PLANTER_IN, PLANTERS_OUT, POD, PODS, rectArea, STORE, type AreaId, type Rect } from "@/lib/store/plan";

const TINT: Record<AreaId, string> = { welcome: "#f3e6cf", rest: "#d5e3f4", food: "#f6dfc8", wellness: "#dcebd9", mind: "#e2dcef", reserve: "#e3e5e8" };
const INK = "#13254a";

/** 2D plan drawn from the layout data shared with the 3D model. The façade is at the bottom, as seen by a visitor. */
export function FloorPlan({ t, locale }: { t: (k: string) => string; locale: string }) {
  const R = Math.hypot(0.5, 0.72); // centre line of the round desk, open towards the back (staff access)
  const Y = (y: number) => STORE.depth - y;
  const rect = (r: Rect, key: string, p: React.SVGProps<SVGRectElement>) => <rect key={key} x={r.x0} y={Y(r.y1)} width={r.x1 - r.x0} height={r.y1 - r.y0} {...p} />;
  const furn = { fill: "#fff", stroke: INK, strokeWidth: 0.025 };
  const label = (id: AreaId, x: number, y: number, size = 0.32) => (
    <g key={id} textAnchor="middle" fill={INK}>
      <text x={x} y={Y(y)} fontSize={size} fontWeight={700}>{t(`store.areas.${id}`)}</text>
      <text x={x} y={Y(y) + size * 1.05} fontSize={size * 0.78}>{rectArea(AREAS[id]).toLocaleString(locale, { maximumFractionDigits: 1 })} m²</text>
    </g>
  );
  const dim = (x1: number, y1: number, x2: number, y2: number, text: string) => {
    const v = x1 === x2;
    return <g stroke={INK} strokeWidth={0.025} fill={INK}><path d={v ? `M${x1} ${y1}V${y2}M${x1 - 0.12} ${y1}h.24M${x1 - 0.12} ${y2}h.24` : `M${x1} ${y1}H${x2}M${x1} ${y1 - 0.12}v.24M${x2} ${y1 - 0.12}v.24`} fill="none" /><text stroke="none" fontSize={0.3} textAnchor="middle" transform={v ? `translate(${x1 - 0.14} ${(y1 + y2) / 2}) rotate(-90)` : `translate(${(x1 + x2) / 2} ${y1 - 0.14})`}>{text}</text></g>;
  };
  const m = (n: number) => `≈ ${n.toLocaleString(locale)} m`;
  return (
    <svg viewBox="-0.9 -0.85 13.2 10.25" role="img" aria-label={t("store.plan.alt")} className="h-auto w-full rounded-xl bg-white" fontFamily="inherit">
      <defs><marker id="rs-arrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" fill="#2c66b8" /></marker></defs>
      <rect x={0} y={0} width={STORE.width} height={STORE.depth} fill="#faf9f6" />
      {(Object.keys(AREAS) as AreaId[]).map((id) => rect(AREAS[id], id, { fill: TINT[id] }))}
      {PODS.map((p) => <g key={p.index}>
        {rect({ x0: 0, x1: POD.depth, y0: p.y0, y1: p.y1 }, "p", { fill: "#eef4fb", stroke: INK, strokeWidth: 0.04 })}
        {rect(p.kind === "bed" ? { x0: 0.1, x1: 2, y0: p.y0 + 0.1, y1: p.y0 + 0.88 } : { x0: 0.25, x1: 1.6, y0: p.y0 + 0.15, y1: p.y0 + 0.82 }, "b", { ...furn, rx: 0.08 })}
        {rect(p.kind === "bed" ? { x0: 0.15, x1: 0.5, y0: p.y0 + 0.2, y1: p.y0 + 0.78 } : { x0: 0.25, x1: 0.85, y0: p.y0 + 0.15, y1: p.y0 + 0.82 }, "h", { ...furn, fill: "#d5e3f4", rx: 0.06 })}
        <path d={`M${POD.depth} ${Y(p.y0 + POD.doorFrom + 0.02)}V${Y(p.y1 - 0.03)}`} stroke="#eef4fb" strokeWidth={0.07} />
      </g>)}
      <path d={`M${DESK.cx - 0.5} ${Y(DESK.cy + 0.72)}A${R} ${R} 0 1 0 ${DESK.cx + 0.5} ${Y(DESK.cy + 0.72)}`} fill="none" stroke={INK} strokeWidth={0.55} />
      {[KIOSK, FOOD_COUNTER, FOOD_BACK, HYDRATION, MIND_DESK, BOOKSHELF, ...ALCOVES].map((r, i) => rect(r, `f${i}`, furn))}
      {LOUNGERS.map((l) => rect({ x0: l.x - l.w / 2, x1: l.x + l.w / 2, y0: l.y0, y1: l.y1 }, `l${l.x}`, { ...furn, rx: 0.15 }))}
      {[9.3, 10.3].map((x) => <circle key={x} cx={x} cy={Y(7.2)} r={0.19} {...furn} />)}
      {[PLANTER_IN, ...PLANTERS_OUT].map((r, i) => rect(r, `g${i}`, { fill: "#7fae62", stroke: INK, strokeWidth: 0.025, rx: 0.05 }))}
      <path d="M8.6 0V1.65" stroke={INK} strokeWidth={0.08} />
      <path d={`M${DOORS.entry.x0} ${STORE.depth}H0V0H${STORE.width}V${STORE.depth}H${DOORS.exit.x1}M${DOORS.entry.x1} ${STORE.depth}H${DOORS.exit.x0}`} fill="none" stroke={INK} strokeWidth={0.12} />
      <path d={`M4.5 ${Y(-0.75)}V${Y(1.2)}Q3.7 ${Y(2)} 3.72 ${Y(3.6)}T5.8 ${Y(5.35)}T7.95 ${Y(3.4)}Q7.9 ${Y(1.8)} 7.3 ${Y(0.9)}V${Y(-0.75)}`} fill="none" stroke="#2c66b8" strokeWidth={0.05} strokeDasharray=".16 .12" markerEnd="url(#rs-arrow)" />
      <g fontSize={0.3} fontWeight={600} textAnchor="middle" fill="#2c66b8"><text x={4.5} y={Y(-1.1)}>{t("store.plan.entry")}</text><text x={7.3} y={Y(-1.1)}>{t("store.plan.exit")}</text></g>
      {label("rest", 2.8, 4.15, 0.24)}{label("food", 9, 2.1, 0.28)}{label("wellness", 5.9, 5.75, 0.26)}{label("mind", 9.85, 6.25, 0.28)}{label("reserve", 10.6, 4.47, 0.2)}
      <g textAnchor="middle" fill={INK}><text x={DESK.cx} y={Y(2)} fontSize={0.24} fontWeight={700}>WELCOME</text><text x={DESK.cx} y={Y(2) + 0.25} fontSize={0.2}>{rectArea(AREAS.welcome).toLocaleString(locale, { maximumFractionDigits: 1 })} m²</text></g>
      {dim(0, -0.3, STORE.width, -0.3, m(STORE.width))}{dim(-0.35, 0, -0.35, STORE.depth, m(STORE.depth))}
    </svg>
  );
}
