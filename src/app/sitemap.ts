import type { MetadataRoute } from "next";
import { env } from "@/server/env";
import { listLocations } from "@/server/catalog";

const STATIC = ["", "/explore", "/book", "/essentiel", "/pass", "/ai", "/business", "/sleep", "/work", "/wellness", "/health", "/sport", "/access-spaces", "/food", "/bag",
  "/offers/travelers", "/offers/athletes", "/offers/students", "/franchise", "/investors", "/partners", "/faq", "/support", "/status",
  "/legal/mentions", "/legal/privacy", "/legal/cookies", "/legal/terms"];

/** Demo (fictitious) locations are excluded from indexing; only real locations get a sitemap entry. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const locs = (await listLocations()).filter((l) => !l.is_demo);
  return [
    ...STATIC.map((p) => ({ url: `${env.APP_URL}${p}`, lastModified: now, changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.6 })),
    ...locs.map((l) => ({ url: `${env.APP_URL}/locations/${l.slug}`, lastModified: now, changeFrequency: "daily" as const, priority: 0.8 })),
  ];
}
