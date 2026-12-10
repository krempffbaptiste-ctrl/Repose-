"use client";
import { useEffect, useState, useTransition } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { Globe, Moon, Sun, Monitor, Home, Compass, CalendarPlus, QrCode, User } from "lucide-react";
import { setLocaleAction, setThemeAction, setAnalyticsConsentAction } from "@/app/actions/prefs";
import { localeNames, locales } from "@/i18n/config";
import { cn } from "@/lib/utils";

export function LanguageSwitcher({ current, label }: { current: string; label: string }) {
  const [pending, start] = useTransition();
  return (
    <label className="relative inline-flex items-center gap-1.5 rounded-full px-2 py-1.5 text-sm font-medium hover:bg-surface-2 focus-within:ring-2 focus-within:ring-ring">
      <Globe className="h-4 w-4" aria-hidden />
      {/* compact visible code; the native select (full names) is laid over it so it stays keyboard and screen-reader friendly */}
      <span aria-hidden>{current.toUpperCase()}</span>
      <select
        aria-label={label}
        disabled={pending}
        value={current}
        onChange={(e) => start(() => setLocaleAction(e.target.value))}
        className="absolute inset-0 h-full w-full cursor-pointer appearance-none opacity-0"
      >
        {locales.map((l) => <option key={l} value={l}>{l.toUpperCase()} — {localeNames[l]}</option>)}
      </select>
    </label>
  );
}

function applyTheme(theme: string) {
  const dark = theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
}
export function ThemeToggle({ initial, labels }: { initial: string; labels: { theme: string; light: string; dark: string; system: string } }) {
  const [theme, setTheme] = useState(initial);
  useEffect(() => { applyTheme(theme); }, [theme]);
  const next = theme === "light" ? "dark" : theme === "dark" ? "system" : "light";
  const Icon = theme === "light" ? Sun : theme === "dark" ? Moon : Monitor;
  return (
    <button
      type="button"
      onClick={() => { setTheme(next); void setThemeAction(next); }}
      className="inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-surface-2"
      aria-label={`${labels.theme}: ${labels[theme as "light" | "dark" | "system"]}`}
      title={`${labels.theme}: ${labels[theme as "light" | "dark" | "system"]}`}
    >
      <Icon className="h-4.5 w-4.5" aria-hidden />
    </button>
  );
}

export function BottomNav({ labels }: { labels: { home: string; explore: string; book: string; access: string; profile: string; nav: string } }) {
  const path = usePathname();
  const items = [
    { href: "/", label: labels.home, icon: Home, match: (p: string) => p === "/" },
    { href: "/explore", label: labels.explore, icon: Compass, match: (p: string) => p.startsWith("/explore") || p.startsWith("/locations") },
    { href: "/book", label: labels.book, icon: CalendarPlus, match: (p: string) => p.startsWith("/book") },
    { href: "/access", label: labels.access, icon: QrCode, match: (p: string) => p.startsWith("/access") || p.startsWith("/cabin") },
    { href: "/account", label: labels.profile, icon: User, match: (p: string) => p.startsWith("/account") },
  ];
  return (
    <nav aria-label={labels.nav} className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden">
      <ul className="grid grid-cols-5">
        {items.map(({ href, label, icon: Icon, match }) => {
          const active = match(path);
          const isAccess = href === "/access";
          return (
            <li key={href}>
              <Link href={href} aria-current={active ? "page" : undefined} className={cn("flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium", active ? "text-foreground" : "text-muted")}>
                <span className={cn("flex h-7 w-7 items-center justify-center rounded-full", isAccess && "bg-primary text-primary-foreground", active && !isAccess && "bg-surface-2")}>
                  <Icon className="h-4.5 w-4.5" aria-hidden />
                </span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function CookieBanner({ labels, privacyHref }: { labels: { title: string; text: string; accept: string; refuse: string }; privacyHref: string }) {
  const [open, setOpen] = useState(true);
  if (!open) return null;
  const choose = (v: boolean) => { setOpen(false); void setAnalyticsConsentAction(v); };
  return (
    <div role="dialog" aria-labelledby="cookie-title" className="fixed inset-x-3 bottom-24 z-50 mx-auto max-w-xl rounded-2xl border border-border bg-surface p-5 shadow-2xl md:bottom-6">
      <p id="cookie-title" className="font-semibold">{labels.title}</p>
      <p className="mt-1.5 text-sm text-muted">{labels.text} <Link className="underline" href={privacyHref}>↗</Link></p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={() => choose(false)} className="h-10 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground">{labels.refuse}</button>
        <button type="button" onClick={() => choose(true)} className="h-10 rounded-full border border-border px-5 text-sm font-medium">{labels.accept}</button>
      </div>
    </div>
  );
}

/** Registers the service worker (offline fallback page + push). Never caches API responses or access codes. */
export function SwRegister() {
  useEffect(() => {
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  return null;
}
