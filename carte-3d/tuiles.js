/* Fabrique une tuile de ville (zoom 14, environ 1,7 km en France) a partir de sources ouvertes.
   Le meme code tourne dans Node (villes preparees) et dans le navigateur (n'importe ou dans le monde).
   Coordonnees d'une tuile : entiers de 0 (ouest/nord) a U (est/sud). Hauteurs en metres. */
export const U = 16384, ZT = 14, ND = 129;
const PI = Math.PI, RT = 6378137, TOUR = 2 * PI * RT;
export const lngX = (lng, z = ZT) => (lng + 180) / 360 * 2 ** z;
export const latY = (lat, z = ZT) => (1 - Math.asinh(Math.tan(lat * PI / 180)) / PI) / 2 * 2 ** z;
export const xLng = (x, z = ZT) => x / 2 ** z * 360 - 180;
export const yLat = (y, z = ZT) => Math.atan(Math.sinh(PI * (1 - 2 * y / 2 ** z))) * 180 / PI;
export const metres = (y) => TOUR / 2 ** ZT * Math.cos(yLat(y + .5) * PI / 180); // cote de la tuile
export const enFrance = (lat, lng) => lat > 41.3 && lat < 51.1 && lng > -5.2 && lng < 9.6;

/* --- Lecture minimale du format Mapbox Vector Tile --- */
function pbf(b, i, fin, f) {
  const vi = () => { let r = 0, m = 1, c; do { c = b[i++]; r += (c & 127) * m; m *= 128; } while (c > 127); return r; };
  while (i < fin) { const t = vi(), w = t & 7; let a = i, z; if (w === 0) { const n = vi(); f(t >> 3, n, 0, 0); } else { if (w === 2) { const n = vi(); a = i; z = i + n; } else z = i + (w === 5 ? 4 : 8); f(t >> 3, 0, a, z); i = z; } }
}
const varints = (b, i, fin) => { const r = []; while (i < fin) { let v = 0, m = 1, c; do { c = b[i++]; v += (c & 127) * m; m *= 128; } while (c > 127); r.push(v); } return r; };
export function lireMVT(buf) {
  const b = new Uint8Array(buf), dv = new DataView(b.buffer, b.byteOffset, b.byteLength), txt = new TextDecoder(), out = {};
  pbf(b, 0, b.length, (n, _, a, z) => {
    if (n !== 3) return;
    let nom = "", ext = 4096; const cles = [], vals = [], fs = [];
    pbf(b, a, z, (n, v, a, z) => {
      if (n === 1) nom = txt.decode(b.subarray(a, z)); else if (n === 5) ext = v; else if (n === 3) cles.push(txt.decode(b.subarray(a, z))); else if (n === 2) fs.push([a, z]);
      else if (n === 4) pbf(b, a, z, (n, v, a, z) => vals.push(n === 1 ? txt.decode(b.subarray(a, z)) : n === 2 ? dv.getFloat32(a, true) : n === 3 ? dv.getFloat64(a, true) : n === 6 ? (v % 2 ? -(v + 1) / 2 : v / 2) : v));
    });
    out[nom] = fs.map(([a, z]) => {
      const p = {}; let type = 0, g = [];
      pbf(b, a, z, (n, v, a, z) => { if (n === 3) type = v; else if (n === 2) { const t = varints(b, a, z); for (let i = 0; i < t.length; i += 2) p[cles[t[i]]] = vals[t[i + 1]]; } else if (n === 4) g = varints(b, a, z); });
      const parts = []; let x = 0, y = 0, i = 0, cur;
      while (i < g.length) { const c = g[i] & 7, k = g[i++] >> 3; if (c === 7) continue; for (let j = 0; j < k; j++) { const dx = g[i++], dy = g[i++]; x += dx % 2 ? -(dx + 1) / 2 : dx / 2; y += dy % 2 ? -(dy + 1) / 2 : dy / 2; if (c === 1) parts.push(cur = []); cur.push([x / ext * U, y / ext * U]); } }
      return { type, p, parts };
    });
  });
  return out;
}

/* --- Geometrie --- */
const aire = (r) => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return a / 2; };
const centre = (r) => { let x = 0, y = 0; for (const p of r) { x += p[0]; y += p[1]; } return [x / r.length, y / r.length]; };
function simplifier(p, tol) {
  if (p.length < 3) return p;
  const [ax, ay] = p[0], [bx, by] = p[p.length - 1], L = Math.hypot(bx - ax, by - ay); let k = 0, d = 0;
  for (let i = 1; i < p.length - 1; i++) { const e = L > .01 ? Math.abs((bx - ax) * (ay - p[i][1]) - (ax - p[i][0]) * (by - ay)) / L : Math.hypot(p[i][0] - ax, p[i][1] - ay); if (e > d) { d = e; k = i; } }
  return d > tol ? [...simplifier(p.slice(0, k + 1), tol).slice(0, -1), ...simplifier(p.slice(k), tol)] : [p[0], p[p.length - 1]];
}
const plat = (r) => r.flatMap((p) => [Math.round(p[0]), Math.round(p[1])]);
function anneau(r, tol) {
  const f = r[0][0] === r[r.length - 1][0] && r[0][1] === r[r.length - 1][1] ? r : [...r, r[0]];
  return simplifier(f, tol).slice(0, -1);
}
function polygones(f) { // regroupe trous et contours : aire positive = contour (spec MVT)
  const o = []; for (const r of f.parts) { if (r.length < 3) continue; if (aire(r) > 0) o.push([r]); else if (o.length) o[o.length - 1].push(r); } return o;
}

const ABR = { R: "Rue", AV: "Avenue", BD: "Boulevard", PL: "Place", QU: "Quai", CHE: "Chemin", CRS: "Cours", IMP: "Impasse", ALL: "Allée", SQ: "Square", TRA: "Traverse", MTE: "Montée", PAS: "Passage", PROM: "Promenade", RTE: "Route", ESP: "Esplanade", RPT: "Rond-point", BRG: "Bourg", CAR: "Carrefour", PCE: "Petit chemin", QUAI: "Quai", ESC: "Escalier", TSSE: "Terrasse", VLA: "Villa", GR: "Grande rue" };
export const nomRue = (n) => n && n === n.toUpperCase() ? n.split(" ").map((m, i) => i ? (/^(DE|DU|DES|LA|LE|LES|ET|D|L|AUX|A)$/.test(m) ? m.toLowerCase() : m[0] + m.slice(1).toLowerCase()) : ABR[m] ?? m[0] + m.slice(1).toLowerCase()).join(" ") : n;
const LARGEUR = { motorway: 15, trunk: 13, primary: 12, secondary: 10, tertiary: 8.5, minor: 6.5, service: 3.6, track: 3, path: 2.6, pedestrian: 6, busway: 7 };
const parPaquets = async (l, n, f) => { const r = []; let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < l.length) { const k = i++; r[k] = await f(l[k]); } })); return r; };

/* outils : { octets(url) -> ArrayBuffer, png(ArrayBuffer) -> {data RGBA, width} , ofm: modele d'URL } */
export async function fabriquer(tx, ty, outils) {
  const T = { b: [], r: [], w: [], v: [], t: [], l: [], d: [] }, cote = metres(ty), m = U / cote, tol = .3 * m;
  const O = xLng(tx), E = xLng(tx + 1), N = yLat(ty), S = yLat(ty + 1), fr = enFrance((N + S) / 2, (O + E) / 2);
  const loc = ([lng, lat]) => [(lngX(lng) - tx) * U, (latY(lat) - ty) * U];
  const ofm = lireMVT(await outils.octets(outils.ofm.replace("{z}", ZT).replace("{x}", tx).replace("{y}", ty)));
  const dedans = (p) => p[0] >= 0 && p[0] < U && p[1] >= 0 && p[1] < U;

  // Relief : IGN en France, tuiles Terrarium ailleurs. Grille ND x ND, bords partages entre tuiles.
  const H = new Float32Array(ND * ND); let ign = false;
  if (fr) try {
    const e = (v, a) => a ? TOUR / 2 - v / 2 ** ZT * TOUR : v / 2 ** ZT * TOUR - TOUR / 2, d = .5 / (ND - 1);
    const u = `https://data.geopf.fr/wms-r/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&STYLES=&CRS=EPSG:3857&BBOX=${e(tx - d)},${e(ty + 1 + d, 1)},${e(tx + 1 + d)},${e(ty - d, 1)}&LAYERS=ELEVATION.ELEVATIONGRIDCOVERAGE.HIGHRES&WIDTH=${ND}&HEIGHT=${ND}&FORMAT=image/x-bil;bits=32`;
    const g = new Float32Array(await outils.octets(u)); if (g.length === ND * ND && g.some((v) => v > -50 && v !== 0)) { for (let i = 0; i < g.length; i++) H[i] = g[i] < -50 || g[i] > 5000 ? 0 : g[i]; ign = true; }
  } catch { /* repli mondial ci-dessous */ }
  if (!ign) {
    const t = []; const V = [-1, 0, 1].flatMap((j) => [-1, 0, 1].map((i) => [i, j])); await parPaquets(V, 5, async ([i, j]) => { t[i + 1 + 3 * (j + 1)] = await outils.png(await outils.octets(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${ZT}/${tx + i}/${ty + j}.png`)); });
    const px = (x, y) => { const i = x >> 8, j = y >> 8, q = t[i + 1 + 3 * (j + 1)], k = ((y & 255) * 256 + (x & 255)) * 4; return q.data[k] * 256 + q.data[k + 1] + q.data[k + 2] / 256 - 32768; };
    // Ce relief mondial est un modele de surface : il contient les immeubles. On garde le point bas
    // sur une soixantaine de metres puis on lisse. La marge vient des tuiles voisines, donc les bords se raccordent.
    const m0 = 30, L = 257 + 2 * m0; let g = new Float32Array(L * L); for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) g[y * L + x] = Math.max(-2, px(x - m0, y - m0));
    const passe = (g, r, f) => { for (const [a, b] of [[1, L], [L, 1]]) { const o = new Float32Array(L * L); for (let j = 0; j < L; j++) for (let i = 0; i < L; i++) { let v = f ? 1e9 : 0, n = 0; for (let e = Math.max(0, i - r); e <= Math.min(L - 1, i + r); e++) { const w = g[j * b + e * a]; if (f) { if (w < v) v = w; } else v += w; n++; } o[j * b + i * a] = f ? v : v / n; } g = o; } return g; };
    g = passe(passe(passe(passe(g, 2), 9, true), 9), 9);
    for (let j = 0; j < ND; j++) for (let i = 0; i < ND; i++) H[j * ND + i] = g[(j * 2 + m0) * L + i * 2 + m0];
  }
  T.d = Array.from(H, (v) => Math.round(Math.max(v, -2) * 10));
  const sol = (x, y) => H[Math.min(ND - 1, Math.max(0, Math.round(y / U * (ND - 1)))) * ND + Math.min(ND - 1, Math.max(0, Math.round(x / U * (ND - 1))))];

  // Eau, verdure, lieux
  for (const f of ofm.water ?? []) if (f.p.brunnel !== "tunnel") for (const p of polygones(f)) T.w.push(p.map((r) => plat(anneau(r, tol * 2))));
  for (const k of ["landcover", "landuse", "park"]) for (const f of ofm[k] ?? []) {
    const c = f.p.class; if (f.type !== 3 || !/^(grass|wood|park|garden|cemetery|pitch|farmland|sand|national_park|public_park|playground)$/.test(c) && k !== "park") continue;
    for (const p of polygones(f)) if (aire(p[0]) > 60 * m * m) T.v.push({ k: c === "sand" ? 2 : c === "wood" ? 1 : c === "pitch" ? 3 : 0, r: p.map((r) => plat(anneau(r, tol * 2))) });
  }
  const vus = new Set();
  for (const f of (ofm.poi ?? []).sort((a, b) => (a.p.rank ?? 99) - (b.p.rank ?? 99))) { const n = f.p.name, p = f.parts[0]?.[0]; if (!n || !p || !dedans(p) || vus.has(n) || T.l.length >= 450) continue; vus.add(n); T.l.push([n, f.p.class ?? "", Math.round(p[0]), Math.round(p[1])]); }

  // Batiments et rues
  let faitB = false, faitR = false;
  if (fr) try {
    const G = 4, cases = []; for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) cases.push([S + (N - S) * i / G, O + (E - O) * j / G, S + (N - S) * (i + 1) / G, O + (E - O) * (j + 1) / G]);
    const wfs = async (t, prop) => { const d = new Map(); for (const l of await parPaquets(cases, 4, async (b) => JSON.parse(new TextDecoder().decode(await outils.octets(`https://data.geopf.fr/wfs/ows?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&TYPENAMES=BDTOPO_V3:${t}&SRSNAME=EPSG:4326&PROPERTYNAME=${prop}&BBOX=${b.map((v) => v.toFixed(6)).join(",")},urn:ogc:def:crs:EPSG::4326&OUTPUTFORMAT=application/json&COUNT=5000`))).features)) for (const f of l) d.set(f.properties.cleabs ?? f.id, f); return [...d.values()]; };
    const [B, R] = await Promise.all([wfs("batiment", "cleabs,nature,etat_de_l_objet,hauteur,altitude_minimale_sol,geometrie"), wfs("troncon_de_route", "cleabs,nature,position_par_rapport_au_sol,etat_de_l_objet,fictif,largeur_de_chaussee,sens_de_circulation,nom_voie_ban_gauche,nom_collaboratif_gauche,geometrie")]);
    if (B.length > 20) { faitB = true; for (const { geometry: g, properties: q } of B) { if (q.etat_de_l_objet !== "En service") continue; for (const p of g.type === "Polygon" ? [g.coordinates] : g.coordinates) ajouterBat(p.map((r) => r.map(loc)), q.hauteur || 4, 0, /ndustriel/.test(q.nature) ? 1 : /Eglise|Chapelle|Monument|Fort|Tour|Ch.teau|Arc/.test(q.nature) ? 2 : 0); } }
    if (R.length > 5) { faitR = true; for (const { geometry: g, properties: q } of R) {
      const pos = +q.position_par_rapport_au_sol || 0; if (q.fictif || pos < 0 || /Bac|maritime/.test(q.nature)) continue;
      const pieton = /Sentier|Chemin|Escalier|Piste|empierr/.test(q.nature), L = g.type === "LineString" ? [g.coordinates] : g.coordinates;
      for (const l of L) { const pts = l.map(loc); if (!pts.some(dedans)) continue; const s = pos > 0 ? pts : simplifier(pts, tol);
        const o = { w: q.largeur_de_chaussee || (pieton ? 2.4 : 5), k: pieton ? 1 : 0, p: plat(s) }; if (!pieton && /Double/.test(q.sens_de_circulation ?? "")) o.d = 1;
        const n = nomRue(q.nom_collaboratif_gauche || q.nom_voie_ban_gauche); if (n) o.n = n; if (pos > 0) o.z = l.map((c) => c[2] > -100 ? Math.round(c[2] * 10) : null); T.r.push(o); }
    } }
  } catch (e) { outils.journal?.("IGN partiel " + e.message); }
  function ajouterBat(rs, h, h0, k, c) {
    const r0 = anneau(rs[0], tol); if (r0.length < 3 || Math.abs(aire(r0)) < 7 * m * m || !dedans(centre(r0))) return;
    const g = r0.map((p) => sol(...p)), b = Math.min(...g), haut = Math.max(...g) * .3 + b * .7;
    const o = { h: Math.round((haut + Math.max(h, 2.5)) * 10), g: Math.round((h0 ? haut + h0 : b - 1) * 10), r: [plat(r0), ...rs.slice(1).map((r) => anneau(r, tol)).filter((r) => r.length > 2 && Math.abs(aire(r)) > 5 * m * m).map(plat)] };
    if (k) o.k = k; if (c) o.c = c; T.b.push(o);
  }
  if (!faitB) for (const f of ofm.building ?? []) { if (f.p.hide_3d) continue; for (const p of polygones(f)) {
    let h = f.p.render_height ?? 5; const a = Math.abs(aire(p[0])) / m / m;
    if (h <= 5) { const c = centre(p[0]), s = Math.abs(Math.sin(c[0] * 12.98 + c[1] * 78.2) * 43758.5) % 1; h = a < 40 ? 3.2 : a < 140 ? 6.4 + 3.1 * (s * 2 | 0) : 9.6 + 3.1 * (s * 4 | 0); }
    ajouterBat(p, h, f.p.render_min_height || 0, 0, f.p.colour); } }
  if (!faitR) {
    for (const f of ofm.transportation ?? []) { const w = LARGEUR[f.p.class]; if (!w || f.type !== 2 || f.p.brunnel === "tunnel" || f.p.indoor) continue; const pieton = /path|track|pedestrian/.test(f.p.class);
      for (const l of f.parts) { const o = { w: f.p.ramp ? 5 : f.p.subclass === "pedestrian" ? 6 : w, k: pieton ? 1 : 0, p: plat(simplifier(l, tol)) }; if (!pieton && !f.p.oneway && w > 5) o.d = 1; if (f.p.brunnel === "bridge") o.z = Array(o.p.length / 2).fill(null); T.r.push(o); } }
    for (const f of ofm.transportation_name ?? []) { const n = f.p["name:latin"] ?? f.p.name; if (n && f.type === 2) for (const l of f.parts) T.r.push({ w: 0, k: 9, n, p: plat(simplifier(l, tol * 3)) }); }
  }
  { // tabliers de pont : les noeuds relies a une rue au sol sont fixes, les autres sont interpoles le long du pont
    const cle = (r, i) => Math.round(r.p[2 * i] / 8) + "," + Math.round(r.p[2 * i + 1] / 8), ponts = T.r.filter((r) => r.z), fixes = new Set(), noeuds = new Map();
    for (const r of T.r) if (!r.z && r.k !== 9) for (let i = 0; i < r.p.length / 2; i++) fixes.add(cle(r, i));
    for (const r of ponts) { const n = r.z.length; r.l = [0]; for (let i = 1; i < n; i++) r.l.push(r.l[i - 1] + Math.hypot(r.p[2 * i] - r.p[2 * i - 2], r.p[2 * i + 1] - r.p[2 * i - 1]));
      for (const [i, j] of [[0, n - 1], [n - 1, 0]]) { const k = cle(r, i), o = noeuds.get(k) ?? { v: [], h: r.z[i] ?? sol(r.p[2 * i], r.p[2 * i + 1]) * 10, f: r.z[i] != null || fixes.has(k) }; o.v.push([cle(r, j), 1 / (r.l[n - 1] + 1)]); noeuds.set(k, o); } }
    for (let t = 0; t < 120; t++) for (const o of noeuds.values()) if (!o.f) { let s = 0, w = 0; for (const [k, p] of o.v) { s += noeuds.get(k).h * p; w += p; } o.h = s / w; }
    for (const r of ponts) { const n = r.z.length, a = noeuds.get(cle(r, 0)).h, b = noeuds.get(cle(r, n - 1)).h, L = r.l[n - 1] || 1; r.z = r.z.map((z, i) => Math.round(z ?? a + (b - a) * r.l[i] / L)); delete r.l; }
  }

  // Arbres : sommets du modele LiDAR en France, semis dans les parcs ailleurs
  const G = 48, grille = Array.from({ length: G * G }, () => []);
  T.b.forEach((b) => { const r = b.r[0]; let a = 1e9, c = 1e9, d = -1e9, e = -1e9; for (let i = 0; i < r.length; i += 2) { a = Math.min(a, r[i]); d = Math.max(d, r[i]); c = Math.min(c, r[i + 1]); e = Math.max(e, r[i + 1]); }
    const q = (v) => Math.min(G - 1, Math.max(0, v / U * G | 0)); for (let j = q(c - 2 * m); j <= q(e + 2 * m); j++) for (let i = q(a - 2 * m); i <= q(d + 2 * m); i++) grille[j * G + i].push(b); });
  const presBat = (x, y, marge) => grille[Math.min(G - 1, y / U * G | 0) * G + Math.min(G - 1, x / U * G | 0)].some(({ r: [r] }) => { let in_ = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) { const ax = r[j], ay = r[j + 1], bx = r[i], by = r[i + 1]; if (ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax) in_ = !in_; const l = (bx - ax) ** 2 + (by - ay) ** 2, t = l ? Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l)) : 0; if (Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)) < marge) return true; } return in_; });
  const dansPoly = (rs, x, y) => { let k = false; for (const r of rs) for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] > y !== r[j + 1] > y && x < (r[j] - r[i]) * (y - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) k = !k; return k; };
  let faitT = false;
  if (fr) try {
    const n = Math.round(cote / 1.5), e = (v, a) => a ? TOUR / 2 - v / 2 ** ZT * TOUR : v / 2 ** ZT * TOUR - TOUR / 2;
    const M = new Float32Array(await outils.octets(`https://data.geopf.fr/wms-r/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&STYLES=&CRS=EPSG:3857&BBOX=${e(tx)},${e(ty + 1, 1)},${e(tx + 1)},${e(ty, 1)}&LAYERS=IGNF_LIDAR-HD_MNH_ELEVATION.ELEVATIONGRIDCOVERAGE.WGS84G&WIDTH=${n}&HEIGHT=${n}&FORMAT=image/x-bil;bits=32`));
    if (M.length === n * n && M.some((v) => v > 5)) { faitT = true; const R = 2;
      for (let j = R; j < n - R; j++) for (let i = R; i < n - R; i++) { const h = M[j * n + i]; if (h < 3.5 || h > 32) continue; let ok = true, c = 0; for (let a = -R; a <= R && ok; a++) for (let b = -R; b <= R; b++) { const q = M[(j + a) * n + i + b]; if (q > h || q === h && (a < 0 || a === 0 && b < 0)) { ok = false; break; } if (q > h * .45) c++; }
        if (!ok || c < 5) continue; const x = (i + .5) / n * U, y = (j + .5) / n * U; if (presBat(x, y, 2 * m) || T.w.some((p) => dansPoly(p, x, y))) continue; T.t.push(Math.round(x), Math.round(y), Math.round(h * 10)); } }
  } catch (e) { outils.journal?.("LiDAR absent " + e.message); }
  if (!faitT) { const pas = 9 * m; for (let y = pas / 2; y < U; y += pas) for (let x = pas / 2; x < U; x += pas) { const s = Math.abs(Math.sin(x * 12.98 + y * 78.2) * 43758.5) % 1, X = x + (s - .5) * pas * .8, Y = y + ((s * 7) % 1 - .5) * pas * .8; if (!dedans([X, Y])) continue; const f = T.v.find((v) => v.k < 2 && dansPoly(v.r, X, Y)); if (!f || s > (f.k ? .8 : .33) || presBat(X, Y, 2 * m) || T.w.some((p) => dansPoly(p, X, Y))) continue; T.t.push(Math.round(X), Math.round(Y), Math.round(60 + s * 160)); } }
  T.src = { bat: faitB ? "IGN" : "OSM", rue: faitR ? "IGN" : "OSM", arbres: faitT ? "LiDAR" : "semis", relief: ign ? "IGN" : "Terrarium" };
  return T;
}
