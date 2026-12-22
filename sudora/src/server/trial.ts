/** Fin d’essai en mois calendaires, à la même heure ; le 31 janvier donne le dernier jour de février. */
export function trialEnd(from: Date, months: number): Date {
  const d = new Date(from), day = d.getUTCDate(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + months);
  d.setUTCDate(Math.min(day, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate())); return d;
}
/** Traduit un statut Stripe vers les cinq états SUDORA. */
export const toStatus = (s: string) => ({ trialing: "trialing", active: "active", past_due: "past_due", unpaid: "past_due", canceled: "canceled", incomplete_expired: "canceled" } as Record<string, string>)[s] ?? "incomplete";
