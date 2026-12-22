export const STAGES = { discover: "Discover", build: "Build", grow: "Grow", scale: "Scale" } as const;
export type Stage = keyof typeof STAGES;
export const STATUS = { nouveau: "Nouveau", a_letude: "À l'étude", diagnostic: "Diagnostic START", accompagne: "Accompagné", termine: "Terminé", decline: "Non retenu" } as const;
export type Status = keyof typeof STATUS;
export const MATURITY = { idee: "Une idée", validation: "En validation", lancement: "En lancement", activite: "Premiers clients", croissance: "En croissance" } as const;
export const SECTORS = ["Services aux entreprises", "Services aux particuliers", "Commerce et e-commerce", "Numérique et logiciels", "Artisanat et fabrication", "Alimentation et restauration", "Santé et bien-être", "Éducation et formation", "Culture et création", "Environnement et énergie", "Immobilier et construction", "Autre"] as const;
export const PROGRAM_INTEREST = { START: "START, le diagnostic gratuit", GROW: "GROW, l'accompagnement régulier", SCALE: "SCALE, l'accompagnement stratégique", NSP: "Je ne sais pas encore" } as const;
export const APPT_STATUS = { demande: "Demandé", confirme: "Confirmé", realise: "Réalisé", annule: "Annulé" } as const;
export const APPT_MODE = { visio: "Visioconférence", telephone: "Téléphone", presentiel: "Présentiel" } as const;
export const MISSION_STATUS = { a_faire: "À faire", en_cours: "En cours", livree: "Livrée" } as const;
/** Jalons du plan de lancement (docs/06). */
export const MILESTONES = [{ n: 3, label: "Pilotes" }, { n: 10, label: "Premiers clients" }, { n: 50, label: "Entrepreneurs" }, { n: 100, label: "Entrepreneurs" }] as const;

const TZ = "Europe/Paris";
export const euros = (cents: number, digits = 0) => new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", minimumFractionDigits: digits, maximumFractionDigits: digits }).format(cents / 100);
export const day = (d: Date | string) => new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeZone: TZ }).format(new Date(d));
export const dateTime = (d: Date | string) => new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short", timeZone: TZ }).format(new Date(d));
export const num = (n: number | string) => new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(Number(n));
/** Neutralise les formules à l'ouverture dans un tableur. */
export const csvCell = (v: unknown) => { const s = v == null ? "" : String(v); return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`; };
