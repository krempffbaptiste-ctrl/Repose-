import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { isLocale, LOCALE_COOKIE, translate, type Locale, type T } from ".";

export const getI18n = cache(async (): Promise<{ locale: Locale; t: T }> => {
  const c = (await cookies()).get(LOCALE_COOKIE)?.value;
  let locale: Locale = "fr";
  if (isLocale(c)) locale = c;
  else for (const p of ((await headers()).get("accept-language") ?? "").split(",")) {
    const code = p.trim().slice(0, 2).toLowerCase();
    if (isLocale(code)) { locale = code; break; }
  }
  return { locale, t: (k, p) => translate(locale, k, p) };
});
