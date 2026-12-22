"use client";
import { createContext, useContext, type AnchorHTMLAttributes } from "react";
/** Abstraction de navigation : l’application Next utilise de vrais chemins, l’artefact autonome utilise le hash. */
export interface Nav { path: string; go: (path: string) => void; href: (path: string) => string }
export const NavContext = createContext<Nav>({ path: "/", go: () => {}, href: (p) => p });
export const useNav = () => useContext(NavContext);
export function A({ to, onClick, ...p }: { to: string } & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href">) {
  const nav = useNav();
  return <a {...p} href={nav.href(to)} aria-current={nav.path === to ? "page" : undefined} onClick={(e) => { onClick?.(e); if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); nav.go(to); }} />;
}
