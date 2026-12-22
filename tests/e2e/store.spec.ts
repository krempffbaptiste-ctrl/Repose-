import { expect, test, type Page } from "@playwright/test";
import { acceptNecessaryCookies, trackErrors } from "./helpers";

async function open(page: Page) {
  await page.emulateMedia({ reducedMotion: "reduce" }); // stops are reached instantly
  await acceptNecessaryCookies(page);
  await page.goto("/store");
  const viewer = page.locator(".rsv");
  await expect(viewer).toHaveAttribute("data-state", "ready", { timeout: 45_000 });
  return viewer;
}

// Software WebGL on CI machines is slow.
test.describe.configure({ timeout: 120_000 });

test("RIPOSE Store 3D visit: stops, cards, views, light and labels", async ({ page }) => {
  const errs = trackErrors(page);
  const viewer = await open(page);
  await viewer.locator(".rsv-stops").getByRole("button", { name: "REST", exact: true }).click();
  await expect(viewer).toHaveAttribute("data-area", "wellness"); // REST is viewed from the edge of WELLNESS
  await expect(viewer.locator(".rsv-card h3")).toHaveText("REST");
  await viewer.locator(".rsv-card").getByRole("button", { name: "Fermer" }).click();
  await expect(viewer.locator(".rsv-card")).toHaveCount(0);

  await viewer.getByRole("button", { name: "Isométrique" }).click();
  await expect(viewer).toHaveAttribute("data-mode", "iso");
  await viewer.getByRole("button", { name: "Ouvrir la fiche FOOD" }).click();
  await expect(viewer.locator(".rsv-card h3")).toHaveText("FOOD");

  await viewer.getByRole("button", { name: "Masquer les étiquettes" }).click();
  await expect(viewer.locator(".rsv-label")).toHaveCount(0);
  await viewer.getByRole("button", { name: "Passer en éclairage du soir" }).click();
  await expect(viewer.getByRole("button", { name: "Passer en éclairage de jour" })).toBeVisible();

  await viewer.getByRole("button", { name: "Lancer la visite guidée" }).click();
  await expect(viewer).toHaveAttribute("data-mode", "walk");
  await viewer.getByRole("button", { name: "Mettre la visite en pause" }).click();
  await expect(viewer.getByRole("button", { name: "Lancer la visite guidée" })).toBeVisible();

  const download = page.waitForEvent("download");
  await viewer.getByRole("button", { name: "Enregistrer une image" }).click();
  expect((await download).suggestedFilename()).toMatch(/^ripose-store-.+\.png$/);
  errs.expectNone();
});

test("RIPOSE Store 3D visit: keyboard walk and click on a zone in the scene", async ({ page }) => {
  const viewer = await open(page);
  await viewer.locator(".rsv-stops").getByRole("button", { name: "Entrée" }).click();
  await expect(viewer).toHaveAttribute("data-area", "");
  await viewer.focus();
  await page.keyboard.down("ArrowUp"); // walk from the concourse through the entrance to WELCOME
  await expect(viewer).toHaveAttribute("data-area", "welcome", { timeout: 40_000 });
  await page.keyboard.up("ArrowUp");

  await viewer.getByRole("button", { name: "Plan", exact: true }).click();
  await viewer.getByRole("button", { name: "Masquer les étiquettes" }).click();
  const box = (await viewer.locator("canvas").boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2); // centre of the store
  await expect(viewer.locator(".rsv-card h3")).toHaveText("WELCOME");
});

test("RIPOSE Store without WebGL keeps the plan and the views", async ({ page }) => {
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
  await acceptNecessaryCookies(page);
  await page.goto("/store");
  await expect(page.locator(".rsv")).toHaveAttribute("data-state", "failed", { timeout: 30_000 });
  await expect(page.locator(".rsv").getByRole("alert")).toContainText("WebGL");
  await expect(page.getByRole("img", { name: /Vue de dessus/ })).toBeVisible();
  await expect(page.locator(".rsv button")).toHaveCount(0);
});
