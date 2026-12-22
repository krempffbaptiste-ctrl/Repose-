import { getI18n } from "@/i18n/server";
import { LOCALES, type Key } from "@/i18n";
import { localeAction } from "../actions";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const { t, locale } = await getI18n();
  return <div className="grid min-h-dvh lg:grid-cols-[1fr_1.1fr]">
    <div className="flex flex-col justify-between bg-night px-6 py-8 text-white lg:p-12">
      <div><p className="text-xl font-semibold tracking-wide">RIPOSE TEAM</p><p className="mt-1 text-sm text-sky-light">{t("brand.signature")}</p></div>
      <p className="mt-6 hidden max-w-md text-3xl leading-snug font-medium text-balance lg:block">{t("auth.pitch")}</p>
      <p className="mt-6 hidden text-sm text-[#C9D6E8] lg:block">{t("auth.private_notice")}</p>
    </div>
    <main className="mx-auto flex w-full max-w-md flex-col justify-center px-6 py-10">{children}
      <form action={localeAction} className="mt-10 flex gap-2">{LOCALES.map((l) => <button key={l} name="locale" value={l} aria-pressed={l === locale} className={`min-h-11 rounded-lg px-3 text-sm ${l === locale ? "font-semibold text-sky" : "text-muted hover:text-ink"}`}>{t(`lang.${l}` as Key)}</button>)}</form>
    </main>
  </div>;
}
