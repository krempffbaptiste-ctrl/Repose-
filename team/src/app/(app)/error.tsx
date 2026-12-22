"use client";
import { useI18n } from "@/i18n/client";
import { btn } from "@/components/ui";
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { t } = useI18n();
  return <div role="alert" className="rounded-xl border border-line bg-white p-6"><h1 className="text-xl font-semibold">{t("err.title")}</h1><p className="mt-2 mb-4 text-sm text-muted">{t("err.text")} {error.digest && <code>{error.digest}</code>}</p><button className={btn()} onClick={reset}>{t("ui.retry")}</button></div>;
}
