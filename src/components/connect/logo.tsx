import { LogoMark } from "@/components/logo";
import { cn } from "@/lib/utils";

/** The RIPOSE mark and wordmark, with the CONNECT endorsement set in the interface typeface. */
export function ConnectLogo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      <span className="flex items-baseline gap-2">
        <span className="font-display text-[1.2rem] font-medium tracking-[0.18em]">RIPOSE</span>
        <span className="text-[0.8rem] font-medium tracking-[0.16em] text-accent">CONNECT</span>
      </span>
    </span>
  );
}
