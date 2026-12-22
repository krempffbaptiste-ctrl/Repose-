// Contrôles de cohérence du modèle : surface, collisions, circulations, références.
import { ELEMENTS, ZONES, zoneArea, TURN, PLACES, byId, bbox } from '../js/model.js';
import { PRODUCTS, EQUIP } from '../js/data.js';
let bad = 0; const ok = (t, m) => { if (!t) bad++; console.log((t ? 'OK   ' : 'ÉCHEC') + ' ' + m); };
const total = Object.keys(ZONES).reduce((a, k) => a + zoneArea(k), 0);
ok(Math.abs(total - 20) < 1e-9, `zones = ${total} m²`);
const R = Object.entries(ZONES).flatMap(([k, z]) => z.r.map(r => [k, ...r]));
const ov = (a, b) => a[1] < b[1] + b[3] && b[1] < a[1] + a[3] && a[2] < b[2] + b[4] && b[2] < a[2] + a[4];
ok(!R.some((a, i) => R.some((b, j) => j > i && ov(a, b))), 'zones sans recouvrement');
const out = ELEMENTS.filter(e => e.id !== 'ENS').flatMap(e => e.parts.filter(p => p.x < 0 || p.y < 0 || p.x + p.w > 5000 || p.y + p.d > 4006).map(() => e.id));
ok(!out.length, 'éléments dans 5000 × 4000 ' + out);
const clash = [];
for (let i = 0; i < ELEMENTS.length; i++) for (let j = i + 1; j < ELEMENTS.length; j++) for (const p of ELEMENTS[i].parts) for (const q of ELEMENTS[j].parts) {
  const f = (a, w, b, v) => Math.min(a + w, b + v) - Math.max(a, b); const x = f(p.x, p.w, q.x, q.w), y = f(p.y, p.d, q.y, q.d), z = f(p.z, p.h, q.z, q.h);
  if (Math.min(x, y, z) > 8) clash.push(`${ELEMENTS[i].id}/${ELEMENTS[j].id} ${x}×${y}×${z}`);
}
ok(!clash.length, 'collisions > 8 mm : ' + (clash.join(' ; ') || 'aucune'));
const low = ELEMENTS.filter(e => e.id !== 'SOL').flatMap(e => e.parts.filter(p => p.z < 2000).map(p => ({ ...p, id: e.id })));
const hit = low.filter(p => { const dx = Math.max(p.x - TURN.x, 0, TURN.x - p.x - p.w), dy = Math.max(p.y - TURN.y, 0, TURN.y - p.y - p.d); return Math.hypot(dx, dy) < TURN.r - 1; });
ok(!hit.length, 'rotation Ø1500 libre ' + hit.map(p => p.id));
const free = (n, x, y, w, d) => { const h = low.filter(p => p.x < x + w && x < p.x + p.w && p.y < y + d && y < p.y + p.d); ok(!h.length, `${n} libre ${w} × ${d} ` + [...new Set(h.map(p => p.id))]); };
free('allée de service', 80, 750, 3020, 1000); free('passage réserve', 80, 1750, 900, 700); free('allée réserve', 130, 3130, 2900, 760); free('accès boissons', 3500, 2100, 1070, 830);
ok(PRODUCTS.every(p => PLACES.some(q => q.pid === p.id && q.el === p.el)), '27 produits exposés dans leur meuble : ' + PRODUCTS.length);
ok(EQUIP.every(e => byId[e.el]), 'équipements reliés à un élément');
console.log('puissance installée', EQUIP.reduce((a, e) => a + e.q * e.kw, 0).toFixed(2), 'kW ;', PLACES.length, 'articles ;', ELEMENTS.reduce((a, e) => a + e.parts.length, 0), 'pièces');
process.exit(bad ? 1 : 0);
