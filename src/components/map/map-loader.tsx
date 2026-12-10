"use client";
import dynamic from "next/dynamic";
import type { MapPoint } from "./locations-map";
const LocationsMap = dynamic(() => import("./locations-map"), { ssr: false, loading: () => <div className="skeleton h-[420px] w-full rounded-[1.25rem]" /> });
export function MapLoader(props: { points: MapPoint[]; height?: number; ariaLabel: string }) {
  return <LocationsMap {...props} />;
}
