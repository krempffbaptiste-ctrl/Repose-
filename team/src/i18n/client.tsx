"use client";
import { createContext, useContext } from "react";
import { translate, type Locale, type T } from ".";

const Ctx = createContext<Locale>("fr");
export const I18nProvider = ({ locale, children }: { locale: Locale; children: React.ReactNode }) => <Ctx.Provider value={locale}>{children}</Ctx.Provider>;
export function useI18n(): { t: T; locale: Locale } { const locale = useContext(Ctx); return { locale, t: (k, p) => translate(locale, k, p) }; }
