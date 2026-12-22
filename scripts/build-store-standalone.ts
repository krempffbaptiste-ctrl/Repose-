/** Bundles the 3D visit into one HTML file that opens in any browser. Usage: npm run store:standalone [output.html] */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { build } from "esbuild";

const out = process.argv[2] ?? "dist/ripose-store-3d.html";
const PAGE_CSS = `*{box-sizing:border-box}body{margin:0;background:#f8f7f4;color:#13254a;font-family:Inter,system-ui,-apple-system,"Segoe UI",sans-serif}main{display:flex;flex-direction:column;gap:12px;height:100dvh;min-height:620px;padding:14px}header{display:flex;justify-content:space-between;align-items:center;gap:12px}h1{margin:0;font-size:clamp(18px,2.4vw,26px);letter-spacing:-.01em;text-wrap:balance}header div{display:flex;gap:4px}header button{font:inherit;font-size:14px;min-width:42px;min-height:36px;border:1px solid #c9cfda;border-radius:10px;background:none;color:inherit;cursor:pointer}header button[aria-pressed=true]{background:#13254a;color:#fff}main>p{margin:0;font-size:13px;line-height:1.45;color:#4a5366}main>.rsv{flex:1;height:auto;min-height:0}`;

async function main() {
  const r = await build({
    entryPoints: ["src/components/store/standalone.tsx"], bundle: true, minify: true, write: false, outdir: "x", format: "iife", target: "es2022", jsx: "automatic",
    define: { "process.env.NODE_ENV": '"production"' }, legalComments: "none", logLevel: "warning",
  });
  const js = r.outputFiles.find((f) => f.path.endsWith(".js"))!.text.replaceAll("</script", "<\\/script");
  const css = r.outputFiles.find((f) => f.path.endsWith(".css"))!.text;
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>RIPOSE Store — visite 3D du concept</title>
<meta name="claude:search" content="Interactive 3D walk-through of the RIPOSE Store concept, a 12 by 8 metre multi-service store for airports and stations. Visitors walk, follow a guided tour, switch to isometric or plan view and open a card for each zone: WELCOME, REST, FOOD, WELLNESS, MIND. Navy, pale wood and warm light. Virtual tour, maquette 3D, visite virtuelle.">
<style>${PAGE_CSS}${css}</style>
</head>
<body><div id="root"></div><script>${js}</script></body>
</html>
`);
  console.log(`${out} (${Math.round((js.length + css.length) / 1024)} kB)`);
}
main().catch((e) => { console.error(e); process.exit(1); });
