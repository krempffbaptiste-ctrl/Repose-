"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { api, ApiError } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { LangSwitch } from "./shell";
import { Button, ErrorNote, Field, inputCls, Logo } from "./ui";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const { t } = useI18n();
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const next = params.get("next");
  const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api(`/api/auth/${mode}`, {
        method: "POST",
        json: mode === "login" ? { email, password } : { email, password, display_name: name },
      });
      router.replace(safeNext);
    } catch (err) {
      const code = err instanceof ApiError ? err.code : "error";
      setError(
        code === "invalid_credentials"
          ? t("auth.invalid_credentials")
          : code === "email_taken"
            ? t("auth.email_taken")
            : code === "rate_limited"
              ? t("auth.rate_limited")
              : code === "validation_error"
                ? t("auth.password_hint")
                : t("common.error"),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid-bg grid min-h-dvh place-items-center px-4">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-2xl border border-line bg-panel/90 p-6 glow">
        <div className="flex items-center justify-between">
          <Link href="/">
            <Logo />
          </Link>
          <LangSwitch />
        </div>
        <h1 className="text-xl font-semibold">{mode === "login" ? t("auth.login_title") : t("auth.register_title")}</h1>
        {error && <ErrorNote>{error}</ErrorNote>}
        <Field label={t("auth.email")}>
          <input className={inputCls} type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label={t("auth.password")} hint={mode === "register" ? t("auth.password_hint") : undefined}>
          <input
            className={inputCls}
            type="password"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            minLength={mode === "register" ? 10 : undefined}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>
        {mode === "register" && (
          <Field label={t("auth.name")}>
            <input className={inputCls} maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
        )}
        <Button type="submit" className="w-full" disabled={busy}>
          {mode === "login" ? t("auth.submit_login") : t("auth.submit_register")}
        </Button>
        <p className="text-center text-sm text-muted">
          {mode === "login" ? t("auth.no_account") : t("auth.has_account")}{" "}
          <Link className="text-cyan underline" href={mode === "login" ? "/register" : "/login"}>
            {mode === "login" ? t("nav.register") : t("nav.login")}
          </Link>
        </p>
      </form>
    </div>
  );
}
