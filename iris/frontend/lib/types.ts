// Shared types mirroring the backend contract (iris/backend/iris/schemas.py).

export type AnnotationType =
  | "box"
  | "polygon"
  | "point"
  | "arrow"
  | "line"
  | "angle"
  | "measure"
  | "grid"
  | "heatmap"
  | "highlight"
  | "callout"
  | "keypoints";

export type Pt = [number, number];

export interface Annotation {
  id: string;
  type: AnnotationType;
  points: Pt[]; // normalized [0,1] in the display image
  category: string;
  title: string;
  description: string;
  confidence: number | null;
  confidence_kind: "model_score" | "ocr_score" | "heuristic" | "verbal" | "none";
  method: string;
  sources: string[];
  limitations: string[];
  layer: string;
  created_by: "engine" | "user" | "assistant";
  visible: boolean;
  color: string | null;
  data: Record<string, unknown>;
  analysis_id?: string | null;
}

export interface Calibration {
  px_per_unit: number;
  unit: string;
  reference_length?: number;
}

export interface ImageInfo {
  id: string;
  filename: string;
  mime: string;
  width: number;
  height: number;
  size_bytes: number;
  has_gps: boolean;
  exif: Record<string, unknown>;
  project: string;
  calibration: Calibration | null;
  created_at: string;
  expires_at: string | null;
  urls: { display: string; thumb: string; original: string };
  analysis_count?: number;
  annotation_count?: number;
}

export interface ProgressEntry {
  engine: string;
  status: "queued" | "running" | "done" | "skipped" | "error";
  ms?: number;
  count?: number;
  error?: string;
}

export interface Analysis {
  id: string;
  image_id: string;
  mode: string;
  status: "queued" | "running" | "done" | "error";
  engines: string[];
  progress: ProgressEntry[];
  error: string | null;
  cost_usd: number;
  duration_ms: number;
  created_at: string;
  finished_at: string | null;
  skipped: { engine: string; reason: string }[];
  results?: AnalysisResults;
  filename?: string;
}

export interface Recommendation {
  id: string;
  severity: "high" | "medium" | "low" | "info";
  text: string;
  evidence: string;
}

export interface ColorSwatch {
  hex: string;
  share: number;
  name: string;
}

export interface PhotographyResults {
  exposure: {
    mean: number;
    median: number;
    clipped_highlights_pct: number;
    crushed_shadows_pct: number;
    ev_offset_estimate: number;
    verdict: string;
  };
  contrast: { rms: number; dynamic_range: number; verdict: string };
  saturation: { mean_saturation: number; colorfulness: number; verdict: string };
  white_balance: { neutral_a: number; neutral_b: number; cast: string[]; method: string };
  sharpness: { tenengrad_p90: number; laplacian_variance: number; apparent_depth_of_field: string; verdict: string };
  noise: { sigma_8bit: number; verdict: string };
  colors: ColorSwatch[];
  composition: { placement: string; rule_of_thirds_score: number; balance_left_right: number; balance_top_bottom: number };
  symmetry: { left_right: number; top_bottom: number; verdict: string };
  lines: { horizon_tilt_deg: number | null; vertical_deviation_deg: number | null; counts: Record<string, number> };
  histograms: { r: number[]; g: number[]; b: number[]; luma: number[]; bins: number };
  recommendations: Recommendation[];
}

export interface Detection {
  cls: number;
  score: number;
  label: string;
  annotation_id: string;
}

export interface AnalysisResults {
  metadata?: { summary: Record<string, string | number | null>; notes: string[]; has_gps: boolean };
  photography?: PhotographyResults;
  detection?: { detections: Detection[]; summary: string; relations: string[]; threshold: number };
  segmentation?: { segments: { class: string; box_fill: number }[] };
  pose?: {
    count: number;
    people: { index: number; joint_angles_deg: Record<string, number>; trunk_inclination_deg: number; shoulder_line_tilt_deg: number; pose_confidence: number }[];
  };
  ocr?: { full_text: string; languages: string; word_count: number; uncertain_word_count: number; lines: { text: string; mean_conf: number | null; uncertain_words: string[] }[] };
  change?: { skipped?: boolean; reason?: string; global_ssim: number; changed_fraction: number; regions: unknown[]; registration: { method: string; inliers: number } };
  science?: { count: number; count_excluding_border: number; area_px_mean: number; area_px_median: number; coverage_fraction: number; calibration: Calibration | null };
  vlm?: {
    scene_description: string;
    observations: { title: string; detail: string; certainty: string }[];
    suggestions: string[];
    not_determinable: string[];
    model: string;
    translation: { target: string; lines: { source: string; text: string }[] } | null;
  };
}

export interface EngineInfo {
  id: string;
  name: string;
  task: string;
  kind: "local" | "cloud";
  license: string;
  version: string;
  description: string;
  available: boolean;
  reason: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  region: number[] | null;
  meta: { engine?: string; annotations_added?: number; model?: string; cost_usd?: number; fallback_reason?: string };
  created_at: string;
}

export interface UserSettings {
  language: "fr" | "en";
  retention_days: number | null;
  strip_gps_on_upload: boolean;
  strip_all_exif_on_upload: boolean;
  cloud_ai_enabled: boolean;
  allow_training_use: boolean;
  cloud_ai_configured: boolean;
  cloud_ai_model: string | null;
}

export interface Plan {
  code: string;
  name: string;
  audience: string;
  monthly_analyses: number | null;
  max_upload_mb: number;
  cloud_ai: boolean;
  price_cents: number | null;
  currency: string;
  is_hypothesis: boolean;
}

export interface User {
  id: string;
  email: string;
  display_name: string;
  plan: string;
}

export const MODES = ["general", "recognition", "photography", "architecture", "sport", "business", "industry", "text", "explorer", "science"] as const;
export type Mode = (typeof MODES)[number];
