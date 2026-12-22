import { defineConfig, devices } from "@playwright/test";
import { existsSync } from "node:fs";

const executablePath = existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined;
const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:3100";
export default defineConfig({
  testDir: "tests/e2e",
  workers: 1,
  reporter: "list",
  use: { ...devices["Desktop Chrome"], baseURL, locale: "fr-FR", launchOptions: executablePath ? { executablePath } : {} },
  webServer: process.env.E2E_BASE_URL ? undefined : { command: "npm run start -- -p 3100", url: baseURL, reuseExistingServer: true },
});
