import Link from "next/link";
import type { ReactNode } from "react";

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");
const BTN = "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 lg:min-h-10";
export const btn = (v: "primary" | "ghost" | "danger" | "light" = "primary") => cx(BTN, {
  primary: "bg-sky text-white hover:bg-night-2", ghost: "border border-[#B9C4D2] bg-white text-ink hover:bg-sky-soft", danger: "border border-bad/40 bg-white text-bad hover:bg-bad-soft", light: "bg-white text-night hover:bg-sky-soft",
}[v]);

export function PageHeader({ title, sub, children }: { title: string; sub?: ReactNode; children?: ReactNode }) {
  return <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
    <div><h1 className="text-2xl font-semibold tracking-tight">{title}</h1>{sub && <p className="mt-1 max-w-2xl text-sm text-muted">{sub}</p>}</div>
    {children && <div className="noprint flex flex-wrap gap-2">{children}</div>}
  </header>;
}
export function Card({ title, action, children, className, id }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; id?: string }) {
  return <section id={id} className={cx("min-w-0 rounded-xl border border-line bg-white p-4 sm:p-5", className)}>
    {title && <div className="mb-3 flex items-center justify-between gap-3"><h2 className="font-semibold">{title}</h2>{action}</div>}
    {children}
  </section>;
}
export type Tone = "neutral" | "ok" | "warn" | "bad" | "info";
export function Badge({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return <span className={cx("inline-flex items-center whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium", { neutral: "bg-canvas text-muted", ok: "bg-ok-soft text-ok", warn: "bg-warn-soft text-warn", bad: "bg-bad-soft text-bad", info: "bg-sky-soft text-sky" }[tone])}>{children}</span>;
}
export const Empty = ({ children }: { children: ReactNode }) => <p className="py-6 text-center text-sm text-muted">{children}</p>;
export function Notice({ tone = "info", children, title }: { tone?: Tone; children: ReactNode; title?: string }) {
  return <div className={cx("rounded-lg px-4 py-3 text-sm", { neutral: "bg-canvas", ok: "bg-ok-soft text-ok", warn: "bg-warn-soft text-warn", bad: "bg-bad-soft text-bad", info: "bg-sky-soft text-night" }[tone])}>{title && <p className="font-semibold">{title}</p>}{children}</div>;
}
export function Field({ label, hint, children, className }: { label: string; hint?: string; children: ReactNode; className?: string }) {
  return <label className={cx("block", className)}><span className="mb-1 block text-sm font-medium">{label}</span>{children}{hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}</label>;
}
export function Check({ name, label, defaultChecked, value = "on" }: { name: string; label: string; defaultChecked?: boolean; value?: string }) {
  return <label className="flex min-h-11 items-center gap-3 text-sm lg:min-h-8"><input type="checkbox" name={name} value={value} defaultChecked={defaultChecked} className="size-5 accent-sky lg:size-4" />{label}</label>;
}
export function Table({ head, children, label }: { head: ReactNode[]; children: ReactNode; label: string }) {
  return <div className="-mx-4 overflow-x-auto sm:mx-0" tabIndex={0} role="region" aria-label={label}><table className="w-full min-w-[520px] text-left text-sm">
    <thead><tr className="border-b border-line text-xs text-muted">{head.map((h, i) => <th key={i} scope="col" className="px-2 py-2 font-medium first:pl-4 sm:px-3 sm:first:pl-3">{h}</th>)}</tr></thead>
    <tbody className="divide-y divide-line">{children}</tbody></table></div>;
}
export const Td = ({ children, className }: { children?: ReactNode; className?: string }) => <td className={cx("px-2 py-2.5 align-middle first:pl-4 sm:px-3 sm:first:pl-3", className)}>{children}</td>;
export function Dl({ items }: { items: [string, ReactNode][] }) {
  return <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">{items.map(([k, v]) => <div key={k}><dt className="text-xs text-muted">{k}</dt><dd className="mt-0.5 break-words text-sm font-medium">{v || "—"}</dd></div>)}</dl>;
}
export function Tabs({ items, label }: { items: { href: string; label: string; active: boolean }[]; label: string }) {
  return <nav aria-label={label} className="noprint mb-5 flex gap-1 overflow-x-auto border-b border-line">{items.map((i) => <Link key={i.href} href={i.href} aria-current={i.active ? "page" : undefined} className={cx("-mb-px flex min-h-11 items-center whitespace-nowrap border-b-2 px-3 text-sm font-medium", i.active ? "border-sky text-sky" : "border-transparent text-muted hover:text-ink")}>{i.label}</Link>)}</nav>;
}
export function UnitSelect({ units, name = "unit", value, empty, required }: { units: { id: string; name: string; depth: number }[]; name?: string; value?: string | null; empty?: string; required?: boolean }) {
  const min = Math.min(...units.map((u) => u.depth));
  return <select name={name} defaultValue={value ?? ""} required={required} className="field">{empty !== undefined && <option value="">{empty}</option>}{units.map((u) => <option key={u.id} value={u.id}>{"\u00a0\u00a0".repeat(u.depth - min) + u.name}</option>)}</select>;
}
