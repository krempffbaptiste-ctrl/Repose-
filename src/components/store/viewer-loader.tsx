"use client";
import dynamic from "next/dynamic";
import type { StoreViewerProps } from "./viewer";

const Viewer = dynamic(() => import("./viewer"), { ssr: false, loading: () => <div className="skeleton h-[min(80vh,780px)] min-h-[540px] w-full rounded-[1.25rem]" /> });
export function StoreViewerLoader(props: StoreViewerProps) {
  return <Viewer {...props} />;
}
