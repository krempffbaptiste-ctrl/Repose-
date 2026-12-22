import Link from "next/link";
import { requirePerm } from "@/server/auth";
import { orgChart } from "@/server/org";
import { getI18n } from "@/i18n/server";
import type { Key } from "@/i18n";
import { Badge, Card, PageHeader } from "@/components/ui";

export default async function Org() {
  const u = await requirePerm("employees.read"); const { t } = await getI18n(); const units = await orgChart(u);
  type U = (typeof units)[number];
  const kids = new Map<string | null, U[]>(); for (const x of units) kids.set(x.parent_id, [...(kids.get(x.parent_id) ?? []), x]);
  const name = (x: U) => <span className="flex flex-1 flex-wrap items-center gap-x-3"><span className="font-medium">{x.name}</span><span className="text-xs text-muted">{t(`unit.${x.type}` as Key)}</span></span>;
  // links stay outside <summary>: an interactive element inside another one is unusable with a screen reader
  const info = (x: U) => (x.heads || x.total > 0) && <p className="flex flex-wrap items-center gap-x-3 pl-8 text-sm text-muted">{x.heads}{x.total > 0 && <Link href={`/hr/employees?unit=${x.id}`} aria-label={`${x.name} : ${t("org.people", { count: x.total })}`} className="tnum inline-flex min-h-8 items-center text-sky underline">{t("org.people", { count: x.total })}</Link>}</p>;
  const node = (x: U, depth: number): React.ReactNode => { const c = kids.get(x.id) ?? []; return <li key={x.id} className="py-1">{c.length ? <details open={depth < 3}><summary className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-2 hover:bg-sky-soft"><span aria-hidden className="text-sky">▸</span>{name(x)}</summary>{info(x)}<ul className="ml-3.5 border-l-2 border-line pl-3">{c.map((k) => node(k, depth + 1))}</ul></details> : <><div className="flex min-h-11 items-center gap-2 px-2"><span aria-hidden className="text-line">•</span>{name(x)}</div>{info(x)}</>}</li>; };
  return <><PageHeader title={t("nav.org")} sub={t("org.sub")}>{units.some((x) => x.is_demo) && <Badge tone="warn">{t("sim.demo_short")}</Badge>}</PageHeader><Card><ul className="[&_details[open]>summary>span:first-child]:rotate-90">{(kids.get(null) ?? []).map((x) => node(x, 0))}</ul></Card></>;
}
