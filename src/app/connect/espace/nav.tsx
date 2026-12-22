"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export function SpaceNav({ items, label }: { items: [string, string][]; label: string }) {
  const path = usePathname();
  return (
    <nav aria-label={label} className="min-w-0">
      <ul className="flex gap-1 overflow-x-auto pb-2 text-sm lg:flex-col lg:overflow-visible">
        {items.map(([href, text]) => {
          const on = href === "/connect/espace" ? path === href : path.startsWith(href);
          return <li key={href} className="shrink-0"><Link href={href} aria-current={on ? "page" : undefined} className={cn("block rounded-xl px-3 py-2", on ? "bg-accent-soft font-medium text-accent" : "hover:bg-surface-2")}>{text}</Link></li>;
        })}
      </ul>
    </nav>
  );
}
