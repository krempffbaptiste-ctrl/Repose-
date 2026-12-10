import type { Metadata } from "next";
import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { getCurrentUser } from "@/server/auth";
import { getLocation, listLocations } from "@/server/catalog";
import { menuAt, myOrders } from "@/server/food";
import { integrations } from "@/server/env";
import { Alert, Badge, Card, Container, EmptyState, Input } from "@/components/ui/primitives";
import { buttonVariants } from "@/components/ui/button";
import { SubmitButton } from "@/components/forms";
import { DemoBadge, SimulationBadge } from "@/components/simulation-badge";
import { cn, formatDateTime, formatMoney, tr } from "@/lib/utils";
import { placeOrderAction } from "./actions";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: `${t("food.eyebrow")} — ${t("food.title")}`, description: t("food.lead"), alternates: { canonical: "/food" } };
}

const ALLERGENS = ["gluten", "crustaceans", "eggs", "fish", "peanuts", "soy", "milk", "nuts", "celery", "mustard", "sesame", "sulphites", "lupin", "molluscs"];
const NUTRI = ["kcal", "protein_g", "carbs_g", "fat_g"];

export default async function FoodPage({ searchParams }: { searchParams: Promise<{ location?: string; exclude?: string | string[]; error?: string }> }) {
  const sp = await searchParams;
  const { t, locale } = await getI18n();
  const user = await getCurrentUser();
  const exclude = (Array.isArray(sp.exclude) ? sp.exclude : sp.exclude ? sp.exclude.split(",") : []).filter((a) => ALLERGENS.includes(a));
  const locations = (await listLocations({ universe: "food" })).filter((l) => l.status !== "preparing");
  const loc = sp.location ? await getLocation(sp.location) : null;
  const canOrder = loc && loc.status !== "preparing" && loc.universes.includes("food");
  const menu = canOrder ? (await menuAt(loc.id)).filter((p) => !p.allergens.some((a) => exclude.includes(a))) : [];
  const categories = [...new Set(menu.map((p) => p.category))];
  const orders = user ? await myOrders(user.id, 5) : [];
  const errKey = sp.error && ["invalid_items", "out_of_stock", "location_not_open"].includes(sp.error) ? sp.error : "generic";

  return (
    <>
      <section className="ambience-food text-ink">
        <Container className="py-20 md:py-24">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] opacity-80">{t("food.eyebrow")}</p>
          <h1 className="mt-4 max-w-3xl font-display text-4xl md:text-6xl">{t("food.title")}</h1>
          <p className="mt-5 max-w-2xl text-lg opacity-90">{t("food.lead")}</p>
          <ol className="mt-8 grid max-w-3xl gap-3 text-sm sm:grid-cols-4">{[1, 2, 3, 4].map((i) => <li key={i} className="rounded-2xl bg-ivory/70 p-3"><span className="font-semibold">{i}.</span> {t(`food.how.s${i}`)}</li>)}</ol>
        </Container>
      </section>

      <Container className="py-12">
        {orders.length > 0 && (
          <section className="mb-10">
            <h2 className="font-display text-2xl">{t("food.myOrders")}</h2>
            <ul className="mt-4 grid gap-2 md:grid-cols-2">{orders.map((o) => (
              <li key={o.id}><Link href={`/food/orders/${o.id}`} className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface p-3 text-sm hover:border-foreground/30">
                <span><span className="font-medium">{o.reference}</span> · {o.location_name}<br /><span className="text-muted">{formatDateTime(o.created_at, locale)}</span></span>
                <Badge tone={o.status === "ready" ? "success" : o.status === "pending_payment" ? "warning" : "neutral"}>{t(`food.orderPage.status.${o.status}`)}</Badge>
              </Link></li>))}</ul>
          </section>
        )}

        {!canOrder ? (
          <section>
            <h2 className="font-display text-3xl">{t("food.chooseLocation")}</h2>
            {!locations.length ? <div className="mt-6"><EmptyState title={t("food.noLocations")} /></div> : (
              <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{locations.map((l) => (
                <li key={l.id}><Link href={`/food?location=${l.slug}#menu`} className="block rounded-[1.25rem] border border-border bg-surface p-5 hover:border-foreground/30">
                  <p className="text-xs uppercase tracking-wider text-muted">{l.city}</p><p className="mt-1 font-display text-xl">{l.name}</p>{l.is_demo && <DemoBadge className="mt-2" label={t("common.locationStatus.demo")} />}
                </Link></li>))}</ul>
            )}
          </section>
        ) : (
          <section id="menu" className="scroll-mt-24">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div><p className="text-sm text-muted">{loc.city}</p><h2 className="font-display text-3xl">{t("food.menu")} — {loc.name}</h2>{loc.is_demo && <DemoBadge className="mt-2" label={t("common.locationStatus.demo")} />}</div>
              <Link href="/food" className="text-sm underline underline-offset-4">{t("food.change")}</Link>
            </div>
            <div className="mt-6 space-y-3">
              <Alert tone="warning">{t("food.nutritionNote")}</Alert>
              <Alert>{t("food.allergensNote")}</Alert>
              {sp.error && <Alert tone="danger">{t(`food.errors.${errKey}`)}</Alert>}
            </div>

            <form method="get" action="/food" className="mt-6 rounded-[1.25rem] border border-border bg-surface p-4">
              <input type="hidden" name="location" value={loc.slug} />
              <fieldset><legend className="text-sm font-medium">{t("food.filterAllergens")}</legend>
                <div className="mt-2 flex flex-wrap gap-2">{ALLERGENS.map((a) => <label key={a} className="flex cursor-pointer items-center gap-1.5 rounded-full border border-border px-3 py-1 text-xs has-[:checked]:border-foreground has-[:checked]:bg-surface-2"><input type="checkbox" name="exclude" value={a} defaultChecked={exclude.includes(a)} className="h-3.5 w-3.5" />{t(`food.allergens.${a}`)}</label>)}</div>
              </fieldset>
              <div className="mt-3 flex gap-2"><button type="submit" className={buttonVariants({ size: "sm", variant: "secondary" })}>{t("food.apply")}</button>{exclude.length > 0 && <Link href={`/food?location=${loc.slug}#menu`} className={buttonVariants({ size: "sm", variant: "ghost" })}>{t("food.reset")}</Link>}</div>
            </form>

            <form action={placeOrderAction} className="mt-8">
              <input type="hidden" name="locationId" value={loc.id} />
              <input type="hidden" name="slug" value={loc.slug} />
              <nav aria-label={t("food.menu")} className="mb-4 flex flex-wrap gap-2 text-xs">{categories.map((c) => <span key={c} className="rounded-full bg-surface-2 px-3 py-1">{t(`food.categories.${c}`)} · {menu.filter((p) => p.category === c).length}</span>)}</nav>
              <section className="mb-10">
                  <ul className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                    {menu.map((p) => {
                      const out = p.quantity <= 0;
                      return (
                        <li key={p.id}><Card className={cn("flex h-full flex-col p-4", out && "opacity-60")}>
                          <p className="text-xs font-semibold uppercase tracking-wider text-accent">{t(`food.categories.${p.category}`)}</p>
                          <div className="mt-1 flex items-start justify-between gap-3"><p className="font-medium">{tr(p.name, locale)}</p><span className="shrink-0 font-medium">{formatMoney(p.price_cents, p.currency, locale)}</span></div>
                          <p className="mt-1 flex-1 text-sm text-muted">{tr(p.description, locale)}</p>
                          <p className="mt-2 text-xs">{p.allergens.length ? t("food.contains", { list: p.allergens.map((a) => t(`food.allergens.${a}`)).join(", ") }) : t("food.noAllergen")}</p>
                          {Object.keys(p.nutrition).length > 0 && <p className="mt-1 text-xs text-muted">{NUTRI.filter((n) => p.nutrition[n] != null).map((n) => `${p.nutrition[n]}${n === "kcal" ? "" : " g"} ${t(`food.nutrition.${n}`)}`).join(" · ")} ({t("food.per100")})</p>}
                          <div className="mt-3 flex items-center justify-between gap-3">
                            <span className="text-xs text-muted">{out ? t("food.outOfStock") : p.quantity <= 5 ? t("food.inStock", { n: p.quantity }) : ""}</span>
                            <label className="flex items-center gap-2 text-sm"><span className="sr-only">{t("food.quantity")} — {tr(p.name, locale)}</span>
                              <Input type="number" name={`qty_${p.id}`} min={0} max={Math.min(20, Math.max(0, p.quantity))} defaultValue={0} disabled={out} className="h-10 w-20" /></label>
                          </div>
                        </Card></li>
                      );
                    })}
                  </ul>
              </section>
              <div className="sticky bottom-20 z-10 flex flex-wrap items-center justify-between gap-3 rounded-[1.25rem] border border-border bg-surface/95 p-4 shadow-lg backdrop-blur md:bottom-4">
                <p className="max-w-xl text-xs text-muted">{t("food.orderHint")}</p>
                <div className="flex items-center gap-3">
                  {!integrations.stripe && <SimulationBadge label={t("common.simulation.payment")} />}
                  {user ? <SubmitButton>{t("food.order")}</SubmitButton> : <Link href={`/auth/login?next=${encodeURIComponent(`/food?location=${loc.slug}`)}`} className={buttonVariants()}>{t("food.loginToOrder")}</Link>}
                </div>
              </div>
            </form>
          </section>
        )}

        <Card className="mt-12 p-5"><div className="flex items-center gap-2"><h2 className="font-display text-xl">{t("food.vending")}</h2><Badge>{t("common.comingSoon")}</Badge></div><p className="mt-2 text-sm text-muted">{t("food.vendingText")}</p></Card>
      </Container>
    </>
  );
}
