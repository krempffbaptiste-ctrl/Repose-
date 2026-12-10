import { FlaskConical } from "lucide-react";
import { cn } from "@/lib/utils";

/** Visible marker for any feature running without a real external integration. */
export function SimulationBadge({ label, className }: { label: string; className?: string }) {
  return (
    <span role="note" className={cn("inline-flex items-center gap-1.5 rounded-full border border-warning/40 bg-warning/10 px-2.5 py-1 text-xs font-medium text-warning", className)}>
      <FlaskConical className="h-3.5 w-3.5" aria-hidden />
      {label}
    </span>
  );
}
export function DemoBadge({ label, className }: { label: string; className?: string }) {
  return <span className={cn("inline-flex items-center rounded-full bg-sand-soft px-2.5 py-0.5 text-xs font-medium text-foreground ring-1 ring-sand", className)}>{label}</span>;
}
