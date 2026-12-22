import type { MetadataRoute } from "next";
import { LIVE } from "@/club/config";
const base = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
export default function robots(): MetadataRoute.Robots { return LIVE ? { rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/admin", "/espace-membre", "/espace-client", "/espace-prestataire", "/agence"] }, sitemap: `${base}/sitemap.xml` } : { rules: { userAgent: "*", disallow: "/" } }; }
