"use client";
import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2 select-none">
      <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true">
        <defs>
          <radialGradient id="iris-g" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#22d3ee" />
            <stop offset="60%" stopColor="#2f7bff" />
            <stop offset="100%" stopColor="#0b1430" />
          </radialGradient>
        </defs>
        <circle cx="16" cy="16" r="14" fill="none" stroke="#2f7bff" strokeWidth="1.5" />
        <circle cx="16" cy="16" r="9" fill="url(#iris-g)" />
        <circle cx="16" cy="16" r="3.2" fill="#03050b" />
        <path d="M2 16h5M25 16h5M16 2v5M16 25v5" stroke="#22d3ee" strokeWidth="1.2" />
      </svg>
      {!compact && (
        <span className="font-semibold tracking-[0.28em] text-sm">
          IRIS<span className="text-cyan"> VISION</span>
        </span>
      )}
    </span>
  );
}

type Variant = "primary" | "ghost" | "danger" | "subtle";

export function Button({
  variant = "primary",
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  const styles: Record<Variant, string> = {
    primary: "bg-electric hover:bg-electric-strong text-white glow",
    ghost: "border border-line hover:border-electric/60 hover:bg-panel-2 text-text",
    subtle: "hover:bg-panel-2 text-muted hover:text-text",
    danger: "border border-danger/50 text-danger hover:bg-danger/10",
  };
  return (
    <button
      {...rest}
      className={cx(
        "inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed",
        styles[variant],
        className,
      )}
    >
      {children}
    </button>
  );
}

export function LinkButton({ href, children, variant = "primary", className }: { href: string; children: ReactNode; variant?: Variant; className?: string }) {
  const styles: Record<Variant, string> = {
    primary: "bg-electric hover:bg-electric-strong text-white glow",
    ghost: "border border-line hover:border-electric/60 text-text",
    subtle: "text-muted hover:text-text",
    danger: "text-danger",
  };
  return (
    <Link href={href} className={cx("inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors", styles[variant], className)}>
      {children}
    </Link>
  );
}

export function Card({ children, className, title, action }: { children: ReactNode; className?: string; title?: ReactNode; action?: ReactNode }) {
  return (
    <section className={cx("rounded-xl border border-line bg-panel/80 p-4", className)}>
      {(title || action) && (
        <div className="mb-3 flex items-center justify-between gap-2">
          {title && <h2 className="text-sm font-semibold tracking-wide text-text">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Badge({ children, tone = "default" }: { children: ReactNode; tone?: "default" | "ok" | "warn" | "danger" | "cyan" | "electric" }) {
  const tones = {
    default: "bg-panel-2 text-muted border-line",
    ok: "bg-ok/10 text-ok border-ok/30",
    warn: "bg-warn/10 text-warn border-warn/30",
    danger: "bg-danger/10 text-danger border-danger/30",
    cyan: "bg-cyan/10 text-cyan border-cyan/30",
    electric: "bg-electric/15 text-[#8fb4ff] border-electric/40",
  };
  return <span className={cx("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium", tones[tone])}>{children}</span>;
}

export function Spinner({ label }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-sm text-muted" role="status">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-electric border-t-transparent" aria-hidden="true" />
      {label}
    </span>
  );
}

export function ErrorNote({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">
      {children}
    </p>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block space-y-1">
      <span className="text-xs font-medium text-muted">{label}</span>
      {children}
      {hint && <span className="block text-[11px] text-muted">{hint}</span>}
    </label>
  );
}

export const inputCls =
  "w-full rounded-lg border border-line bg-ink px-3 py-2 text-sm text-text placeholder:text-muted/70 focus:border-electric focus:outline-none";
