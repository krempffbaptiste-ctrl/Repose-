import { createHmac } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";

export const PASSWORD = process.env.DEMO_PASSWORD ?? /^DEMO_PASSWORD=(.+)$/m.exec((() => { try { return readFileSync(".env", "utf8"); } catch { return ""; } })())?.[1] ?? "";
export async function login(page: Page, who: string, password = PASSWORD) {
  await page.goto("/login");
  await page.getByLabel("E-mail professionnel").fill(who.includes("@") ? who : `${who}@demo.example`);
  await page.getByLabel("Mot de passe").fill(password);
  await page.getByRole("button", { name: "Se connecter" }).click();
}
export async function signedIn(page: Page, who: string, password?: string) { await login(page, who, password); await expect(page.getByRole("heading", { name: /^Bonjour/ })).toBeVisible(); }
/** WCAG 2.2 A/AA automated checks (they do not replace a manual accessibility audit). */
export async function accessible(page: Page) {
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(" | ")}`), page.url()).toEqual([]);
}
export const isoIn = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
export const mondayIn = (weeks: number) => { const d = new Date(); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7) + weeks * 7); return d.toISOString().slice(0, 10); };
/** Independent RFC 6238 implementation (what an authenticator app does): it must agree with the server's. */
export function totp(secret: string, at = Date.now()) {
  const bits = [...secret.replace(/\s/g, "")].map((c) => "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".indexOf(c).toString(2).padStart(5, "0")).join("");
  const key = Buffer.from((bits.match(/.{8}/g) ?? []).map((b) => parseInt(b, 2))), msg = Buffer.alloc(8); msg.writeBigUInt64BE(BigInt(Math.floor(at / 30_000)));
  const h = createHmac("sha1", key).update(msg).digest(), o = h[19]! & 15;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}
