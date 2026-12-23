import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "RIPOSE — Experience your best sleep",
    short_name: "RIPOSE",
    description: "Rest. Work. Move. Live. — book rest cabins, workspaces, wellness, sport, showers and lockers.",
    start_url: "/?source=pwa",
    display: "standalone",
    background_color: "#FFFFFF",
    theme_color: "#12284C",
    orientation: "portrait",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Mon accès", url: "/access" },
      { name: "Réserver", url: "/book" },
    ],
  };
}
