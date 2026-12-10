export const locales = ["fr", "en", "es", "de", "it", "ar", "zh", "ja"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "fr";
export const completeLocales: Locale[] = ["fr", "en"]; // others fall back to English per key
export const rtlLocales: Locale[] = ["ar"];
export const localeNames: Record<Locale, string> = {
  fr: "Français", en: "English", es: "Español", de: "Deutsch", it: "Italiano", ar: "العربية", zh: "中文", ja: "日本語",
};
export const LOCALE_COOKIE = "ripose_locale";
export const isLocale = (v: unknown): v is Locale => typeof v === "string" && (locales as readonly string[]).includes(v);
