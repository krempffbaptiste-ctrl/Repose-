/** Single source of truth for what really works. Rendered at /status and mirrored in docs/FEATURES_STATUS.md (checked by a test). */
export type FeatureState = "real" | "simulated" | "planned";
export const FEATURES = {
  auth: "real", rbac: "real", org: "real", employees: "real", contracts: "real", planning: "real", rules: "real", clock: "real", kiosk: "real", leave: "real", documents: "real",
  announcements: "real", workflows: "real", dashboard: "real", audit: "real", api: "real", i18n: "real",
  import: "real", accrual: "real", payvars: "real", expenses: "real", academy: "real", recruiting: "real", sales: "real", chat: "real",
  email: "simulated", demo: "simulated",
  push: "planned", native: "planned", esign: "planned", payroll: "planned", bank: "planned", ai: "planned", benefits: "planned", sso: "planned", retention: "planned", antivirus: "planned",
} as const satisfies Record<string, FeatureState>;
export type FeatureKey = keyof typeof FEATURES;
