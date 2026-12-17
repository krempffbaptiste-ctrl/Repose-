"use client";
import { Eye, EyeOff, Send, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Badge, Button, cx, ErrorNote, inputCls, Spinner } from "@/components/ui";
import { api, ApiError } from "@/lib/api";
import { categoriesOf, colorOf } from "@/lib/geometry";
import { useI18n } from "@/lib/i18n";
import type { Analysis, Annotation, ChatMessage, ImageInfo } from "@/lib/types";
import { Histogram } from "./histogram";

function Section({ title, children, right }: { title: string; children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <section className="border-b border-line px-4 py-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">{title}</h3>
        {right}
      </div>
      {children}
    </section>
  );
}

function Metric({ label, value, tone }: { label: string; value: React.ReactNode; tone?: "ok" | "warn" | "danger" }) {
  return (
    <div className="rounded-lg bg-panel-2 px-2.5 py-2">
      <div className="text-[11px] text-muted">{label}</div>
      <div className={cx("text-sm font-medium tabular-nums", tone === "warn" && "text-warn", tone === "danger" && "text-danger", tone === "ok" && "text-ok")}>{value}</div>
    </div>
  );
}

const toneOf = (v: string): "ok" | "warn" | "danger" | undefined =>
  ["underexposed", "overexposed", "blurry"].includes(v) ? "danger" : ["dark", "bright", "soft"].includes(v) ? "warn" : "ok";
const noiseTone = (v: string) => (v === "high" ? "danger" : v === "moderate" ? "warn" : "ok");

export function ProgressList({ analysis }: { analysis: Analysis }) {
  const { t } = useI18n();
  return (
    <ul className="space-y-1 text-sm">
      {analysis.progress.map((p) => (
        <li key={p.engine} className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            {p.status === "running" ? <Spinner /> : <span className={cx("h-2 w-2 rounded-full", p.status === "done" ? "bg-ok" : p.status === "error" ? "bg-danger" : p.status === "skipped" ? "bg-muted" : "bg-line")} />}
            {p.engine}
          </span>
          <span className="text-xs text-muted tabular-nums">
            {t(`status.${p.status}`)}
            {p.ms !== undefined && ` · ${p.ms} ms`}
            {p.count !== undefined && ` · ${p.count}`}
          </span>
        </li>
      ))}
      {analysis.progress
        .filter((p) => p.error)
        .map((p) => (
          <li key={`${p.engine}-err`} className="text-xs text-danger">
            {p.engine}: {p.error}
          </li>
        ))}
    </ul>
  );
}

export function ResultsPanel({ analysis, onSelect, reportUrl }: { analysis: Analysis | null; onSelect: (id: string) => void; reportUrl: string }) {
  const { t } = useI18n();
  if (!analysis) return <p className="p-4 text-sm text-muted">{t("studio.no_analysis")}</p>;
  const r = analysis.results ?? {};
  const ph = r.photography;
  const tv = (x: string) => {
    const s = t(`verdict.${x}`);
    return s.startsWith("verdict.") ? x : s;
  };
  return (
    <div>
      <Section
        title={`${t(`mode.${analysis.mode}`)} · ${t(`status.${analysis.status}`)}`}
        right={
          analysis.status === "done" && (
            <a href={reportUrl} target="_blank" rel="noopener" className="text-xs text-cyan hover:underline">
              {t("studio.report_open")}
            </a>
          )
        }
      >
        <ProgressList analysis={analysis} />
        {analysis.duration_ms > 0 && (
          <p className="mt-2 text-xs text-muted tabular-nums">
            {analysis.duration_ms} ms{analysis.cost_usd > 0 && ` · ${analysis.cost_usd.toFixed(4)} USD`}
          </p>
        )}
        {analysis.skipped.length > 0 && (
          <div className="mt-2 rounded-lg border border-line p-2 text-xs">
            <div className="mb-1 text-muted">{t("studio.skipped")}</div>
            {analysis.skipped.map((s) => (
              <div key={s.engine}>
                <span className="font-medium">{s.engine}</span> — <span className="text-muted">{s.reason}</span>
              </div>
            ))}
          </div>
        )}
      </Section>

      {r.metadata && Object.keys(r.metadata.summary).length > 0 && (
        <Section title={t("studio.metadata")}>
          <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
            {Object.entries(r.metadata.summary)
              .filter(([, v]) => v !== null && v !== "")
              .map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="text-muted">{k}</dt>
                  <dd className="truncate">{String(v)}</dd>
                </div>
              ))}
          </dl>
          {r.metadata.notes.map((n) => (
            <p key={n} className="mt-1 text-xs text-warn">
              {n}
            </p>
          ))}
        </Section>
      )}

      {ph && (
        <>
          <Section title={t("mode.photography")}>
            <div className="grid grid-cols-2 gap-2">
              <Metric label={t("metric.exposure")} value={`${tv(ph.exposure.verdict)} · ${ph.exposure.ev_offset_estimate > 0 ? "+" : ""}${ph.exposure.ev_offset_estimate} EV`} tone={toneOf(ph.exposure.verdict)} />
              <Metric label={t("metric.sharpness")} value={tv(ph.sharpness.verdict)} tone={toneOf(ph.sharpness.verdict)} />
              <Metric label={t("metric.noise")} value={`σ ${ph.noise.sigma_8bit} · ${tv(ph.noise.verdict)}`} tone={noiseTone(ph.noise.verdict)} />
              <Metric label={t("metric.contrast")} value={`RMS ${ph.contrast.rms} · ${tv(ph.contrast.verdict)}`} />
              <Metric label={t("metric.saturation")} value={`${ph.saturation.colorfulness} · ${tv(ph.saturation.verdict)}`} />
              <Metric label={t("metric.white_balance")} value={ph.white_balance.cast.map(tv).join(", ")} />
              <Metric label={t("metric.composition")} value={`${tv(ph.composition.placement)} · ${ph.composition.rule_of_thirds_score}`} />
              <Metric label={t("metric.symmetry")} value={`${ph.symmetry.left_right} · ${tv(ph.symmetry.verdict)}`} />
              <Metric label={t("metric.horizon")} value={ph.lines.horizon_tilt_deg === null ? "—" : `${ph.lines.horizon_tilt_deg}°`} />
              <Metric label={t("metric.dof")} value={tv(ph.sharpness.apparent_depth_of_field)} />
            </div>
            <p className="mt-2 text-[11px] text-muted">
              {t("studio.clipping")}: {ph.exposure.clipped_highlights_pct}% / {ph.exposure.crushed_shadows_pct}%
            </p>
          </Section>
          <Section title={t("studio.histogram")}>
            <Histogram data={ph.histograms} />
          </Section>
          <Section title={t("studio.palette")}>
            <div className="flex h-6 overflow-hidden rounded">
              {ph.colors.map((c) => (
                <span key={c.hex} style={{ background: c.hex, width: `${c.share * 100}%` }} title={`${c.name} ${c.hex}`} />
              ))}
            </div>
            <ul className="mt-2 grid grid-cols-2 gap-1 text-xs">
              {ph.colors.map((c) => (
                <li key={c.hex} className="flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded-sm border border-line" style={{ background: c.hex }} />
                  {c.name} <span className="text-muted tabular-nums">{c.hex} · {(c.share * 100).toFixed(0)}%</span>
                </li>
              ))}
            </ul>
          </Section>
          {ph.recommendations.length > 0 && (
            <Section title={t("studio.recommendations")}>
              <ul className="space-y-2 text-sm">
                {ph.recommendations.map((rec) => (
                  <li key={rec.id} className="rounded-lg bg-panel-2 p-2">
                    <Badge tone={rec.severity === "high" ? "danger" : rec.severity === "medium" ? "warn" : "cyan"}>{rec.severity}</Badge>
                    <p className="mt-1">{rec.text}</p>
                    <p className="mt-0.5 text-xs text-muted">{rec.evidence}</p>
                  </li>
                ))}
              </ul>
            </Section>
          )}
        </>
      )}

      {r.detection && (
        <Section title={`${t("studio.objects")} (${r.detection.detections.length})`}>
          <p className="mb-2 text-xs text-muted">{r.detection.summary}</p>
          <ul className="space-y-1 text-sm">
            {r.detection.detections.map((d) => (
              <li key={d.annotation_id}>
                <button type="button" className="flex w-full justify-between rounded px-1.5 py-0.5 hover:bg-panel-2" onClick={() => onSelect(d.annotation_id)}>
                  <span>{d.label}</span>
                  <span className="text-xs text-muted tabular-nums">score {d.score.toFixed(2)}</span>
                </button>
              </li>
            ))}
          </ul>
          {r.detection.relations.length > 0 && (
            <>
              <div className="mt-2 text-xs text-muted">{t("studio.relations")}</div>
              <ul className="list-disc pl-5 text-xs">
                {r.detection.relations.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </>
          )}
        </Section>
      )}

      {r.pose && r.pose.count > 0 && (
        <Section title={`${t("studio.poses")} (${r.pose.count})`}>
          {r.pose.people.map((p) => (
            <div key={p.index} className="mb-2 text-xs">
              <div className="font-medium">#{p.index + 1}</div>
              <div className="grid grid-cols-2 gap-x-3">
                {Object.entries(p.joint_angles_deg).map(([k, v]) => (
                  <span key={k} className="tabular-nums">
                    {k.replace(/_/g, " ")}: {v}°
                  </span>
                ))}
                <span className="tabular-nums">trunk: {p.trunk_inclination_deg}°</span>
                <span className="tabular-nums">shoulders: {p.shoulder_line_tilt_deg}°</span>
              </div>
            </div>
          ))}
          <p className="text-[11px] text-muted">{t("studio.pose_disclaimer")}</p>
        </Section>
      )}

      {r.ocr && (
        <Section title={`${t("studio.text")} (${r.ocr.word_count})`}>
          <pre className="max-h-48 overflow-auto whitespace-pre-wrap rounded-lg bg-panel-2 p-2 text-xs">{r.ocr.full_text || t("common.none")}</pre>
          {r.ocr.uncertain_word_count > 0 && (
            <p className="mt-1 text-xs text-warn">
              {r.ocr.uncertain_word_count} {t("studio.uncertain")}
            </p>
          )}
        </Section>
      )}

      {r.change && !r.change.skipped && (
        <Section title={t("studio.differences")}>
          <div className="grid grid-cols-2 gap-2">
            <Metric label="SSIM" value={r.change.global_ssim.toFixed(3)} />
            <Metric label={t("cmp.changed")} value={`${(r.change.changed_fraction * 100).toFixed(2)}%`} />
            <Metric label={t("cmp.regions")} value={r.change.regions.length} />
            <Metric label={t("cmp.registration")} value={`${r.change.registration.method} (${r.change.registration.inliers})`} />
          </div>
        </Section>
      )}

      {r.science && (
        <Section title={t("studio.measures")}>
          <div className="grid grid-cols-2 gap-2">
            <Metric label={t("studio.count")} value={r.science.count} />
            <Metric label={t("studio.count_no_border")} value={r.science.count_excluding_border} />
            <Metric label={t("studio.area_median")} value={r.science.area_px_median} />
            <Metric label={t("studio.coverage")} value={`${(r.science.coverage_fraction * 100).toFixed(1)}%`} />
          </div>
        </Section>
      )}

      {r.vlm && (
        <Section title={t("studio.scene")} right={<Badge tone="electric">{r.vlm.model}</Badge>}>
          <p className="text-sm">{r.vlm.scene_description}</p>
          <ul className="mt-2 space-y-1 text-sm">
            {r.vlm.observations.map((o, i) => (
              <li key={i}>
                <span className="font-medium">{o.title}</span> <Badge>{o.certainty}</Badge>
                <p className="text-xs text-muted">{o.detail}</p>
              </li>
            ))}
          </ul>
          {r.vlm.not_determinable.length > 0 && (
            <div className="mt-2 text-xs">
              <div className="text-muted">{t("studio.not_determinable")}</div>
              <ul className="list-disc pl-5">
                {r.vlm.not_determinable.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
          )}
          {r.vlm.translation && (
            <div className="mt-2 text-xs">
              <div className="text-muted">
                {t("studio.translation")} → {r.vlm.translation.target}
              </div>
              {r.vlm.translation.lines.map((l, i) => (
                <p key={i}>
                  <span className="text-muted">{l.source}</span> → {l.text}
                </p>
              ))}
            </div>
          )}
        </Section>
      )}
    </div>
  );
}

export function AnnotationsPanel({
  annotations,
  hidden,
  setHidden,
  selectedId,
  onSelect,
  onPatch,
  onDelete,
  onClearLayer,
}: {
  annotations: Annotation[];
  hidden: Set<string>;
  setHidden: (s: Set<string>) => void;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onPatch: (id: string, patch: Partial<Annotation>) => void;
  onDelete: (id: string) => void;
  onClearLayer: (layer: string) => void;
}) {
  const { t } = useI18n();
  const cats = categoriesOf(annotations);
  const sel = annotations.find((a) => a.id === selectedId);
  const [draft, setDraft] = useState({ title: "", description: "", category: "" });
  useEffect(() => {
    if (sel) setDraft({ title: sel.title, description: sel.description, category: sel.category });
  }, [sel?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const listRef = useRef<HTMLUListElement>(null);
  useEffect(() => {
    listRef.current?.querySelector(`[data-id="${selectedId}"]`)?.scrollIntoView({ block: "nearest" });
  }, [selectedId]);
  const shown = annotations.filter((a) => !hidden.has(a.category));

  return (
    <div>
      <Section
        title={t("studio.categories")}
        right={
          <span className="flex gap-2 text-xs">
            <button type="button" className="text-cyan hover:underline" onClick={() => setHidden(new Set())}>
              {t("studio.show_all")}
            </button>
            <button type="button" className="text-cyan hover:underline" onClick={() => setHidden(new Set(cats.map((c) => c.category)))}>
              {t("studio.hide_all")}
            </button>
          </span>
        }
      >
        {cats.length === 0 && <p className="text-sm text-muted">{t("studio.no_annotations")}</p>}
        <div className="flex flex-wrap gap-1.5">
          {cats.map(({ category, count }) => {
            const off = hidden.has(category);
            const color = colorOf({ color: annotations.find((a) => a.category === category)?.color ?? null, category });
            return (
              <button
                key={category}
                type="button"
                aria-pressed={!off}
                onClick={() => {
                  const n = new Set(hidden);
                  if (off) n.delete(category);
                  else n.add(category);
                  setHidden(n);
                }}
                className={cx("flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs", off ? "border-line text-muted" : "border-electric/50 text-text")}
              >
                <span className="h-2 w-2 rounded-full" style={{ background: color, opacity: off ? 0.3 : 1 }} />
                {category} <span className="text-muted">{count}</span>
              </button>
            );
          })}
        </div>
      </Section>

      {sel && (
        <Section
          title={t("studio.selected")}
          right={
            <button type="button" onClick={() => onSelect(null)} aria-label={t("common.close")} className="text-muted hover:text-text">
              <X size={14} />
            </button>
          }
        >
          <div className="space-y-2 text-sm">
            <div className="flex flex-wrap gap-1.5">
              <Badge>{sel.type}</Badge>
              <Badge tone="cyan">{sel.layer}</Badge>
              <Badge>{sel.created_by}</Badge>
              {Boolean(sel.data.edited_by_user) && <Badge tone="warn">{t("studio.edited")}</Badge>}
            </div>
            <label className="block">
              <span className="text-xs text-muted">{t("studio.title")}</span>
              <input className={inputCls} value={draft.title} maxLength={200} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
            </label>
            <label className="block">
              <span className="text-xs text-muted">{t("studio.description")}</span>
              <textarea className={cx(inputCls, "min-h-16")} value={draft.description} maxLength={4000} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
            </label>
            <div className="flex gap-2">
              <label className="block flex-1">
                <span className="text-xs text-muted">{t("studio.category")}</span>
                <input className={inputCls} value={draft.category} maxLength={40} onChange={(e) => setDraft({ ...draft, category: e.target.value })} />
              </label>
              <label className="block">
                <span className="text-xs text-muted">{t("studio.color")}</span>
                <input type="color" className="block h-9 w-12 rounded border border-line bg-transparent" value={colorOf(sel)} onChange={(e) => onPatch(sel.id, { color: e.target.value })} />
              </label>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="ghost"
                disabled={!draft.category.trim() || (draft.title === sel.title && draft.description === sel.description && draft.category === sel.category)}
                onClick={() => onPatch(sel.id, { title: draft.title, description: draft.description, category: draft.category.trim() })}
              >
                {t("common.save")}
              </Button>
              <Button variant="danger" onClick={() => onDelete(sel.id)}>
                <Trash2 size={14} /> {t("studio.delete_annotation")}
              </Button>
            </div>
            <dl className="space-y-1 text-xs">
              <div>
                <dt className="inline text-muted">{t("studio.method")} : </dt>
                <dd className="inline">{sel.method}</dd>
              </div>
              <div>
                <dt className="inline text-muted">{t("studio.confidence")} : </dt>
                <dd className="inline">
                  {sel.confidence === null ? t(`conf.${sel.confidence_kind}`) : `${sel.confidence.toFixed(2)} (${t(`conf.${sel.confidence_kind}`)})`}
                </dd>
              </div>
              {sel.sources.length > 0 && (
                <div>
                  <dt className="text-muted">{t("studio.sources")}</dt>
                  <dd>
                    <ul className="list-disc pl-4">
                      {sel.sources.map((s) => (
                        <li key={s}>{s}</li>
                      ))}
                    </ul>
                  </dd>
                </div>
              )}
              {sel.limitations.length > 0 && (
                <div>
                  <dt className="text-muted">{t("studio.limitations")}</dt>
                  <dd>
                    <ul className="list-disc pl-4 text-warn/90">
                      {sel.limitations.map((s) => (
                        <li key={s}>{s}</li>
                      ))}
                    </ul>
                  </dd>
                </div>
              )}
            </dl>
            <Button variant="subtle" className="px-0 text-xs" onClick={() => window.confirm(t("common.confirm_delete")) && onClearLayer(sel.layer)}>
              {t("studio.clear_layer")} « {sel.layer} »
            </Button>
          </div>
        </Section>
      )}

      <Section title={`${t("studio.tab_annotations")} (${shown.length})`}>
        <ul ref={listRef} className="max-h-[45vh] space-y-0.5 overflow-auto text-sm">
          {shown.map((a) => (
            <li key={a.id} data-id={a.id} className={cx("flex items-center gap-2 rounded px-1.5 py-1", a.id === selectedId ? "bg-electric/15" : "hover:bg-panel-2")}>
              <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: colorOf(a) }} />
              <button type="button" className="min-w-0 flex-1 truncate text-left" onClick={() => onSelect(a.id)}>
                {a.title || a.type} <span className="text-xs text-muted">· {a.category}</span>
              </button>
              <button
                type="button"
                className="text-muted hover:text-text"
                aria-label={a.visible ? t("studio.hide") : t("studio.show")}
                title={a.visible ? t("studio.hide") : t("studio.show")}
                onClick={() => onPatch(a.id, { visible: !a.visible })}
              >
                {a.visible ? <Eye size={14} /> : <EyeOff size={14} />}
              </button>
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}

export function AssistantPanel({
  imageId,
  region,
  clearRegion,
  onAnnotations,
}: {
  imageId: string;
  region: number[] | null;
  clearRegion: () => void;
  onAnnotations: (a: Annotation[]) => void;
}) {
  const { t } = useI18n();
  const [msgs, setMsgs] = useState<ChatMessage[] | null>(null);
  const [cloud, setCloud] = useState({ available: false, enabled: false });
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api<{ messages: ChatMessage[]; cloud_available: boolean; cloud_enabled: boolean }>(`/api/images/${imageId}/chat`).then((r) => {
      setMsgs(r.messages);
      setCloud({ available: r.cloud_available, enabled: r.cloud_enabled });
    });
  }, [imageId]);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [msgs]);

  async function ask() {
    if (!q.trim()) return;
    setBusy(true);
    setErr(null);
    try {
      const r = await api<{ question: ChatMessage; answer: ChatMessage; annotations: Annotation[] }>(`/api/images/${imageId}/chat`, {
        method: "POST",
        json: { question: q.trim(), region },
      });
      setMsgs((m) => [...(m ?? []), r.question, r.answer]);
      if (r.annotations.length) onAnnotations(r.annotations);
      setQ("");
    } catch (e) {
      setErr(e instanceof ApiError && e.status === 429 ? t("auth.rate_limited") : e instanceof ApiError && e.code === "assistant_error" ? String(e.detail.message ?? t("common.error")) : t("common.error"));
    } finally {
      setBusy(false);
    }
  }

  const usesCloud = cloud.available && cloud.enabled;
  return (
    <div className="flex h-full flex-col">
      <div className={cx("border-b border-line px-4 py-2 text-xs", usesCloud ? "text-cyan" : "text-muted")}>
        {usesCloud ? t("studio.assistant_cloud") : t("studio.assistant_local")}
        {!usesCloud && (
          <Link href="/settings" className="ml-1 text-cyan hover:underline">
            {t("nav.settings")}
          </Link>
        )}
      </div>
      <div className="flex-1 space-y-3 overflow-auto px-4 py-3">
        {msgs === null && <Spinner />}
        {msgs?.length === 0 && <p className="text-sm text-muted">{t("studio.assistant_empty")}</p>}
        {msgs?.map((m) => (
          <div key={m.id} className={cx("max-w-[92%] rounded-xl px-3 py-2 text-sm", m.role === "user" ? "ml-auto bg-electric/20" : "bg-panel-2")}>
            <p className="whitespace-pre-wrap">{m.content}</p>
            <div className="mt-1 flex flex-wrap gap-1.5 text-[10px] text-muted">
              {m.region && <span>{t("studio.region_selected")}</span>}
              {m.meta.engine && <span>{m.meta.engine === "cloud" ? `${t("studio.engine_cloud")} · ${m.meta.model ?? ""}` : t("studio.engine_local")}</span>}
              {!!m.meta.annotations_added && <span>{t("studio.annotations_added", { n: m.meta.annotations_added })}</span>}
              {m.meta.fallback_reason && <span className="text-warn">{m.meta.fallback_reason}</span>}
            </div>
          </div>
        ))}
        {busy && <Spinner label={t("studio.thinking")} />}
        <div ref={end} />
      </div>
      <div className="border-t border-line p-3">
        {err && <ErrorNote>{err}</ErrorNote>}
        {region && (
          <div className="mb-2 flex items-center gap-2 text-xs text-cyan">
            {t("studio.region_selected")}
            <button type="button" className="text-muted hover:text-text" onClick={clearRegion}>
              {t("studio.clear_region")}
            </button>
          </div>
        )}
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void ask();
          }}
        >
          <textarea
            className={cx(inputCls, "min-h-10 flex-1 resize-none")}
            rows={2}
            maxLength={2000}
            value={q}
            placeholder={t("studio.ask_placeholder")}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void ask();
              }
            }}
          />
          <Button type="submit" disabled={busy || !q.trim()} aria-label={t("studio.ask")}>
            <Send size={16} />
          </Button>
        </form>
        {msgs && msgs.length > 0 && (
          <button
            type="button"
            className="mt-2 text-xs text-muted hover:text-text"
            onClick={async () => {
              await api(`/api/images/${imageId}/chat`, { method: "DELETE" });
              setMsgs([]);
            }}
          >
            {t("studio.clear_chat")}
          </button>
        )}
      </div>
    </div>
  );
}

export function InfoPanel({ image, onImage }: { image: ImageInfo; onImage: (i: ImageInfo) => void }) {
  const { t } = useI18n();
  const [similar, setSimilar] = useState<{ results: { image: ImageInfo; score: number }[]; method: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const exif = Object.entries(image.exif).filter(([k]) => k !== "gps");
  const gps = image.exif.gps as { lat?: number; lon?: number } | undefined;

  async function strip(scope: "gps" | "all") {
    if (!window.confirm(t("studio.strip_confirm"))) return;
    setBusy(true);
    try {
      onImage(await api<ImageInfo>(`/api/images/${image.id}/strip-metadata`, { method: "POST", json: { scope } }));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <Section title={image.filename}>
        <p className="text-xs text-muted tabular-nums">
          {image.width} × {image.height} px · {image.mime} · {(image.size_bytes / 1024 / 1024).toFixed(2)} MB
        </p>
        {image.expires_at && (
          <p className="mt-1 text-xs text-warn">
            {t("studio.expires")} {new Date(image.expires_at).toLocaleDateString()}
          </p>
        )}
      </Section>
      <Section title={t("studio.calibration")}>
        {image.calibration ? (
          <div className="flex items-center justify-between gap-2 text-sm">
            <span className="tabular-nums">{t("studio.calibrated", { unit: image.calibration.unit, ppu: image.calibration.px_per_unit.toFixed(2) })}</span>
            <Button
              variant="subtle"
              className="text-xs"
              onClick={async () => onImage(await api<ImageInfo>(`/api/images/${image.id}`, { method: "PATCH", json: { clear_calibration: true } }))}
            >
              {t("studio.clear_calibration")}
            </Button>
          </div>
        ) : (
          <p className="text-xs text-muted">{t("studio.not_calibrated")}</p>
        )}
      </Section>
      <Section title={t("studio.exif")}>
        {image.has_gps && (
          <div className="mb-2 rounded-lg border border-warn/40 bg-warn/10 p-2 text-xs">
            {t("studio.gps_present")} {gps?.lat !== undefined && <span className="tabular-nums">({gps.lat?.toFixed(4)}, {gps.lon?.toFixed(4)})</span>}
            <div className="mt-1.5">
              <Button variant="ghost" className="px-2 py-1 text-xs" disabled={busy} onClick={() => strip("gps")}>
                {t("studio.strip_gps")}
              </Button>
            </div>
          </div>
        )}
        {exif.length === 0 ? (
          <p className="text-xs text-muted">{t("studio.no_exif")}</p>
        ) : (
          <>
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-xs">
              {exif.map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="text-muted">{k}</dt>
                  <dd className="truncate">{typeof v === "object" ? JSON.stringify(v) : String(v)}</dd>
                </div>
              ))}
            </dl>
            <Button variant="ghost" className="mt-2 px-2 py-1 text-xs" disabled={busy} onClick={() => strip("all")}>
              {t("studio.strip_all")}
            </Button>
          </>
        )}
      </Section>
      <Section title={t("studio.similar")}>
        {!similar ? (
          <Button variant="ghost" className="px-2 py-1 text-xs" onClick={async () => setSimilar(await api(`/api/images/${image.id}/similar`))}>
            {t("studio.find_similar")}
          </Button>
        ) : similar.results.length === 0 ? (
          <p className="text-xs text-muted">{t("common.none")}</p>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-2">
              {similar.results.map((r) => (
                <Link key={r.image.id} href={`/studio/${r.image.id}`} className="group block">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={r.image.urls.thumb} alt="" className="aspect-square w-full rounded object-cover group-hover:ring-2 group-hover:ring-electric" />
                  <span className="text-[10px] text-muted tabular-nums">{r.score.toFixed(3)}</span>
                </Link>
              ))}
            </div>
            <p className="mt-1 text-[10px] text-muted">{similar.method}</p>
          </>
        )}
      </Section>
    </div>
  );
}
