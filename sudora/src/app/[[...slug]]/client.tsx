"use client";
import { usePathname, useRouter } from "next/navigation";
import { useMemo } from "react";
import { App } from "@/club/app";
import { NavContext } from "@/club/nav";
export function Client() {
  const path = usePathname(), router = useRouter();
  const nav = useMemo(() => ({ path, go: (p: string) => router.push(p), href: (p: string) => p }), [path, router]);
  return <NavContext value={nav}><App /></NavContext>;
}
