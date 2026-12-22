/** Fin de la période découverte : 30 jours pleins, à la même heure. La durée vient de la base. */
export const trialEnd = (from: Date, days: number) => new Date(from.getTime() + days * 86_400_000);
/** Traduit un statut Stripe vers les cinq états SUDORA. */
export const toStatus = (s: string) => ({ trialing: "trialing", active: "active", past_due: "past_due", unpaid: "past_due", canceled: "canceled", incomplete_expired: "canceled" } as Record<string, string>)[s] ?? "incomplete";
