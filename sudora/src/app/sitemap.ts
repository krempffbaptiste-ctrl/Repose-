import type { MetadataRoute } from "next";
import { CITY_IDS, PAGES } from "@/club/routes";
import { LIVE } from "@/club/config";
const base = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
export default function sitemap(): MetadataRoute.Sitemap { return LIVE ? [...Object.keys(PAGES).filter((p) => p !== "/communaute"), ...CITY_IDS.map((c) => `/villes/${c}`)].map((p) => ({ url: base + p })) : []; }
