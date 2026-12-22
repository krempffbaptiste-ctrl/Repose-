// Construit la démonstration autonome dans dist-artifact/ (HTML, JS, CSS, polices, photos).
import { build } from "esbuild"; import { execFileSync } from "node:child_process"; import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
const out = "dist-artifact"; rmSync(out, { recursive: true, force: true }); mkdirSync(out);
await build({ entryPoints: ["src/artifact/main.tsx"], bundle: true, outfile: `${out}/app.js`, format: "iife", jsx: "automatic", target: "es2022", minifySyntax: true, minifyWhitespace: true, define: { "process.env.NODE_ENV": '"production"', "process.env.NEXT_PUBLIC_APP_MODE": '"demo"', "process.env.NEXT_PUBLIC_PHOTOS": '"photos/"' } });
execFileSync("npx", ["@tailwindcss/cli", "-i", "src/club/styles.css", "-o", `${out}/app.css`], { stdio: "ignore" });
let faces = ""; mkdirSync(`${out}/fonts`);
for (const [pkg, axis, family, weight] of [["inter", "wght", "Inter Variable", "100 900"], ["bodoni-moda", "opsz", "Bodoni Moda Variable", "400 900"]]) for (const s of ["latin", "latin-ext"]) { const n = `${pkg}-${s}-${axis}-normal.woff2`; cpSync(`node_modules/@fontsource-variable/${pkg}/files/${n}`, `${out}/fonts/${n}`); faces += `@font-face{font-family:"${family}";src:url(fonts/${n}) format("woff2");font-weight:${weight};font-display:swap;unicode-range:${s === "latin" ? "U+0-FF,U+131,U+152-153,U+2BB-2BC,U+2C6,U+2DA,U+2DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212" : "U+100-130,U+132-151,U+154-2BA,U+1E00-1E9F,U+20A0-20AB,U+20AD-20C0"}}\n`; }
writeFileSync(`${out}/app.css`, faces + readFileSync(`${out}/app.css`, "utf8")); cpSync("public/photos", `${out}/photos`, { recursive: true });
writeFileSync(`${out}/index.html`, `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><title>SUDORA Club</title>
<meta name="claude:search" content="Site interactif en français d'un club d'entrepreneurs du Sud de la France, en démonstration. On y parcourt un calendrier de rencontres, six divisions (réseau, événements, formation, business, média, partenaires) et un simulateur de commission, on s'inscrit en six étapes, puis on utilise un espace membre, un espace partenaire et une administration avec CRM et suivi des contrats. Style bleu nuit et ivoire, titres Bodoni, photos de Marseille. Maquette fonctionnelle, plateforme communautaire, SaaS.">
<meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="app.css"></head>
<body><div id="app"><p style="padding:20vh 24px;text-align:center;font:600 1.1rem system-ui">SUDORA, chargement du club…</p></div><script src="app.js"></script></body></html>
`); console.log("dist-artifact prêt");
