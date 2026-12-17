"use client";
import { Cloud, Cpu } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/shell";
import { Badge, Card, ErrorNote, Spinner } from "@/components/ui";
import { Uploader } from "@/components/uploader";
import { api, formatBytes } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import type { Analysis, EngineInfo } from "@/lib/types";

interface Dash {
  images: number;
  analyses: number;
  annotations: number;
  storage_bytes: number;
  cloud_cost_usd: number;
  avg_analysis_ms: number | null;
  monthly_usage: number;
  plan: { name: string; monthly_analyses: number | null };
}

export default function DashboardPage() {
  const { t } = useI18n();
  const router = useRouter();
  const [d, setD] = useState<Dash | null>(null);
  const [engines, setEngines] = useState<EngineInfo[]>([]);
  const [recent, setRecent] = useState<Analysis[]>([]);
  const [err, setErr] = useState(false);

  useEffect(() => {
    Promise.all([api<Dash>("/api/dashboard"), api<{ engines: EngineInfo[] }>("/api/engines"), api<{ analyses: Analysis[] }>("/api/analyses?limit=8")])
      .then(([a, b, c]) => {
        setD(a);
        setEngines(b.engines);
        setRecent(c.analyses);
      })
      .catch(() => setErr(true));
  }, []);

  const tiles = d
    ? [
        [t("dash.images"), d.images],
        [t("dash.analyses"), d.analyses],
        [t("dash.annotations"), d.annotations],
        [t("dash.storage"), formatBytes(d.storage_bytes)],
        [t("dash.usage"), `${d.monthly_usage}${d.plan.monthly_analyses ? ` / ${d.plan.monthly_analyses}` : ""}`],
        [t("dash.avg_time"), d.avg_analysis_ms ? `${(d.avg_analysis_ms / 1000).toFixed(1)} s` : "—"],
        [t("dash.cloud_cost"), `$${d.cloud_cost_usd.toFixed(3)}`],
      ]
    : [];

  return (
    <AppShell>
      <h1 className="mb-5 text-2xl font-semibold">{t("dash.title")}</h1>
      {err && <ErrorNote>{t("common.error")}</ErrorNote>}
      {!d && !err && <Spinner label={t("common.loading")} />}
      {d && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
            {tiles.map(([label, value]) => (
              <div key={String(label)} className="rounded-xl border border-line bg-panel/70 p-3">
                <p className="text-[11px] uppercase tracking-wide text-muted">{label}</p>
                <p className="mt-1 text-xl font-semibold tabular-nums">{value}</p>
              </div>
            ))}
          </div>
          <div className="grid gap-5 lg:grid-cols-3">
            <Card title={t("dash.upload")} className="lg:col-span-1">
              <Uploader onUploaded={(imgs) => router.push(`/studio/${imgs[0].id}`)} showProject={false} />
            </Card>
            <Card title={t("dash.recent")} className="lg:col-span-2">
              {recent.length === 0 && <p className="text-sm text-muted">{t("dash.empty")}</p>}
              <ul className="divide-y divide-line">
                {recent.map((a) => (
                  <li key={a.id}>
                    <Link href={`/studio/${a.image_id}`} className="flex items-center gap-3 py-2 text-sm hover:text-cyan">
                      <span className="flex-1 truncate">{a.filename}</span>
                      <Badge tone="electric">{t(`mode.${a.mode}`)}</Badge>
                      <Badge tone={a.status === "done" ? "ok" : a.status === "error" ? "danger" : "warn"}>{t(`status.${a.status}`)}</Badge>
                      <span className="w-24 text-right text-xs text-muted">{new Date(a.created_at).toLocaleString()}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
          <Card title={t("dash.engines")}>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {engines.map((e) => (
                <div key={e.id} className="flex items-start gap-2 rounded-lg border border-line p-2.5">
                  {e.kind === "cloud" ? <Cloud size={16} className="mt-0.5 text-cyan" /> : <Cpu size={16} className="mt-0.5 text-electric" />}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">{e.name}</p>
                    <p className="truncate text-[11px] text-muted" title={e.version}>
                      {e.version}
                    </p>
                    {!e.available && <p className="text-[11px] text-warn">{e.reason}</p>}
                  </div>
                  <Badge tone={e.available ? "ok" : "warn"}>{e.available ? t("common.available") : t("common.unavailable")}</Badge>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
    </AppShell>
  );
}
