import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
const petitEcran = () => innerWidth <= 760;

/* Emplacements de demonstration de la plateforme (scripts/seed.ts). Tous fictifs. */
const DEMOS = [
  ["demo-paris-airport", "RIPOSE Paris Airport Hub", "Paris", "Aéroport", 49.0097, 2.5479],
  ["demo-paris-station", "RIPOSE Paris Station", "Paris", "Gare", 48.8443, 2.3744],
  ["demo-lyon-campus", "RIPOSE Lyon Campus", "Lyon", "Campus", 45.7797, 4.8722],
  ["demo-a6-rest-area", "RIPOSE A6 Rest Stop", "Beaune", "Aire d'autoroute", 47.0244, 4.8389],
  ["demo-geneva-center", "RIPOSE Geneva Centre", "Genève", "Centre-ville", 46.2044, 6.1432],
  ["demo-london-station", "RIPOSE London Station", "Londres", "Gare", 51.5319, -0.1263],
  ["demo-dubai-airport", "RIPOSE Dubai Airport", "Dubaï", "Aéroport", 25.2532, 55.3657],
  ["demo-tokyo-center", "RIPOSE Tokyo Marunouchi", "Tokyo", "Centre-ville", 35.6812, 139.7671],
].map(([id, nom, ville, genre, lat, lng]) => ({ id, nom, ville, genre, lat, lng, demo: true }));

/* Emprise de la maquette de Marseille, en degres puis en metres */
const Z = { s: 43.281, o: 5.348, n: 43.306, e: 5.392 };
const KX = 111320 * Math.cos((Z.s + Z.n) / 2 * Math.PI / 180), KZ = 111100;
const LX = (Z.e - Z.o) * KX, LZ = (Z.n - Z.s) * KZ;
const versLocal = (lat, lng) => [(lng - Z.o) * KX - LX / 2, (Z.n - lat) * KZ - LZ / 2];
const versGeo = (x, z) => [Z.n - (z + LZ / 2) / KZ, Z.o + (x + LX / 2) / KX];
const dansMaquette = (p) => p.lat > Z.s && p.lat < Z.n && p.lng > Z.o && p.lng < Z.e;

let miens = [], lieux = [], vue = "monde", choisi = null, viseur = null, db = null, edite = null, ville = null;

/* ---------- Rendu ---------- */
const canvas = $("vue");
const rendu = new THREE.WebGLRenderer({ canvas, antialias: true, logarithmicDepthBuffer: false });
rendu.setPixelRatio(Math.min(devicePixelRatio, petitEcran() ? 1.75 : 2));
const charge = new THREE.TextureLoader();
const texture = async (u) => { const t = await charge.loadAsync(u); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

/* ---------- Globe ---------- */
const globe = new THREE.Scene();
globe.background = new THREE.Color("#0b1320");
const camG = new THREE.PerspectiveCamera(40, 1, .01, 100);
const surSphere = (lat, lng, r = 1) => {
  const a = lat * Math.PI / 180, b = (lng + 180) * Math.PI / 180;
  return new THREE.Vector3(-r * Math.cos(a) * Math.cos(b), r * Math.sin(a), r * Math.cos(a) * Math.sin(b));
};
camG.position.copy(surSphere(36, 14, 3.4));
const ctlG = new OrbitControls(camG, canvas);
Object.assign(ctlG, { enableDamping: !calme, enablePan: false, minDistance: 1.25, maxDistance: 6 });
globe.add(new THREE.AmbientLight("#ffffff", 1.5));
const soleilG = new THREE.DirectionalLight("#fff4e0", 2.6);
globe.add(soleilG);
const terre = new THREE.Mesh(new THREE.SphereGeometry(1, 128, 64), new THREE.MeshLambertMaterial({ color: "#17304d" }));
globe.add(terre);
globe.add(new THREE.Mesh(new THREE.SphereGeometry(1.09, 96, 48), new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending,
  vertexShader: "varying vec3 n;varying vec3 p;void main(){n=normalize(normalMatrix*normal);vec4 q=modelViewMatrix*vec4(position,1.);p=q.xyz;gl_Position=projectionMatrix*q;}",
  fragmentShader: "varying vec3 n;varying vec3 p;void main(){float f=max(0.,dot(normalize(p),normalize(n)));gl_FragColor=vec4(.42,.66,1.,1.)*pow(f*1.9,3.)*.55;}",
})));
{ // etoiles
  const n = 1400, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) new THREE.Vector3().randomDirection().multiplyScalar(40).toArray(a, i * 3);
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(a, 3));
  globe.add(new THREE.Points(g, new THREE.PointsMaterial({ color: "#c9d6ea", size: 1.3, sizeAttenuation: false })));
}

/* ---------- Ville ---------- */
const scene = new THREE.Scene();
const camV = new THREE.PerspectiveCamera(42, 1, 5, 14000);
const DEPART = { pos: new THREE.Vector3(-1500, 620, 380), but: new THREE.Vector3(-60, 20, -120) };
camV.position.copy(DEPART.pos);
const ctlV = new OrbitControls(camV, canvas);
Object.assign(ctlV, { enableDamping: !calme, minDistance: 60, maxDistance: 5200, maxPolarAngle: 1.49, screenSpacePanning: false, enabled: false });
ctlV.target.copy(DEPART.but);
const ciel = new THREE.HemisphereLight("#dfeaff", "#8c7a66", 1.6), soleil = new THREE.DirectionalLight("#fff", 2);
scene.add(ciel, soleil);
scene.background = new THREE.Color(); scene.fog = new THREE.Fog("#fff", 3500, 9000);
const nuit = { value: 0 };

async function json(url, avance) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(url + " : " + r.status);
  const morceaux = [], lit = r.body.getReader();
  for (;;) { const { done, value } = await lit.read(); if (done) break; morceaux.push(value); avance?.(value.length); }
  return JSON.parse(await new Blob(morceaux).text());
}

function hauteurSol(rel, x, z) {
  const nx = 512, nz = 400;
  const c = Math.min(nx - 1.001, Math.max(0, (x / LX + .5) * nx - .5)), r = Math.min(nz - 1.001, Math.max(0, (z / LZ + .5) * nz - .5));
  const i = c | 0, j = r | 0, u = c - i, v = r - j, h = (a, b) => Math.max(0, rel[b].z[a] / 10);
  return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v;
}

function faireSol(rel, photo) {
  const nx = 511, nz = 399, g = new THREE.PlaneGeometry(LX, LZ, nx, nz).rotateX(-Math.PI / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, hauteurSol(rel, p.getX(i), p.getZ(i)));
  g.computeVertexNormals();
  scene.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: photo })));
  // tranche de la maquette
  const pos = [], idx = [], bord = [];
  for (let i = 0; i <= nx; i++) bord.push(i);
  for (let j = 1; j <= nz; j++) bord.push(j * (nx + 1) + nx);
  for (let i = nx - 1; i >= 0; i--) bord.push(nz * (nx + 1) + i);
  for (let j = nz - 1; j >= 0; j--) bord.push(j * (nx + 1));
  bord.forEach((k, n) => { pos.push(p.getX(k), p.getY(k), p.getZ(k), p.getX(k), -70, p.getZ(k)); if (n) idx.push(2*n-2, 2*n, 2*n-1, 2*n, 2*n+1, 2*n-1); });
  const t = new THREE.BufferGeometry(); t.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); t.setIndex(idx); t.computeVertexNormals();
  scene.add(new THREE.Mesh(t, new THREE.MeshLambertMaterial({ color: "#6d6257", side: THREE.DoubleSide })));
}

const ENDUITS = ["#e6d3b3", "#dcc39b", "#e9dcc6", "#d9b48c", "#efe5d2", "#d4bfa3", "#e2c3a4", "#cfc4b2"].map((c) => new THREE.Color(c));
const GRIS = new THREE.Color("#b9bbbb"), PIERRE = new THREE.Color("#e4dccb");
function matiereMurs() {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (s) => {
    s.uniforms.nuit = nuit;
    s.vertexShader = "attribute vec3 mur;varying vec3 vMur;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvMur=mur;");
    s.fragmentShader = "uniform float nuit;varying vec3 vMur;\nfloat al(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.54);}\n" + s.fragmentShader
      .replace("#include <color_fragment>", `#include <color_fragment>
        vec2 cel=vMur.xy/vec2(2.7,3.1); vec2 q=fract(cel); vec2 w=fwidth(cel)+.001;
        float net=1.-smoothstep(.25,.7,max(w.x,w.y));
        vec2 a=smoothstep(vec2(.31,.24)-w,vec2(.31,.24)+w,q)*(1.-smoothstep(vec2(.69,.80)-w,vec2(.69,.80)+w,q));
        float fen=vMur.z>-.5?a.x*a.y*net:0.;
        diffuseColor.rgb*=mix(.72,1.,smoothstep(-1.,9.,vMur.y));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.17,.2),fen*.8);
        float allume=step(.62,al(floor(cel)+floor(vMur.z*97.)));`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        if(vMur.z>-.5) totalEmissiveRadiance+=vec3(1.,.68,.32)*nuit*(fen*allume*.95+(1.-net)*.02);`);
  };
  return m;
}

function faireBatiments(bats, photo) {
  const N = 6, lots = Array.from({ length: N * N }, () => ({ mp: [], mc: [], mm: [], mi: [], tp: [], tu: [], ti: [] }));
  const c = new THREE.Color();
  bats.forEach((b, n) => {
    const ax = b.r[0][0] / 10, az = b.r[0][1] / 10;
    const L = lots[Math.min(N-1, Math.max(0, ((ax / LX + .5) * N) | 0)) + N * Math.min(N-1, Math.max(0, ((az / LZ + .5) * N) | 0))];
    const alea = (n * .61803) % 1;
    c.copy(b.k === 1 ? GRIS : b.k === 2 ? PIERRE : ENDUITS[(alea * 8) | 0]).multiplyScalar(.92 + ((n * .377) % 1) * .12);
    const anneaux = b.r.map((r, k) => {
      const v = []; for (let i = 0; i < r.length; i += 2) v.push(new THREE.Vector2(r[i] / 10, r[i + 1] / 10));
      if (THREE.ShapeUtils.isClockWise(v) === (k === 0)) v.reverse();
      return v;
    });
    for (const v of anneaux) {
      let s = 0;
      for (let i = 0; i < v.length; i++) {
        const p = v[i], q = v[(i + 1) % v.length], d = p.distanceTo(q), k = L.mp.length / 3, e = b.k === 2 ? -1 : alea;
        L.mp.push(p.x, b.b, p.y, q.x, b.b, q.y, q.x, b.t, q.y, p.x, b.t, p.y);
        L.mm.push(s, 0, e, s + d, 0, e, s + d, b.t - b.b, e, s, b.t - b.b, e);
        for (let j = 0; j < 4; j++) L.mc.push(c.r * 255, c.g * 255, c.b * 255);
        L.mi.push(k, k + 2, k + 1, k, k + 3, k + 2);
        s += d;
      }
    }
    const k = L.tp.length / 3, tous = anneaux.flat();
    for (const p of tous) { L.tp.push(p.x, b.t, p.y); L.tu.push(p.x / LX + .5, .5 - p.y / LZ); }
    for (const [i, j, l] of THREE.ShapeUtils.triangulateShape(anneaux[0], anneaux.slice(1))) L.ti.push(k + i, k + l, k + j);
  });
  const mMur = matiereMurs(), mToit = new THREE.MeshLambertMaterial({ map: photo, side: THREE.DoubleSide });
  mMur.side = THREE.DoubleSide;
  for (const L of lots) {
    if (!L.mi.length) continue;
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(L.mp, 3));
    g.setAttribute("mur", new THREE.Float32BufferAttribute(L.mm, 3));
    g.setAttribute("color", new THREE.BufferAttribute(new Uint8Array(L.mc), 3, true));
    g.setIndex(L.mi); g.computeVertexNormals();
    const t = new THREE.BufferGeometry();
    t.setAttribute("position", new THREE.Float32BufferAttribute(L.tp, 3));
    t.setAttribute("uv", new THREE.Float32BufferAttribute(L.tu, 2));
    t.setAttribute("normal", new THREE.Float32BufferAttribute(L.tp.map((_, i) => i % 3 === 1 ? 1 : 0), 3));
    t.setIndex(L.ti);
    scene.add(new THREE.Mesh(g, mMur), new THREE.Mesh(t, mToit));
  }
}

/* Clocher, coupole et statue de Notre-Dame de la Garde : volumes simplifies */
function faireBonneMere() {
  const g = new THREE.Group(), pierre = new THREE.MeshLambertMaterial({ color: "#e4dccb" }), sombre = new THREE.MeshLambertMaterial({ color: "#7c8c86" });
  const or = new THREE.MeshStandardMaterial({ color: "#e7b437", metalness: .35, roughness: .35, emissive: "#6b4a08" });
  const pose = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
  const tour = new THREE.Group(); tour.position.set(83, 0, 1048); tour.rotation.y = -.72; g.add(tour);
  const bloc = (w, h, y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), pierre); m.position.y = y + h / 2; tour.add(m); };
  bloc(9, 18, 171); bloc(10.4, 1.2, 189); bloc(7.4, 6, 190); 
  const f = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 3.1, 7, 16), pierre); f.position.y = 199.5; tour.add(f);
  pose(new THREE.CylinderGeometry(.9, 1.7, 7, 14), or, 83, 206.5, 1048);
  pose(new THREE.SphereGeometry(.95, 14, 10), or, 83, 210.8, 1048);
  pose(new THREE.SphereGeometry(.6, 12, 8), or, 84.2, 209.6, 1048.8);
  pose(new THREE.CylinderGeometry(5, 5, 6, 20), pierre, 109, 170, 1069);
  pose(new THREE.SphereGeometry(5.1, 24, 12, 0, 6.3, 0, 1.57), sombre, 109, 173, 1069);
  scene.add(g);
}

const TEINTES = [ // heure, ciel, soleil, force soleil, force ciel, nuit
  [5, "#18243c", "#5b6c96", .25, .5, .9], [6.5, "#e2a98a", "#ffb27a", 1.3, .95, .25], [8.5, "#bcd3e8", "#ffe6c4", 2.3, 1.45, 0],
  [13, "#a9cbe8", "#fff8ec", 2.6, 1.7, 0], [18, "#c3d2df", "#ffe0b4", 2.2, 1.4, 0], [20, "#e39a72", "#ff9a5a", 1.6, .9, .2],
  [21.3, "#3b3f63", "#7a78a8", .4, .55, .85], [23, "#0d1728", "#4c5f8a", .25, .38, 1],
];
function reglerHeure(h) {
  let i = 0; while (i < TEINTES.length - 2 && h > TEINTES[i + 1][0]) i++;
  const a = TEINTES[i], b = TEINTES[i + 1], t = Math.min(1, Math.max(0, (h - a[0]) / (b[0] - a[0]))), m = (k) => a[k] + (b[k] - a[k]) * t;
  scene.background.set(a[1]).lerp(new THREE.Color(b[1]), t); scene.fog.color.copy(scene.background);
  soleil.color.set(a[2]).lerp(new THREE.Color(b[2]), t);
  soleil.intensity = m(3); ciel.intensity = m(4); nuit.value = m(5);
  ciel.color.set("#dfeaff").lerp(new THREE.Color("#5f86e6"), m(5)); ciel.groundColor.set("#8c7a66").lerp(new THREE.Color("#2b3a63"), m(5));
  const an = (h - 6) / 15 * Math.PI; // est vers ouest, par le sud
  soleil.position.set(Math.cos(an) * 1000, Math.max(.18, Math.sin(an)) * 900, 520);
  $("ho").textContent = Math.floor(h) + " h" + (h % 1 ? " " + String(Math.round(h % 1 * 60)).padStart(2, "0") : "");
}

let attenteVille = null;
function chargerVille() {
  return attenteVille ??= (async () => {
    attente("Chargement de Marseille", 0);
    let recu = 0; const av = (n) => { recu += n; attente("Chargement de Marseille", Math.min(.8, recu / 3.67e6 * .8)); };
    const [bats, rel, l, photo] = await Promise.all([json("data/batiments.json", av), json("data/relief.json", av), json("data/lieux.json", av), texture("data/marseille.jpg")]);
    attente("Construction de " + bats.length.toLocaleString("fr") + " bâtiments", .9);
    await new Promise((r) => setTimeout(r, 40));
    photo.generateMipmaps = true;
    faireSol(rel, photo); faireBatiments(bats, photo); faireBonneMere();
    lieux = l; ville = { rel }; reglerHeure(+$("h").value);
    lister(); reperes(); attente();
  })().catch((e) => { attenteVille = null; console.error(e); attente("Marseille n'a pas pu se charger. Vérifiez la connexion puis réessayez.", 0); setTimeout(() => attente(), 5000); throw e; });
}
function attente(t, v) { $("attente").hidden = !t; if (t) { $("etape").textContent = t; $("barre").style.width = v * 100 + "%"; } }

/* ---------- Camera ---------- */
let vol = null;
function voler(cam, ctl, pos, but, ms = 1500) {
  if (calme) { cam.position.copy(pos); ctl.target.copy(but); ctl.update(); return; }
  const p0 = cam.position.clone(), b0 = ctl.target.clone(), t0 = performance.now(), rond = ctl === ctlG;
  const d0 = p0.clone().normalize(), d1 = pos.clone().normalize(), r0 = p0.length(), r1 = pos.length(), q = new THREE.Quaternion().setFromUnitVectors(d0, d1), id = new THREE.Quaternion();
  vol = (t) => {
    let k = Math.min(1, (t - t0) / ms); const f = k >= 1; k = k * k * (3 - 2 * k);
    if (rond) cam.position.copy(d0).applyQuaternion(id.clone().slerp(q, k)).multiplyScalar(r0 + (r1 - r0) * k);
    else cam.position.lerpVectors(p0, pos, k);
    ctl.target.lerpVectors(b0, but, k);
    if (f) vol = null;
  };
}
for (const c of [ctlG, ctlV]) c.addEventListener("start", () => { vol = null; });
const ZERO = new THREE.Vector3();
function cadrerVille(x, z, d = 420) {
  const y = hauteurSol(ville.rel, x, z), but = new THREE.Vector3(x, y + 8, z);
  const dir = camV.position.clone().sub(ctlV.target).setY(0).normalize();
  voler(camV, ctlV, but.clone().addScaledVector(dir, d * .8).setY(y + d * .62), but);
}
async function changerVue(v) {
  if (v === "ville") { try { await chargerVille(); } catch { return false; } }
  vol = null; vue = v; ctlG.enabled = v === "monde"; ctlV.enabled = v === "ville";
  $("v-monde").setAttribute("aria-pressed", v === "monde"); $("v-ville").setAttribute("aria-pressed", v === "ville");
  $("heure").hidden = v !== "ville" || (petitEcran() && !$("fiche").hidden);
  lister(); reperes(); return true;
}

/* ---------- Liste, fiche, reperes ---------- */
const tousPoints = () => [...miens, ...DEMOS];
const sansAccent = (s) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
function lister() {
  const q = sansAccent($("cherche").value.trim()), ok = (p) => !q || sansAccent([p.nom, p.ville, p.type, p.statut, p.note].filter(Boolean).join(" ")).includes(q);
  const L = $("liste"); L.replaceChildren();
  const groupe = (titre, pts, vide) => {
    if (!pts.length && !vide) return;
    L.append(el("h2", "", titre));
    if (!pts.length) L.append(el("p", "", vide));
    for (const p of pts) {
      const b = el("button"), t = el("div", "", p.nom);
      t.append(el("small", "", p.demo ? p.ville + ", " + p.genre.toLowerCase() : p.type || p.statut));
      b.append(el("i", "pt" + (p.demo ? " demo" : p.type ? " lieu" : "")), t);
      b.onclick = () => ouvrir(p); L.append(b);
    }
  };
  groupe("Vos emplacements", miens.filter(ok), q ? "" : "Aucun pour l'instant.");
  groupe("Démos fictives", DEMOS.filter(ok));
  if (q && ville) groupe("Lieux à Marseille", lieux.filter(ok).slice(0, 12));
  if (!L.children.length) L.append(el("p", "", ville ? "Aucun résultat." : "Aucun résultat. Ouvrez Marseille 3D pour y chercher un lieu."));
  $("nb").textContent = miens.length + DEMOS.length;
}

async function ouvrir(p) {
  if (p.type) { const [lat, lng] = versGeo(p.x, p.z); p = { ...p, lat, lng }; }
  choisi = p; fiche(p);
  if (petitEcran()) replier(true);
  if (vue === "ville" && dansMaquette(p)) return cadrerVille(...versLocal(p.lat, p.lng));
  if (vue === "ville") await changerVue("monde");
  voler(camG, ctlG, surSphere(p.lat, p.lng, 1.7), ZERO);
}
function fiche(p) {
  const F = $("fiche"); F.replaceChildren(); F.hidden = !p; $("heure").hidden = vue !== "ville" || (petitEcran() && !!p);
  if (!p) { choisi = null; return; }
  const x = el("button", "ferme", "×"); x.setAttribute("aria-label", "Fermer la fiche"); x.onclick = () => fiche(null);
  F.append(x, el("h2", "", p.nom), el("span", "badge" + (p.demo || p.type ? "" : " moi"), p.demo ? "Démo fictive" : p.type || p.statut));
  if (p.demo) F.append(el("p", "", p.genre + ", " + p.ville + ". Aucun établissement RIPOSE n'existe à cet endroit."));
  if (p.note) F.append(el("p", "", p.note));
  const la = p.lat.toFixed(5), ln = p.lng.toFixed(5);
  F.append(el("p", "petit", la + ", " + ln));
  const r = el("div", "rang"), lien = (t, u) => { const a = el("a", "lien", t); a.href = u; a.target = "_blank"; a.rel = "noopener"; r.append(a); };
  if (dansMaquette(p) && vue !== "ville") { const b = el("button", "plein", "Voir en 3D"); b.onclick = async () => { if (await changerVue("ville")) { fiche(p); cadrerVille(...versLocal(p.lat, p.lng)); } }; r.append(b); }
  lien("Google Maps", `https://www.google.com/maps/search/?api=1&query=${la}%2C${ln}`);
  lien("Google Earth", `https://earth.google.com/web/@${la},${ln},50a,900d,35y,0h,60t,0r`);
  if (!p.demo && !p.type) {
    const m = el("button", "", "Modifier"); m.onclick = () => formulaire(p); r.append(m);
    const s = el("button", "", "Supprimer"); s.onclick = () => { if (s.dataset.sur) supprimer(p); else { s.dataset.sur = 1; s.textContent = "Confirmer la suppression"; } }; r.append(s);
  }
  if (p.type) { const b = el("button", "plein", "Ajouter ici"); b.onclick = () => formulaire({ nom: "RIPOSE " + p.nom, lat: p.lat, lng: p.lng }); r.append(b); }
  F.append(r);
}

const REPERES_VILLE = [["Vieux-Port", -150, -136], ["Notre-Dame de la Garde", 83, 1048, 218], ["Mucem", -725, -372], ["Le Panier", -215, -608], ["Palais du Pharo", -950, -88], ["Cathédrale de la Major", -413, -709], ["Gare Saint-Charles", 813, -1014], ["Fort Saint-Nicolas", -640, 230]];
let marques = [];
function reperes() {
  const R = $("reperes"); R.replaceChildren(); marques = [];
  const pose = (nom, cls, p, v3) => {
    const b = el(p ? "button" : "div", "rep " + (p ? "" : "lieu")); b.append(el("i", "pt " + cls), el("span", "", nom));
    if (p) { b.setAttribute("aria-label", nom); b.onclick = () => ouvrir(p); }
    R.append(b); marques.push({ b, v3, l: nom.length * 7.6 + 46, p });
  };
  if (vue === "monde") for (const p of tousPoints()) pose(p.nom, p.demo ? "demo" : "", p, surSphere(p.lat, p.lng, 1.002));
  else if (ville) {
    for (const p of miens.filter(dansMaquette)) { const [x, z] = versLocal(p.lat, p.lng); pose(p.nom, "", p, new THREE.Vector3(x, hauteurSol(ville.rel, x, z) + 32, z)); }
    for (const [n, x, z, y] of REPERES_VILLE) pose(n, "lieu", null, new THREE.Vector3(x, y ?? hauteurSol(ville.rel, x, z) + 45, z));
  }
}
const v = new THREE.Vector3();
function placerReperes(cam) {
  const pris = [], W = innerWidth, H = innerHeight;
  for (const m of marques) {
    v.copy(m.v3);
    const cache = vue === "monde" && v.dot(cam.position) < 1.0;
    v.project(cam);
    const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H, dehors = cache || v.z > 1 || x < 0 || x > W || y < 0 || y > H;
    m.b.style.visibility = dehors ? "hidden" : "visible"; if (dehors) continue;
    m.b.style.transform = `translate(${x}px,${y}px)`;
    const g = m.p ? x - 12 : x - m.l / 2, boite = [g, y - 14, g + m.l, y + 14];
    const choc = pris.some((c) => boite[0] < c[2] && boite[2] > c[0] && boite[1] < c[3] && boite[3] > c[1]);
    m.b.classList.toggle("muet", choc && choisi?.id !== m.p?.id || (choc && !m.p)); if (!choc) pris.push(boite);
  }
}

/* ---------- Ajout et sauvegarde ---------- */
function lirePosition(t) {
  const n = "(-?\\d{1,3}(?:\\.\\d+)?)";
  for (const e of [`!3d${n}!4d${n}`, `[?&](?:q|query|ll|destination)=${n}(?:,|%2C)\\+?${n}`, `@${n},${n}`, `^\\s*${n}\\s*[,; ]\\s*${n}\\s*$`]) {
    const m = t.match(new RegExp(e, "i"));
    if (m && Math.abs(m[1]) <= 90 && Math.abs(m[2]) <= 180) return [+m[1], +m[2]];
  }
  return null;
}
function formulaire(p) {
  edite = p?.id ? p : null;
  $("dlg-t").textContent = edite ? "Modifier l'emplacement" : "Ajouter un emplacement";
  $("f-nom").value = p?.nom ?? ""; $("f-statut").value = p?.statut ?? "Idée"; $("f-note").value = p?.note ?? "";
  $("f-pos").value = p?.lat != null ? p.lat.toFixed(5) + ", " + p.lng.toFixed(5) : ""; $("f-err").textContent = "";
  $("dlg").showModal();
}
$("ajouter").onclick = () => formulaire();
$("f-annuler").onclick = () => $("dlg").close();
$("f-carte").onclick = () => { $("dlg").close(); viseur = true; $("viseur").hidden = false; document.body.classList.add("vise"); };
function finViseur() { viseur = null; $("viseur").hidden = true; document.body.classList.remove("vise"); $("dlg").showModal(); }
$("annuler-viseur").onclick = finViseur;
$("form").onsubmit = async (e) => {
  e.preventDefault();
  const pos = lirePosition($("f-pos").value), err = (t) => { $("f-err").textContent = t; };
  if (!pos) return err(/goo\.gl/.test($("f-pos").value) ? "Les liens courts ne contiennent pas la position. Ouvrez le lien, puis copiez les coordonnées." : "Position non reconnue. Exemple : 43.2951, 5.3740");
  const p = { id: edite?.id ?? "e" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), nom: $("f-nom").value.trim(), statut: $("f-statut").value, note: $("f-note").value.trim(), lat: pos[0], lng: pos[1] };
  if (!p.nom) return err("Donnez un nom à l'emplacement.");
  try { const { id, ...d } = p; if (db) await db.doc("emplacements/" + id).set(d); else enregistrerLocal([...miens.filter((m) => m.id !== id), p]); }
  catch (x) { console.error(x); return err("L'enregistrement a échoué. Réessayez."); }
  if (!miens.some((m) => m.id === p.id && m.nom === p.nom)) recevoir([...miens.filter((m) => m.id !== p.id), p]);
  $("dlg").close(); $("cherche").value = ""; lister(); ouvrir(p);
};
async function supprimer(p) {
  try { if (db) await db.doc("emplacements/" + p.id).delete(); else enregistrerLocal(miens.filter((m) => m.id !== p.id)); }
  catch (x) { console.error(x); $("fiche").append(el("p", "", "La suppression a échoué. Réessayez.")); return; }
  recevoir(miens.filter((m) => m.id !== p.id)); fiche(null);
}
const CLE = "ripose-carte";
function enregistrerLocal(l) { localStorage.setItem(CLE, JSON.stringify(l)); }
const valide = (p) => p && typeof p.nom === "string" && Number.isFinite(p.lat) && Number.isFinite(p.lng);
function recevoir(l) { miens = l.filter(valide).sort((a, b) => a.nom.localeCompare(b.nom, "fr")); lister(); reperes(); }
(async () => {
  try { recevoir(JSON.parse(localStorage.getItem(CLE) || "[]")); } catch { /* stockage indisponible */ }
  $("stock").textContent = "Enregistrés dans ce navigateur seulement.";
  try { db = await window.claude?.use?.("db") ?? null; } catch { db = null; }
  if (!db) return;
  $("stock").textContent = "Enregistrés avec cette carte, sur tous vos appareils.";
  db.collection("emplacements").onSnapshot((s) => recevoir(s.docs.map((d) => ({ ...d.data(), id: d.id }))), (e) => { console.error(e); $("stock").textContent = "Lecture des emplacements impossible. Rechargez la page."; });
})();

/* ---------- Interactions ---------- */
function replier(oui) { $("replier").setAttribute("aria-expanded", !oui); }
$("replier").onclick = () => replier($("replier").getAttribute("aria-expanded") === "true");
if (petitEcran()) replier(true);
$("cherche").oninput = lister;
$("h").oninput = (e) => reglerHeure(+e.target.value);
$("v-monde").onclick = () => { fiche(null); changerVue("monde"); };
$("v-ville").onclick = () => { fiche(null); changerVue("ville"); };
let appui = null; const rayon = new THREE.Raycaster();
canvas.addEventListener("pointerdown", (e) => { appui = [e.clientX, e.clientY]; });
canvas.addEventListener("pointerup", (e) => {
  if (!viseur || !appui || Math.hypot(e.clientX - appui[0], e.clientY - appui[1]) > 6) return;
  rayon.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), vue === "monde" ? camG : camV);
  const t = rayon.intersectObjects(vue === "monde" ? [terre] : scene.children, true)[0]; if (!t) return;
  let pos;
  if (vue === "monde") { const p = t.point.normalize(); pos = [Math.asin(p.y) * 180 / Math.PI, ((Math.atan2(p.z, -p.x) * 180 / Math.PI - 180 + 540) % 360) - 180]; }
  else pos = versGeo(t.point.x, t.point.z);
  finViseur(); $("f-pos").value = pos.map((n) => n.toFixed(5)).join(", ");
});

function taille() { rendu.setSize(innerWidth, innerHeight, false); for (const c of [camG, camV]) { c.aspect = innerWidth / innerHeight; if (petitEcran()) c.clearViewOffset(); else c.setViewOffset(innerWidth, innerHeight, -150, 0, innerWidth, innerHeight); c.updateProjectionMatrix(); } if (innerWidth < innerHeight) ctlG.maxDistance = 9; }
addEventListener("resize", taille); taille();
if (innerWidth < innerHeight) camG.position.multiplyScalar(1.5);
reglerHeure(11); lister(); reperes();
rendu.setAnimationLoop((t) => {
  vol?.(t);
  const g = vue === "monde", cam = g ? camG : camV;
  if (g) { ctlG.rotateSpeed = Math.min(.8, (camG.position.length() - 1) * .35); soleilG.position.copy(camG.position).add(new THREE.Vector3(-1.5, 1.2, .8)); }
  (g ? ctlG : ctlV).update();
  if (!g && ville) { // rester au-dessus du relief et de la maquette
    ctlV.target.x = THREE.MathUtils.clamp(ctlV.target.x, -LX / 2, LX / 2); ctlV.target.z = THREE.MathUtils.clamp(ctlV.target.z, -LZ / 2, LZ / 2);
    const p = camV.position; if (Math.abs(p.x) < LX / 2 && Math.abs(p.z) < LZ / 2) p.y = Math.max(p.y, hauteurSol(ville.rel, p.x, p.z) + 6);
  }
  cam.updateMatrixWorld(); rendu.render(g ? globe : scene, cam); placerReperes(cam);
});
texture("data/terre.jpg").then((t) => { terre.material.map = t; terre.material.color.set("#fff"); terre.material.needsUpdate = true; attente(); }, () => attente());
