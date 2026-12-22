import { expect, test } from "@playwright/test";
import { accessible, isoIn, signedIn } from "./helpers";

const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
const k = `${Date.now()}`.slice(-8);
test("HR checks then imports a spreadsheet", async ({ page }) => {
  await signedIn(page, "rh"); await page.goto("/hr/import"); await accessible(page);
  const csv = (unit: string) => ({ name: "s.csv", mimeType: "text/csv", buffer: Buffer.from(`Prénom;Nom;Poste;Unité;Date d'embauche;Type de contrat;Heures hebdo;Matricule\nImport;Essai${k};Agent;${unit};05/01/2026;CDI;35;E2E-${k}`) });
  await page.getByLabel("Fichier CSV").setInputFiles(csv("Nulle part")); await page.getByRole("button", { name: "Vérifier le fichier" }).click(); await expect(page.getByText("Ligne 2 : unité inconnue")).toBeVisible(); await expect(page.getByRole("button", { name: /^Importer/ })).toHaveCount(0);
  await page.getByLabel("Fichier CSV").setInputFiles(csv("Surveillance")); await page.getByRole("button", { name: "Vérifier le fichier" }).click(); await page.getByRole("button", { name: "Importer (lignes : 1)" }).click(); await expect(page.getByText("Import terminé")).toBeVisible();
  await page.goto(`/hr/employees?q=Essai${k}`); await expect(page.getByText(`Essai${k}`).first()).toBeVisible();
});
test("an expense goes from the employee to the approver", async ({ page, browser }) => {
  await signedIn(page, "agent"); await page.goto("/expenses"); await accessible(page);
  await page.getByLabel("Date de la dépense").fill(isoIn(-1)); await page.getByLabel("Montant").fill("12,50"); await page.getByLabel("Motif").fill(`Train ${k}`); await page.locator("input[type=file]").setInputFiles({ name: "t.png", mimeType: "image/png", buffer: PNG }); await page.getByRole("button", { name: "Envoyer" }).click(); await expect(page.getByText("Dépense envoyée")).toBeVisible();
  const p2 = await (await browser.newContext({ locale: "fr-FR" })).newPage(); await signedIn(p2, "fondateur"); await p2.goto("/manage/expenses"); await accessible(p2);
  const li = p2.locator("li", { hasText: `Train ${k}` }); await li.getByRole("button", { name: "Refuser" }).click(); await expect(li.getByText("Expliquez votre refus.")).toBeVisible(); await li.getByRole("button", { name: "Approuver" }).click(); await expect(li).toHaveCount(0);
  await page.reload(); await expect(page.locator("li", { hasText: `Train ${k}` }).getByText("Validée, à rembourser")).toBeVisible(); await p2.context().close();
});
test("an employee completes a course", async ({ page }) => {
  await signedIn(page, "agent"); await page.goto("/academy"); await accessible(page); await page.getByRole("link", { name: /Consignes d’évacuation/ }).click(); await accessible(page);
  await page.getByLabel("Attendre une confirmation").check(); await page.getByLabel("Oui").check(); await page.getByRole("button", { name: "Valider mes réponses" }).click(); await expect(page.getByText("Moins de 80 %")).toBeVisible();
  await page.getByLabel("Guider les visiteurs").check(); await page.getByLabel("Non").check(); await page.getByRole("button", { name: "Valider mes réponses" }).click(); await expect(page.getByText(/^Suivie le/)).toBeVisible();
});
test("two colleagues talk", async ({ page, browser }) => {
  await signedIn(page, "agent"); await page.goto("/chat"); await accessible(page); const first = page.locator("input[name=user]").first(); await first.check(); await page.getByRole("button", { name: "Ouvrir la conversation" }).click();
  await page.waitForURL(/\/chat\/.+/); await page.getByLabel("Votre message").fill(`Bonjour ${k}`); await page.getByRole("button", { name: "Envoyer" }).click(); await expect(page.getByText(`Bonjour ${k}`)).toBeVisible(); await accessible(page);
  const p2 = await (await browser.newContext({ locale: "fr-FR" })).newPage(); await signedIn(p2, "fondateur"); await p2.goto(page.url()); await expect(p2.getByText(`Bonjour ${k}`)).toHaveCount(0); await p2.context().close();
});
test("recruiting, payroll, training follow-up and settings screens work", async ({ page }) => {
  await signedIn(page, "rh"); await page.goto("/hr/recruiting"); await accessible(page); await page.getByRole("link", { name: /Agent de sécurité de nuit/ }).click(); await expect(page.getByText("Candidat B")).toBeVisible(); await accessible(page);
  const card = page.locator("section", { hasText: "Candidat A" }).last(); await card.getByLabel("Étape").selectOption("rejected"); await card.getByRole("button", { name: "Enregistrer" }).click(); await expect(card.getByText("Expliquez votre refus.")).toBeVisible();
  await page.goto("/manage/academy"); await accessible(page); await expect(page.getByText("Expire bientôt").first()).toBeVisible();
  await signedOut(page); await signedIn(page, "fondateur"); await page.goto("/sales"); await accessible(page); await expect(page.getByText("Gardiennage annuel")).toBeVisible();
  await page.goto("/admin/settings?tab=leave"); await accessible(page); await page.goto("/admin/settings?tab=email"); await accessible(page); await page.getByRole("button", { name: /e-mail d’essai/ }).click(); await expect(page.getByText("Simulation : aucun e-mail n’est parti.")).toBeVisible();
  await signedOut(page); await signedIn(page, "paie"); await page.goto("/hr/payroll"); await accessible(page); const [d] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: "Exporter pour la paie" }).click()]); expect(d.suggestedFilename()).toMatch(/^variables-paie-/);
});
async function signedOut(page: import("@playwright/test").Page) { await page.context().clearCookies(); }
