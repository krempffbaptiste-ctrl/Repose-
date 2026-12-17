"use client";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import type { User, UserSettings } from "@/lib/types";
import { Spinner } from "./ui";

interface AuthCtx {
  user: User;
  settings: UserSettings | null;
  refreshSettings: () => Promise<void>;
  logout: () => Promise<void>;
}

const Ctx = createContext<AuthCtx | null>(null);

export function useAuth(): AuthCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error("useAuth outside AuthGate");
  return c;
}

/** Client-side gate for app pages. Authorization itself is enforced by the backend. */
export function AuthGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { t, setLang } = useI18n();
  const [user, setUser] = useState<User | null>(null);
  const [settings, setSettings] = useState<UserSettings | null>(null);

  const refreshSettings = useCallback(async () => {
    const s = await api<UserSettings>("/api/settings");
    setSettings(s);
    setLang(s.language);
  }, [setLang]);

  useEffect(() => {
    let alive = true;
    api<User>("/api/auth/me")
      .then(async (u) => {
        if (!alive) return;
        setUser(u);
        await refreshSettings();
      })
      .catch((e: unknown) => {
        if (e instanceof ApiError && e.status === 401) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
      });
    return () => {
      alive = false;
    };
  }, [router, pathname, refreshSettings]);

  const logout = useCallback(async () => {
    await api("/api/auth/logout", { method: "POST" });
    router.replace("/login");
  }, [router]);

  if (!user)
    return (
      <div className="grid min-h-dvh place-items-center">
        <Spinner label={t("common.loading")} />
      </div>
    );
  return <Ctx.Provider value={{ user, settings, refreshSettings, logout }}>{children}</Ctx.Provider>;
}
