import * as THREE from 'three';
// Textures procédurales : aucune image externe.
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
const tex = (c, rep = 1, srgb = true) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };

const oakC = cv(1024, 1024, (g, w, h) => {
  g.fillStyle = '#dcb988'; g.fillRect(0, 0, w, h);
  for (let p = 0; p < 4; p++) { const x0 = p * 256, s = rnd() * 30 - 15; g.fillStyle = `rgba(${150 + s},${100 + s},50,.13)`; g.fillRect(x0, 0, 256, h); const cx = x0 + 60 + rnd() * 130;
    for (let i = 0; i < 90; i++) { const x = x0 + rnd() * 256, k = (x - cx) / 128, a = 26 * (1 - Math.min(1, Math.abs(k))); g.strokeStyle = `rgba(${120 + rnd() * 40},${78 + rnd() * 25},${36 + rnd() * 20},${.08 + rnd() * .22})`; g.lineWidth = .6 + rnd() * 1.8; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + a * Math.sign(k), h * .3, x + a * Math.sign(k), h * .7, x, h); g.stroke(); } }
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(90,55,20,${rnd() * .18})`; g.fillRect(rnd() * w, rnd() * h, 1, 5 + rnd() * 18); }
});
const brushC = cv(512, 512, (g, w, h) => { g.fillStyle = '#d5d7da'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const v = 150 + rnd() * 105; g.fillStyle = `rgba(${v},${v},${v + 3},.22)`; g.fillRect(rnd() * w - 100, rnd() * h, 120 + rnd() * 400, 1); } });
const terrC = cv(1024, 1024, (g, w, h) => {
  g.fillStyle = '#e9e6df'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) { const r = 1.5 + rnd() ** 3 * 11; g.fillStyle = ['#0e1f3d', '#1f6fb2', '#cbb088', '#b7b4ad', '#ffffff', '#8fa9bd'][rnd() * 6 | 0]; g.globalAlpha = .75; g.save(); g.translate(rnd() * w, rnd() * h); g.rotate(rnd() * 6); g.beginPath(); const n = 5 + rnd() * 3 | 0; for (let k = 0; k < n; k++) { const a = k / n * 6.283, q = r * (.65 + rnd() * .45); g.lineTo(Math.cos(a) * q, Math.sin(a) * q * .8); } g.fill(); g.restore(); }
  g.globalAlpha = 1; g.strokeStyle = '#c9c6bf'; g.lineWidth = 3; g.strokeRect(0, 0, w, h);
});
const hallC = cv(1024, 1024, (g, w, h) => { g.fillStyle = '#c3c6c6'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const v = 165 + rnd() * 60; g.fillStyle = `rgba(${v},${v},${v - 4},.5)`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1 + rnd() * 3); } g.strokeStyle = '#a9adad'; g.lineWidth = 3; g.strokeRect(0, 0, w, h); g.strokeRect(0, 0, w / 2, h / 2); g.strokeRect(w / 2, h / 2, w / 2, h / 2); });
const knitC = cv(256, 256, (g, w, h) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8) { g.fillStyle = '#b5b5b5'; g.beginPath(); g.ellipse(x + 2, y + 4, 1.6, 4, .5, 0, 7); g.ellipse(x + 6, y + 4, 1.6, 4, -.5, 0, 7); g.fill(); } });
const crustC = cv(256, 256, (g, w, h) => { g.fillStyle = '#c98945'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = ['rgba(120,62,20,.22)', 'rgba(240,196,120,.25)', 'rgba(255,235,200,.18)'][rnd() * 3 | 0]; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 2 + rnd() * 14, 1 + rnd() * 5, rnd() * 3, 0, 7); g.fill(); } });
const compactC = cv(256, 256, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); for (let i = 0; i < 6000; i++) { g.fillStyle = `rgba(0,0,0,${rnd() * .05})`; g.fillRect(rnd() * w, rnd() * h, 2, 2); } });

export const T = { oak: tex(oakC), brush: tex(brushC, 3), terr: tex(terrC, 1 / .9), hall: tex(hallC, 1 / 2.4), knit: tex(knitC, 6, false), crust: tex(crustC), compact: tex(compactC, 2) };

const S = (o) => new THREE.MeshStandardMaterial(o);
export const M = {
  night: S({ color: '#0f2447', roughness: .55, map: T.compact }), med: S({ color: '#1f6fb2', roughness: .5, map: T.compact }),
  oak: S({ map: T.oak, roughness: .6 }), white: S({ color: '#ebebe7', roughness: .4 }), top: S({ color: '#ededea', roughness: .28 }),
  steel: S({ map: T.brush, metalness: .85, roughness: .34 }), alu: S({ map: T.brush, color: '#c9ced4', metalness: .8, roughness: .42 }),
  glass: new THREE.MeshPhysicalMaterial({ color: '#dff0f6', roughness: .04, metalness: 0, transparent: true, opacity: .14, depthWrite: false, envMapIntensity: 1.6, side: THREE.DoubleSide }),
  floor: S({ map: T.terr, roughness: .38 }), black: S({ color: '#1a1d22', roughness: .45 }),
  led: S({ color: '#fff3dc', emissive: '#ffdca6', emissiveIntensity: 2.2 }), carton: S({ color: '#b98f5f', roughness: .9 }), coffee: S({ color: '#3a2114', roughness: .7 }),
  plant: S({ color: '#4d7a4f', roughness: .85 }), yellow: S({ color: '#d9a63a', roughness: .7 }), sign: S({ color: '#fff' }),
  // Matières des produits
  kraft: S({ color: '#c29a68', roughness: .85 }), crust: S({ map: T.crust, roughness: .7 }), crustD: S({ map: T.crust, color: '#e0aa70', roughness: .6 }), cream: S({ color: '#e9dcc3', roughness: .8 }), leaf: S({ color: '#6fa14b', roughness: .7 }), tomato: S({ color: '#c8402f', roughness: .45 }), ham: S({ color: '#e2a19a', roughness: .6 }), egg: S({ color: '#f0c44a', roughness: .5 }), choc: S({ color: '#43261a', roughness: .5 }), orange: S({ color: '#ee9228', roughness: .4 }), berry: S({ color: '#5d2350', roughness: .4 }), cookie: S({ map: T.crust, color: '#f0c896', roughness: .9 }),
  clear: new THREE.MeshPhysicalMaterial({ color: '#eaf6fb', roughness: .05, transparent: true, opacity: .26, depthWrite: false, envMapIntensity: 1.8 }),
  water: new THREE.MeshPhysicalMaterial({ color: '#a9d6ea', roughness: .08, transparent: true, opacity: .55, envMapIntensity: 1.6 }),
  milk: S({ color: '#e8d3b4', roughness: .5 }), crema: S({ color: '#a8672f', roughness: .5 }), tea: S({ color: '#b5702a', roughness: .3 }), lid: S({ color: '#20304c', roughness: .5 }),
  cNight: S({ color: '#142a50', roughness: .95, bumpMap: T.knit, bumpScale: 1.2 }), cMed: S({ color: '#2a78b8', roughness: .95, bumpMap: T.knit, bumpScale: 1.2 }), cWhite: S({ color: '#e4e1d9', roughness: .95, bumpMap: T.knit, bumpScale: 1.2 }), cSand: S({ color: '#d9c39c', roughness: .95, bumpMap: T.knit, bumpScale: 1.2 }), cDark: S({ color: '#0a1830', roughness: 1 }), satin: S({ color: '#17315f', roughness: .32 }),
};
M.kraft.side = M.white.side = THREE.DoubleSide;

// Étiquettes et logos
export function moonPath(g, x, y, r) { g.beginPath(); g.arc(x, y, r, .25 * Math.PI, 1.55 * Math.PI); g.bezierCurveTo(x - r * .55, y - r * .55, x - r * .35, y + r * .75, x + r * .707, y + r * .707); g.fill(); }
export function logoTex(bg, fg, w = 512, h = 256, size = 92, moon = true) {
  return tex(cv(w, h, (g) => { if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); } g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `500 ${size}px Jost, Futura, sans-serif`; try { g.letterSpacing = size * .14 + 'px'; } catch { } g.fillText('RIPOSE', w / 2 + size * .07, moon ? h * .7 : h / 2); if (moon) moonPath(g, w / 2, h * .3, h * .17); }));
}
export const canvasTex = (w, h, f) => tex(cv(w, h, f));
export { rnd };
