"use client";
import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/utils";

export function Gallery({ images, viewLabels, note }: { images: { src: string; alt: string }[]; viewLabels: string[]; note: string }) {
  const [i, setI] = useState(0);
  const cur = images[i];
  if (!cur) return null;
  return (
    <figure>
      <div className="relative aspect-[4/3] overflow-hidden rounded-[1.5rem] bg-[#E9E8E5]"><Image key={cur.src} src={cur.src} alt={cur.alt} fill priority sizes="(min-width: 1024px) 720px, 100vw" className="object-cover" /></div>
      {images.length > 1 && (
        <div className="mt-3 flex gap-3">
          {images.map((im, n) => (
            <button key={im.src} type="button" onClick={() => setI(n)} aria-label={viewLabels[n]} aria-pressed={n === i} className={cn("relative h-16 w-24 cursor-pointer overflow-hidden rounded-xl border-2", n === i ? "border-accent" : "border-transparent opacity-75 hover:opacity-100")}>
              <Image src={im.src} alt="" fill sizes="96px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
      <figcaption className="mt-3 text-xs text-muted">{note}</figcaption>
    </figure>
  );
}
