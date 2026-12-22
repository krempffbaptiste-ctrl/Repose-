"use client";
import { useState } from "react";
import { euros, num } from "@/lib/labels";
import { variableFee } from "@/lib/variable-fee";

export function FeeSimulator({ rateBp, monthlyCents, compact = false }: { rateBp: number; monthlyCents: number; compact?: boolean }) {
  const [uplift, setUplift] = useState(40_000);
  const [attribution, setAttribution] = useState(60);
  const cap = 15_000;
  const r = variableFee({ baselineCents: 0, measuredCents: uplift * 100, attributionBp: attribution * 100, rateBp, capCents: cap * 100 });
  const fixed = monthlyCents * 12;
  const total = r.feeCents + fixed;
  const kept = uplift * 100 - total;
  const base = Math.max(uplift * 100, total) || 1;
  const pct = (c: number) => `${(Math.max(0, c) / base) * 100}%`;
  const verdict = kept >= 0 ? "Gain net pour vous" : "Coût net pour vous";
  return (
    <div className="sim">
      <p className="sim-net"><span>{verdict}</span> <b>{euros(Math.abs(kept))}</b></p>
      <div className="sim-bar" role="img" aria-label={`${verdict} : ${euros(Math.abs(kept))}. Part fixe : ${euros(fixed)}. Part variable : ${euros(r.feeCents)}.`}>
        <div className="sim-created" style={{ width: pct(kept) }} /><div className="sim-fixed" style={{ width: pct(fixed) }} /><div className="sim-captured" style={{ width: pct(r.feeCents) }} />
      </div>
      <p className="sim-legend"><span><i className="sim-fixed" /> Part fixe : <b>{euros(fixed)}</b></span><span><i className="sim-captured" /> Part variable : <b>{euros(r.feeCents)}</b>{r.capped && " (plafond atteint)"}</span></p>
      <div className="sim-controls">
        <label>Marge brute supplémentaire sur 12 mois <output>{euros(uplift * 100)}</output>
          <input type="range" min={0} max={300000} step={5000} value={uplift} onChange={(e) => setUplift(Number(e.target.value))} /></label>
        {!compact && <label>Part attribuable à la mission <output>{attribution} %</output>
          <input type="range" min={0} max={100} step={5} value={attribution} onChange={(e) => setAttribution(Number(e.target.value))} /></label>}
      </div>
      {!compact && (
        <table className="ledger"><caption className="sr">Détail du calcul</caption><tbody>
          <tr><th scope="row">Marge supplémentaire constatée</th><td>{euros(r.upliftCents)}</td></tr>
          <tr><th scope="row">Part attribuable ({attribution} %)</th><td>{euros(r.attributableCents)}</td></tr>
          <tr><th scope="row">Part variable ({num(rateBp / 100)} %, plafond {euros(cap * 100)})</th><td>{euros(r.feeCents)}</td></tr>
          <tr><th scope="row">Part fixe (12 mois)</th><td>{euros(fixed)}</td></tr>
          <tr className="total"><th scope="row">{verdict}</th><td>{euros(Math.abs(kept))}</td></tr>
        </tbody></table>
      )}
      <p className="fine">Exemple fictif, hors taxes. {compact && `Part attribuable de ${attribution} %. `}Une simulation n&apos;est ni une promesse ni une prévision de résultat.</p>
    </div>
  );
}
