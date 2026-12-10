import { expect, test } from "@playwright/test";
import { acceptNecessaryCookies, inDays, login, trackErrors } from "./helpers";

test("sign up creates an account and opens the wallet", async ({ page }) => {
  const errs = trackErrors(page);
  await acceptNecessaryCookies(page);
  await page.goto("/auth/register?next=/account");
  await page.fill("input[name=firstName]", "E2E");
  await page.fill("input[name=email]", `e2e-${Date.now()}@test.ripose.ai`);
  await page.fill("input[name=password]", "Correct-Horse-Battery-9");
  await page.check("input[name=terms]");
  await Promise.all([page.waitForURL((u) => u.pathname === "/account"), page.locator("form button[type=submit]").first().click()]);
  await expect(page.locator("h1").first()).toBeVisible();
  errs.expectNone();
});

test("book a sleep cabin and pay in sandbox mode", async ({ page }) => {
  const errs = trackErrors(page);
  await login(page, "client@demo.ripose.ai");
  await page.goto(`/book?location=demo-paris-airport&service=sleep.cabin&date=${inDays(5 + Math.floor(Math.random() * 20))}&duration=90`);
  const slots = page.locator('a[href*="start="]');
  await slots.nth(Math.floor(Math.random() * Math.min(await slots.count(), 10))).click();
  await page.waitForURL(/start=/);
  await expect(page.getByText(/sandbox/i).first()).toBeVisible(); // simulated payment is visibly labelled
  await page.locator("form button[type=submit]", { hasText: /payer|pay/i }).first().click();
  await page.waitForURL(/checkout\/sandbox/);
  await page.locator("button", { hasText: /succ|réussi|accepter|approve|confirm/i }).first().click();
  await page.waitForURL(/account\/bookings\//);
  await expect(page.getByText(/confirm/i).first()).toBeVisible();
  errs.expectNone();
});

test("RIPOSE AI builds a plan from real availability and asks before paying", async ({ page }) => {
  await login(page, "client@demo.ripose.ai", "/ai");
  const form = page.locator("main form").filter({ has: page.locator("textarea") }).first();
  await form.locator("textarea").fill("Mon avion décolle dans quatre heures. Je voudrais dormir 90 minutes, prendre une douche, manger et travailler une heure.");
  await form.locator("button[type=submit]").click();
  await expect(page.locator("main").getByRole("button", { name: /confirmer|confirm/i }).first()).toBeVisible({ timeout: 20_000 });
  await expect(page).toHaveURL(/\/ai/); // nothing is booked or paid until the user confirms
});

test("staff areas are protected", async ({ page }) => {
  await login(page, "client@demo.ripose.ai");
  for (const path of ["/admin", "/ops", "/partner"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/forbidden|auth\/login/);
  }
});

test("company admin sees anonymous insights, never health", async ({ page }) => {
  await login(page, "corporate@demo.ripose.ai", "/corporate");
  await expect(page.getByText(/BUSINESS AI/).first()).toBeVisible();
  await expect(page.getByText(/santé n'est jamais incluse|health is never included/i)).toBeVisible();
});
