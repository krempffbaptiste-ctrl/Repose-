import Link from "next/link";
import { cookies } from "next/headers";
import { ChevronDown, Menu } from "lucide-react";
import { getI18n } from "@/i18n/server";
import { getCurrentUser } from "@/server/auth";
import { buttonVariants } from "@/components/ui/button";
import { LanguageSwitcher, ThemeToggle } from "@/components/layout/client-controls";
import { SOLUTIONS } from "@/lib/connect-nav";
import { ConnectLogo } from "./logo";
import { NavMenu } from "./nav-menu";

export async function ConnectHeader() {
  const { t, locale } = await getI18n();
  const user = await getCurrentUser();
  const theme = (await cookies()).get("ripose_theme")?.value ?? "system";
  const link = "rounded-full px-3 py-2 hover:bg-surface-2";
  const item = "block rounded-xl px-3 py-2.5 hover:bg-surface-2";
  const solutions = SOLUTIONS.map(([slug, key]) => [`/connect/solutions/${slug}`, t(`connect.solutions.${key}.nav`)] as const);
  return (
    <header className="connect sticky top-0 z-40 border-b border-border/70 bg-background/90 text-foreground backdrop-blur-xl">
      <a href="#main" className="skip-link">{t("common.nav.skip")}</a>
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-1 px-4 sm:px-6 lg:px-8">
        <Link href="/connect" aria-label={t("connect.brand.home")} className="shrink-0"><ConnectLogo /></Link>
        <nav aria-label={t("connect.nav.main")} className="ml-5 hidden items-center text-sm font-medium lg:flex">
          <Link href="/connect/catalogue" className={link}>{t("connect.nav.catalogue")}</Link>
          <NavMenu className="relative" summary={<>{t("connect.nav.solutions")} <ChevronDown className="h-4 w-4" aria-hidden /></>} panelClassName="absolute left-0 top-11 w-64 rounded-2xl border border-border bg-surface p-2 shadow-xl">
            {solutions.map(([href, label]) => <Link key={href} href={href} className={item}>{label}</Link>)}
          </NavMenu>
          <Link href="/connect/concept" className={link}>{t("connect.nav.concept")}</Link>
          <Link href="/connect/livraison" className={link}>{t("connect.nav.delivery")}</Link>
          <Link href="/connect/contact" className={link}>{t("connect.nav.contact")}</Link>
        </nav>
        <div className="ml-auto flex items-center gap-1">
          <span className="hidden sm:contents"><LanguageSwitcher current={locale} label={t("common.nav.language")} />
            <ThemeToggle initial={theme} labels={{ theme: t("common.nav.theme"), light: t("common.nav.light"), dark: t("common.nav.dark"), system: t("common.nav.system") }} /></span>
          <Link href={user ? "/connect/espace" : "/connect/connexion"} className={buttonVariants({ variant: "ghost", size: "sm", className: "hidden px-3 sm:inline-flex" })}>{user ? t("connect.nav.space") : t("connect.nav.login")}</Link>
          <Link href="/connect/devis" className={buttonVariants({ size: "sm", className: "hidden min-[400px]:inline-flex" })}>{t("connect.nav.quote")}</Link>
          <NavMenu className="relative lg:hidden" label={t("connect.nav.menu")} summary={<Menu className="h-5 w-5" aria-hidden />} panelClassName="absolute right-0 top-12 max-h-[80dvh] w-[min(20rem,calc(100vw-2rem))] overflow-y-auto rounded-2xl border border-border bg-surface p-2 text-[15px] shadow-xl">
            <Link href="/connect/catalogue" className={item}>{t("connect.nav.catalogue")}</Link>
            {solutions.map(([href, label]) => <Link key={href} href={href} className={`${item} pl-6 text-muted`}>{label}</Link>)}
            <Link href="/connect/concept" className={item}>{t("connect.nav.concept")}</Link>
            <Link href="/connect/livraison" className={item}>{t("connect.nav.delivery")}</Link>
            <Link href="/connect/contact" className={item}>{t("connect.nav.contact")}</Link>
            <Link href="/connect/devis" className={item}>{t("connect.nav.quote")}</Link>
            <Link href={user ? "/connect/espace" : "/connect/connexion"} className={`${item} border-t border-border font-medium`}>{user ? t("connect.nav.space") : t("connect.nav.login")}</Link>
            <div className="flex items-center gap-2 px-1 pt-1 sm:hidden"><LanguageSwitcher current={locale} label={t("common.nav.language")} />
              <ThemeToggle initial={theme} labels={{ theme: t("common.nav.theme"), light: t("common.nav.light"), dark: t("common.nav.dark"), system: t("common.nav.system") }} /></div>
          </NavMenu>
        </div>
      </div>
    </header>
  );
}
