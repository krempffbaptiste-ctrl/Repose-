"use client";
import { Camera, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { api, ApiError } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import type { ImageInfo } from "@/lib/types";
import { cx, ErrorNote, inputCls, Spinner } from "./ui";

interface UploadResult {
  images: ImageInfo[];
  errors: { filename: string; code: string; message: string }[];
}

export function Uploader({ onUploaded, showProject = true }: { onUploaded: (imgs: ImageInfo[]) => void; showProject?: boolean }) {
  const { t } = useI18n();
  const input = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);
  const [project, setProject] = useState("");
  const [errors, setErrors] = useState<string[]>([]);

  async function send(files: FileList | File[]) {
    const list = Array.from(files).slice(0, 20);
    if (!list.length) return;
    setBusy(true);
    setErrors([]);
    const fd = new FormData();
    for (const f of list) fd.append("files", f);
    try {
      const r = await api<UploadResult>(`/api/images?project=${encodeURIComponent(project)}`, { method: "POST", body: fd });
      setErrors(r.errors.map((e) => `${t("lib.rejected")} : ${e.filename} — ${e.message}`));
      if (r.images.length) onUploaded(r.images);
    } catch (e) {
      setErrors([e instanceof ApiError && e.code === "rate_limited" ? t("auth.rate_limited") : t("common.error")]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <div
        role="button"
        tabIndex={0}
        onClick={() => input.current?.click()}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && input.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          void send(e.dataTransfer.files);
        }}
        className={cx(
          "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-8 text-center transition-colors",
          drag ? "border-cyan bg-cyan/5" : "border-line hover:border-electric/60",
        )}
      >
        {busy ? <Spinner label={t("lib.uploading")} /> : <Upload className="text-electric" aria-hidden="true" />}
        <p className="text-sm font-medium">{t("lib.drop")}</p>
        <p className="text-xs text-muted">{t("lib.drop_hint")}</p>
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => e.target.files && send(e.target.files)} />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => camera.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-xs text-muted hover:text-text"
        >
          <Camera size={14} /> {t("lib.camera")}
        </button>
        <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={(e) => e.target.files && send(e.target.files)} />
        {showProject && (
          <input
            className={cx(inputCls, "max-w-56 py-1.5 text-xs")}
            placeholder={t("lib.project_for_upload")}
            maxLength={80}
            value={project}
            onChange={(e) => setProject(e.target.value)}
          />
        )}
      </div>
      {errors.map((e) => (
        <ErrorNote key={e}>{e}</ErrorNote>
      ))}
    </div>
  );
}
