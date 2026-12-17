"use client";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/shell";
import { Badge, Button, Card, cx, ErrorNote, inputCls, Spinner } from "@/components/ui";
import { api } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import type { ColorSwatch, ImageInfo, PhotographyResults } from "@/lib/types";

type Metrics = Pick<PhotographyResults, "exposure" | "contrast" | "saturation" | "white_balance" | "sharpness" | "noise" | "composition" | "colors">;
interface CompareOut {
  a: { id: string; filename: string; metrics: Metrics };
  b: { id: string; filename: string; metrics: Metrics };
  difference: {
    global_ssim: number;
    changed_fraction: number;
    regions: { box_norm: number[]; area_fraction: number; mean_dissimilarity: number }[];
    registration: { method: string; inliers: number; matches: number };
    same_scene_likely: boolean;
    map_url: string;
    note: string | null;
  };
}

function Swatches({ colors }: { colors: ColorSwatch[] }) {
  return (
    <div className="flex h-4 overflow-hidden rounded">
      {colors.map((c) => (
        <span key={c.hex} style={{ background: c.hex, width: `${c.share * 100}%` }} title={`${c.name} ${c.hex} ${(c.share * 100).toFixed(0)}%`} />
      ))}
    </div>
  );
}

export default function ComparePage() {
  const { t } = useI18n();
  const [images, setImages] = useState<ImageInfo[] | null>(null);
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [res, setRes] = useState<CompareOut | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [overlay, setOverlay] = useState(true);

  useEffect(() => {
    api<{ images: ImageInfo[] }>("/api/images").then((r) => {
      setImages(r.images);
      if (r.images.length >= 2) {
        setA(r.images[1].id);
        setB(r.images[0].id);
      }
    });
  }, []);

  async function run() {
    setBusy(true);
    setErr(null);
    try {
      setRes(await api<CompareOut>("/api/compare", { method: "POST", json: { a, b } }));
    } catch {
      setErr(t("common.error"));
    } finally {
      setBusy(false);
    }
  }

  const imgA = images?.find((i) => i.id === res?.a.id);
  const imgB = images?.find((i) => i.id === res?.b.id);
  const rows: [string, (m: Metrics) => string][] = [
    [t("metric.exposure"), (m) => `${t(`verdict.${m.exposure.verdict}`)} · med ${m.exposure.median}`],
    [t("metric.sharpness"), (m) => `${t(`verdict.${m.sharpness.verdict}`)} · ${m.sharpness.tenengrad_p90}`],
    [t("metric.noise"), (m) => `σ ${m.noise.sigma_8bit}`],
    [t("metric.contrast"), (m) => `RMS ${m.contrast.rms}`],
    [t("metric.saturation"), (m) => `${m.saturation.colorfulness}`],
    [t("metric.white_balance"), (m) => m.white_balance.cast.map((c) => t(`verdict.${c}`)).join(", ")],
    [t("metric.composition"), (m) => `${t(`verdict.${m.composition.placement}`)} · ${m.composition.rule_of_thirds_score}`],
  ];

  return (
    <AppShell>
      <h1 className="mb-5 text-2xl font-semibold">{t("cmp.title")}</h1>
      {!images && <Spinner label={t("common.loading")} />}
      {images && images.length < 2 && <p className="text-sm text-muted">{t("cmp.need_two")}</p>}
      {images && images.length >= 2 && (
        <div className="mb-5 flex flex-wrap items-end gap-3">
          {[
            [t("cmp.pick_a"), a, setA],
            [t("cmp.pick_b"), b, setB],
          ].map(([label, val, set]) => (
            <label key={label as string} className="flex flex-col gap-1">
              <span className="text-xs text-muted">{label as string}</span>
              <select className={cx(inputCls, "w-64!")} value={val as string} onChange={(e) => (set as (v: string) => void)(e.target.value)}>
                {images.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.filename}
                  </option>
                ))}
              </select>
            </label>
          ))}
          <Button onClick={run} disabled={busy || !a || !b || a === b}>
            {busy ? <Spinner /> : t("cmp.run")}
          </Button>
        </div>
      )}
      {err && <ErrorNote>{err}</ErrorNote>}
      {res && imgA && imgB && (
        <div className="space-y-5">
          <div className="grid gap-4 md:grid-cols-2">
            <Card title={`A — ${res.a.filename}`} action={
              <label className="flex items-center gap-2 text-xs text-muted">
                <input type="checkbox" checked={overlay} onChange={(e) => setOverlay(e.target.checked)} /> {t("cmp.diff_overlay")}
              </label>
            }>
              <div className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={imgA.urls.display} alt="" className="w-full rounded-lg" />
                {overlay && res.difference.same_scene_likely && (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={res.difference.map_url} alt="" className="absolute inset-0 h-full w-full rounded-lg" />
                    {res.difference.regions.map((r, i) => (
                      <span
                        key={i}
                        className="absolute border-2 border-[#f97316]"
                        style={{ left: `${r.box_norm[0] * 100}%`, top: `${r.box_norm[1] * 100}%`, width: `${(r.box_norm[2] - r.box_norm[0]) * 100}%`, height: `${(r.box_norm[3] - r.box_norm[1]) * 100}%` }}
                      />
                    ))}
                  </>
                )}
              </div>
            </Card>
            <Card title={`B — ${res.b.filename}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={imgB.urls.display} alt="" className="w-full rounded-lg" />
            </Card>
          </div>
          <Card>
            <div className="mb-3 flex flex-wrap gap-2">
              <Badge tone="cyan">
                {t("cmp.ssim")} {res.difference.global_ssim}
              </Badge>
              <Badge tone="electric">
                {t("cmp.changed")} {(res.difference.changed_fraction * 100).toFixed(2)}%
              </Badge>
              <Badge>
                {t("cmp.regions")} {res.difference.regions.length}
              </Badge>
              <Badge>
                {t("cmp.registration")} {res.difference.registration.method} ({res.difference.registration.inliers})
              </Badge>
            </div>
            {res.difference.note && <p className="mb-3 text-sm text-warn">{res.difference.note}</p>}
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-muted">
                <tr>
                  <th className="py-1">{t("cmp.metric")}</th>
                  <th>A</th>
                  <th>B</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map(([label, f]) => (
                  <tr key={label}>
                    <td className="py-1.5 text-muted">{label}</td>
                    <td className="tabular-nums">{f(res.a.metrics)}</td>
                    <td className="tabular-nums">{f(res.b.metrics)}</td>
                  </tr>
                ))}
                <tr>
                  <td className="py-1.5 text-muted">{t("studio.palette")}</td>
                  <td className="pr-4">
                    <Swatches colors={res.a.metrics.colors} />
                  </td>
                  <td>
                    <Swatches colors={res.b.metrics.colors} />
                  </td>
                </tr>
              </tbody>
            </table>
          </Card>
        </div>
      )}
    </AppShell>
  );
}
