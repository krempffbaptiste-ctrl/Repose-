"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { usePathname } from "next/navigation";

/** <details> menu that closes after navigation, on Escape and on outside click. Works without JavaScript. */
export function NavMenu({ summary, label, children, className, panelClassName }: { summary: ReactNode; label?: string; children: ReactNode; className?: string; panelClassName?: string }) {
  const ref = useRef<HTMLDetailsElement>(null);
  const path = usePathname();
  useEffect(() => { if (ref.current) ref.current.open = false; }, [path]);
  useEffect(() => {
    const close = (e: Event) => { const d = ref.current; if (d?.open && !d.contains(e.target as Node)) d.open = false; };
    const key = (e: KeyboardEvent) => { const d = ref.current; if (e.key === "Escape" && d?.open) { d.open = false; d.querySelector("summary")?.focus(); } };
    document.addEventListener("click", close); document.addEventListener("keydown", key);
    return () => { document.removeEventListener("click", close); document.removeEventListener("keydown", key); };
  }, []);
  return (
    <details ref={ref} className={className}>
      <summary aria-label={label} className="flex cursor-pointer list-none items-center gap-1 rounded-full px-3 py-2 hover:bg-surface-2 [&::-webkit-details-marker]:hidden">{summary}</summary>
      <div className={panelClassName}>{children}</div>
    </details>
  );
}
