"use client";
import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";

export type MapPoint = { slug: string; name: string; lat: number; lng: number; status: string; statusLabel: string; city: string; isDemo: boolean };

const TILE_URL = process.env.NEXT_PUBLIC_MAP_TILE_URL ?? "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const ATTRIBUTION = process.env.NEXT_PUBLIC_MAP_ATTRIBUTION ?? '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

/** Interactive map (Leaflet + configurable tile provider: OSM by default, Mapbox via env). */
export default function LocationsMap({ points, height = 420, ariaLabel }: { points: MapPoint[]; height?: number; ariaLabel: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let map: import("leaflet").Map | null = null;
    let cancelled = false;
    (async () => {
      const L = await import("leaflet");
      if (cancelled || !ref.current) return;
      map = L.map(ref.current, { scrollWheelZoom: false, worldCopyJump: true, attributionControl: true });
      L.tileLayer(TILE_URL, { attribution: ATTRIBUTION, maxZoom: 18 }).addTo(map);
      const colors: Record<string, string> = { open: "#2F6B3A", partner: "#12284C", preparing: "#8A5A00", demo: "#2A5C97" };
      const markers = points.map((p) => {
        const icon = L.divIcon({
          className: "",
          html: `<span style="display:block;width:18px;height:18px;border-radius:9999px;background:${colors[p.status] ?? "#12284C"};border:3px solid #FFFFFF;box-shadow:0 2px 8px rgba(0,0,0,.35)"></span>`,
          iconSize: [18, 18], iconAnchor: [9, 9],
        });
        const m = L.marker([p.lat, p.lng], { icon, title: p.name, keyboard: true });
        const div = document.createElement("div");
        const a = document.createElement("a");
        a.href = `/locations/${p.slug}`; a.textContent = p.name; a.style.fontWeight = "600";
        const s = document.createElement("div"); s.textContent = `${p.city} · ${p.statusLabel}`; s.style.fontSize = "12px";
        div.append(a, s);
        m.bindPopup(div);
        return m.addTo(map!);
      });
      if (markers.length) map.fitBounds(L.featureGroup(markers).getBounds().pad(0.25), { maxZoom: 6 });
      else map.setView([46, 2], 4);
    })();
    return () => { cancelled = true; map?.remove(); };
  }, [points]);
  return <div ref={ref} role="region" aria-label={ariaLabel} style={{ height }} className="z-0 w-full overflow-hidden rounded-[1.25rem] border border-border bg-surface-2" />;
}
