/* Prepare les tuiles des villes : node outils/villes.mjs [ville ...]  (utilise curl, donc le proxy du systeme) */
import { execFile } from "node:child_process"; import { inflateSync } from "node:zlib"; import { mkdirSync, writeFileSync } from "node:fs";
import { fabriquer, lngX, latY } from "../tuiles.js";
export const VILLES = { marseille: [43.2958, 5.3745], nice: [43.6970, 7.2700], paris: [48.8590, 2.3440], bordeaux: [44.8410, -0.5740], lyon: [45.7600, 4.8350], londres: [51.5090, -0.1200], "new-york": [40.7560, -73.9850], tokyo: [35.6790, 139.7660], dubai: [25.1960, 55.2740], geneve: [46.2050, 6.1450], barcelone: [41.3870, 2.1720], rome: [41.8980, 12.4780], toulouse: [43.6045, 1.4440], lille: [50.6365, 3.0635], strasbourg: [48.5820, 7.7500], nantes: [47.2140, -1.5560], montpellier: [43.6085, 3.8800], "los-angeles": [34.0490, -118.2530], singapour: [1.2840, 103.8550], sydney: [-33.8610, 151.2110] };
const dors = (ms) => new Promise((r) => setTimeout(r, ms));
const octets = async (u) => { for (let k = 0; ; k++) try { return await new Promise((ok, ko) => execFile("curl", ["-sSfL", "-m", "45", u], { encoding: "buffer", maxBuffer: 1e9 }, (e, o) => e ? ko(new Error(e.message.slice(-160))) : ok(o.buffer.slice(o.byteOffset, o.byteOffset + o.length)))); } catch (e) { if (k > 3) throw e; await dors(800 * (k + 1)); } };
function png(buf) { // PNG 8 bits non entrelace, vers RGBA
  const b = Buffer.from(buf); let i = 8, w, h, c; const id = [];
  while (i < b.length) { const n = b.readUInt32BE(i), t = b.toString("latin1", i + 4, i + 8), d = b.subarray(i + 8, i + 8 + n); if (t === "IHDR") { w = d.readUInt32BE(0); h = d.readUInt32BE(4); c = d[9] === 6 ? 4 : 3; } if (t === "IDAT") id.push(d); i += n + 12; }
  const r = inflateSync(Buffer.concat(id)), L = w * c, o = Buffer.alloc(L * h), data = new Uint8Array(w * h * 4).fill(255);
  for (let y = 0; y < h; y++) { const f = r[y * (L + 1)]; for (let x = 0; x < L; x++) { const a = x >= c ? o[y * L + x - c] : 0, u = y ? o[(y - 1) * L + x] : 0, q = x >= c && y ? o[(y - 1) * L + x - c] : 0; let p = 0; if (f === 1) p = a; else if (f === 2) p = u; else if (f === 3) p = (a + u) >> 1; else if (f === 4) { const e = a + u - q, A = Math.abs(e - a), B = Math.abs(e - u), C = Math.abs(e - q); p = A <= B && A <= C ? a : B <= C ? u : q; } o[y * L + x] = r[y * (L + 1) + 1 + x] + p; } }
  for (let k = 0; k < w * h; k++) for (let j = 0; j < 3; j++) data[k * 4 + j] = o[k * c + j];
  return { data, width: w };
}
const ofm = JSON.parse(Buffer.from(await octets("https://tiles.openfreemap.org/planet"))).tiles[0], R = new URL("../data/", import.meta.url).pathname;
for (const v of process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(VILLES)) {
  const [lat, lng] = VILLES[v], X = Math.round(lngX(lng)) - 1, Y = Math.round(latY(lat)) - 1; mkdirSync(R + "t", { recursive: true });
  await Promise.all([0, 1, 2, 3].map(async (k) => { const x = X + k % 2, y = Y + (k >> 1), T = await fabriquer(x, y, { octets, png, ofm, journal: (m) => console.log("  !", v, m) });
    const s = JSON.stringify(T); writeFileSync(`${R}t/${x}-${y}.json`, s); console.log(v, x, y, (s.length / 1e6).toFixed(2) + " Mo", "bat", T.b.length, "rues", T.r.length, "ponts", T.r.filter((r) => r.z).length, "arbres", T.t.length / 3, "eau", T.w.length, JSON.stringify(T.src)); }));
}
