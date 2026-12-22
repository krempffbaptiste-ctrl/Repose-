"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, Briefcase, Building2, Calculator, GraduationCap, MessagesSquare, Receipt, Upload, UserPlus, CalendarDays, CheckSquare, Clock, FileText, FolderOpen, Home, KeyRound, LayoutGrid, Menu, MessageSquare, Network, Plane, Settings, ShieldCheck, Sun, Timer, User, Users, type LucideIcon } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { PRIMARY, visible, type NavItem } from "@/lib/nav";
import { cx } from "./ui";

const ICONS: Record<string, LucideIcon> = { home: Home, calendar: CalendarDays, clock: Clock, message: MessageSquare, file: FolderOpen, user: User, sun: Sun, check: CheckSquare, grid: LayoutGrid, timer: Timer, plane: Plane, chart: BarChart3, tree: Network, users: Users, contract: FileText, key: KeyRound, building: Building2, settings: Settings, shield: ShieldCheck, chat: MessagesSquare, receipt: Receipt, school: GraduationCap, sales: Briefcase, upload: Upload, recruit: UserPlus, payroll: Calculator };
export const NavIcon = ({ name, className }: { name: string; className?: string }) => { const I = ICONS[name] ?? Home; return <I aria-hidden className={className} />; };
const isActive = (p: string, h: string) => (h === "/" ? p === "/" : p === h || p.startsWith(h + "/"));
const Count = ({ n }: { n: number }) => n > 0 ? <span className="ml-auto rounded-full bg-sky-light px-1.5 text-xs font-semibold text-night">{n > 99 ? "99+" : n}</span> : null;

export function Sidebar({ perms, badges }: { perms: string[]; badges: { notifications: number; tasks: number; chats: number } }) {
  const { t } = useI18n(); const path = usePathname();
  const item = (i: NavItem) => <li key={i.href}><Link href={i.href} aria-current={isActive(path, i.href) ? "page" : undefined} className={cx("flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm", isActive(path, i.href) ? "bg-white/15 font-semibold text-white" : "text-[#C9D6E8] hover:bg-white/10 hover:text-white")}>
    <NavIcon name={i.icon} className="size-[18px] shrink-0" />{t(i.key)}{i.href === "/messages" && <Count n={badges.notifications} />}{i.href === "/tasks" && <Count n={badges.tasks} />}{i.href === "/chat" && <Count n={badges.chats} />}</Link></li>;
  return <aside className="noprint fixed inset-y-0 left-0 hidden w-64 flex-col overflow-y-auto bg-night px-3 py-5 lg:flex">
    <Link href="/" className="mb-6 px-3 text-white"><span className="block text-lg font-semibold tracking-wide">RIPOSE TEAM</span><span className="text-xs text-sky-light">{t("brand.signature")}</span></Link>
    <nav aria-label={t("nav.main")}><ul className="space-y-0.5">{PRIMARY.map(item)}</ul>
      {visible(new Set(perms)).map((g) => <div key={g.key}><p className="mt-5 mb-1 px-3 text-xs text-[#9FB2CC]">{t(g.key)}</p><ul className="space-y-0.5">{g.items.map(item)}</ul></div>)}
    </nav>
    <Link href="/status" className="mt-auto px-3 pt-6 text-xs text-[#C9D6E8] underline-offset-2 hover:underline">{t("nav.status")}</Link>
  </aside>;
}
export function BottomNav({ badges }: { badges: { notifications: number } }) {
  const { t } = useI18n(); const path = usePathname();
  return <nav aria-label={t("nav.main")} className="noprint fixed inset-x-0 bottom-0 z-20 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"><ul className="grid grid-cols-6">{PRIMARY.map((i) => <li key={i.href}>
    <Link href={i.href} aria-current={isActive(path, i.href) ? "page" : undefined} className={cx("relative flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px]", isActive(path, i.href) ? "font-semibold text-sky" : "text-muted")}>
      <NavIcon name={i.icon} className="size-5" /><span className="max-w-full truncate px-0.5">{t(i.key)}</span>
      {i.href === "/messages" && badges.notifications > 0 && <span className="absolute top-1.5 left-1/2 ml-1.5 size-2.5 rounded-full bg-bad ring-2 ring-white"><span className="sr-only">{badges.notifications}</span></span>}
    </Link></li>)}</ul></nav>;
}
export function MenuButton() { const { t } = useI18n(); return <Link href="/more" aria-label={t("nav.more")} className="flex size-11 items-center justify-center rounded-lg text-white lg:hidden"><Menu aria-hidden className="size-6" /></Link>; }
