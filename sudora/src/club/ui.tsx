"use client";
import { useEffect, useId, useRef, useState, useSyncExternalStore, type ButtonHTMLAttributes, type FormEvent, type ReactNode } from "react";
import { PHOTOS } from "./config";
import { A } from "./nav";
import type { Member } from "./types";

export const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(" ");

export function Mark({ className = "size-8" }: { className?: string }) {
  return <svg viewBox="0 0 32 32" className={className} aria-hidden="true"><path d="M1 15.4a10.2 10.2 0 0 1 20.4 0Z" fill="var(--mark-a,#0B1530)" /><path d="M10.6 16.6a10.2 10.2 0 0 0 20.4 0Z" fill="var(--mark-b,#2B4A86)" /></svg>;
}
export function Logo({ dark, full, line = "The Entrepreneur Club" }: { dark?: boolean; full?: boolean; line?: string }) {
  return <span className={cx("inline-flex items-center gap-2.5", dark && "on-dark")}><Mark className="size-9" /><span className="leading-none"><span className="block font-display text-[1.35rem] font-medium tracking-[.02em]">SUDORA</span>{full && <span className="mt-1 block text-[.8rem] opacity-80">{line}</span>}</span></span>;
}

type Look = "primary" | "ivory" | "line" | "quiet" | "danger";
const look = (l: Look, small?: boolean) => cx("btn", `btn-${l}`, small && "btn-sm");
export const Btn = ({ look: l = "primary", small, className, ...p }: { look?: Look; small?: boolean } & ButtonHTMLAttributes<HTMLButtonElement>) => <button type="button" {...p} className={cx(look(l, small), className)} />;
export const Go = ({ to, look: l = "primary", small, className, children }: { to: string; look?: Look; small?: boolean; className?: string; children: ReactNode }) => <A to={to} className={cx(look(l, small), className)}>{children}</A>;

export const Photo = ({ name, alt = "", className, eager }: { name: string; alt?: string; className?: string; eager?: boolean }) => <img src={`${PHOTOS}${name}.jpg`} alt={alt} loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : undefined} decoding="async" className={cx("photo", className)} />;
export const Tag = ({ tone = "mist", children }: { tone?: "mist" | "ok" | "deep" | "warn" | "bad" | "outline"; children: ReactNode }) => <span className={`tag tag-${tone}`}>{children}</span>;
export const DemoTag = ({ label = "Démo" }: { label?: string }) => <Tag tone="outline">{label}</Tag>;
export const Note = ({ children, className }: { children: ReactNode; className?: string }) => <p className={cx("note", className)}>{children}</p>;

export function Avatar({ m, size = 48 }: { m: Pick<Member, "firstName" | "lastName" | "photo">; size?: number }) {
  return m.photo ? <img src={m.photo} alt="" className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} /> : <span aria-hidden="true" className="grid shrink-0 place-items-center rounded-full bg-night font-display font-semibold text-ivory" style={{ width: size, height: size, fontSize: size * .36 }}>{m.firstName[0]}{m.lastName[0]}</span>;
}

export function PageHead({ title, intro, children, photo }: { title: string; intro: ReactNode; children?: ReactNode; photo?: string }) {
  return <header className="band relative overflow-hidden bg-night text-paper on-dark">
    <div className={cx("wrap grid items-center gap-8", photo && "md:grid-cols-[1.25fr_1fr]")}><div><h1 className="h1">{title}</h1><div className="mt-5 max-w-[60ch] text-lg text-paper/80">{intro}</div>{children && <div className="mt-7 flex flex-wrap gap-3">{children}</div>}</div>
      {photo && <Photo name={photo} eager className="dome aspect-[2/1] w-full self-end md:-mb-[clamp(3rem,7vw,6rem)]" />}</div></header>;
}
export const Section = ({ title, intro, children, tone, id, action }: { title?: string; intro?: ReactNode; children: ReactNode; tone?: "mist" | "deep" | "white"; id?: string; action?: ReactNode }) => <section id={id} className={cx("band", tone === "mist" && "bg-sand", tone === "white" && "bg-white", tone === "deep" && "bg-night text-paper on-dark")}><div className="wrap">{title && <div className="mb-8 flex flex-wrap items-end justify-between gap-4"><div><h2 className="h2">{title}</h2>{intro && <div className={cx("mt-3 max-w-[62ch]", tone === "deep" ? "text-paper/80" : "text-ink/75")}>{intro}</div>}</div>{action}</div>}{children}</div></section>;
export const Empty = ({ title, children }: { title: string; children?: ReactNode }) => <div className="rounded-xl bg-sand px-6 py-10 text-center"><p className="font-display text-lg font-semibold">{title}</p>{children && <div className="mx-auto mt-2 max-w-[52ch] text-ink/75">{children}</div>}</div>;
export const Faq = ({ items }: { items: [string, ReactNode][] }) => <div className="divide-y divide-ink/15 border-y border-ink/15">{items.map(([q, a]) => <details key={q} className="faq"><summary>{q}</summary><div className="max-w-[68ch] pb-5 text-ink/80">{a}</div></details>)}</div>;

/* ——— Champs ——— */
interface FieldProps { label: string; name?: string; value: string; onChange: (v: string) => void; type?: string; required?: boolean; hint?: string; error?: string; rows?: number; options?: [string, string][] | string[]; placeholder?: string; autoComplete?: string; min?: string; inputMode?: "numeric" | "tel" | "email" | "url"; maxLength?: number }
export function Field({ label, value, onChange, type = "text", required, hint, error, rows, options, name, ...p }: FieldProps) {
  const id = useId(), d = hint || error ? `${id}d` : undefined;
  const c = { id, name, required, value, "aria-invalid": error ? true : undefined, "aria-describedby": d, className: "input", ...p };
  return <div><label htmlFor={id} className="mb-1.5 block font-medium">{label}{!required && !options && type !== "search" && <span className="font-normal text-ink/60"> (facultatif)</span>}</label>
    {options ? <select {...c} onChange={(e) => onChange(e.target.value)}>{options.map((o) => { const [v, l] = Array.isArray(o) ? o : [o, o]; return <option key={v} value={v}>{l}</option>; })}</select>
      : rows ? <textarea {...c} rows={rows} onChange={(e) => onChange(e.target.value)} /> : <input {...c} type={type} onChange={(e) => onChange(e.target.value)} />}
    {(error || hint) && <p id={d} className={cx("mt-1.5 text-sm", error ? "font-medium text-bad" : "text-ink/65")}>{error || hint}</p>}</div>;
}
export function Picks({ label, options, value, onChange, max }: { label: string; options: string[]; value: string[]; onChange: (v: string[]) => void; max?: number }) {
  return <fieldset><legend className="mb-2 font-medium">{label}{max && <span className="font-normal text-ink/60"> ({max} au plus)</span>}</legend><div className="flex flex-wrap gap-2">{options.map((o) => { const on = value.includes(o); return <button key={o} type="button" aria-pressed={on} disabled={!on && !!max && value.length >= max} className="chip" onClick={() => onChange(on ? value.filter((x) => x !== o) : [...value, o])}>{o}</button>; })}</div></fieldset>;
}
export const Check = ({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode }) => <label className="flex cursor-pointer items-start gap-3 py-1.5"><input type="checkbox" className="mt-0.5 size-6 shrink-0 accent-azur" checked={checked} onChange={(e) => onChange(e.target.checked)} /><span>{children}</span></label>;
export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());

export function Segments<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return <div role="group" aria-label={label} className="inline-flex max-w-full overflow-x-auto rounded-full bg-sand p-1">{options.map(([v, l]) => <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)} className="seg">{l}</button>)}</div>;
}
/** Formulaire avec état d’envoi et prévention du double envoi. */
export function Form({ onSubmit, children, submit, className, look: l }: { onSubmit: () => void | Promise<void>; children: ReactNode; submit: string; className?: string; look?: Look }) {
  const [busy, setBusy] = useState(false);
  return <form noValidate className={cx("space-y-5", className)} onSubmit={async (e: FormEvent) => { e.preventDefault(); if (busy) return; setBusy(true); try { await onSubmit(); } finally { setBusy(false); } }}>{children}<Btn type="submit" look={l ?? "primary"} disabled={busy}>{busy ? "Envoi en cours…" : submit}</Btn></form>;
}

/* ——— Dialogue et messages ——— */
export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current; if (!d) return; if (open && !d.open) d.showModal(); if (!open && d.open) d.close(); }, [open]);
  return <dialog ref={ref} aria-label={title} onClose={onClose} onClick={(e) => { if (e.target === ref.current) onClose(); }} className={cx("modal", wide && "modal-wide")}>{open && <div className="p-6 sm:p-8"><div className="mb-5 flex items-start justify-between gap-4"><h2 className="h3">{title}</h2><button type="button" onClick={onClose} aria-label="Fermer" className="-mr-2 -mt-2 grid size-11 shrink-0 place-items-center rounded-full text-2xl hover:bg-sand">×</button></div>{children}</div>}</dialog>;
}
export function Confirm({ ask, onClose }: { ask: { title: string; body: ReactNode; yes: string; run: () => void } | null; onClose: () => void }) {
  return <Modal open={!!ask} onClose={onClose} title={ask?.title ?? ""}><div className="text-ink/80">{ask?.body}</div><div className="mt-6 flex flex-wrap gap-3"><Btn look="danger" onClick={() => { ask?.run(); onClose(); }}>{ask?.yes}</Btn><Btn look="line" onClick={onClose}>Revenir</Btn></div></Modal>;
}
let toastText = ""; let timer: ReturnType<typeof setTimeout>; const ls = new Set<() => void>();
export const toast = (t: string) => { toastText = t; ls.forEach((f) => f()); clearTimeout(timer); timer = setTimeout(() => { toastText = ""; ls.forEach((f) => f()); }, 4500); };
export function Toasts() { const t = useSyncExternalStore((f) => { ls.add(f); return () => ls.delete(f); }, () => toastText, () => ""); return <div role="status" aria-live="polite" className={cx("toast", t && "toast-on")}>{t}</div>; }

export const Seats = ({ left, seats }: { left: number; seats: number }) => <Tag tone={left === 0 ? "bad" : left <= 4 ? "warn" : "mist"}>{left === 0 ? "Complet : liste d’attente" : `${left} place${left > 1 ? "s" : ""} sur ${seats}`}</Tag>;
/** Réduit une image choisie par l’utilisateur avant stockage. */
export async function shrink(file: File, max = 320): Promise<string> {
  const b = await createImageBitmap(file); const s = Math.min(b.width, b.height), c = document.createElement("canvas"); c.width = c.height = Math.min(max, s);
  c.getContext("2d")!.drawImage(b, (b.width - s) / 2, (b.height - s) / 2, s, s, 0, 0, c.width, c.height); return c.toDataURL("image/jpeg", .8);
}
