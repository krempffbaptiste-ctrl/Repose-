import { M } from "./messages";

export type Key = keyof typeof M;
/** Languages offered in the interface. FR and EN are complete by construction (each message is a [fr, en] pair). */
export const LOCALES = ["fr", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const LOCALE_COOKIE = "team_locale";
/**
 * To add a language (es, de, it, zh…): create a dictionary here, add its code to LOCALES and `lang.<code>` to the messages.
 * Any key missing from an extra dictionary falls back to English, so a translation can be delivered progressively.
 */
export const EXTRA: Record<string, Partial<Record<Key, string>>> = {};

export type Params = Record<string, string | number>;
export type T = (key: Key, params?: Params) => string;
export function translate(locale: string, key: Key, params?: Params): string {
  const m = M[key];
  if (!m) return key;
  const s = EXTRA[locale]?.[key] ?? (locale === "fr" ? m[0] : m[1]);
  return params ? s.replace(/\{(\w+)\}/g, (_, k: string) => { const v = params[k]; return typeof v === "number" ? v.toLocaleString(locale, { maximumFractionDigits: 2 }) : v ?? ""; }) : s;
}
export const isLocale = (l: unknown): l is Locale => LOCALES.includes(l as Locale);
export const hasKey = (k: string): k is Key => k in M;
