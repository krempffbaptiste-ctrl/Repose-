import { expect, test } from "@playwright/test";
import { accessible, isoIn, mondayIn, PASSWORD, signedIn, totp } from "./helpers";

test("from hiring to first login, two-step verification and terminal", async ({ browser }) => {
  test.setTimeout(120_000);
  const email = `e2e.${Date.now()}@demo.example`, pass = "Une phrase de passe solide 42", hrPage = await (await browser.newContext({ locale: "fr-FR" })).newPage();
  await signedIn(hrPage, "rh"); await hrPage.goto("/hr/employees/new"); await accessible(hrPage); const f = (n: string) => hrPage.locator(`[name=${n}]`);
  await f("firstName").fill("Recrue"); await f("lastName").fill("Fictive"); await f("workEmail").fill(email); await f("jobTitle").fill("Agent de sécurité"); await f("jobFamily").selectOption("security"); await f("unitId").selectOption({ label: await hrPage.locator("[name=unitId] option", { hasText: "Surveillance" }).innerText().catch(() => "") || "Surveillance" }).catch(async () => { await f("unitId").selectOption((await hrPage.locator("[name=unitId] option", { hasText: "Surveillance" }).getAttribute("value"))!); });
  await f("hireDate").fill(isoIn(0)); await f("contractType").selectOption("fixed_term"); await f("contractEnd").fill(isoIn(60)); await hrPage.locator("main form button[type=submit]").last().click();
  const link = await hrPage.locator("code", { hasText: "/set-password?token=" }).innerText();

  const ctx = await browser.newContext({ locale: "fr-FR" }), me = await ctx.newPage(); await me.goto(link); await me.getByLabel("Nouveau mot de passe").fill(pass); await me.getByLabel("Confirmer le mot de passe").fill(pass); await me.getByRole("button", { name: "Enregistrer" }).click(); await expect(me).toHaveURL(/login/);
  await signedIn(me, email, pass); await expect(me.getByRole("link", { name: "Collaborateurs", exact: true })).toHaveCount(0); await me.goto(link); // a used link must not work twice
  if (await me.getByLabel("Nouveau mot de passe").isVisible()) { await me.getByLabel("Nouveau mot de passe").fill(pass); await me.getByLabel("Confirmer le mot de passe").fill(pass); await me.getByRole("button", { name: "Enregistrer" }).click(); await expect(me.getByRole("status")).toContainText(/lien/i); }

  await me.goto("/profile"); const number = (await me.getByText(/^RT-\d{6}$/).first().innerText()); await me.locator("[name=pin]").fill("483920"); await me.locator("form", { has: me.locator("[name=pin]") }).getByRole("button").click(); await expect(me.getByText("Enregistré", { exact: true })).toBeVisible();
  await me.goto("/profile/security?setup=1"); const secret = await me.locator("code").innerText(); await me.locator("[name=code]").fill(totp(secret)); await me.getByRole("button", { name: /Activer/ }).click(); await expect(me.getByText("Actif", { exact: true })).toBeVisible();
  const again = await (await browser.newContext({ locale: "fr-FR" })).newPage(); await again.goto("/login"); await again.getByLabel("E-mail professionnel").fill(email); await again.getByLabel("Mot de passe").fill(pass); await again.getByRole("button", { name: "Se connecter" }).click(); await expect(again).toHaveURL(/mfa/); await again.goto("/planning"); await expect(again).toHaveURL(/login|mfa/); await again.goto("/mfa");
  await again.locator("[name=code]").fill("000000"); await again.getByRole("button", { name: "Confirmer" }).click(); await expect(again.getByRole("status")).not.toBeEmpty(); await again.locator("[name=code]").fill(totp(secret, Date.now() + 30_000)); await again.getByRole("button", { name: "Confirmer" }).click(); await expect(again.getByRole("heading", { name: /^Bonjour/ })).toBeVisible();

  const adm = await (await browser.newContext({ locale: "fr-FR" })).newPage(); await signedIn(adm, "fondateur"); await adm.goto("/admin/settings?tab=kiosks"); const form = adm.locator("form", { has: adm.locator("[name=name]") }); await form.locator("[name=name]").fill("Entrée"); await form.locator("[name=unitId]").selectOption((await form.locator("option", { hasText: "Site démo Paris Nord" }).getAttribute("value"))!); await form.getByRole("button").click(); const key = await adm.locator("code.select-all").first().innerText();
  const term = await (await browser.newContext({ locale: "fr-FR" })).newPage(); await term.goto("/kiosk"); await term.getByLabel("Clé du terminal").fill(key); await term.getByRole("button", { name: "Activer ce terminal" }).click(); const tap = async (s: string) => { for (const d of s) await term.getByRole("button", { name: d, exact: true }).click(); };
  await tap(String(Number(number.slice(3)))); await term.getByRole("button", { name: "Code →" }).click(); await tap("483920"); await term.getByRole("button", { name: "Prendre mon service" }).click(); await expect(term.getByRole("status")).toContainText("Recrue"); await accessible(term);
});

test("a manager plans, publishes, and the employee sees the shift", async ({ browser }) => {
  const m = await (await browser.newContext({ locale: "fr-FR" })).newPage(); await signedIn(m, "chef.equipe"); const day = mondayIn(6 + Math.floor(Math.random() * 40)); await m.goto(`/manage/planning?week=${day}&new=${day}`);
  await m.locator("[name=employeeId]").selectOption((await m.locator("[name=employeeId] option", { hasText: "Yanis Demoulin" }).getAttribute("value"))!); await m.locator("[name=start]").fill("08:15"); await m.locator("[name=end]").fill("15:45"); await m.locator("#edit").getByRole("button", { name: "Enregistrer" }).click(); await expect(m.getByRole("link", { name: /08:15/ })).toBeVisible();
  const a = await (await browser.newContext({ locale: "fr-FR" })).newPage(); await signedIn(a, "agent"); await a.goto(`/planning?date=${day}`); await expect(a.getByText(/08:15/)).toHaveCount(0);
  await m.getByRole("button", { name: "Publier la semaine" }).click(); await expect(m.getByText(/Services publiés : 1/)).toBeVisible(); await a.reload(); await expect(a.getByText(/08:15/).first()).toBeVisible(); const ics = await a.request.get("/api/export/planning.ics"); expect(ics.headers()["content-type"]).toContain("text/calendar"); expect(await ics.text()).toContain("BEGIN:VCALENDAR");
});
test("management, HR and administration pages are accessible", async ({ browser }) => {
  test.setTimeout(120_000);
  await Promise.all(Object.entries({ "chef.equipe": ["/", "/manage/planning", `/manage/planning?week=${mondayIn(1)}&new=${mondayIn(1)}`, "/manage/time", "/manage/leave"], rh: ["/hr/employees", "/hr/contracts", "/org"], fondateur: ["/manage/dashboard", "/admin/accounts", "/admin/org", "/admin/settings", "/admin/settings?tab=leave", "/admin/settings?tab=workflows", "/admin/settings?tab=kiosks", "/admin/audit"] }).map(async ([who, paths]) => {
    const p = await (await browser.newContext({ locale: "fr-FR" })).newPage(); await signedIn(p, who); for (const x of paths) { expect((await p.goto(x))!.status(), x).toBe(200); await expect(p).not.toHaveURL(/forbidden/); await accessible(p); }
    if (who === "rh") { await p.goto("/hr/employees"); const h = await p.locator("tbody a").first().getAttribute("href"); for (const tab of ["file", "contracts", "documents", "leave", "history"]) { await p.goto(`${h}?tab=${tab}`); await accessible(p); } }
  }));
});
test("interface in English", async ({ browser }) => {
  const p = await (await browser.newContext({ locale: "en-GB" })).newPage(); await p.goto("/login"); await expect(p.getByRole("heading", { name: "Sign in" })).toBeVisible(); await expect(p.locator("html")).toHaveAttribute("lang", "en");
});
test("REST API v1", async ({ request }) => {
  expect((await request.get("/api/v1/me")).status()).toBe(401); expect((await request.get("/api/cron/tick")).status()).toBe(401);
  const l = await request.post("/api/v1/auth/login", { data: { email: "vendeur@demo.example", password: PASSWORD } }); expect(l.status()).toBe(200); const h = { authorization: `Bearer ${(await l.json()).token}` };
  expect((await (await request.get("/api/v1/me", { headers: h })).json()).email).toBe("vendeur@demo.example"); expect((await request.get("/api/v1/me/shifts", { headers: h })).status()).toBe(200); expect((await request.post("/api/v1/me/leave", { headers: h, data: { type: "nope" } })).status()).toBe(422); expect((await request.post("/api/v1/me/clock", { headers: h, data: { kind: "break_end" } })).status()).toBe(422);
  await request.post("/api/v1/auth/logout", { headers: h }); expect((await request.get("/api/v1/me", { headers: h })).status()).toBe(401); expect((await (await request.get("/api/v1/openapi.json")).json()).openapi).toBe("3.1.0");
  const page = await request.get("/login"); expect(page.headers()["content-security-policy"]).toContain("nonce-"); expect(page.headers()["x-frame-options"] ?? page.headers()["content-security-policy"]).toMatch(/DENY|frame-ancestors/);
});
