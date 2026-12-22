import type { MetadataRoute } from "next";
import { resources } from "@/content/resources";
export const dynamic = "force-dynamic";
export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.APP_URL ?? "http://localhost:3000";
  return ["", "/mission", "/programmes", "/methode", "/resultats", "/equipe", "/candidater", "/ressources", "/contact", ...resources.map((r) => `/ressources/${r.slug}`)].map((p) => ({ url: base + p }));
}
