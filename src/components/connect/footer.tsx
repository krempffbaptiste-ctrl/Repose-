import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { SOLUTIONS } from "@/lib/connect-nav";
import { listProducts } from "@/server/connect/catalog";
import { ConnectLogo } from "./logo";

export async function ConnectFooter() {
  const { t } = await getI18n();
  const products = await listProducts();
  const col = (title: string, links: (readonly [string, string])[]) => (
    <div>
      <p className="mb-3 text-sm font-semibold">{title}</p>
      <ul className="space-y-2 text-sm text-ivory/75">{links.map(([href, label]) => <li key={href}><Link href={href} className="hover:text-ivory hover:underline">{label}</Link></li>)}</ul>
    </div>
  );
  return (
    <footer className="connect mt-24 bg-night pb-12 pt-16 text-ivory">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div>
            <ConnectLogo className="[&_.fill-background]:fill-night [&_.text-accent]:text-sky" />
            <p className="mt-5 max-w-xs text-sm text-ivory/75">{t("connect.brand.tagline")}</p>
            <p className="mt-6 font-display text-lg text-sky">{t("connect.brand.signature")}</p>
          </div>
          {col(t("connect.nav.products"), [...products.map((p) => [`/connect/catalogue/${p.slug}`, p.name] as const), ["/connect/comparer", t("connect.nav.compare")], ["/connect/configurateur", t("connect.nav.configure")]])}
          {col(t("connect.nav.solutions"), [...SOLUTIONS.map(([slug, key]) => [`/connect/solutions/${slug}`, t(`connect.solutions.${key}.nav`)] as const), ["/connect/plateforme", t("connect.nav.platform")]])}
          {col(t("connect.nav.info"), [["/connect/concept", t("connect.nav.concept")], ["/connect/livraison", t("connect.nav.delivery")], ["/connect/faq", t("connect.nav.faq")], ["/connect/contact", t("connect.nav.contact")], ["/connect/cgv", t("connect.nav.terms")], ["/connect/confidentialite", t("connect.nav.privacy")], ["/legal/mentions", t("connect.nav.mentions")]])}
        </div>
        <div className="mt-14 flex flex-wrap justify-between gap-3 border-t border-ivory/15 pt-6 text-xs text-ivory/65">
          <p>© {new Date().getFullYear()} RIPOSE — {t("connect.brand.parent")}. {t("connect.render")}</p>
          <Link href="/" className="underline underline-offset-4">{t("connect.nav.back")}</Link>
        </div>
      </div>
    </footer>
  );
}
