"use client";
import { Trash2 } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { AppShell } from "@/components/shell";
import { Badge, Button, ErrorNote, Spinner } from "@/components/ui";
import { api } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import type { Analysis } from "@/lib/types";

export default function HistoryPage() {
  const { t } = useI18n();
  const [rows, setRows] = useState<Analysis[] | null>(null);
  const [err, setErr] = useState(false);
  const load = useCallback(() => {
    api<{ analyses: Analysis[] }>("/api/analyses?limit=500")
      .then((r) => setRows(r.analyses))
      .catch(() => setErr(true));
  }, []);
  useEffect(load, [load]);

  async function remove(a: Analysis) {
    if (!window.confirm(t("common.confirm_delete"))) return;
    await api(`/api/analyses/${a.id}`, { method: "DELETE" });
    load();
  }

  return (
    <AppShell>
      <h1 className="mb-5 text-2xl font-semibold">{t("hist.title")}</h1>
      {err && <ErrorNote>{t("common.error")}</ErrorNote>}
      {!rows && !err && <Spinner label={t("common.loading")} />}
      {rows?.length === 0 && <p className="text-sm text-muted">{t("hist.empty")}</p>}
      {rows && rows.length > 0 && (
        <div className="overflow-x-auto rounded-xl border border-line">
          <table className="w-full text-sm">
            <thead className="bg-panel text-left text-xs text-muted">
              <tr>
                {["hist.date", "hist.image", "hist.mode", "hist.status", "hist.engines", "hist.duration", "hist.cost"].map((k) => (
                  <th key={k} className="px-3 py-2 font-medium">
                    {t(k)}
                  </th>
                ))}
                <th />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((a) => (
                <tr key={a.id} className="hover:bg-panel/60">
                  <td className="whitespace-nowrap px-3 py-2 text-xs text-muted">{new Date(a.created_at).toLocaleString()}</td>
                  <td className="max-w-48 truncate px-3 py-2">
                    <Link href={`/studio/${a.image_id}`} className="hover:text-cyan">
                      {a.filename}
                    </Link>
                  </td>
                  <td className="px-3 py-2">
                    <Badge tone="electric">{t(`mode.${a.mode}`)}</Badge>
                  </td>
                  <td className="px-3 py-2">
                    <Badge tone={a.status === "done" ? "ok" : a.status === "error" ? "danger" : "warn"}>{t(`status.${a.status}`)}</Badge>
                  </td>
                  <td className="px-3 py-2 text-xs text-muted">{a.engines.join(", ")}</td>
                  <td className="px-3 py-2 tabular-nums">{a.duration_ms ? `${(a.duration_ms / 1000).toFixed(1)} s` : "—"}</td>
                  <td className="px-3 py-2 tabular-nums">{a.cost_usd ? `$${a.cost_usd.toFixed(4)}` : "$0"}</td>
                  <td className="px-3 py-2">
                    <Button variant="subtle" className="px-2 py-1 text-danger" onClick={() => remove(a)} aria-label={t("common.delete")}>
                      <Trash2 size={14} />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AppShell>
  );
}
