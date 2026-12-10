import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { defaultLocale, isLocale, LOCALE_COOKIE, rtlLocales, type Locale } from "./config";
import { makeT, type Dict } from "./translate";
import { messages } from "./messages";

export const getLocale = cache(async (): Promise<Locale> => {
  const c = (await cookies()).get(LOCALE_COOKIE)?.value;
  if (isLocale(c)) return c;
  const al = (await headers()).get("accept-language") ?? "";
  for (const part of al.split(",")) {
    const code = part.split(";")[0]?.trim().slice(0, 2).toLowerCase();
    if (isLocale(code)) return code;
  }
  return defaultLocale;
});

export const getI18n = cache(async () => {
  const locale = await getLocale();
  const t = makeT(messages[locale] as Dict, messages.en as Dict);
  return { locale, t, dir: rtlLocales.includes(locale) ? ("rtl" as const) : ("ltr" as const) };
});
