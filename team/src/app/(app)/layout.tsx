import { getCurrentUser, requireUser } from "@/server/auth";
import { badges } from "@/server/messages";
import { getI18n } from "@/i18n/server";
import { BottomNav, MenuButton, Sidebar } from "@/components/nav";
import { logoutAction } from "../actions";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await requireUser({ allowUnenrolled: true }); // pages enforce the rest (MFA enrolment, permissions)
  const u = (await getCurrentUser())!;
  const { t } = await getI18n();
  const b = await badges(u);
  return <>
    <a href="#main" className="skip">{t("ui.skip")}</a>
    <Sidebar perms={[...u.perms]} badges={b} />
    <div className="lg:pl-64">
      <div className="noprint flex items-center justify-between bg-night px-4 py-1.5 text-white lg:bg-transparent lg:px-8 lg:pt-4 lg:text-ink">
        <span className="font-semibold tracking-wide lg:invisible">RIPOSE TEAM</span>
        <div className="flex items-center gap-3 text-sm"><span className="hidden sm:inline">{u.firstName} {u.lastName}</span><form action={logoutAction}><button className="min-h-11 rounded-lg px-2 underline-offset-2 hover:underline">{t("auth.logout")}</button></form><MenuButton /></div>
      </div>
      {u.isDemo && <p className="noprint bg-warn-soft px-4 py-1.5 text-center text-xs text-warn lg:mx-8 lg:rounded-lg">{t("sim.demo")}</p>}
      <main id="main" tabIndex={-1} className="mx-auto max-w-7xl px-4 pt-5 pb-28 focus:outline-none lg:px-8 lg:pb-12">{children}</main>
    </div>
    <BottomNav badges={b} />
  </>;
}
