import Link from "next/link";
import { ChevronDown, Bell, LifeBuoy } from "lucide-react";
import { Logo } from "@/components/logo";
import { getI18n } from "@/i18n/server";
import { getCurrentUser } from "@/server/auth";
import { sql } from "@/server/db";
import { LanguageSwitcher, ThemeToggle } from "./client-controls";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/primitives";
import { PLANNED_PILLARS, UNIVERSES } from "@/lib/universes";
import { cookies } from "next/headers";

export async function Header() {
  const { t, locale } = await getI18n();
  const user = await getCurrentUser();
  const theme = (await cookies()).get("ripose_theme")?.value ?? "system";
  const unread = user ? Number((await sql<{ n: number }[]>`select count(*)::int as n from notifications where user_id = ${user.id} and read_at is null`)[0]?.n ?? 0) : 0;
  const staffRoles = user?.roles.map((r) => r.role) ?? [];
  const isAdmin = staffRoles.some((r) => ["admin", "superadmin", "location_manager", "regional_manager", "franchisee", "accountant"].includes(r));
  const isOps = staffRoles.some((r) => ["front_desk", "cleaner", "technician", "security", "location_manager", "regional_manager", "admin", "superadmin"].includes(r));
  const isPro = staffRoles.some((r) => ["practitioner", "coach"].includes(r));
  const isPartner = staffRoles.includes("partner");

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-xl">
      <a href="#main" className="skip-link">{t("common.nav.skip")}</a>
      <div className="mx-auto flex h-16 max-w-7xl items-center min-[1440px]:max-w-[1440px] gap-2 px-4 sm:gap-4 sm:px-6 lg:px-8">
        <Link href="/" aria-label={t("common.nav.homeLabel")} className="shrink-0"><Logo className="[&>span]:max-[359px]:sr-only" /></Link>
        <nav aria-label={t("common.nav.mainNav")} className="ml-6 hidden items-center gap-1 text-sm font-medium lg:flex xl:whitespace-nowrap">
          <details className="group relative">
            <summary className="flex cursor-pointer list-none items-center gap-1 rounded-full px-3 py-2 hover:bg-surface-2">
              {t("common.pillars.rest")} <ChevronDown className="h-4 w-4 transition group-open:rotate-180" aria-hidden />
            </summary>
            <div className="absolute left-0 top-11 grid w-[520px] grid-cols-2 gap-1 rounded-2xl border border-border bg-surface p-2 shadow-xl">
              {UNIVERSES.map((u) => (
                <Link key={u.key} href={u.href} className="rounded-xl p-3 hover:bg-surface-2">
                  <span className="block text-sm font-semibold">{t(`common.universes.${u.key}`)}</span>
                  <span className="block text-xs text-muted">{t(`common.universeTagline.${u.key}`)}</span>
                </Link>
              ))}
              {/* below 1440px the planned pillars do not fit in the bar: they are listed here instead */}
              <ul className="col-span-2 grid grid-cols-2 gap-1 border-t border-border pt-1 min-[1440px]:hidden">
                {PLANNED_PILLARS.map((p) => (
                  <li key={p} className="p-3">
                    <span className="flex items-center gap-2 text-sm font-semibold text-muted">{t(`common.pillars.${p}`)} <Badge>{t("common.comingSoon")}</Badge></span>
                    <span className="block text-xs text-muted">{t(`common.pillarTagline.${p}`)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </details>
          <span className="hidden items-center gap-3 whitespace-nowrap px-3 py-2 text-muted min-[1440px]:inline-flex">
            {PLANNED_PILLARS.map((p) => <span key={p}>{t(`common.pillars.${p}`)}</span>)}
            <Badge>{t("common.comingSoonShort")}</Badge>
          </span>
          <Link href="/explore" className="rounded-full px-3 py-2 hover:bg-surface-2">{t("common.nav.explore")}</Link>
          <Link href="/pass" className="rounded-full px-3 py-2 hover:bg-surface-2">{t("common.nav.pass")}</Link>
          <Link href="/ai" className="rounded-full px-3 py-2 hover:bg-surface-2">{t("common.nav.ai")}</Link>
          <Link href="/business" className="rounded-full px-3 py-2 hover:bg-surface-2">{t("common.nav.business")}</Link>
        </nav>
        <div className="ml-auto flex items-center gap-1">
          <Link href="/support" className="hidden h-9 w-9 items-center justify-center rounded-full hover:bg-surface-2 sm:inline-flex" aria-label={t("common.nav.support")}><LifeBuoy className="h-4.5 w-4.5" aria-hidden /></Link>
          <LanguageSwitcher current={locale} label={t("common.nav.language")} />
          <span className="hidden min-[380px]:contents"><ThemeToggle initial={theme} labels={{ theme: t("common.nav.theme"), light: t("common.nav.light"), dark: t("common.nav.dark"), system: t("common.nav.system") }} /></span>
          {user ? (
            <>
              <Link href="/account/notifications" className="relative inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-surface-2" aria-label={`${t("common.nav.notifications")}${unread ? ` (${unread})` : ""}`}>
                <Bell className="h-4.5 w-4.5" aria-hidden />
                {unread > 0 && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-danger" />}
              </Link>
              <details className="relative">
                <summary aria-label={t("common.nav.userMenu", { name: user.displayName })} className="flex cursor-pointer list-none items-center gap-2 rounded-full border border-border py-1 pl-1 pr-3 text-sm hover:bg-surface-2">
                  <span aria-hidden className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">{user.displayName.slice(0, 1).toUpperCase()}</span>
                  <span className="hidden max-w-28 truncate sm:inline">{user.displayName}</span>
                </summary>
                <div className="absolute right-0 top-11 w-60 rounded-2xl border border-border bg-surface p-2 text-sm shadow-xl">
                  <Link href="/account" className="block rounded-lg px-3 py-2 hover:bg-surface-2">{t("common.nav.account")}</Link>
                  <Link href="/access" className="block rounded-lg px-3 py-2 hover:bg-surface-2">{t("common.nav.myAccess")}</Link>
                  {isAdmin && <Link href="/admin" className="block rounded-lg px-3 py-2 hover:bg-surface-2">{t("common.nav.admin")}</Link>}
                  {isOps && <Link href="/ops" className="block rounded-lg px-3 py-2 hover:bg-surface-2">{t("common.nav.ops")}</Link>}
                  {isPro && <Link href="/pro" className="block rounded-lg px-3 py-2 hover:bg-surface-2">{t("common.nav.pro")}</Link>}
                  {isPartner && <Link href="/partner" className="block rounded-lg px-3 py-2 hover:bg-surface-2">{t("common.nav.partner")}</Link>}
                  <Link href="/corporate" className="block rounded-lg px-3 py-2 hover:bg-surface-2">{t("common.nav.corporate")}</Link>
                  <form action="/auth/logout" method="post" className="mt-1 border-t border-border pt-1">
                    <button type="submit" className="w-full rounded-lg px-3 py-2 text-left hover:bg-surface-2">{t("common.nav.logout")}</button>
                  </form>
                </div>
              </details>
            </>
          ) : (
            <>
              <Link href="/auth/login" className={buttonVariants({ variant: "ghost", size: "sm", className: "hidden sm:inline-flex" })}>{t("common.nav.login")}</Link>
              <Link href="/auth/register" className={buttonVariants({ size: "sm", className: "px-3 sm:px-4" })}>{t("common.nav.register")}</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
