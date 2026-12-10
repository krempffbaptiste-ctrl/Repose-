import type { MetadataRoute } from "next";
import { env } from "@/server/env";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/account", "/admin", "/ops", "/pro", "/partner", "/corporate", "/access", "/cabin", "/checkout", "/api", "/auth", "/support/tickets", "/support/inbox", "/book/cart"] }],
    sitemap: `${env.APP_URL}/sitemap.xml`,
  };
}
