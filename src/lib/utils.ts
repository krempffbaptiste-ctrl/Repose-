import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

/** Amounts are stored in minor units (cents for EUR, yen for JPY). */
export function minorUnitDigits(currency: string) {
  return new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits ?? 2;
}
export function formatMoney(minor: number, currency = "EUR", locale = "fr") {
  const digits = minorUnitDigits(currency);
  const value = minor / 10 ** digits;
  return new Intl.NumberFormat(locale, { style: "currency", currency, minimumFractionDigits: Number.isInteger(value) ? 0 : digits, maximumFractionDigits: digits }).format(value);
}
export function formatDateTime(d: Date | string, locale = "fr", timeZone = "Europe/Paris", opts: Intl.DateTimeFormatOptions = { dateStyle: "medium", timeStyle: "short" }) {
  return new Intl.DateTimeFormat(locale, { ...opts, timeZone }).format(new Date(d));
}
export function formatTime(d: Date | string, locale = "fr", timeZone = "Europe/Paris") {
  return new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit", timeZone }).format(new Date(d));
}
export function formatDuration(min: number, locale = "fr") {
  const h = Math.floor(min / 60), m = min % 60;
  if (locale.startsWith("fr")) return h ? `${h} h${m ? ` ${String(m).padStart(2, "0")}` : ""}` : `${m} min`;
  return h ? `${h}h${m ? ` ${m}m` : ""}` : `${m} min`;
}
/** Pick a localized string from a jsonb i18n object. */
export function tr(obj: unknown, locale: string, fallback = "en"): string {
  if (!obj || typeof obj !== "object") return typeof obj === "string" ? obj : "";
  const o = obj as Record<string, string>;
  return o[locale] ?? o[fallback] ?? o.fr ?? Object.values(o)[0] ?? "";
}
