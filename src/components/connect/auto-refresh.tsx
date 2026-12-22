"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
/** Re-reads the page every 4 s for two minutes, while the payment webhook is expected. */
export function AutoRefresh() {
  const router = useRouter();
  useEffect(() => {
    let n = 0;
    const id = setInterval(() => { if (++n > 30) clearInterval(id); else router.refresh(); }, 4000);
    return () => clearInterval(id);
  }, [router]);
  return null;
}
