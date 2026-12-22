/** Single source of truth for what really works. Rendered at /status and mirrored in docs/FEATURES_STATUS.md (checked by a test). */
export type FeatureState = "real" | "simulated" | "planned";
export const FEATURES = {
  auth: "real", rbac: "real", org: "real", employees: "real", contracts: "real", planning: "real", rules: "real", clock: "real", kiosk: "real", leave: "real", documents: "real",
  announcements: "real", workflows: "real", dashboard: "real", audit: "real", api: "real", i18n: "real",
  email: "simulated", demo: "simulated",
  chat: "planned", push: "planned", native: "planned", esign: "planned", payroll: "planned", bank: "planned", expenses: "planned", recruiting: "planned", academy: "planned", sales: "planned", ai: "planned", benefits: "planned", sso: "planned", retention: "planned", antivirus: "planned",
} as const satisfies Record<string, FeatureState>;
export type FeatureKey = keyof typeof FEATURES;
