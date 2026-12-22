import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { btn } from "@/components/ui";
export default async function NotFound() { const { t } = await getI18n(); return <main className="mx-auto max-w-md p-8"><h1 className="text-2xl font-semibold">{t("err.not_found_title")}</h1><p className="mt-2 mb-5 text-sm text-muted">{t("err.not_found_text")}</p><Link href="/" className={btn()}>{t("nav.home")}</Link></main>; }
