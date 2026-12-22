import { cn } from "@/lib/utils";

/** RIPOSE mark: a rising moon over a horizon line — rest, then renewal. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn("h-7 w-7", className)}>
      <circle cx="16" cy="16" r="15" className="fill-night dark:fill-paper" />
      <path d="M16 7.5a8.5 8.5 0 1 0 6.9 13.5A7 7 0 0 1 16 7.5Z" className="fill-paper dark:fill-night" />
      <rect x="6" y="22" width="20" height="1.6" rx=".8" className="fill-oak" />
    </svg>
  );
}
export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 text-night dark:text-paper", className)}>
      <LogoMark />
      <span className="font-display text-[1.35rem] font-medium tracking-[0.2em]">RIPOSE</span>
    </span>
  );
}
