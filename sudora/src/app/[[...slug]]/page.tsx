import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CITY_IDS, known, PAGES, PRIVATE } from "@/club/routes";
import { LIVE } from "@/club/config";
import { Client } from "./client";

type Props = { params: Promise<{ slug?: string[] }> };
const pathOf = async (p: Props["params"]) => "/" + ((await p).slug ?? []).join("/");
export const generateStaticParams = () => [...Object.keys(PAGES), ...Object.keys(PRIVATE), ...CITY_IDS.map((c) => `/villes/${c}`)].map((p) => ({ slug: p.split("/").filter(Boolean) }));
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const path = await pathOf(params), page = PAGES[path]; const city = path.startsWith("/villes/");
  // La démonstration contient des événements et des lieux fictifs : elle ne doit pas être indexée.
  const robots = LIVE && (page || city) ? undefined : { index: false, follow: false };
  if (page) return { title: path === "/" ? { absolute: page[0] } : page[0], description: page[1], alternates: { canonical: path }, openGraph: { title: page[0], description: page[1], locale: "fr_FR", type: "website", images: ["/photos/marseille-fort.jpg"] }, robots };
  return { title: PRIVATE[path] ?? PRIVATE["/" + path.split("/")[1]] ?? "SUDORA", robots };
}
export default async function Page({ params }: Props) { const path = await pathOf(params); if (!known(path)) notFound(); return <Client />; }
