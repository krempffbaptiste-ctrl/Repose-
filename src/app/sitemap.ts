import type { MetadataRoute } from "next";
import { env } from "@/server/env";
import { listLocations } from "@/server/catalog";
import { listProducts } from "@/server/connect/catalog";
import { SOLUTIONS } from "@/lib/connect-nav";

const STATIC = ["", "/explore", "/book", "/pass", "/ai", "/business", "/sleep", "/work", "/wellness", "/health", "/sport", "/access-spaces", "/food", "/bag",
  "/offers/travelers", "/offers/athletes", "/offers/students", "/franchise", "/investors", "/partners", "/faq", "/support", "/status",
  "/legal/mentions", "/legal/privacy", "/legal/cookies", "/legal/terms",
  "/connect", "/connect/catalogue", "/connect/comparer", "/connect/configurateur", "/connect/concept", "/connect/plateforme", "/connect/livraison", "/connect/devis", "/connect/contact", "/connect/faq", "/connect/cgv", "/connect/confidentialite",
  ...SOLUTIONS.map(([slug]) => `/connect/solutions/${slug}`)];

/** Demo (fictitious) locations are excluded from indexing; only real locations get a sitemap entry. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const locs = (await listLocations()).filter((l) => !l.is_demo);
  return [
    ...STATIC.map((p) => ({ url: `${env.APP_URL}${p}`, lastModified: now, changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.6 })),
    ...(await listProducts()).map((p) => ({ url: `${env.APP_URL}/connect/catalogue/${p.slug}`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.8 })),
    ...locs.map((l) => ({ url: `${env.APP_URL}/locations/${l.slug}`, lastModified: now, changeFrequency: "daily" as const, priority: 0.8 })),
  ];
}
