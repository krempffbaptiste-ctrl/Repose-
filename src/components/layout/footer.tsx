import Link from "next/link";
import { Logo } from "@/components/logo";
import { getI18n } from "@/i18n/server";
import { PLANNED_PILLARS, UNIVERSES } from "@/lib/universes";

export async function Footer() {
  const { t } = await getI18n();
  const col = (title: string, links: [string, string][], planned: string[] = []) => (
    <div>
      <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-muted">{title}</p>
      <ul className="space-y-2 text-sm">{links.map(([href, label]) => <li key={href}><Link href={href} className="hover:underline">{label}</Link></li>)}</ul>
      {planned.length > 0 && <ul className="mt-4 space-y-2 text-sm text-muted">{planned.map((label) => <li key={label}>{label} — {t("common.comingSoon")}</li>)}</ul>}
    </div>
  );
  return (
    <footer className="mt-24 border-t border-border bg-surface-2/60 pb-28 pt-14 md:pb-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr_1fr]">
          <div>
            <Logo />
            <p className="mt-4 max-w-sm text-sm text-muted">{t("common.footer.tagline")}</p>
            <p className="mt-4 font-display text-lg">{t("common.brand.signature")}</p>
            <p className="mt-1 text-xs text-muted">{t("common.brand.founder")}</p>
          </div>
          {col(t("common.pillars.rest"), UNIVERSES.map((u) => [u.href, t(`common.universes.${u.key}`)] as [string, string]), PLANNED_PILLARS.map((p) => t(`common.pillars.${p}`)))}
          {col(t("common.footer.company"), [["/pass", t("common.nav.pass")], ["/ai", t("common.nav.ai")], ["/business", t("common.nav.business")], ["/investors", t("common.footer.investors")], ["/franchise", t("common.footer.franchise")], ["/partners", t("common.footer.partners")]])}
          {col(t("common.footer.help"), [["/faq", t("common.footer.faq")], ["/support", t("common.footer.support")], ["/status", t("common.footer.status")]])}
          {col(t("common.footer.legal"), [["/legal/mentions", t("common.footer.mentions")], ["/legal/privacy", t("common.footer.privacy")], ["/legal/cookies", t("common.footer.cookies")], ["/legal/terms", t("common.footer.terms")]])}
        </div>
        <p className="mt-10 rounded-xl bg-sand-soft px-4 py-3 text-xs text-foreground/80">{t("common.footer.demoNotice")}</p>
        <p className="mt-6 text-xs text-muted">© {new Date().getFullYear()} RIPOSE — {t("common.brand.slogan")} {t("common.footer.rights")}</p>
      </div>
    </footer>
  );
}
