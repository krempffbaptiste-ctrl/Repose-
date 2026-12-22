import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { execFileSync } from "node:child_process";

const stamp = Date.now();
const PW = "phrase de passe de test";
const PAGES = ["/", "/mission", "/programmes", "/methode", "/resultats", "/equipe", "/candidater", "/ressources", "/ressources/fixer-son-prix", "/contact", "/mentions-legales", "/confidentialite", "/espace/connexion"];

test("pages publiques : titre, accessibilité, pas de débordement mobile, pas d'erreur console", async ({ page }) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(`${page.url()} ${m.text()}`); });
  for (const p of PAGES) {
    await page.setViewportSize({ width: 1280, height: 900 });
    expect((await page.goto(p))!.status(), p).toBe(200);
    await expect(page.locator("h1")).toHaveCount(1);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${p} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
    await page.setViewportSize({ width: 375, height: 800 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `débordement ${p}`).toBeLessThanOrEqual(375);
    // Un conteneur en overflow:hidden masque un débordement : on vérifie aussi chaque texte.
    expect(await page.evaluate(() => [...document.querySelectorAll("h1 , h1 span, h2, p, a, label, button")].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.right > 376 && !e.closest(".skip"); }).map((e) => e.textContent)), `texte coupé ${p}`).toEqual([]);
  }
  expect(errors).toEqual([]);
});
test("l'administration est fermée aux visiteurs", async ({ page, request }) => {
  for (const p of ["/admin", "/admin/dossiers", "/admin/messages", "/admin/offres", "/espace"]) { await page.goto(p); await expect(page).toHaveURL(/connexion/); }
  expect((await request.get("/admin/export")).headers()["content-type"]).not.toContain("csv");
});
test("candidature, suivi, résultat publié avec accord", async ({ page, browser }) => {
  test.setTimeout(120_000);
  const project = `Atelier fictif ${stamp}`;
  await page.goto("/programmes"); await page.getByRole("link", { name: "Candidater à GROW" }).first().click();
  await expect(page.getByLabel("Programme envisagé")).toHaveValue("GROW");
  await page.getByLabel("Prénom").fill("Camille");
  await page.getByRole("button", { name: "Envoyer ma candidature" }).click();
  await expect(page.getByText("Quelques champs sont à corriger")).toBeVisible();
  await expect(page.getByLabel("Prénom")).toHaveValue("Camille"); // la saisie est conservée
  await page.getByLabel("Nom", { exact: true }).fill("Exemple"); await page.getByLabel("E-mail").fill(`camille-${stamp}@example.org`);
  await page.getByLabel("Nom du projet").fill(project);
  await page.getByLabel("Présentation du projet").fill("Un atelier fictif de réparation d'objets pour les habitants du quartier.");
  await page.getByLabel("Secteur").selectOption("Artisanat et fabrication"); await page.getByLabel("Stade de développement").selectOption("validation");
  await page.getByLabel("Objectifs").fill("Obtenir dix clients réguliers en un an."); await page.getByLabel("Difficultés rencontrées").fill("Je ne sais pas fixer mon prix.");
  await page.getByLabel("Programme envisagé").selectOption("GROW"); await page.getByLabel("Branding").check(); await page.getByLabel(/J'accepte/).check();
  await page.getByRole("button", { name: "Envoyer ma candidature" }).click();
  await expect(page.getByText(/KV-[A-Z0-9]{8}/)).toBeVisible();

  const out = execFileSync("node", ["scripts/create-admin.mjs", `admin-${stamp}@example.org`, "Admin Test"], { encoding: "utf8" });
  const token = out.match(/jeton=(\S+)/)![1];
  const admin = await (await browser.newContext()).newPage();
  await admin.goto(`/espace/activer?jeton=${token}`); await admin.getByLabel("Nouveau mot de passe").fill(PW); await admin.getByLabel("Confirmer le mot de passe").fill(PW);
  await admin.getByRole("button", { name: "Activer mon accès" }).click(); await expect(admin).toHaveURL(/\/admin$/);
  await admin.goto("/admin/dossiers"); await admin.getByRole("link", { name: project }).click();
  await admin.getByRole("button", { name: /Ajouter les livrables/ }).click(); await expect(admin.getByText("Synthèse de diagnostic")).toBeVisible();
  await admin.locator("#status").selectOption("accompagne"); await admin.getByLabel("Entrepreneur pilote").check(); await admin.locator("#notes").fill("NOTE-SECRETE");
  await admin.getByRole("button", { name: "Enregistrer le suivi" }).click(); await expect(admin.getByText(/accompagné depuis/)).toBeVisible();
  await admin.getByRole("button", { name: "Ouvrir l'espace entrepreneur" }).click();
  const link = await admin.locator(".copy code").innerText();

  const client = await (await browser.newContext()).newPage();
  await client.goto(new URL(link).pathname + new URL(link).search); await client.getByLabel("Nouveau mot de passe").fill(PW); await client.getByLabel("Confirmer le mot de passe").fill(PW);
  await client.getByRole("button", { name: "Activer mon accès" }).click(); await expect(client.getByRole("heading", { name: project })).toBeVisible();
  expect(await client.content()).not.toContain("NOTE-SECRETE");
  await client.getByLabel("Sujet").fill("Point sur mes prix"); await client.getByRole("button", { name: "Demander un rendez-vous" }).click(); await expect(client.getByText("Demande enregistrée")).toBeVisible();
  await client.goto("/admin"); await expect(client).toHaveURL(/\/espace$/); // un entrepreneur n'accède pas à l'administration

  await admin.reload(); await admin.getByLabel("Date et heure", { exact: true }).fill("2030-07-15T14:30"); await admin.getByRole("button", { name: "Confirmer", exact: true }).click();
  await expect(admin.getByText(/15 juil. 2030.*14:30/)).toBeVisible(); // heure de Paris, été
  await admin.getByText("Ajouter un résultat").click();
  await admin.getByLabel("Indicateur").fill("Clients actifs"); await admin.getByLabel("Unité").fill("clients"); await admin.getByLabel("Valeur de référence").fill("2"); await admin.getByLabel("Valeur mesurée").fill("7,5"); await admin.getByLabel("Période comparée").fill("Trimestre fictif"); await admin.getByLabel("Pièce justificative").fill("Relevé fictif");
  await admin.getByRole("button", { name: "Ajouter le résultat" }).click(); await admin.getByRole("button", { name: "Marquer comme vérifié" }).click();
  await expect(admin.getByText("En attente de l'accord")).toBeVisible(); await expect(admin.getByRole("button", { name: "Publier sur le site" })).toHaveCount(0);
  await client.goto("/espace"); await client.getByRole("button", { name: "Autoriser la publication" }).click(); await expect(client.getByRole("button", { name: "Retirer mon accord" })).toBeVisible();
  await admin.reload(); await admin.getByRole("button", { name: "Publier sur le site" }).click(); await expect(admin.getByText("Publié", { exact: true })).toBeVisible();
  await page.goto("/resultats"); await expect(page.getByRole("heading", { name: project })).toBeVisible();
  for (const [p, u] of [[admin, "/admin"], [admin, admin.url()], [admin, "/admin/offres"], [client, "/espace"]] as const) { await p.goto(u); expect((await new AxeBuilder({ page: p }).analyze()).violations.map((v) => `${u} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]); }
  if (process.env.SHOTS) { await admin.goto("/admin"); await admin.screenshot({ path: `${process.env.SHOTS}/admin.png`, fullPage: true }); await admin.goto("/admin/dossiers"); await admin.getByRole("link", { name: project }).click(); await admin.waitForLoadState("networkidle"); await admin.screenshot({ path: `${process.env.SHOTS}/dossier.png`, fullPage: true }); await client.screenshot({ path: `${process.env.SHOTS}/espace.png`, fullPage: true }); }
  await client.getByRole("button", { name: "Retirer mon accord" }).click(); await expect(client.getByRole("button", { name: "Autoriser la publication" })).toBeVisible();
  await page.goto("/resultats"); await expect(page.getByRole("heading", { name: project })).toHaveCount(0);
  await admin.goto("/admin/dossiers"); await admin.getByRole("link", { name: project }).click(); await admin.getByText("Supprimer ce dossier").click();
  const ref = (await admin.locator(".row .fine").innerText()).slice(0, 11); await admin.getByLabel(/Saisissez/).fill(ref); await admin.getByRole("button", { name: "Supprimer définitivement" }).click();
  await expect(admin).toHaveURL(/dossiers$/); await expect(admin.getByRole("link", { name: project })).toHaveCount(0);
});
