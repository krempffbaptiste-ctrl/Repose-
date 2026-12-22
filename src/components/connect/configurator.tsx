"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useTransition, type ReactNode } from "react";
import { Check, Minus, Plus } from "lucide-react";
import { makeT, type Dict } from "@/i18n/translate";
import { Button, buttonVariants } from "@/components/ui/button";
import { Alert, Field, Input, Select, Textarea } from "@/components/ui/primitives";
import { cn, formatMoney, tr } from "@/lib/utils";
import { addressComplete, COLOURS, configSchema, COUNTRIES, DELIVERY_TYPES, directOrderBlockers, estimateShipping, MAX_UNITS, priceConfig, SEGMENTS, totals, type Acquisition, type CommerceSettings, type ConfigLine, type ConnectOption, type ConnectProduct, type RequestInput, type ShippingRate } from "@/lib/connect";
import { placeOrderAction, submitConfigurationAction, type RequestState } from "@/app/connect/actions";

type Props = {
  products: ConnectProduct[]; options: ConnectOption[]; rates: ShippingRate[]; settings: CommerceSettings; initial: string | null;
  signedIn: boolean; defaults: { contactName: string; email: string }; locale: string; dict: Dict;
};
const STEPS = 6;
const KEY = "ripose_connect_config";
const clamp = (n: number) => Math.min(MAX_UNITS, Math.max(1, Math.trunc(n) || 1));
const EMPTY = {
  establishment: "", segment: "company", contactName: "", email: "", phone: "", vatNumber: "",
  bLine1: "", bLine2: "", bPostal: "", bCity: "", bCountry: "FR", dLine1: "", dLine2: "", dPostal: "", dCity: "", dCountry: "FR",
  type: "premises", floor: "", access: "", elevator: "unknown", parking: "", receptionContact: "", slots: "", customization: "", website: "",
};
type Fields = typeof EMPTY;

export function Configurator({ products, options, rates, settings, initial, signedIn, defaults, locale, dict }: Props) {
  const t = useMemo(() => makeT(dict, dict), [dict]);
  const [step, setStep] = useState(1);
  const [lines, setLines] = useState<ConfigLine[]>(initial ? [{ slug: initial, quantity: 1, options: [] }] : []);
  const [acquisition, setAcquisition] = useState<Acquisition>("purchase");
  const [colour, setColour] = useState<(typeof COLOURS)[number]>("to_define");
  const [f, setF] = useState<Fields>({ ...EMPTY, ...defaults });
  const [same, setSame] = useState(true);
  const [installation, setInstallation] = useState(false);
  const [consent, setConsent] = useState(false);
  const [state, setState] = useState<RequestState>(null);
  const [pending, start] = useTransition();
  const [action, setAction] = useState<"quote" | "callback" | "order" | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const loaded = useRef(false);

  // The configuration survives a reload or a detour through sign-in. Contact details are never stored in the browser.
  useEffect(() => {
    if (loaded.current) return;
    loaded.current = true;
    try {
      const raw = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as { lines?: unknown; acquisition?: unknown } | null;
      const parsed = configSchema.safeParse(raw?.lines);
      const saved = parsed.success ? parsed.data.filter((l) => products.some((p) => p.slug === l.slug)).map((l) => ({ ...l, options: l.options.filter((o) => options.some((x) => x.key === o) && products.find((p) => p.slug === l.slug)!.option_keys.includes(o)) })) : [];
      if (saved.length) {
        setLines(initial && !saved.some((l) => l.slug === initial) ? [...saved, { slug: initial, quantity: 1, options: [] }] : saved);
      }
      if (raw?.acquisition === "rental") setAcquisition("rental");
    } catch { /* storage unavailable: start fresh */ }
  }, [initial, options, products]);
  useEffect(() => {
    if (!loaded.current) return;
    try { sessionStorage.setItem(KEY, JSON.stringify({ lines, acquisition })); } catch { /* storage unavailable */ }
  }, [lines, acquisition]);

  const go = (n: number) => { setStep(n); setState(null); requestAnimationFrame(() => { heading.current?.focus(); window.scrollTo({ top: 0 }); }); };
  const set = (k: keyof Fields) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }));
  const update = (slug: string, p: Partial<ConfigLine>) => setLines((ls) => ls.map((l) => (l.slug === slug ? { ...l, ...p } : l)));
  const toggle = (slug: string) => setLines((ls) => (ls.some((l) => l.slug === slug) ? ls.filter((l) => l.slug !== slug) : [...ls, { slug, quantity: 1, options: [] }]));

  const product = (slug: string) => products.find((p) => p.slug === slug)!;
  const billing = { line1: f.bLine1, line2: f.bLine2, postalCode: f.bPostal, city: f.bCity, country: f.bCountry };
  const place = same ? billing : { line1: f.dLine1, line2: f.dLine2, postalCode: f.dPostal, city: f.dCity, country: f.dCountry };
  const priced = priceConfig(lines, acquisition, products, options);
  const ship = installation ? null : estimateShipping(rates, place.country, place.postalCode, priced.units);
  const blockers = directOrderBlockers({ config: lines, acquisition, products, priced, settings, country: place.country === "FR" ? billing.country : place.country, shippingCents: ship?.cents ?? null });
  const money = (c: number) => formatMoney(c, priced.currency, locale);
  const wantsColour = lines.some((l) => l.options.includes("custom_colour"));
  const sum = totals(priced.subtotalCents, ship?.cents ?? 0, settings.vat_rate);

  const payload = (kind: "quote" | "callback"): RequestInput & { website: string } => ({
    kind, acquisition, config: lines, establishment: f.establishment, segment: f.segment as RequestInput["segment"], contactName: f.contactName, email: f.email, phone: f.phone, vatNumber: f.vatNumber,
    billing, delivery: { ...place, type: f.type as "premises", floor: f.floor, access: f.access, elevator: f.elevator as "yes", parking: f.parking, receptionContact: f.receptionContact, slots: f.slots, installation },
    customization: [wantsColour ? `${t("connect.config.colour")} : ${t(`connect.config.colours.${colour}`)}` : "", f.customization].filter(Boolean).join(" — ").slice(0, 500),
    consent: consent as true, website: f.website,
  });
  const submit = (a: "quote" | "callback" | "order") => {
    if (!formRef.current?.reportValidity()) return;
    setAction(a);
    start(async () => {
      const r = a === "order" ? await placeOrderAction(payload("quote")) : await submitConfigurationAction(payload(a));
      if (r) setState(r);
    });
  };

  const input = (k: keyof Fields, label: string, p: { required?: boolean; type?: string; autoComplete?: string; max?: number; pattern?: string; hint?: string } = {}) => (
    <Field label={label + (p.required ? " *" : "")} htmlFor={`c-${k}`} hint={p.hint}>
      <Input id={`c-${k}`} value={f[k]} onChange={set(k)} required={p.required} minLength={p.required ? 2 : undefined} maxLength={p.max ?? 160} type={p.type} autoComplete={p.autoComplete} pattern={p.pattern} aria-invalid={state?.fields?.includes(k) || undefined} />
    </Field>
  );
  const country = (k: "bCountry" | "dCountry") => <Field label={t("connect.form.country")} htmlFor={`c-${k}`}><Select id={`c-${k}`} value={f[k]} onChange={set(k)}>{COUNTRIES.map((c) => <option key={c} value={c}>{t(`connect.countries.${c}`)}</option>)}</Select></Field>;
  const address = (p: "b" | "d", auto: string) => (
    <div className="grid gap-4 sm:grid-cols-2">
      {input(`${p}Line1`, t("connect.form.line1"), { max: 200, autoComplete: `${auto} address-line1` })}{input(`${p}Line2`, t("connect.form.line2"), { max: 200, autoComplete: `${auto} address-line2` })}
      {input(`${p}Postal`, t("connect.form.postalCode"), { max: 12, autoComplete: `${auto} postal-code` })}{input(`${p}City`, t("connect.form.city"), { max: 120, autoComplete: `${auto} address-level2` })}{country(`${p}Country`)}
    </div>
  );
  const choice = (on: boolean) => cn("block w-full cursor-pointer rounded-[1.25rem] border-2 bg-surface p-5 text-left transition has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ring", on ? "border-accent" : "border-border hover:border-accent/50");

  const estimate = (
    <div>
      {lines.length === 0 ? <p className="text-sm text-muted">{t("connect.config.empty")}</p> : (
        <>
          <ul className="space-y-2.5 text-sm">
            {priced.lines.map((l, i) => (
              <li key={i} className={cn("flex justify-between gap-4", l.optionId && "pl-3 text-muted")}><span>{l.quantity} × {tr(l.label, locale)}</span><span className="whitespace-nowrap tabular-nums">{l.unitCents === null ? t("connect.price.onQuote") : money(l.unitCents * l.quantity)}</span></li>
            ))}
          </ul>
          <dl className="mt-4 space-y-2 border-t border-border pt-4 text-sm">
            <div className="flex justify-between gap-4 font-semibold"><dt>{t(acquisition === "rental" ? "connect.config.subtotalMonth" : "connect.config.subtotal")}</dt><dd className="whitespace-nowrap tabular-nums">{money(priced.subtotalCents)}</dd></div>
            <div className="flex justify-between gap-4"><dt>{t("connect.config.shipping")}</dt><dd className="text-right tabular-nums">{ship ? money(ship.cents) : t("connect.config.shippingQuote")}</dd></div>
            {acquisition === "purchase" && <>
              <div className="flex justify-between gap-4 text-muted"><dt>{t("connect.config.vat", { rate: (settings.vat_rate * 100).toLocaleString(locale) })}</dt><dd className="tabular-nums">{money(sum.taxCents)}</dd></div>
              <div className="flex justify-between gap-4 text-base font-semibold"><dt>{t("connect.config.total")}</dt><dd className="whitespace-nowrap tabular-nums">{money(sum.totalCents)}</dd></div>
            </>}
          </dl>
          {(priced.hasUnpriced || !ship) && <p className="mt-3 text-xs text-muted">{t("connect.config.excludes")}</p>}
          <p className="mt-2 text-xs text-muted">{t("connect.price.indicative")}</p>
        </>
      )}
    </div>
  );

  const titles: Record<number, string> = { 1: t("connect.config.s1Title"), 2: t("connect.config.s2Title"), 3: t("connect.config.s3Title"), 4: t("connect.config.s4Title"), 5: t("connect.config.s5Title"), 6: t("connect.config.s6Title") };
  const edit = (n: number) => <button type="button" onClick={() => go(n)} className="cursor-pointer text-sm font-medium text-accent underline underline-offset-4">{t("connect.config.edit")}<span className="sr-only"> — {t(`connect.config.steps.s${n}`)}</span></button>;
  const block = (title: string, n: number, body: ReactNode) => <section className="border-t border-border py-5"><div className="mb-2 flex items-center justify-between gap-4"><h3 className="font-semibold">{title}</h3>{edit(n)}</div>{body}</section>;

  return (
    <form ref={formRef} onSubmit={(e) => { e.preventDefault(); if (step < STEPS && (step !== 1 || lines.length)) go(step + 1); }}>
      <nav aria-label={t("connect.config.progress", { n: step, total: STEPS })}>
        <ol className="grid grid-cols-6 gap-1.5 text-xs sm:text-sm">
          {Array.from({ length: STEPS }, (_, i) => i + 1).map((n) => (
            <li key={n}>
              <button type="button" onClick={() => go(n)} disabled={n >= step} aria-current={n === step ? "step" : undefined} className={cn("w-full border-t-[3px] pt-2 text-left", n <= step ? "border-accent" : "border-border text-muted", n < step && "cursor-pointer hover:underline", n === step && "font-semibold")}>
                <span className="sr-only sm:not-sr-only">{t(`connect.config.steps.s${n}`)}</span><span className="sm:hidden" aria-hidden>{n}</span>
              </button>
            </li>
          ))}
        </ol>
      </nav>

      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_340px] lg:gap-14">
        <div className="min-w-0">
          <h2 ref={heading} tabIndex={-1} className="font-display text-3xl focus:outline-none">{titles[step]}</h2>
          <div className="mt-6">
            {step === 1 && <>
              <p className="mb-5 text-muted">{t("connect.config.s1Text")}</p>
              <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {products.map((p) => {
                  const on = lines.some((l) => l.slug === p.slug);
                  return (
                    <li key={p.id}>
                      <label className={cn(choice(on), "flex h-full flex-col overflow-hidden p-0")}>
                        <input type="checkbox" className="sr-only" checked={on} onChange={() => toggle(p.slug)} aria-label={p.name} />
                        {p.images[0] && <span className="relative block aspect-[4/3] bg-[#E9E8E5]"><Image src={p.images[0].src} alt="" fill sizes="(min-width: 640px) 320px, 100vw" className="object-cover" /></span>}
                        <span className="flex flex-1 flex-col p-4"><span className="font-display text-lg leading-snug">{p.name}</span><span className="mt-1 text-sm text-muted">{tr(p.tagline, locale)}</span>
                          <span className="mt-auto flex items-center justify-between gap-2 pt-4 text-sm"><span className="font-medium">{p.purchase_price_cents === null ? t("connect.price.onQuote") : `${formatMoney(p.purchase_price_cents, p.currency, locale)} ${t("connect.price.excl")}`}</span>
                            <span className={cn("inline-flex items-center gap-1", on ? "font-semibold text-accent" : "text-muted")}>{on && <Check className="h-4 w-4" aria-hidden />}{t(on ? "connect.config.selected" : "connect.config.select")}</span></span></span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </>}

            {step === 2 && <ul className="divide-y divide-border border-y border-border">{lines.map((l) => {
              const p = product(l.slug);
              return (
                <li key={l.slug} className="flex flex-wrap items-center justify-between gap-4 py-5">
                  <span className="font-display text-xl">{p.name}</span>
                  <span className="flex items-center gap-2">
                    <Button type="button" variant="secondary" size="icon" aria-label={`${t("connect.config.less")} — ${p.name}`} disabled={l.quantity <= 1} onClick={() => update(l.slug, { quantity: clamp(l.quantity - 1) })}><Minus className="h-4 w-4" aria-hidden /></Button>
                    <Input type="number" inputMode="numeric" min={1} max={MAX_UNITS} value={l.quantity} aria-label={t("connect.config.qty", { name: p.name })} onChange={(e) => update(l.slug, { quantity: clamp(Number(e.target.value)) })} className="w-20 text-center" />
                    <Button type="button" variant="secondary" size="icon" aria-label={`${t("connect.config.more")} — ${p.name}`} disabled={l.quantity >= MAX_UNITS} onClick={() => update(l.slug, { quantity: clamp(l.quantity + 1) })}><Plus className="h-4 w-4" aria-hidden /></Button>
                  </span>
                </li>
              );
            })}</ul>}

            {step === 3 && <fieldset className="grid gap-4 sm:grid-cols-2"><legend className="sr-only">{titles[3]}</legend>
              {(["purchase", "rental"] as const).map((a) => (
                <label key={a} className={choice(acquisition === a)}>
                  <input type="radio" name="acquisition" className="sr-only" checked={acquisition === a} onChange={() => setAcquisition(a)} />
                  <span className="block font-display text-2xl">{t(`connect.price.${a}`)}</span><span className="mt-2 block text-muted">{t(a === "purchase" ? "connect.config.buyText" : "connect.config.rentText")}</span>
                  <span className="mt-4 block font-semibold">{money(priceConfig(lines, a, products, options).subtotalCents)} <span className="text-sm font-normal text-muted">{t(a === "purchase" ? "connect.price.excl" : "connect.price.perMonth")}</span></span>
                </label>
              ))}
            </fieldset>}

            {step === 4 && <div className="space-y-8">
              <p className="text-muted">{t("connect.config.s4Text")}</p>
              {lines.map((l) => {
                const p = product(l.slug);
                return (
                  <fieldset key={l.slug}><legend className="font-display text-xl">{p.name}</legend>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">{options.filter((o) => p.option_keys.includes(o.key)).map((o) => {
                      const on = l.options.includes(o.key), cents = acquisition === "purchase" ? o.purchase_price_cents : o.rental_price_cents;
                      return (
                        <label key={o.id} className={cn(choice(on), "flex gap-3 p-4")}>
                          <input type="checkbox" checked={on} onChange={() => update(l.slug, { options: on ? l.options.filter((k) => k !== o.key) : [...l.options, o.key] })} className="mt-1 h-4 w-4 shrink-0 accent-[var(--accent)]" />
                          <span><span className="font-medium">{tr(o.name, locale)}</span><span className="block text-sm text-muted">{tr(o.description, locale)}</span><span className="mt-1 block text-sm">{cents === null ? t("connect.price.onQuote") : money(cents)}</span></span>
                        </label>
                      );
                    })}</div>
                  </fieldset>
                );
              })}
              {wantsColour && <Field label={t("connect.config.colour")} htmlFor="c-colour"><Select id="c-colour" value={colour} onChange={(e) => setColour(e.target.value as typeof colour)} className="max-w-sm">{COLOURS.map((c) => <option key={c} value={c}>{t(`connect.config.colours.${c}`)}</option>)}</Select></Field>}
              <Field label={t("connect.config.custom")} htmlFor="c-customization" hint={t("connect.config.customHint")}><Textarea id="c-customization" value={f.customization} onChange={set("customization")} maxLength={420} /></Field>
            </div>}

            {/* the details stay mounted (hidden) so the browser can point at an invalid field when sending */}
            <div hidden={step !== 5} className="space-y-6">
              <p className="text-sm text-muted">{t("connect.form.required")}</p>
              {step >= 5 && <>
                <div className="grid gap-4 sm:grid-cols-2">
                  {input("establishment", t("connect.form.establishment"), { required: step === 5, autoComplete: "organization" })}
                  <Field label={t("connect.form.segment")} htmlFor="c-segment"><Select id="c-segment" value={f.segment} onChange={set("segment")}>{SEGMENTS.map((s) => <option key={s} value={s}>{t(`connect.form.segments.${s}`)}</option>)}</Select></Field>
                  {input("contactName", t("connect.form.contactName"), { required: step === 5, autoComplete: "name", max: 120 })}
                  {input("email", t("connect.form.email"), { required: step === 5, type: "email", autoComplete: "email", max: 254 })}
                  {input("phone", t("connect.form.phone"), { type: "tel", autoComplete: "tel", max: 30, pattern: "[+0-9 ().\\-]{6,30}", hint: t("connect.form.phoneHint") })}
                  {input("vatNumber", t("connect.form.vat"), { max: 20, pattern: "[A-Za-z]{2}[A-Za-z0-9 .\\-]{2,18}" })}
                </div>
                <details className="rounded-[1.25rem] border border-border p-5" open={blockers.length === 0 || undefined}>
                  <summary className="cursor-pointer font-medium">{t("connect.config.moreDelivery")}</summary>
                  <div className="mt-5 space-y-8">
                    <fieldset><legend className="mb-3 font-semibold">{t("connect.form.billing")}</legend>{address("b", "billing")}</fieldset>
                    <fieldset className="space-y-4"><legend className="mb-3 font-semibold">{t("connect.form.delivery")}</legend>
                      <Field label={t("connect.form.deliveryType")} htmlFor="c-type"><Select id="c-type" value={f.type} onChange={(e) => { set("type")(e); if (e.target.value === "other_address") setSame(false); }}>{DELIVERY_TYPES.map((d) => <option key={d} value={d}>{t(`connect.form.deliveryTypes.${d}`)}</option>)}</Select></Field>
                      <label className="flex items-center gap-3 text-sm"><input type="checkbox" className="h-4 w-4" checked={same} onChange={(e) => setSame(e.target.checked)} />{t("connect.form.sameAddress")}</label>
                      {!same && address("d", "shipping")}
                    </fieldset>
                    <fieldset><legend className="mb-3 font-semibold">{t("connect.form.access")}</legend>
                      <div className="grid gap-4 sm:grid-cols-2">
                        {input("floor", t("connect.form.floor"), { max: 60 })}
                        <Field label={t("connect.form.elevator")} htmlFor="c-elevator"><Select id="c-elevator" value={f.elevator} onChange={set("elevator")}>{(["unknown", "yes", "no"] as const).map((v) => <option key={v} value={v}>{t(`connect.form.elevators.${v}`)}</option>)}</Select></Field>
                        {input("access", t("connect.form.building"), { max: 300 })}{input("parking", t("connect.form.parking"), { max: 300 })}{input("receptionContact", t("connect.form.reception"))}{input("slots", t("connect.form.slots"), { max: 300 })}
                      </div>
                      <label className="mt-4 flex items-center gap-3 text-sm"><input type="checkbox" className="h-4 w-4" checked={installation} onChange={(e) => setInstallation(e.target.checked)} />{t("connect.form.installation")}</label>
                    </fieldset>
                  </div>
                </details>
                <div className="absolute -left-[9999px]" aria-hidden="true"><label>{t("connect.form.website")}<input value={f.website} onChange={set("website")} tabIndex={-1} autoComplete="off" /></label></div>
              </>}
            </div>

            {step === 6 && <>
              {block(t("connect.config.steps.s1"), 1, <ul className="space-y-1">{lines.map((l) => <li key={l.slug}>{l.quantity} × {product(l.slug).name}{l.options.length > 0 && <span className="text-muted"> — {l.options.map((k) => tr(options.find((o) => o.key === k)!.name, locale)).join(", ")}</span>}</li>)}</ul>)}
              {block(t("connect.config.steps.s3"), 3, <p>{t(`connect.price.${acquisition}`)}</p>)}
              {(wantsColour || f.customization) && block(t("connect.config.custom"), 4, <p>{payload("quote").customization}</p>)}
              {block(t("connect.config.steps.s5"), 5, <div className="space-y-1"><p>{f.establishment} — {f.contactName}</p><p className="text-muted">{f.email}{f.phone && ` · ${f.phone}`}</p>{addressComplete(place) && <p className="text-muted">{t("connect.form.delivery")} : {place.line1}, {place.postalCode} {place.city}</p>}</div>)}
              <div className="lg:hidden rounded-[1.25rem] bg-accent-soft p-5">{estimate}</div>
              <div className="mt-6 flex items-start gap-3 text-sm"><input id="c-consent" type="checkbox" required checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 h-4 w-4 shrink-0" /><p><label htmlFor="c-consent">{t("connect.form.consent")} *</label> <Link href="/connect/confidentialite" target="_blank" className="underline">{t("connect.form.privacyLink")}</Link></p></div>
              {state?.error && <div className="mt-5"><Alert tone="danger">{state.error}</Alert></div>}
              <div className="mt-6 flex flex-wrap gap-3">
                <Button type="button" size="lg" disabled={pending} onClick={() => submit("quote")}>{pending && action === "quote" ? t("connect.config.sending") : t("connect.config.askQuote")}</Button>
                <Button type="button" size="lg" variant="secondary" disabled={pending || !f.phone} aria-describedby={f.phone ? undefined : "callback-hint"} onClick={() => submit("callback")}>{pending && action === "callback" ? t("connect.config.sending") : t("connect.config.callback")}</Button>
                {blockers.length === 0 && (signedIn ? <Button type="button" size="lg" variant="accent" disabled={pending} onClick={() => submit("order")}>{pending && action === "order" ? t("connect.config.sending") : t("connect.config.order")}</Button> : <Link href="/connect/connexion?next=%2Fconnect%2Fconfigurateur" className={buttonVariants({ size: "lg", variant: "accent" })}>{t("connect.config.loginToOrder")}</Link>)}
              </div>
              {!f.phone && <p id="callback-hint" className="mt-2 text-sm text-muted">{t("connect.config.callback")} : {t("connect.form.phoneHint").toLowerCase()}. {edit(5)}</p>}
              {blockers.length > 0 && <div className="mt-8 rounded-[1.25rem] border border-border p-5 text-sm"><p className="font-semibold">{t("connect.config.orderClosed")}</p><ul className="mt-2 list-disc space-y-1 pl-5 text-muted">{blockers.map((b) => <li key={b}>{t(`connect.config.blockers.${b}`)}</li>)}</ul></div>}
            </>}
          </div>

          <div className="mt-10 flex items-center justify-between gap-4 border-t border-border pt-6">
            {step > 1 ? <Button type="button" variant="ghost" onClick={() => go(step - 1)}>{t("connect.config.back")}</Button> : <span />}
            {step < STEPS && <div className="flex items-center gap-4"><span className="text-sm font-medium tabular-nums lg:hidden">{lines.length > 0 && `${money(priced.subtotalCents)} ${t(acquisition === "rental" ? "connect.price.perMonth" : "connect.price.excl")}`}</span><Button type="submit" disabled={!lines.length}>{t("connect.config.next")}</Button></div>}
          </div>
        </div>
        <aside aria-label={t("connect.config.estimate")} className="hidden lg:block"><div className="sticky top-24 rounded-[1.25rem] bg-accent-soft p-6"><h2 className="mb-4 font-display text-xl">{t("connect.config.estimate")}</h2>{estimate}</div></aside>
      </div>
    </form>
  );
}
