/**
 * Rémunération variable SCALE. Même formule que l'annexe 1 de la convention (juridique/03) et le simulateur du site.
 *   surcroît  = max(0, marge brute mesurée − marge brute de référence)
 *   variable  = min(surcroît × part attribuable × taux, plafond)
 * Montants en centimes, taux en points de base (1000 = 10 %).
 */
export type VariableFeeInput = { baselineCents: number; measuredCents: number; attributionBp: number; rateBp: number; capCents: number };
export type VariableFee = { upliftCents: number; attributableCents: number; feeCents: number; capped: boolean; clientKeepsCents: number };

export function variableFee(i: VariableFeeInput): VariableFee {
  for (const [k, v] of Object.entries(i)) if (!Number.isFinite(v)) throw new RangeError(`${k} invalide`);
  if (i.attributionBp < 0 || i.attributionBp > 10_000 || i.rateBp < 0 || i.rateBp > 10_000 || i.capCents < 0) throw new RangeError("paramètre hors limites");
  const upliftCents = Math.max(0, Math.round(i.measuredCents - i.baselineCents));
  const attributableCents = Math.round((upliftCents * i.attributionBp) / 10_000);
  const raw = Math.round((attributableCents * i.rateBp) / 10_000);
  const feeCents = Math.min(raw, i.capCents);
  return { upliftCents, attributableCents, feeCents, capped: raw > i.capCents, clientKeepsCents: upliftCents - feeCents };
}

/** Calcul trimestriel cumulé : une baisse ultérieure réduit la suite, et le trop-perçu donne lieu à un avoir (montant négatif). */
export function quarterlyInvoices(cumulative: { baselineCents: number; measuredCents: number }[], terms: Pick<VariableFeeInput, "attributionBp" | "rateBp" | "capCents">) {
  let billed = 0;
  return cumulative.map((q) => {
    const due = variableFee({ ...q, ...terms }).feeCents - billed;
    billed += due;
    return due;
  });
}
