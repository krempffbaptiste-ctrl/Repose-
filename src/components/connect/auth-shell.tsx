import Image from "next/image";
import type { ReactNode } from "react";

export function ConnectAuthShell({ title, text, imageAlt, children }: { title: string; text: string; imageAlt: string; children: ReactNode }) {
  return (
    <div className="-mb-24 grid min-h-[calc(100dvh-4rem)] lg:grid-cols-2">
      <div className="relative hidden bg-night lg:block"><Image src="/connect/essential-room.webp" alt={imageAlt} fill sizes="50vw" className="object-cover" /></div>
      <div className="flex items-center justify-center px-4 py-14"><div className="w-full max-w-md"><h1 className="font-display text-4xl">{title}</h1><p className="mt-3 text-muted">{text}</p><div className="mt-8">{children}</div></div></div>
    </div>
  );
}
