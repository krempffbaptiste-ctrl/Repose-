// Exporte les logos SVG en PNG transparents (2000 px de large). Usage : node png.js
const { chromium } = require("playwright"); const fs = require("fs"), path = require("path");
(async () => { const dir = path.join(__dirname, "../logo"); const b = await chromium.launch();
  for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".svg"))) {
    const s = fs.readFileSync(path.join(dir, f), "utf8"); const [, w, h] = s.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
    const W = f.includes("logo") ? 2000 : 1024, H = Math.round((W * h) / w);
    const p = await b.newPage({ viewport: { width: W, height: H } });
    await p.setContent(`<style>*{margin:0}svg{display:block;width:${W}px;height:${H}px}</style>${s}`);
    await p.screenshot({ path: path.join(dir, f.replace(".svg", ".png")), omitBackground: true }); await p.close();
  } await b.close(); })();
