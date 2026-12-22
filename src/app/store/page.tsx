import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { messages } from "@/i18n/messages";
import { flatten } from "@/i18n/translate";
import { Alert, Card, Container } from "@/components/ui/primitives";
import { buttonVariants } from "@/components/ui/button";
import { StoreViewerLoader } from "@/components/store/viewer-loader";
import { FloorPlan } from "@/components/store/floor-plan";
import { circulationArea, STORE, TARGET_AREAS, ZONE_IDS, zoneArea } from "@/lib/store/plan";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("store.title"), description: t("store.lead") };
}

export default async function StorePage() {
  const { t, locale } = await getI18n();
  const strings = Object.fromEntries(Object.keys(flatten(messages.en.store!)).map((k) => [k, t(`store.${k}`)]));
  const m2 = (n: number) => `${n.toLocaleString(locale, { maximumFractionDigits: 1 })} m²`;
  const rows = [...ZONE_IDS.map((id) => ({ id, value: zoneArea(id) })), { id: "circulation" as const, value: circulationArea() }];
  const views = [["facade", t("store.gallery.facade")], ["iso", t("store.gallery.iso")], ...ZONE_IDS.map((id) => [id, t(`store.areas.${id}`)])] as [string, string][];
  return (
    <>
      <Container className="pt-10">
        <p className="text-xs font-semibold tracking-[0.25em] text-muted">{t("store.eyebrow")}</p>
        <h1 className="mt-3 max-w-3xl font-display text-4xl md:text-5xl">{t("store.title")}</h1>
        <p className="mb-6 mt-4 max-w-3xl text-lg text-muted">{t("store.lead")}</p>
        <Alert tone="warning" title={t("store.conceptTitle")}>{t("store.concept")}</Alert>
      </Container>
      <div className="mx-auto mt-6 max-w-[1500px] px-2 sm:px-6"><StoreViewerLoader strings={strings} locale={locale} /></div>

      <Container className="py-14">
        <h2 className="font-display text-3xl">{t("store.plan.title")}</h2>
        <p className="mt-2 max-w-2xl text-muted">{t("store.plan.text")}</p>
        <div className="mt-6 grid gap-8 lg:grid-cols-[1.5fr_1fr]">
          <FloorPlan t={t} locale={locale} />
          <table className="h-fit w-full text-sm">
            <thead><tr className="border-b border-border text-left"><th scope="col" className="py-2 pr-3 font-medium">{t("store.plan.zone")}</th><th scope="col" className="px-3 text-right font-medium">{t("store.plan.modelled")}</th><th scope="col" className="pl-3 text-right font-medium">{t("store.plan.target")}</th></tr></thead>
            <tbody>{rows.map((r) => <tr key={r.id} className="border-b border-border"><th scope="row" className="py-3 pr-3 text-left font-normal">{t(`store.areas.${r.id}`)}</th><td className="px-3 text-right tabular-nums">{m2(r.value)}</td><td className="whitespace-nowrap pl-3 text-right tabular-nums text-muted">{TARGET_AREAS[r.id].join("–")} m²</td></tr>)}</tbody>
            <tfoot><tr><th scope="row" className="py-3 text-left font-semibold">{t("store.plan.total")}</th><td className="px-3 text-right font-semibold tabular-nums">{m2(STORE.width * STORE.depth)}</td><td /></tr></tfoot>
          </table>
        </div>

        <h2 className="mt-16 font-display text-3xl">{t("store.circulation.title")}</h2>
        <dl className="mt-6 grid gap-x-10 gap-y-6 md:grid-cols-2">
          {["c1", "c2", "c3", "c4"].map((k) => <div key={k}><dt className="font-semibold">{t(`store.circulation.${k}t`)}</dt><dd className="mt-1 text-muted">{t(`store.circulation.${k}`)}</dd></div>)}
        </dl>

        <h2 className="mt-16 font-display text-3xl">{t("store.gallery.title")}</h2>
        <p className="mt-2 text-muted">{t("store.gallery.text")}</p>
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-6">
          {views.map(([id, label], i) => (
            <figure key={id} className={i < 2 ? "lg:col-span-3" : i < 5 ? "lg:col-span-2" : "lg:col-span-3"}>
              <Image src={`/store/${id}.webp`} alt={label} width={1600} height={900} sizes="(min-width: 1024px) 50vw, 100vw" className="aspect-video w-full rounded-xl object-cover" />
              <figcaption className="mt-2 text-sm text-muted">{label}</figcaption>
            </figure>
          ))}
        </div>

        <h2 className="mt-16 font-display text-3xl">{t("store.validate.title")}</h2>
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <Card className="p-6"><h3 className="font-semibold">{t("store.validate.h")}</h3><ul className="mt-3 list-disc space-y-2 pl-5">{["h1", "h2", "h3", "h4"].map((k) => <li key={k}>{t(`store.validate.${k}`)}</li>)}</ul></Card>
          <Card className="p-6"><h3 className="font-semibold">{t("store.validate.v")}</h3><ul className="mt-3 list-disc space-y-2 pl-5">{["v1", "v2", "v3", "v4", "v5"].map((k) => <li key={k}>{t(`store.validate.${k}`)}</li>)}</ul></Card>
        </div>

        <div className="mt-16 flex flex-wrap items-center justify-between gap-6 border-t border-border pt-10">
          <div><h2 className="font-display text-2xl">{t("store.cta.title")}</h2><p className="mt-1 text-muted">{t("store.cta.text")}</p></div>
          <Link href="/franchise#apply" className={buttonVariants({ size: "lg" })}>{t("store.cta.button")}</Link>
        </div>
      </Container>
    </>
  );
}
