/** « demo » par défaut : aucun paiement, aucune donnée transmise. « live » ouvre la préinscription et les formulaires réels. */
export const LIVE = process.env.NEXT_PUBLIC_APP_MODE === "live";
export const PHOTOS = process.env.NEXT_PUBLIC_PHOTOS || "/photos/";
export const FOUNDING_GOAL = 50;
