import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { acceptNecessaryCookies, trackErrors } from "./helpers";

const PAGES = ["/", "/explore", "/sleep", "/work", "/wellness", "/sport", "/access-spaces", "/bag", "/food", "/health", "/pass", "/ai", "/business", "/franchise", "/investors", "/partners", "/support", "/faq", "/status", "/legal/privacy", "/legal/terms", "/legal/cookies", "/legal/mentions", "/book", "/auth/login", "/auth/register"];

test.describe("public pages", () => {
  for (const path of PAGES) {
    test(`${path} renders without errors`, async ({ page }) => {
      const errs = trackErrors(page);
      await acceptNecessaryCookies(page);
      const res = await page.goto(path);
      expect(res?.status()).toBe(200);
      await expect(page.locator("h1").first()).toBeVisible();
      errs.expectNone();
    });
  }

  test("unknown pages return 404", async ({ page }) => {
    const res = await page.goto("/this-page-does-not-exist");
    expect(res?.status()).toBe(404);
  });

  test("demo locations are labelled as fictitious", async ({ page }) => {
    await acceptNecessaryCookies(page);
    await page.goto("/explore");
    await expect(page.locator("main").getByText(/démo fictive|fictional demo/i).locator("visible=true").first()).toBeVisible();
  });

  test("REST opens the universes; planned pillars are labelled and never links", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await acceptNecessaryCookies(page);
    await page.goto("/");
    const nav = page.getByRole("navigation", { name: "Navigation principale" });
    await expect(nav.getByText("LIFESTYLE").locator("visible=true")).toHaveCount(1);
    await expect(nav.getByText("COMMUNITY").locator("visible=true")).toHaveCount(1);
    await expect(nav.getByText("Bientôt", { exact: true }).locator("visible=true")).toHaveCount(1);
    await expect(page.getByRole("link", { name: /LIFESTYLE|COMMUNITY/ })).toHaveCount(0);
    for (const width of [1024, 1280, 1439, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${width}px`).toBeLessThanOrEqual(1);
    }
    await nav.getByText("REST", { exact: true }).click();
    await nav.getByRole("link", { name: /RIPOSE SLEEP/ }).click();
    await expect(page).toHaveURL(/\/sleep/);
  });

  test("security headers are set", async ({ page }) => {
    const res = await page.goto("/");
    const csp = res?.headers()["content-security-policy"] ?? "";
    expect(csp).toContain("nonce-");
    expect(csp).toContain("frame-ancestors");
  });
});

test.describe("accessibility (WCAG 2.2 AA, automated subset)", () => {
  for (const path of ["/", "/explore", "/book", "/pass", "/auth/login", "/auth/register", "/support", "/business"]) {
    test(`${path} has no serious axe violations`, async ({ page }) => {
      await acceptNecessaryCookies(page);
      await page.goto(path);
      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
      const serious = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
      expect(serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(" | ")}`)).toEqual([]);
    });
  }
});
