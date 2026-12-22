import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { acceptNecessaryCookies, login, trackErrors } from "./helpers";

const P = "/connect/catalogue/ripose-cocoon-";
const PAGES = ["/connect", "/connect/concept", "/connect/catalogue", `${P}essential`, `${P}signature`, `${P}pro`, "/connect/comparer", "/connect/configurateur", "/connect/plateforme", "/connect/solutions/entreprises", "/connect/solutions/universites", "/connect/solutions/etablissements-publics", "/connect/solutions/sante", "/connect/livraison", "/connect/devis", "/connect/contact", "/connect/contact?sujet=demo", "/connect/faq", "/connect/connexion", "/connect/inscription", "/connect/cgv", "/connect/confidentialite"];
const axe = async (page: import("@playwright/test").Page) => {
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  return r.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(" | ")}`);
};
test.beforeEach(async ({ page }) => { await acceptNecessaryCookies(page); });

test.describe("RIPOSE CONNECT public pages", () => {
  for (const path of PAGES) {
    test(`${path} renders, is accessible and fits a phone`, async ({ page }) => {
      const errs = trackErrors(page);
      expect((await page.goto(path))?.status()).toBe(200);
      await expect(page.locator("h1")).toHaveCount(1);
      expect(await axe(page)).toEqual([]);
      await page.setViewportSize({ width: 375, height: 800 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
      errs.expectNone();
    });
  }
  test("dark mode keeps enough contrast", async ({ page }) => {
    await page.context().addCookies([{ name: "ripose_theme", value: "dark", url: "http://localhost:3000" }]);
    for (const path of ["/connect", `${P}pro`, "/connect/configurateur", "/connect/connexion"]) { await page.goto(path); expect(await axe(page), path).toEqual([]); }
  });
  test("prices are indicative, products are not presented as manufactured, and the RIPOSE site is untouched", async ({ page }) => {
    await page.goto(`${P}signature`);
    const main = page.locator("main");
    await expect(main.getByText("Prix indicatif, devis de confirmation").first()).toBeVisible();
    await expect(main.getByText("il n'est pas encore fabriqué")).toBeVisible();
    await expect(main.getByText("image non contractuelle").first()).toBeVisible();
    await expect(main.getByText(/en stock|certifié/i)).toHaveCount(0);
    await page.goto("/");
    await expect(page.locator("header").getByText("CONNECT", { exact: true })).toHaveCount(0);
  });
  test("every internal link of the site works", async ({ page, request }) => {
    const links = new Set<string>();
    for (const path of ["/connect", "/connect/catalogue", `${P}pro`, "/connect/solutions/sante", "/connect/livraison", "/connect/plateforme"]) {
      await page.goto(path);
      for (const h of await page.locator("a[href^='/']").evaluateAll((a) => a.map((x) => x.getAttribute("href")!))) links.add(h.split("#")[0]!);
    }
    for (const h of links) expect((await request.get(h)).status(), h).toBe(200);
  });
});

test("configurator: several models, options, quote sent, tracked by secret link only", async ({ page, browser }) => {
  const errs = trackErrors(page);
  await page.goto("/connect/configurateur?modele=ripose-cocoon-essential");
  const main = page.locator("main"), next = main.getByRole("button", { name: "Continuer" });
  await main.locator("label", { hasText: "RIPOSE COCOON PRO" }).click();
  await next.click();
  await main.getByLabel("Quantité pour RIPOSE COCOON ESSENTIAL").fill("3");
  await main.getByRole("button", { name: /Ajouter .* PRO/ }).click();
  await next.click();
  await main.locator("label", { hasText: "Location" }).click();
  await expect(page.getByRole("complementary").getByText(/465/).first()).toBeVisible(); // 3 × 69 + 2 × 129
  await page.reload(); // the configuration is kept, back at step 1
  await expect(main.getByRole("checkbox", { name: "RIPOSE COCOON PRO" })).toBeChecked();
  for (let i = 0; i < 3; i++) await next.click();
  await main.getByRole("group", { name: "RIPOSE COCOON ESSENTIAL" }).getByText("Marquage à votre logo").click();
  expect(await axe(page)).toEqual([]);
  await next.click();
  await next.click(); // required details are missing: the browser stays on this step
  await expect(main.getByLabel("Établissement *")).toBeFocused();
  await main.getByLabel("Établissement *").fill("Établissement E2E (fictif)");
  await main.getByLabel("Nom du responsable *").fill("Test E2E");
  await main.getByLabel("Adresse électronique professionnelle *").fill(`e2e-${Date.now()}@test.ripose.ai`);
  await main.locator("summary").click();
  expect(await axe(page)).toEqual([]);
  await next.click();
  await expect(main.getByText("La commande directe n'est pas ouverte pour cette sélection")).toBeVisible();
  await expect(main.getByRole("button", { name: /^Commander/ })).toHaveCount(0);
  expect(await axe(page)).toEqual([]);
  await main.getByLabel(/J'accepte/).check();
  await main.getByRole("button", { name: "Demander un devis" }).click();
  await page.waitForURL(/\/connect\/devis\/DEV-\d{4}-\d+\?k=/);
  await expect(main.getByText("Votre demande est envoyée")).toBeVisible();
  await expect(main.getByText("RIPOSE COCOON PRO")).toBeVisible();
  expect(await axe(page)).toEqual([]);
  errs.expectNone();
  const stranger = await (await browser.newContext()).newPage();
  expect((await stranger.goto(page.url().split("?")[0]!))?.status()).toBe(404);
});

test("short quote and call-back forms", async ({ page }) => {
  await page.goto("/connect/devis?modele=ripose-cocoon-signature&secteur=university");
  const main = page.locator("main");
  await expect(main.locator("#segment")).toHaveValue("university");
  const fill = async () => { await main.locator("#establishment").fill("Test E2E (fictif)"); await main.locator("#contactName").fill("Test"); await main.locator("#email").fill(`e2e-${Date.now()}@test.ripose.ai`); await main.locator("#consent").check(); };
  await main.locator("#qty_ripose-cocoon-signature").fill("0");
  await fill();
  await main.getByRole("button", { name: "Envoyer ma demande" }).click();
  await expect(main.getByRole("alert")).toContainText("Quantités"); // says what to correct, and keeps the typed text
  await expect(main.locator("#establishment")).toHaveValue("Test E2E (fictif)");
  await main.locator("#qty_ripose-cocoon-signature").fill("2");
  await main.getByRole("button", { name: "Envoyer ma demande" }).click();
  await page.waitForURL(/\/connect\/devis\/DEV-/);
  await expect(main.getByText(/4\s?580/).first()).toBeVisible();
  await page.goto("/connect/contact?sujet=rappel");
  await fill();
  await main.locator("#phone").fill("+33 1 00 00 00 00");
  await main.getByRole("button", { name: "Envoyer" }).click();
  await page.waitForURL(/\/connect\/devis\/DEV-/);
});

test("customer space: sections, booking a slot, maintenance request", async ({ page }) => {
  await login(page, "corporate@demo.ripose.ai", "/connect/espace");
  const main = page.locator("main"), errs = trackErrors(page);
  await expect(main.getByText(/fictif/i).first()).toBeVisible();
  for (const s of ["", "/devis", "/commandes", "/factures", "/contrats", "/cocons", "/maintenance", "/etablissement", "/utilisateurs"]) {
    expect((await page.goto(`/connect/espace${s}`))?.status()).toBe(200);
    await expect(page.locator("h1")).toHaveCount(1);
    expect(await axe(page), s).toEqual([]);
  }
  const day = new Date(Date.now() + 5 * 86_400_000).toISOString().slice(0, 10);
  await page.goto(`/connect/espace/cocons?jour=${day}`);
  const list = main.getByRole("list", { name: /Cocon Démo 1/ });
  await list.getByRole("button", { name: /^Réserver/ }).last().click();
  const mine = list.getByRole("button", { name: /^Annuler/ });
  await expect(mine).toHaveCount(1);
  await mine.click();
  await expect(mine).toHaveCount(0);
  await page.goto("/connect/espace/maintenance");
  await main.locator("#description").fill("Test E2E : roulette à resserrer.");
  await main.getByRole("button", { name: "Envoyer la demande" }).click();
  await expect(main.getByText(/SAV-\d{4}-\d+ envoyée/)).toBeVisible();
  errs.expectNone();
});

test("a plain member has no access to commercial sections; the admin is closed to customers", async ({ page }) => {
  await login(page, "client@demo.ripose.ai", "/connect/espace");
  await expect(page.getByRole("link", { name: "Factures" })).toHaveCount(0);
  await page.goto("/connect/espace/factures");
  await expect(page).toHaveURL(/\/connect\/espace$/);
  await page.goto("/admin/connect");
  await expect(page).toHaveURL(/\/forbidden/);
});

test("administration: every section, pricing and sending a quote", async ({ page }) => {
  await login(page, "admin@demo.ripose.ai", "/admin/connect");
  const main = page.locator("main"), errs = trackErrors(page);
  for (const s of ["", "/quotes", "/orders", "/products", "/products/new", "/options", "/customers", "/contracts", "/service", "/settings"]) {
    expect((await page.goto(`/admin/connect${s}`))?.status()).toBe(200);
    expect(await axe(page), s).toEqual([]);
  }
  await page.goto("/admin/connect/customers");
  await main.getByRole("link", { name: "Entreprise Démo SAS (fictive)" }).click();
  await expect(main.getByText("Cocon Démo 1")).toBeVisible();
  await page.goto("/admin/connect/products");
  await main.getByRole("link", { name: "RIPOSE COCOON PRO" }).click();
  await main.locator("input[name=orderable]").check();
  await main.getByRole("button", { name: "Enregistrer" }).click();
  await expect(main.getByRole("alert")).toContainText("disponible"); // a concept can never be opened to orders
  await page.goto("/admin/connect/quotes?status=new&kind=quote");
  await main.getByRole("table").getByRole("link").first().click();
  await expect(main.getByText("proposition indicative")).toBeVisible();
  for (const i of await main.locator("input[name^=line_]").all()) if (!(await i.inputValue())) await i.fill("100");
  await main.locator("#shipping").fill("250");
  await main.getByRole("button", { name: "Envoyer le devis" }).click();
  await expect(main.getByRole("button", { name: "Mettre à jour et renvoyer" })).toBeVisible();
  const csv = await page.request.get("/admin/connect/export");
  expect(csv.headers()["content-type"]).toContain("text/csv");
  errs.expectNone();
});
