import "server-only";
/** Lit une variable serveur ; l’absence d’un service se traduit par une réponse 503, jamais par une simulation silencieuse. */
export class Unconfigured extends Error { constructor(name: string) { super(`Service non configuré : ${name}`); } }
export const need = (name: string) => { const v = process.env[name]; if (!v) throw new Unconfigured(name); return v; };
export const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
