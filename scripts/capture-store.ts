/**
 * Regenerates the views shown on /store (public/store/*.webp) from the 3D model.
 * Usage: start the app, then `npm run store:capture [out-dir]`. Run it after any layout or model change.
 */
import { mkdirSync } from "node:fs";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const base = process.env.E2E_BASE_URL ?? "http://localhost:3000";
const out = process.argv[2] ?? "public/store";
const evening = process.argv.includes("--evening");
const STOPS = ["facade", "entry", "welcome", "rest", "food", "wellness", "mind", "exit"];
const KEEP = process.argv.includes("--all") ? [...STOPS, "iso", "plan"] : ["facade", "welcome", "rest", "food", "wellness", "mind", "iso"];

async function main() {
  mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  // Reduced motion: stops are reached instantly instead of walking there.
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, reducedMotion: "reduce" });
  page.on("console", (m) => { if (["error", "warning"].includes(m.type()) && !/GPU stall|GL Driver/.test(m.text())) console.log("[browser]", m.text()); });
  page.on("pageerror", (e) => console.log("[pageerror]", e.message));
  await page.context().addCookies([{ name: "ripose_consent", value: "necessary", url: base }]);
  await page.goto(`${base}/store`);
  await page.locator('.rsv[data-state="ready"]').waitFor({ timeout: 90_000 });
  await page.addStyleTag({ content: ".rsv{position:fixed!important;inset:0;height:100vh!important;border-radius:0!important;z-index:9999}.rsv>:not(canvas),nextjs-portal{display:none!important}.rsv{outline:none!important}" });
  const click = (sel: string) => page.evaluate((s) => document.querySelector<HTMLElement>(s)!.click(), sel);
  if (evening) await click(".rsv-top .rsv-group:nth-child(2) .rsv-icon:nth-child(2)");
  for (const id of KEEP) {
    if (STOPS.includes(id)) await click(`.rsv-stops button:nth-child(${STOPS.indexOf(id) + 1})`);
    else await click(`.rsv-top .rsv-group:first-child button:nth-child(${id === "iso" ? 2 : 3})`);
    await page.waitForTimeout(1200);
    await sharp(await page.screenshot()).webp({ quality: 84 }).toFile(`${out}/${id}.webp`);
    console.log(`${out}/${id}.webp`);
  }
  await browser.close();
}
main().catch((e) => { console.error(e); process.exit(1); });
