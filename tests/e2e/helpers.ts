import { expect, type Page } from "@playwright/test";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";

export const DEMO_PASSWORD = process.env.DEMO_PASSWORD ?? "RiposeDemo-2026!";

export async function acceptNecessaryCookies(page: Page) {
  await page.context().addCookies([{ name: "ripose_consent", value: "necessary", url: process.env.E2E_BASE_URL ?? "http://localhost:3000" }]);
}

/**
 * Sign in once per account and reuse the session cookies (login is rate limited per email,
 * so repeated runs would otherwise be refused — which is the intended security behaviour).
 */
export async function login(page: Page, email: string, next = "/account") {
  await acceptNecessaryCookies(page);
  const dir = "test-results/.auth";
  const file = `${dir}/${email.replace(/[^a-z0-9]/gi, "_")}.json`;
  if (existsSync(file) && Date.now() - statSync(file).mtimeMs < 20 * 60_000) {
    await page.context().addCookies(JSON.parse(readFileSync(file, "utf8")));
    const res = await page.goto(next);
    if (res?.ok() && new URL(page.url()).pathname === next) return;
  }
  await page.goto(`/auth/login?next=${encodeURIComponent(next)}`);
  await page.fill("input[name=email]", email);
  await page.fill("input[name=password]", DEMO_PASSWORD);
  await Promise.all([page.waitForURL((u) => u.pathname === next), page.locator("main form button[type=submit]").first().click()]);
  mkdirSync(dir, { recursive: true });
  writeFileSync(file, JSON.stringify((await page.context().cookies()).filter((c) => c.name.startsWith("ripose_session"))));
}

/** Collect uncaught page errors; ignore hydration noise caused by Playwright's own screenshot styles. */
export function trackErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error" && !m.text().includes("caret-color")) errors.push(m.text().slice(0, 300)); });
  return { expectNone: () => expect(errors).toEqual([]) };
}

export function inDays(n: number) {
  return new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);
}
