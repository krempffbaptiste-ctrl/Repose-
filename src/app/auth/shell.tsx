import type { ReactNode } from "react";
import { Card } from "@/components/ui/primitives";

export function AuthShell({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <div className="grid min-h-[calc(100dvh-4rem)] lg:grid-cols-2">
      <div aria-hidden className="relative hidden ambience-sleep lg:block">
        <div className="absolute bottom-12 left-12 right-12 text-paper">
          <p className="font-display text-5xl leading-tight">EXPERIENCE YOUR BEST SLEEP!</p>
          <p className="mt-3 text-paper/70">Rest. Work. Move. Live.</p>
        </div>
      </div>
      <div className="flex items-center justify-center px-4 py-12">
        <Card className="w-full max-w-md p-7 sm:p-9">
          <h1 className="font-display text-3xl">{title}</h1>
          {subtitle && <p className="mt-2 text-sm text-muted">{subtitle}</p>}
          <div className="mt-7">{children}</div>
        </Card>
      </div>
    </div>
  );
}
