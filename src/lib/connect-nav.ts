import type { Segment } from "./connect";
/** Public URL slug of each sector page. */
export const SOLUTIONS = [["entreprises", "company"], ["universites", "university"], ["etablissements-publics", "public"], ["sante", "health"]] as const;
export type SolutionKey = (typeof SOLUTIONS)[number][1] & Segment;
export const productHref = (slug: string) => `/connect/catalogue/${slug}`;
export const configHref = (slug?: string) => `/connect/configurateur${slug ? `?modele=${slug}` : ""}`;
