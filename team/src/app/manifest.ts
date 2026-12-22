import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return { name: "RIPOSE TEAM", short_name: "RIPOSE TEAM", start_url: "/", display: "standalone", background_color: "#0B1F3A", theme_color: "#0B1F3A", icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }] };
}
