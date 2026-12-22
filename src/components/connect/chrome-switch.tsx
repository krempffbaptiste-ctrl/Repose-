"use client";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** Header/footer of the current site: RIPOSE, or RIPOSE CONNECT under /connect. Follows client-side navigation. */
export function ChromeSwitch({ main, connect }: { main: ReactNode; connect: ReactNode }) {
  const path = usePathname();
  return <>{path === "/connect" || path.startsWith("/connect/") ? connect : main}</>;
}
