"use client";
import { Clock3, GitCompare, Images, LayoutDashboard, LogOut, Settings } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { api } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "./auth";
import { cx, Logo } from "./ui";

const NAV = [
  { href: "/dashboard", key: "nav.dashboard", icon: LayoutDashboard },
  { href: "/library", key: "nav.library", icon: Images },
  { href: "/history", key: "nav.history", icon: Clock3 },
  { href: "/compare", key: "nav.compare", icon: GitCompare },
  { href: "/settings", key: "nav.settings", icon: Settings },
];

export function LangSwitch({ persist = false }: { persist?: boolean }) {
  const { lang, setLang } = useI18n();
  const choose = (l: "fr" | "en") => {
    setLang(l);
    // In the app, the language also drives server-generated texts (analyses, reports).
    if (persist) void api("/api/settings", { method: "PUT", json: { language: l } }).catch(() => undefined);
  };
  return (
    <div className="flex rounded-lg border border-line text-xs" role="group" aria-label="Language">
      {(["fr", "en"] as const).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => choose(l)}
          aria-pressed={lang === l}
          className={cx("px-2 py-1 uppercase", lang === l ? "bg-electric/20 text-text" : "text-muted hover:text-text")}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

export function AppShell({ children, fullBleed = false }: { children: React.ReactNode; fullBleed?: boolean }) {
  const { t } = useI18n();
  const { user, logout } = useAuth();
  const pathname = usePathname();
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-void/90 px-3 backdrop-blur sm:px-5">
        <Link href="/dashboard" aria-label="IRIS VISION AI">
          <Logo />
        </Link>
        <nav className="ml-2 flex flex-1 items-center gap-1 overflow-x-auto" aria-label="Main">
          {NAV.map(({ href, key, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={cx(
                "flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-sm",
                pathname.startsWith(href) ? "bg-electric/15 text-text" : "text-muted hover:text-text",
              )}
            >
              <Icon size={16} aria-hidden="true" />
              <span className="hidden md:inline">{t(key)}</span>
            </Link>
          ))}
        </nav>
        <LangSwitch persist />
        <span className="hidden max-w-40 truncate text-xs text-muted lg:inline" title={user.email}>
          {user.display_name || user.email}
        </span>
        <button type="button" onClick={logout} className="rounded-lg p-2 text-muted hover:text-text" title={t("nav.logout")} aria-label={t("nav.logout")}>
          <LogOut size={16} />
        </button>
      </header>
      <main className={cx("flex-1", !fullBleed && "mx-auto w-full max-w-7xl px-3 py-6 sm:px-6")}>{children}</main>
    </div>
  );
}
