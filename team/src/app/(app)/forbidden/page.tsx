import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { btn, Card } from "@/components/ui";
export default async function Forbidden() { const { t } = await getI18n(); return <Card><h1 className="text-xl font-semibold">{t("err.forbidden_title")}</h1><p className="mt-2 mb-4 text-sm text-muted">{t("err.forbidden_text")}</p><Link href="/" className={btn()}>{t("nav.home")}</Link></Card>; }
