"use client";
import { marseille, paca, project } from "./geo";
import type { City, Venue } from "./types";
import { cx } from "./ui";

/** Carte de Marseille par arrondissement. Disque plein : partenaire confirmé. Demi-disque : lieu prospecté. */
export function MarseilleMap({ venues, selected, onSelect }: { venues: Venue[]; selected?: string; onSelect: (id: string) => void }) {
  return <figure><div className="relative overflow-hidden rounded-xl bg-[#BFE9E2]"><svg viewBox={`0 0 ${marseille.w} ${marseille.h}`} className="block w-full" role="group" aria-label="Carte de Marseille par arrondissement">
    <g fill="#F7F8F5" stroke="#087E70" strokeOpacity=".45" strokeWidth="1.2">{marseille.areas.map((a) => <path key={a.name} d={a.d}><title>{`${a.name} arrondissement`}</title></path>)}</g>
    <text x="95" y="330" className="fill-petrol font-display text-[22px] font-semibold">Mer Méditerranée</text>
    {venues.map((v) => { const [x, y] = project(v.lon, v.lat, marseille.box, marseille.w); const on = v.id === selected, ok = v.stage === "confirme"; return <g key={v.id} transform={`translate(${x} ${y})`} role="button" tabIndex={0} aria-pressed={on} aria-label={`${v.name}, ${ok ? "confirmé" : "prospecté"}`} className="pin" onClick={() => onSelect(v.id)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSelect(v.id); } }}>
      <circle r="26" fill="transparent" /><circle r={on ? 19 : 14} fill={ok ? "#062F2B" : "#F7F8F5"} stroke={on ? "#24E0CA" : "#062F2B"} strokeWidth={on ? 5 : 2.5} />{!ok && <path d={on ? "M-16 0a16 16 0 0 0 32 0Z" : "M-12 0a12 12 0 0 0 24 0Z"} fill="#087E70" />}</g>; })}
  </svg></div>
    <figcaption className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink/75"><span className="flex items-center gap-2"><svg viewBox="-16 -16 32 32" className="size-5"><circle r="13" fill="#062F2B" /></svg>Confirmé</span><span className="flex items-center gap-2"><svg viewBox="-16 -16 32 32" className="size-5"><circle r="13" fill="#F7F8F5" stroke="#062F2B" strokeWidth="2.5" /><path d="M-12 0a12 12 0 0 0 24 0Z" fill="#087E70" /></svg>Prospecté</span><span>Positions approximatives. Contours : geo.api.gouv.fr</span></figcaption></figure>;
}
const SHIFT: Record<string, [number, number, "start" | "end" | "middle"]> = { marseille: [-16, 28, "end"], aix: [16, 0, "start"], toulon: [0, 34, "middle"], nice: [-14, -14, "end"], cannes: [-6, 32, "middle"], avignon: [16, 6, "start"] };
export function PacaMap({ cities, onSelect }: { cities: City[]; onSelect: (id: string) => void }) {
  return <svg viewBox={`0 0 ${paca.w} ${paca.h}`} className="block w-full" role="group" aria-label="Les villes SUDORA en Provence-Alpes-Côte d’Azur">
    <g fill="#0B443E" stroke="#24E0CA" strokeOpacity=".35" strokeWidth="1.5">{paca.areas.map((a) => <path key={a.name} d={a.d} />)}</g>
    {cities.map((c) => { const [x, y] = project(c.lon, c.lat, paca.box, paca.w); const main = c.status === "lancement"; const [dx, dy, anchor] = SHIFT[c.id] ?? [16, 6, "start"]; return <g key={c.id} transform={`translate(${x} ${y})`} role="link" tabIndex={0} className="pin" onClick={() => onSelect(c.id)} onKeyDown={(e) => { if (e.key === "Enter") onSelect(c.id); }}><circle r="30" fill="transparent" /><circle r={main ? 13 : 8} fill={main ? "#24E0CA" : "#062F2B"} stroke="#24E0CA" strokeWidth="3" /><text x={dx} y={dy} textAnchor={anchor} className={cx("fill-paper font-display", main ? "text-[34px] font-extrabold" : "text-[25px] font-semibold")}>{c.name}</text></g>; })}
  </svg>;
}
