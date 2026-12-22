import { expect, test } from "@playwright/test";
import { accessible, login, mondayIn, signedIn } from "./helpers";

test("a wrong password gives one neutral message", async ({ page }) => {
  await login(page, "nobody@demo.example", "wrong-password-123"); await expect(page.getByRole("status")).toContainText(/incorrect/i); await accessible(page);
});
test("an employee clocks in, takes a break and clocks out", async ({ page }) => {
  await signedIn(page, "agent"); const nav = page.getByRole("navigation").last();
  for (const n of ["Accueil", "Planning", "Pointage", "Messages", "Documents", "Profil"]) await expect(nav.getByRole("link", { name: new RegExp(n) })).toBeVisible();
  await nav.getByRole("link", { name: "Pointage" }).click(); await expect(page).toHaveURL(/clock/);
  const click = (name: string) => page.getByRole("button", { name }).click();
  await click("Prendre mon service"); await expect(page.getByText("En service", { exact: true })).toBeVisible(); await click("Commencer ma pause"); await expect(page.getByRole("button", { name: "Reprendre le travail" })).toBeVisible();
  await click("Reprendre le travail"); await click("Terminer mon service"); await expect(page.getByRole("button", { name: "Prendre mon service" })).toBeVisible();
});
test("leave request, then cancellation", async ({ page }) => {
  await signedIn(page, "collaborateur"); await page.goto("/leave"); const d = mondayIn(20);
  await page.getByLabel("Du", { exact: true }).fill(d); await page.getByLabel("Au", { exact: true }).fill(d); await page.getByRole("button", { name: "Envoyer la demande" }).click(); await expect(page.getByText(/Demande envoyée|jour férié|Aucun jour/)).toBeVisible();
  page.on("dialog", (x) => x.accept()); await page.getByRole("button", { name: /Annuler/ }).first().click(); await expect(page.getByRole("button", { name: /Annuler/ })).toHaveCount(0);
});
test("a document is sent, downloaded and acknowledged", async ({ page }) => {
  await signedIn(page, "agent"); await page.goto("/documents"); const title = `Attestation ${Date.now()}`;
  await page.getByLabel("Titre").fill(title); await page.getByLabel(/^Fichier/).setInputFiles({ name: "a.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4 e2e") }); await page.getByRole("button", { name: "Envoyer" }).click();
  const link = page.getByRole("link", { name: title }); await expect(link).toBeVisible(); const r = await page.request.get((await link.getAttribute("href"))!); expect(r.status()).toBe(200); expect((await r.body()).toString()).toBe("%PDF-1.4 e2e"); expect(r.headers()["cache-control"]).toContain("no-store");
});
test("employee pages are accessible and never overflow", async ({ page }) => {
  await signedIn(page, "agent");
  for (const p of ["/", "/planning", "/planning?view=month", "/clock", "/messages", "/documents", "/profile", "/profile/security", "/leave", "/tasks", "/more", "/status", "/expenses", "/academy", "/chat"]) { await page.goto(p); await expect(page.getByRole("heading").first()).toBeVisible(); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), p).toBeLessThanOrEqual(0); await accessible(page); }
});
test("management pages are refused to an employee, by the page and by the API", async ({ page }) => {
  await signedIn(page, "agent"); for (const p of ["/admin/accounts", "/admin/audit", "/hr/employees", "/manage/planning", "/hr/employees/new"]) { await page.goto(p); await expect(page).toHaveURL(/forbidden/); }
  expect((await page.request.get("/api/export/employees")).status()).toBeGreaterThanOrEqual(400); const mine = await (await page.request.get("/api/export/my-data")).json(); expect(mine.employee).toHaveLength(1);
});
test("a long chat message never widens the conversation list", async ({ page }) => {
  await signedIn(page, "agent"); await page.goto("/chat"); await page.locator("input[name=user]").first().check(); await page.getByRole("button", { name: "Ouvrir la conversation" }).click(); await page.waitForURL(/\/chat\/.+/);
  await page.getByLabel("Votre message").fill("Un message volontairement long pour vérifier que la liste ne déborde pas ".repeat(3)); await page.getByRole("button", { name: "Envoyer" }).click(); await expect(page.getByText(/volontairement long/).first()).toBeVisible();
  for (const p of [page.url(), "/chat"]) { await page.goto(p); await expect(page.getByText(/volontairement long/).first()).toBeVisible(); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), p).toBeLessThanOrEqual(0); }
});
