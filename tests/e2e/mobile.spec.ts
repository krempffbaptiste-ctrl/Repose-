import { expect, test } from "@playwright/test";
import { acceptNecessaryCookies } from "./helpers";

test("mobile bottom navigation is visible and works", async ({ page }) => {
  await acceptNecessaryCookies(page);
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: /mobile/i });
  await expect(nav).toBeVisible();
  await nav.getByRole("link").nth(1).click();
  await expect(page).toHaveURL(/\/explore/);
});

test("no horizontal scroll on key pages", async ({ page }) => {
  await acceptNecessaryCookies(page);
  for (const path of ["/", "/explore", "/pass", "/book", "/business", "/store"]) {
    await page.goto(path);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, path).toBeLessThanOrEqual(1);
  }
});
