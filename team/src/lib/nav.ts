import type { Key } from "@/i18n";
export type NavItem = { href: string; key: Key; icon: string; perms?: string[] };
export const PRIMARY: NavItem[] = [
  { href: "/", key: "nav.home", icon: "home" }, { href: "/planning", key: "nav.planning", icon: "calendar" }, { href: "/clock", key: "nav.clock", icon: "clock" },
  { href: "/messages", key: "nav.messages", icon: "message" }, { href: "/documents", key: "nav.documents", icon: "file" }, { href: "/profile", key: "nav.profile", icon: "user" },
];
export const GROUPS: { key: Key; items: NavItem[] }[] = [
  { key: "nav.group.me", items: [{ href: "/leave", key: "nav.leave", icon: "sun" }, { href: "/tasks", key: "nav.tasks", icon: "check" }, { href: "/chat", key: "nav.chat", icon: "chat" }, { href: "/expenses", key: "nav.expenses", icon: "receipt" }, { href: "/academy", key: "nav.academy", icon: "school" }] },
  { key: "nav.group.team", items: [
    { href: "/manage/planning", key: "nav.manage_planning", icon: "grid", perms: ["planning.read"] },
    { href: "/manage/time", key: "nav.manage_time", icon: "timer", perms: ["time.read"] },
    { href: "/manage/leave", key: "nav.manage_leave", icon: "plane", perms: ["leave.read", "leave.approve", "leave.hr"] },
    { href: "/manage/expenses", key: "nav.manage_expenses", icon: "receipt", perms: ["expenses.approve", "expenses.pay"] },
    { href: "/manage/academy", key: "nav.manage_academy", icon: "school", perms: ["training.read"] },
    { href: "/sales", key: "nav.sales", icon: "sales", perms: ["sales.read"] },
    { href: "/manage/dashboard", key: "nav.dashboard", icon: "chart", perms: ["analytics.read"] },
    { href: "/org", key: "nav.org", icon: "tree", perms: ["employees.read"] },
  ] },
  { key: "nav.group.hr", items: [
    { href: "/hr/employees", key: "nav.employees", icon: "users", perms: ["employees.read"] },
    { href: "/hr/contracts", key: "nav.contracts", icon: "contract", perms: ["contracts.read"] },
    { href: "/hr/import", key: "nav.import", icon: "upload", perms: ["employees.manage"] },
    { href: "/hr/recruiting", key: "nav.recruiting", icon: "recruit", perms: ["recruiting.manage"] },
    { href: "/hr/payroll", key: "nav.payroll", icon: "payroll", perms: ["time.export"] },
  ] },
  { key: "nav.group.admin", items: [
    { href: "/admin/accounts", key: "nav.accounts", icon: "key", perms: ["users.manage"] },
    { href: "/admin/org", key: "nav.structure", icon: "building", perms: ["org.manage"] },
    { href: "/admin/settings", key: "nav.settings", icon: "settings", perms: ["settings.manage"] },
    { href: "/admin/audit", key: "nav.audit", icon: "shield", perms: ["audit.read"] },
  ] },
];
export const visible = (perms: Set<string>) => GROUPS.map((g) => ({ ...g, items: g.items.filter((i) => !i.perms || i.perms.some((p) => perms.has(p))) })).filter((g) => g.items.length);
