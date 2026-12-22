/** « demo » par défaut : aucun paiement, aucune donnée transmise. « live » ouvre la préinscription et les formulaires réels. */
export const LIVE = process.env.NEXT_PUBLIC_APP_MODE === "live";
/** Comptes réels de l’agence. À ouvrir seulement après les essais décrits dans docs/MISE_EN_SERVICE.md. */
export const ACCOUNTS = LIVE && process.env.NEXT_PUBLIC_SERVICES_ACCOUNTS === "open";
export const PHOTOS = process.env.NEXT_PUBLIC_PHOTOS || "/photos/";
export const FOUNDING_GOAL = 50;
