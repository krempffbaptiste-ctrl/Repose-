"use client";
import { Layers, ScanSearch, Trash2 } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { AppShell } from "@/components/shell";
import { Badge, Button, Card, cx, ErrorNote, inputCls, Spinner } from "@/components/ui";
import { Uploader } from "@/components/uploader";
import { api, formatBytes } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import type { ImageInfo } from "@/lib/types";

export default function LibraryPage() {
  const { t } = useI18n();
  const [images, setImages] = useState<ImageInfo[] | null>(null);
  const [projects, setProjects] = useState<string[]>([]);
  const [q, setQ] = useState("");
  const [project, setProject] = useState<string>("");
  const [err, setErr] = useState(false);
  const [similar, setSimilar] = useState<{ of: ImageInfo; results: { image: ImageInfo; score: number }[] } | null>(null);

  const load = useCallback(() => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (project) params.set("project", project);
    api<{ images: ImageInfo[]; projects: string[] }>(`/api/images?${params}`)
      .then((r) => {
        setImages(r.images);
        setProjects(r.projects);
      })
      .catch(() => setErr(true));
  }, [q, project]);

  useEffect(() => {
    const id = setTimeout(load, 200);
    return () => clearTimeout(id);
  }, [load]);

  async function remove(img: ImageInfo) {
    if (!window.confirm(t("common.confirm_delete"))) return;
    await api(`/api/images/${img.id}`, { method: "DELETE" });
    load();
  }

  async function showSimilar(img: ImageInfo) {
    const r = await api<{ results: { image: ImageInfo; score: number }[] }>(`/api/images/${img.id}/similar`);
    setSimilar({ of: img, results: r.results });
  }

  return (
    <AppShell>
      <h1 className="mb-5 text-2xl font-semibold">{t("lib.title")}</h1>
      <div className="mb-6">
        <Uploader onUploaded={load} />
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
        <input className={cx(inputCls, "max-w-xs")} placeholder={t("lib.search")} value={q} onChange={(e) => setQ(e.target.value)} aria-label={t("lib.search")} />
        <select className={cx(inputCls, "max-w-xs")} value={project} onChange={(e) => setProject(e.target.value)} aria-label={t("lib.project")}>
          <option value="">{t("lib.all_projects")}</option>
          {projects.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </div>
      {err && <ErrorNote>{t("common.error")}</ErrorNote>}
      {!images && !err && <Spinner label={t("common.loading")} />}
      {images?.length === 0 && <p className="text-sm text-muted">{t("lib.empty")}</p>}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {images?.map((img) => (
          <div key={img.id} className="group overflow-hidden rounded-xl border border-line bg-panel/70">
            <Link href={`/studio/${img.id}`} className="block">
              {/* eslint-disable-next-line @next/next/no-img-element -- authenticated API image, not optimizable */}
              <img src={img.urls.thumb} alt={img.filename} className="aspect-[4/3] w-full object-cover transition-transform group-hover:scale-[1.03]" loading="lazy" />
            </Link>
            <div className="space-y-1.5 p-2.5">
              <p className="truncate text-sm font-medium" title={img.filename}>
                {img.filename}
              </p>
              <div className="flex flex-wrap gap-1">
                <Badge>
                  {img.width}×{img.height}
                </Badge>
                <Badge>{formatBytes(img.size_bytes)}</Badge>
                {!!img.annotation_count && (
                  <Badge tone="electric">
                    <Layers size={10} /> {img.annotation_count}
                  </Badge>
                )}
                {img.project && <Badge tone="cyan">{img.project}</Badge>}
                {img.has_gps && <Badge tone="warn">GPS</Badge>}
              </div>
              <div className="flex gap-1 pt-1">
                <Button variant="subtle" className="px-2 py-1 text-xs" onClick={() => showSimilar(img)}>
                  <ScanSearch size={14} /> {t("lib.similar")}
                </Button>
                <Button variant="subtle" className="ml-auto px-2 py-1 text-xs text-danger" onClick={() => remove(img)} aria-label={t("common.delete")}>
                  <Trash2 size={14} />
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>
      {similar && (
        <div className="fixed inset-0 z-40 grid place-items-center bg-black/70 p-4" role="dialog" aria-modal="true" onClick={() => setSimilar(null)}>
          <Card
            className="max-h-[80vh] w-full max-w-3xl overflow-auto"
            title={`${t("lib.similar_title")} — ${similar.of.filename}`}
            action={
              <Button variant="ghost" onClick={() => setSimilar(null)}>
                {t("common.close")}
              </Button>
            }
          >
            <p className="mb-3 text-xs text-muted">{t("lib.similar_note")}</p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4" onClick={(e) => e.stopPropagation()}>
              {similar.results.map((r) => (
                <Link key={r.image.id} href={`/studio/${r.image.id}`} className="overflow-hidden rounded-lg border border-line">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={r.image.urls.thumb} alt={r.image.filename} className="aspect-[4/3] w-full object-cover" />
                  <p className="truncate px-2 py-1 text-xs">
                    {r.image.filename} · {(r.score * 100).toFixed(0)}%
                  </p>
                </Link>
              ))}
              {similar.results.length === 0 && <p className="text-sm text-muted">{t("common.none")}</p>}
            </div>
          </Card>
        </div>
      )}
    </AppShell>
  );
}
