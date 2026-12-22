"use client";
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
/** Re-reads the page while it is visible, and keeps the latest message in view. */
export function AutoRefresh({ seconds, last }: { seconds: number; last: string }) {
  const router = useRouter(); const end = useRef<HTMLDivElement>(null);
  useEffect(() => { const h = setInterval(() => { if (document.visibilityState === "visible") router.refresh(); }, seconds * 1000); return () => clearInterval(h); }, [router, seconds]);
  useEffect(() => { end.current?.scrollIntoView({ block: "nearest" }); }, [last]);
  return <div ref={end} />;
}
