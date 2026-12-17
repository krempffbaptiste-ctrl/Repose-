"use client";
import {
  ArrowUpRight,
  Crosshair,
  Download,
  Hand,
  Maximize,
  MessageSquareText,
  MousePointer2,
  Pentagon,
  Play,
  Ruler,
  RotateCw,
  ScanSearch,
  Slash,
  SplitSquareHorizontal,
  Square,
  Triangle,
  Upload,
  ZoomIn,
  ZoomOut,
  Scaling,
  MapPin,
} from "lucide-react";
import Link from "next/link";
import { use, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppShell } from "@/components/shell";
import { AnnotationCanvas, type CanvasHandle, type Tool } from "@/components/studio/canvas";
import { AnnotationsPanel, AssistantPanel, InfoPanel, ResultsPanel } from "@/components/studio/panels";
import { useAuth } from "@/components/auth";
import { Button, cx, ErrorNote, inputCls, Spinner } from "@/components/ui";
import { api, ApiError } from "@/lib/api";
import { calibrationFrom } from "@/lib/geometry";
import { useI18n } from "@/lib/i18n";
import { MODES, type Analysis, type Annotation, type ImageInfo, type Mode, type Pt } from "@/lib/types";


const TOOLS: { id: Tool; icon: typeof Square; key: string }[] = [
  { id: "select", icon: MousePointer2, key: "v" },
  { id: "pan", icon: Hand, key: "h" },
  { id: "box", icon: Square, key: "b" },
  { id: "point", icon: MapPin, key: "p" },
  { id: "arrow", icon: ArrowUpRight, key: "a" },
  { id: "line", icon: Slash, key: "l" },
  { id: "angle", icon: Triangle, key: "g" },
  { id: "polygon", icon: Pentagon, key: "o" },
  { id: "measure", icon: Ruler, key: "m" },
  { id: "callout", icon: MessageSquareText, key: "t" },
  { id: "calibrate", icon: Scaling, key: "k" },
  { id: "region", icon: ScanSearch, key: "r" },
];

const TOOL_TYPE: Partial<Record<Tool, Annotation["type"]>> = {
  box: "box",
  point: "point",
  arrow: "arrow",
  line: "line",
  angle: "angle",
  polygon: "polygon",
  measure: "measure",
  callout: "callout",
};

type Tab = "results" | "annotations" | "assistant" | "info";

const newId = () => (crypto.randomUUID ? crypto.randomUUID().replace(/-/g, "") : Math.random().toString(16).slice(2) + Date.now().toString(16));

export default function StudioPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { t } = useI18n();
  const { settings } = useAuth();
  const canvas = useRef<CanvasHandle>(null);
  const importInput = useRef<HTMLInputElement>(null);

  const [image, setImage] = useState<ImageInfo | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [annotations, setAnnotations] = useState<Annotation[]>([]);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [library, setLibrary] = useState<ImageInfo[]>([]);
  const [mode, setMode] = useState<Mode>("general");
  const [reference, setReference] = useState("");
  const [translateTo, setTranslateTo] = useState("");
  const [threshold, setThreshold] = useState(0.35);
  const [tool, setTool] = useState<Tool>("select");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const [region, setRegion] = useState<number[] | null>(null);
  const [compare, setCompare] = useState<number | null>(null);
  const [tab, setTab] = useState<Tab>("results");
  const [zoom, setZoom] = useState(1);
  const [err, setErr] = useState<string | null>(null);
  const [exportOpen, setExportOpen] = useState(false);

  const loadAnnotations = useCallback(async () => {
    const r = await api<{ annotations: Annotation[] }>(`/api/images/${id}/annotations`);
    setAnnotations(r.annotations);
  }, [id]);

  useEffect(() => {
    api<ImageInfo>(`/api/images/${id}`)
      .then(setImage)
      .catch((e) => e instanceof ApiError && e.status === 404 && setNotFound(true));
    void loadAnnotations();
    api<{ images: ImageInfo[] }>("/api/images").then((r) => setLibrary(r.images.filter((i) => i.id !== id)));
    api<{ analyses: Analysis[] }>(`/api/analyses?image_id=${id}&limit=1`).then(async (r) => {
      if (r.analyses[0]) setAnalysis(await api<Analysis>(`/api/analyses/${r.analyses[0].id}`));
    });
  }, [id, loadAnnotations]);

  // Progressive display: poll the running analysis, reload annotations as engines finish.
  const running = analysis && (analysis.status === "queued" || analysis.status === "running");
  const doneCount = analysis?.progress.filter((p) => p.status === "done").length ?? 0;
  useEffect(() => {
    if (!running || !analysis) return;
    const h = setTimeout(async () => {
      try {
        setAnalysis(await api<Analysis>(`/api/analyses/${analysis.id}`));
      } catch {
        /* transient: next tick retries */
      }
    }, 700);
    return () => clearTimeout(h);
  }, [running, analysis]);
  useEffect(() => {
    if (analysis) void loadAnnotations();
  }, [doneCount, analysis?.status, loadAnnotations]); // eslint-disable-line react-hooks/exhaustive-deps

  async function run() {
    setErr(null);
    try {
      const a = await api<Analysis>("/api/analyses", {
        method: "POST",
        json: {
          image_id: id,
          mode,
          reference_image_id: reference || null,
          translate_to: translateTo || null,
          detection_threshold: threshold,
        },
      });
      setAnalysis(a);
      setTab("results");
    } catch (e) {
      if (e instanceof ApiError && e.code === "quota_exceeded") setErr(t("studio.quota_exceeded"));
      else if (e instanceof ApiError && e.status === 429) setErr(t("auth.rate_limited"));
      else setErr(t("common.error"));
    }
  }

  async function create(kind: Tool, points: Pt[]) {
    if (!image) return;
    if (kind === "region") {
      setRegion([points[0][0], points[0][1], points[1][0], points[1][1]]);
      setTab("assistant");
      return;
    }
    if (kind === "calibrate") {
      const raw = window.prompt(t("studio.calibrate_prompt"), "10 cm");
      if (!raw) return;
      const m = raw.trim().replace(",", ".").match(/^([0-9]*\.?[0-9]+)\s*([a-zA-Zµμ]{1,12})$/);
      const cal = m ? calibrationFrom(points[0], points[1], Number(m[1]), m[2], image.width, image.height) : null;
      if (!cal) {
        setErr(t("studio.calibrate_invalid"));
        return;
      }
      setImage(await api<ImageInfo>(`/api/images/${id}`, { method: "PATCH", json: { calibration: cal } }));
      setTool("measure");
      return;
    }
    const type = TOOL_TYPE[kind];
    if (!type) return;
    let title = "";
    if (type === "callout") {
      title = window.prompt(t("studio.callout_prompt"), "")?.trim() ?? "";
      if (!title) return;
    }
    const ann: Annotation = {
      id: newId(),
      type,
      points,
      category: type === "measure" ? "measure" : "manual",
      title: title || (type === "measure" ? t("studio.tool.measure").replace(/\s*\(.*\)/, "") : ""),
      description: "",
      confidence: null,
      confidence_kind: "none",
      method: "manual",
      sources: [],
      limitations: type === "measure" && !image.calibration ? [t("studio.not_calibrated")] : [],
      layer: "manual",
      created_by: "user",
      visible: true,
      color: null,
      data: {},
    };
    setAnnotations((a) => [...a, ann]);
    setSelectedId(ann.id);
    try {
      await api(`/api/images/${id}/annotations`, { method: "POST", json: ann });
    } catch {
      setAnnotations((a) => a.filter((x) => x.id !== ann.id));
      setErr(t("common.error"));
    }
  }

  async function patch(annId: string, p: Partial<Annotation>) {
    const prev = annotations;
    setAnnotations((a) => a.map((x) => (x.id === annId ? { ...x, ...p } : x)));
    try {
      const updated = await api<Annotation>(`/api/images/${id}/annotations/${annId}`, { method: "PATCH", json: p });
      setAnnotations((a) => a.map((x) => (x.id === annId ? { ...updated, analysis_id: x.analysis_id } : x)));
    } catch {
      setAnnotations(prev);
      setErr(t("common.error"));
    }
  }

  async function remove(annId: string) {
    setAnnotations((a) => a.filter((x) => x.id !== annId));
    setSelectedId(null);
    await api(`/api/images/${id}/annotations/${annId}`, { method: "DELETE" }).catch(() => loadAnnotations());
  }

  async function clearLayer(layer: string) {
    await api(`/api/images/${id}/annotations/bulk-delete`, { method: "POST", json: { layer } });
    setSelectedId(null);
    await loadAnnotations();
  }

  async function importJson(f: File) {
    setErr(null);
    try {
      const doc = JSON.parse(await f.text()) as { annotations?: unknown[] };
      if (!Array.isArray(doc.annotations)) throw new Error("format");
      const r = await api<{ imported: number; rejected: number }>(`/api/images/${id}/annotations/import`, { method: "POST", json: { annotations: doc.annotations } });
      await loadAnnotations();
      if (r.rejected) setErr(t("studio.import_partial", { ok: r.imported, errors: r.rejected }));
    } catch {
      setErr(t("studio.import_invalid"));
    }
  }

  // Keyboard shortcuts (ignored while typing in a field).
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement).tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || e.metaKey || e.ctrlKey || e.altKey) return;
      const tl = TOOLS.find((x) => x.key === e.key.toLowerCase());
      if (tl) setTool(tl.id);
      else if ((e.key === "Delete" || e.key === "Backspace") && selectedId) void remove(selectedId);
      else if (e.key === "+" || e.key === "=") canvas.current?.zoomBy(1.25);
      else if (e.key === "-") canvas.current?.zoomBy(0.8);
      else if (e.key === "0") canvas.current?.fit();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const shown = useMemo(() => annotations.filter((a) => !hidden.has(a.category)), [annotations, hidden]);
  const hiddenParam = encodeURIComponent([...hidden].join(","));
  const reportUrl = `/api/images/${id}/export/report${analysis ? `?analysis_id=${analysis.id}` : ""}`;
  const cloudOn = Boolean(settings?.cloud_ai_configured && settings.cloud_ai_enabled);

  if (notFound)
    return (
      <AppShell>
        <ErrorNote>{t("studio.not_found")}</ErrorNote>
        <Link href="/library" className="text-cyan hover:underline">
          {t("nav.library")}
        </Link>
      </AppShell>
    );
  if (!image)
    return (
      <AppShell>
        <Spinner label={t("common.loading")} />
      </AppShell>
    );

  return (
    <AppShell fullBleed>
      <div className="flex flex-col lg:h-[calc(100dvh-3.5rem)] lg:flex-row">
        {/* Left: modes, options, tools */}
        <aside className="order-2 border-line bg-panel lg:order-1 lg:w-64 lg:shrink-0 lg:overflow-y-auto lg:border-r">
          <div className="border-b border-line p-3">
            <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">{t("studio.modes")}</h2>
            <div className="grid grid-cols-2 gap-1 lg:grid-cols-1">
              {MODES.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  aria-pressed={mode === m}
                  title={t(`modedesc.${m}`)}
                  className={cx("rounded-lg px-2.5 py-1.5 text-left text-sm", mode === m ? "bg-electric/20 text-text ring-1 ring-electric/60" : "text-muted hover:bg-panel-2 hover:text-text")}
                >
                  {t(`mode.${m}`)}
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs text-muted">{t(`modedesc.${mode}`)}</p>
            {(mode === "industry" || mode === "science") && (
              <label className="mt-3 block">
                <span className="text-xs text-muted">{t("studio.reference")}</span>
                <select className={inputCls} value={reference} onChange={(e) => setReference(e.target.value)}>
                  <option value="">{t("common.none")}</option>
                  {library.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.filename}
                    </option>
                  ))}
                </select>
                <span className="text-[11px] text-muted">{t("studio.reference_hint")}</span>
              </label>
            )}
            {(mode === "text" || mode === "general" || mode === "business") && (
              <label className="mt-3 block">
                <span className="text-xs text-muted">{t("studio.translate_to")}</span>
                <select className={inputCls} value={translateTo} onChange={(e) => setTranslateTo(e.target.value)} disabled={!cloudOn}>
                  <option value="">{t("common.none")}</option>
                  {["fr", "en", "es", "de", "it", "pt", "nl", "ja", "zh", "ar"].map((l) => (
                    <option key={l} value={l}>
                      {l.toUpperCase()}
                    </option>
                  ))}
                </select>
                {!cloudOn && <span className="text-[11px] text-muted">{t("studio.translate_needs_cloud")}</span>}
              </label>
            )}
            {["general", "recognition", "sport", "business", "industry", "explorer", "architecture"].includes(mode) && (
              <label className="mt-3 block">
                <span className="flex justify-between text-xs text-muted">
                  {t("studio.threshold")} <span className="tabular-nums">{threshold.toFixed(2)}</span>
                </span>
                <input type="range" min={0.05} max={0.95} step={0.05} value={threshold} onChange={(e) => setThreshold(Number(e.target.value))} className="w-full accent-[#2f7bff]" />
              </label>
            )}
            <Button className="mt-3 w-full" onClick={run} disabled={Boolean(running)}>
              {running ? <Spinner /> : <Play size={16} />} {running ? t("studio.running") : t("studio.run")}
            </Button>
            {!cloudOn && <p className="mt-2 text-[11px] text-muted">{t("studio.cloud_off_note")}</p>}
          </div>
          <div className="p-3">
            <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">{t("studio.tools")}</h2>
            <div className="grid grid-cols-6 gap-1 lg:grid-cols-4">
              {TOOLS.map(({ id: tid, icon: Icon }) => (
                <button
                  key={tid}
                  type="button"
                  onClick={() => setTool(tid)}
                  aria-pressed={tool === tid}
                  title={t(`studio.tool.${tid}`)}
                  aria-label={t(`studio.tool.${tid}`)}
                  className={cx("flex h-9 items-center justify-center rounded-lg", tool === tid ? "bg-electric text-white" : "text-muted hover:bg-panel-2 hover:text-text")}
                >
                  <Icon size={17} />
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs text-muted">{t(`studio.tool.${tool}`)}</p>
            <p className="mt-1 text-[11px] text-muted">{t("studio.nav_hint")}</p>
          </div>
        </aside>

        {/* Center: top bar + canvas */}
        <section className="order-1 flex min-w-0 flex-1 flex-col lg:order-2">
          <div className="flex flex-wrap items-center gap-1 border-b border-line bg-ink px-2 py-1.5">
            <span className="mr-2 max-w-48 truncate text-sm font-medium" title={image.filename}>
              {image.filename}
            </span>
            {image.project && <span className="mr-2 rounded bg-panel-2 px-1.5 text-xs text-muted">{image.project}</span>}
            <IconBtn label={t("studio.zoom_out")} onClick={() => canvas.current?.zoomBy(0.8)}>
              <ZoomOut size={16} />
            </IconBtn>
            <span className="w-12 text-center text-xs tabular-nums text-muted">{Math.round(zoom * 100)}%</span>
            <IconBtn label={t("studio.zoom_in")} onClick={() => canvas.current?.zoomBy(1.25)}>
              <ZoomIn size={16} />
            </IconBtn>
            <IconBtn label={t("studio.fit")} onClick={() => canvas.current?.fit()}>
              <Maximize size={16} />
            </IconBtn>
            <IconBtn label={t("studio.rotate")} onClick={() => canvas.current?.rotate()}>
              <RotateCw size={16} />
            </IconBtn>
            <IconBtn label={t("studio.before_after")} active={compare !== null} onClick={() => setCompare(compare === null ? 0.5 : null)}>
              <SplitSquareHorizontal size={16} />
            </IconBtn>
            {compare !== null && (
              <input type="range" min={0} max={1} step={0.01} value={compare} onChange={(e) => setCompare(Number(e.target.value))} className="w-28 accent-[#2f7bff]" aria-label={t("studio.before_after")} />
            )}
            <div className="flex-1" />
            {selectedId && (
              <IconBtn label={t("studio.locate")} onClick={() => setTab("annotations")}>
                <Crosshair size={16} />
              </IconBtn>
            )}
            <input
              ref={importInput}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void importJson(f);
                e.target.value = "";
              }}
            />
            <IconBtn label={t("studio.import_json")} onClick={() => importInput.current?.click()}>
              <Upload size={16} />
            </IconBtn>
            <div className="relative">
              <Button variant="ghost" className="py-1.5" onClick={() => setExportOpen((o) => !o)} aria-expanded={exportOpen}>
                <Download size={16} /> {t("studio.export")}
              </Button>
              {exportOpen && (
                <div className="absolute right-0 z-20 mt-1 w-60 rounded-xl border border-line bg-panel p-1 shadow-xl" onClick={() => setExportOpen(false)}>
                  <MenuLink href={`/api/images/${id}/export/png?hidden_categories=${hiddenParam}`} download>
                    {t("studio.export_png")}
                  </MenuLink>
                  <MenuLink href={`/api/images/${id}/export/json`} download>
                    {t("studio.export_json")}
                  </MenuLink>
                  <MenuLink href={reportUrl} newTab>
                    {t("studio.export_report")}
                  </MenuLink>
                  <MenuLink href={`${reportUrl}${analysis ? "&" : "?"}download=true`} download>
                    {t("studio.export_report")} (HTML)
                  </MenuLink>
                  <MenuLink href={image.urls.original} download>
                    {t("studio.export_original")}
                  </MenuLink>
                </div>
              )}
            </div>
          </div>
          {err && (
            <div className="px-3 pt-2">
              <ErrorNote>
                {err}{" "}
                <button type="button" className="underline" onClick={() => setErr(null)}>
                  {t("common.close")}
                </button>
              </ErrorNote>
            </div>
          )}
          <div className="h-[62vh] shrink-0 lg:h-auto lg:min-h-0 lg:flex-1">
            <AnnotationCanvas
              ref={canvas}
              src={image.urls.display}
              width={image.width}
              height={image.height}
              annotations={shown}
              calibration={image.calibration}
              tool={tool}
              selectedId={selectedId}
              region={region}
              compare={compare}
              assetUrl={(a) => `/api/images/${id}/assets/${a}`}
              labels={{ before: t("studio.before"), after: t("studio.after") }}
              onSelect={(sid) => {
                setSelectedId(sid);
                if (sid) setTab("annotations");
              }}
              onMove={(mid, pts) => void patch(mid, { points: pts })}
              onCreate={(k, pts) => void create(k, pts)}
              onZoomChange={setZoom}
            />
          </div>
        </section>

        {/* Right: results / annotations / assistant / info */}
        <aside className="order-3 flex min-h-[50vh] flex-col border-line bg-panel lg:w-[380px] lg:shrink-0 lg:border-l">
          <div className="flex border-b border-line" role="tablist">
            {(["results", "annotations", "assistant", "info"] as Tab[]).map((k) => (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={tab === k}
                onClick={() => setTab(k)}
                className={cx("flex-1 px-2 py-2.5 text-xs font-medium", tab === k ? "border-b-2 border-electric text-text" : "text-muted hover:text-text")}
              >
                {t(`studio.tab_${k}`)}
                {k === "annotations" && <span className="ml-1 text-muted">{annotations.length}</span>}
              </button>
            ))}
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {tab === "results" && <ResultsPanel analysis={analysis} reportUrl={reportUrl} onSelect={(sid) => { setSelectedId(sid); setTab("annotations"); }} />}
            {tab === "annotations" && (
              <AnnotationsPanel
                annotations={annotations}
                hidden={hidden}
                setHidden={setHidden}
                selectedId={selectedId}
                onSelect={setSelectedId}
                onPatch={(aid, p) => void patch(aid, p)}
                onDelete={(aid) => void remove(aid)}
                onClearLayer={(l) => void clearLayer(l)}
              />
            )}
            {tab === "assistant" && (
              <AssistantPanel imageId={id} region={region} clearRegion={() => setRegion(null)} onAnnotations={(a) => setAnnotations((x) => [...x, ...a])} />
            )}
            {tab === "info" && <InfoPanel image={image} onImage={setImage} />}
          </div>
        </aside>
      </div>
    </AppShell>
  );
}

function IconBtn({ label, onClick, children, active }: { label: string; onClick: () => void; children: React.ReactNode; active?: boolean }) {
  return (
    <button type="button" onClick={onClick} title={label} aria-label={label} aria-pressed={active} className={cx("rounded-lg p-2", active ? "bg-electric/20 text-text" : "text-muted hover:bg-panel-2 hover:text-text")}>
      {children}
    </button>
  );
}

function MenuLink({ href, children, download, newTab }: { href: string; children: React.ReactNode; download?: boolean; newTab?: boolean }) {
  return (
    <a href={href} download={download ? "" : undefined} target={newTab ? "_blank" : undefined} rel="noopener" className="block rounded-lg px-3 py-2 text-sm hover:bg-panel-2">
      {children}
    </a>
  );
}
