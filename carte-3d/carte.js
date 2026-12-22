import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { Ville, commun, majLampes } from "./ville.js";
import { fabriquer, lngX, latY, enFrance, U, ZT } from "./tuiles.js";
import { VILLES, CABINES } from "./lieux.js";

const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const calme = matchMedia("(prefers-reduced-motion: reduce)").matches, tactile = matchMedia("(pointer: coarse)").matches, petit = () => innerWidth <= 760, leger = tactile || innerWidth <= 760;
let vue = "monde", ici = null, miens = [], choisi = null, viseur = false, db = null, edite = null, direct = null;

/* ---------- Donnees : villes preparees, ou n'importe ou en direct si le reseau de la page le permet ---------- */
const octets = async (u) => { for (let k = 0; ; k++) { try { const r = await fetch(u); if (!r.ok) throw new Error(r.status); return await r.arrayBuffer(); } catch (e) { if (k > 1) throw e; await new Promise((r) => setTimeout(r, 700)); } } };
const png = async (b) => { const im = await createImageBitmap(new Blob([b]), { colorSpaceConversion: "none", premultiplyAlpha: "none" }), c = new OffscreenCanvas(im.width, im.height).getContext("2d", { willReadFrequently: true }); c.drawImage(im, 0, 0); return c.getImageData(0, 0, im.width, im.height); };
const image = async (u) => { const r = await fetch(u); return r.ok ? createImageBitmap(await r.blob()) : null; };
const pret = new Set(), photos = new Set();
const inventaire = fetch("data/inventaire.json").then((r) => r.json()).then((l) => l.forEach((e) => (e.k === "t" ? pret : photos).add(e.n))).catch(console.error);
const enDirect = (async () => { try { const c = new AbortController(); setTimeout(() => c.abort(), 6000); const r = await fetch("https://tiles.openfreemap.org/planet", { signal: c.signal }); direct = (await r.json()).tiles[0]; } catch { direct = null; } $("portee").textContent = direct ? "Cliquez n'importe où sur le globe pour y aller." : VILLES.length + " villes sont ouvertes dans cette version."; })();
const source = {
  async tuile(x, y) { await inventaire; if (pret.has(x + "-" + y)) return (await fetch(`data/t/${x}-${y}.json`)).json(); await enDirect; return direct ? fabriquer(x, y, { octets, png, ofm: direct }) : null; },
  async photo(z, x, y) { await inventaire; const n = `${z}-${x}-${y}`; if (photos.has(n)) return image(`data/p/${n}.webp`); await enDirect; const c = 2 ** z, la = Math.atan(Math.sinh(Math.PI * (1 - 2 * (y + .5) / c))) * 57.2958, lo = (x + .5) / c * 360 - 180; if (!direct || !enFrance(la, lo) || !ici?.france) return null;
    const T = 40075016.6856, t = T / c; return image(`https://data.geopf.fr/wms-r/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&STYLES=&CRS=EPSG:3857&BBOX=${x * t - T / 2},${T / 2 - (y + 1) * t},${(x + 1) * t - T / 2},${T / 2 - y * t}&LAYERS=HR.ORTHOIMAGERY.ORTHOPHOTOS&WIDTH=2048&HEIGHT=2048&FORMAT=image/jpeg`); },
};

/* ---------- Rendu ---------- */
const canvas = $("vue"), rendu = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
let ratio = Math.min(devicePixelRatio, leger ? 1.75 : 2); rendu.setPixelRatio(ratio); rendu.shadowMap.enabled = true; rendu.shadowMap.type = THREE.PCFSoftShadowMap;

/* Globe */
const globe = new THREE.Scene(); globe.background = new THREE.Color("#0b1320");
const camG = new THREE.PerspectiveCamera(40, 1, .01, 100), ZERO = new THREE.Vector3();
const surSphere = (lat, lng, r = 1) => { const a = lat * Math.PI / 180, b = (lng + 180) * Math.PI / 180; return new THREE.Vector3(-r * Math.cos(a) * Math.cos(b), r * Math.sin(a), r * Math.cos(a) * Math.sin(b)); };
camG.position.copy(surSphere(38, 12, innerWidth < innerHeight ? 5 : 3.1));
const ctlG = new OrbitControls(camG, canvas); Object.assign(ctlG, { enableDamping: !calme, enablePan: false, minDistance: 1.18, maxDistance: 8 });
globe.add(new THREE.AmbientLight("#fff", 1.7)); const soleilG = new THREE.DirectionalLight("#fff4e0", 2.4); globe.add(soleilG);
const terre = new THREE.Mesh(new THREE.SphereGeometry(1, 128, 64), new THREE.MeshLambertMaterial({ color: "#17304d" })); globe.add(terre);
globe.add(new THREE.Mesh(new THREE.SphereGeometry(1.09, 96, 48), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending, vertexShader: "varying vec3 n;varying vec3 p;void main(){n=normalize(normalMatrix*normal);vec4 q=modelViewMatrix*vec4(position,1.);p=q.xyz;gl_Position=projectionMatrix*q;}", fragmentShader: "varying vec3 n;varying vec3 p;void main(){float f=max(0.,dot(normalize(p),normalize(n)));gl_FragColor=vec4(.42,.66,1.,1.)*pow(f*1.9,3.)*.55;}" })));

/* Ville */
const scene = new THREE.Scene(), camV = new THREE.PerspectiveCamera(50, 1, .25, 9000), ctlV = new OrbitControls(camV, canvas);
Object.assign(ctlV, { enableDamping: !calme, minDistance: 60, maxDistance: 2600, maxPolarAngle: 1.45, screenSpacePanning: false, enabled: false });
const ciel = new THREE.HemisphereLight("#dfeaff", "#8c7a66", 1.6), soleil = new THREE.DirectionalLight("#fff", 2); soleil.castShadow = true; soleil.shadow.mapSize.setScalar(leger ? 1536 : 3072); soleil.shadow.bias = -.00015; soleil.shadow.normalBias = .035;
scene.add(ciel, soleil, soleil.target); scene.fog = new THREE.Fog("#fff", 400, 1500);
const dome = new THREE.Mesh(new THREE.SphereGeometry(8000, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: { h: commun.cielH, b: commun.cielB, s: commun.soleilDir, nuit: commun.nuit }, vertexShader: "varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "uniform vec3 h,b,s;uniform float nuit;varying vec3 p;void main(){vec3 d=normalize(p);float a=max(0.,dot(d,normalize(s)));gl_FragColor=vec4(mix(b,h,pow(clamp(d.y*1.5,0.,1.),.6))+vec3(1.,.8,.55)*(pow(a,900.)*2.+pow(a,18.)*.16)*(1.-nuit),1.);\n#include <colorspace_fragment>\n}" })); dome.renderOrder = -1; dome.frustumCulled = false; scene.add(dome);
const ville = new Ville(source, { finPx: leger ? 1024 : 2048, finM: leger ? 64 : 96, fondPx: leger ? 512 : 1024, arbres: leger ? .6 : 1 }); scene.add(ville.groupe);
const cabines = new THREE.Group(); scene.add(cabines);

const TEINTES = [ // heure, zenith, horizon, soleil, force soleil, force ciel, nuit
  [5, "#0c1528", "#2b3553", "#5b6c96", .25, .5, .95], [6.5, "#5b7fb0", "#f0b48c", "#ffb27a", 1.7, 1, .25], [8.5, "#5f9bd6", "#d5e4ee", "#ffe6c4", 2.7, 1.45, 0], [13, "#4a8fd6", "#cfe2f0", "#fff6e8", 3.1, 1.6, 0], [18, "#5a94cf", "#e2e2da", "#ffdca8", 2.7, 1.35, 0], [20, "#4b6596", "#f0a070", "#ff9a5a", 1.9, .95, .25], [21.3, "#151d3a", "#51496a", "#7a78a8", .45, .6, .9], [23, "#060b18", "#16213a", "#6a80b8", .4, .5, 1]];
const melange = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t);
function reglerHeure(h) {
  let i = 0; while (i < TEINTES.length - 2 && h > TEINTES[i + 1][0]) i++; const a = TEINTES[i], b = TEINTES[i + 1], t = Math.min(1, Math.max(0, (h - a[0]) / (b[0] - a[0]))), m = (k) => a[k] + (b[k] - a[k]) * t;
  commun.cielH.value.copy(melange(a[1], b[1], t)); commun.cielB.value.copy(melange(a[2], b[2], t)); scene.fog.color.copy(commun.cielB.value); soleil.color.copy(melange(a[3], b[3], t)); soleil.intensity = m(4); ciel.intensity = m(5); const n = commun.nuit.value = m(6); majLampes(n);
  ciel.color.copy(melange("#dfeaff", "#5f86e6", n)); ciel.groundColor.copy(melange("#a08c74", "#2b3a63", n)); lueur.intensity = n * 14; for (const c of mLum) c.emissiveIntensity = .35 + n * 1.6;
  const an = (h - 5.5) / 16 * Math.PI, sud = ici && ici.lat < 0 ? -1 : 1; commun.soleilDir.value.set(Math.cos(an), Math.max(.22, Math.sin(an) * .95), .55 * sud).normalize();
  $("ho").textContent = Math.floor(h) + " h" + (h % 1 ? " " + String(Math.round(h % 1 * 60)).padStart(2, "0") : "");
}

/* ---------- Cabine RIPOSE ONE : 2,00 x 1,00 x 2,30 m, porte bleue a oculus, parois sable ---------- */
const mat = (c, o) => new THREE.MeshLambertMaterial({ color: c, ...o }), mLum = [mat("#fff3dc", { emissive: "#ffdca0" }), mat("#dff0ee", { emissive: "#bfe3dc" })];
const lueur = new THREE.PointLight("#ffd9a0", 0, 14, 1.6); scene.add(lueur);
const gCab = (() => { const G = new THREE.Group(), sable = mat("#cbbfa8"), cadre = mat("#5d6873"), toit = mat("#dfe3e8"), porte = mat("#1f4f68"), b = (w, h, d, x, y, z, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; G.add(o); };
  b(.94, 2.1, 1.94, 0, 1.15, 0, sable); b(1.02, .1, 2.02, 0, .07, 0, cadre); b(1.04, .07, 2.04, 0, 2.27, 0, toit); for (const x of [-.48, .48]) for (const z of [-.98, .98]) b(.06, 2.2, .06, x, 1.15, z, cadre);
  b(.8, 1.98, .05, 0, 1.12, .985, porte); b(.25, .6, .02, .08, 1.5, 1.015, mLum[1]); b(.03, .34, .05, -.31, 1.1, 1.03, toit); b(.86, .14, .05, 0, 2.17, 1, porte); b(.7, .025, .03, 0, 2.085, 1.03, mLum[0]); b(.05, .16, .025, .44, 1.2, 1.02, mLum[0]);
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) b(.012, 2.02, .02, s * .474, 1.15, -.78 + i * .39, cadre);
  const cv = document.createElement("canvas"); cv.width = 512; cv.height = 96; const g = cv.getContext("2d"); const ecrit = () => { g.fillStyle = "#1f4f68"; g.fillRect(0, 0, 512, 96); g.fillStyle = "#f8f7f4"; g.font = "500 64px Fraunces, Georgia, serif"; g.textAlign = "center"; g.letterSpacing = "10px"; g.fillText("RIPOSE", 260, 70); t.needsUpdate = true; }; const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; ecrit(); document.fonts?.load("500 64px Fraunces").then(ecrit).catch(() => {});
  const mt = new THREE.MeshBasicMaterial({ map: t }), e = new THREE.Mesh(new THREE.PlaneGeometry(.72, .135), mt); e.position.set(0, 2.17, 1.027); G.add(e); for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.PlaneGeometry(1.15, .215), mt); l.position.set(s * .482, 1.75, 0); l.rotation.y = s * Math.PI / 2; G.add(l); }
  return G; })();

/* ---------- Personnage ---------- */
const perso = (() => { const G = new THREE.Group(), peau = mat("#c98f6b"), veste = mat("#1f4f68"), pant = mat("#2b2f38"), chauss = mat("#e9e6df"), chev = mat("#2a1f1a"), sac = mat("#d8cbb8"), M = (g, m, x, y, z, p = G) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; }, cap = (r, l) => new THREE.CapsuleGeometry(r, l, 5, 12);
  const corps = new THREE.Group(); G.add(corps); const t = M(cap(.17, .34), veste, 0, 1.2, 0, corps); t.scale.set(1.12, 1, .78); M(cap(.15, .06), pant, 0, .95, 0, corps).scale.set(1.1, 1, .8); M(new THREE.CylinderGeometry(.055, .06, .1, 10), peau, 0, 1.5, 0, corps); const te = M(new THREE.SphereGeometry(.115, 20, 16), peau, 0, 1.645, 0, corps); te.scale.set(.92, 1.12, 1); const ch = M(new THREE.SphereGeometry(.124, 20, 12, 0, 6.3, 0, 1.75), chev, 0, 1.665, .012, corps); ch.scale.set(.96, 1.12, 1.03); ch.rotation.x = .38; const s = M(cap(.11, .2), sac, 0, 1.22, .17, corps); s.scale.set(1.1, 1, .75);
  const membre = (x, y, r, l, m, bout, mb) => { const a = new THREE.Group(); a.position.set(x, y, 0); G.add(a); M(cap(r, l), m, 0, -l / 2 - r * .3, 0, a); const b = new THREE.Group(); b.position.y = -l - r; a.add(b); M(cap(r * .86, l), m, 0, -l / 2 - r * .3, 0, b); const f = M(bout, mb, 0, -l - r * 1.3, 0, b); a.b = b; a.f = f; return a; };
  const j = [-1, 1].map((k) => { const a = membre(k * .095, .92, .078, .3, pant, new THREE.BoxGeometry(.1, .08, .25), chauss); a.f.position.z = -.05; return a; }), b = [-1, 1].map((k) => { const a = membre(k * .245, 1.4, .052, .2, veste, new THREE.SphereGeometry(.05, 10, 8), peau); a.rotation.z = k * .045; return a; });
  Object.assign(G, { corps, j, b, phase: 0, allure: 0 }); return G; })(); scene.add(perso);
const P = { x: 0, y: 0, z: 0, cap: 0, but: null, coince: 0 }, V = { az: 0, el: .16, d: 5.2, dr: 5.2 };
const touches = new Set(), manche = { x: 0, y: 0, id: null };
function animer(dt, v) { const a = perso.allure += (v - perso.allure) * Math.min(1, dt * 9); perso.phase += dt * (a > .1 ? 2.1 + a * 1.05 : 0); const s = Math.min(1, a / 1.7) * (a > 3 ? 1.25 : 1), p = Math.sin(perso.phase * 1.9) * .52 * s, c = perso.phase * 1.9; [1, -1].forEach((k, i) => { perso.j[i].rotation.x = p * k; perso.j[i].b.rotation.x = -Math.max(0, Math.cos(c) * k) * .95 * s; perso.b[i].rotation.x = -p * k * .85; perso.b[i].b.rotation.x = (.15 + s * (a > 3 ? 1.1 : .25)); }); perso.corps.position.y = Math.abs(Math.cos(c)) * .035 * s; perso.corps.rotation.x = -Math.min(.14, a * .025); }
function marcher(dt) {
  let ax = manche.x, ay = manche.y; const t = (...k) => k.some((q) => touches.has(q)); if (t("KeyW", "ArrowUp")) ay -= 1; if (t("KeyS", "ArrowDown")) ay += 1; if (t("KeyA", "ArrowLeft")) ax -= 1; if (t("KeyD", "ArrowRight")) ax += 1;
  let n = Math.hypot(ax, ay), v = 0, dx = 0, dz = 0; const court = t("ShiftLeft", "ShiftRight") || Math.hypot(manche.x, manche.y) > .93;
  if (n > .12) { P.but = null; ax /= Math.max(1, n); ay /= Math.max(1, n); v = (court ? 6.5 : 2.6) * Math.min(1, n); const s = Math.sin(V.az), c = Math.cos(V.az); n = Math.hypot(ax, ay); dx = (ax * c + ay * s) / n; dz = (-ax * s + ay * c) / n; }
  else if (P.but) { dx = P.but.x - P.x; dz = P.but.z - P.z; const d = Math.hypot(dx, dz); if (d < .35) P.but = null; else { dx /= d; dz /= d; v = d > 25 ? 6 : 2.8; } }
  if (v) { const q = { x: P.x + dx * v * dt, z: P.z + dz * v * dt }; ville.repousser(q, .38);
    for (const c of cabines.children) { const d = Math.hypot(q.x - c.position.x, q.z - c.position.z); if (d < 1.2 && d > .01) { q.x = c.position.x + (q.x - c.position.x) / d * 1.2; q.z = c.position.z + (q.z - c.position.z) / d * 1.2; } }
    const te = ville.tuileEn(q.x, q.z), h = ville.pont(q.x, q.z, P.y), ok = te?.pret && (h != null || !ville.eauEn(q.x, q.z)); if (!ok) { P.but = null; v = 0; if (te && !te.pret && !te.vide) dire("Le quartier suivant se charge."); else if (!te || te.vide) dire("Vous êtes au bord de la zone préparée."); } else { const f = Math.hypot(q.x - P.x, q.z - P.z); if (P.but && f < v * dt * .25) { P.coince += dt; if (P.coince > .7) P.but = null; } else P.coince = 0; P.x = q.x; P.z = q.z; }
    const c = Math.atan2(-dx, -dz); let e = c - P.cap; e = Math.atan2(Math.sin(e), Math.cos(e)); P.cap += e * Math.min(1, dt * 11); if (P.but && !glisse) { let r = P.cap - V.az; r = Math.atan2(Math.sin(r), Math.cos(r)); V.az += r * Math.min(1, dt * 1.3); } }
  const s = ville.sol(P.x, P.z), h = ville.pont(P.x, P.z, P.y), y = h != null && h > s - .3 ? Math.max(h + .08, s) : s; P.y += (y - P.y) * Math.min(1, dt * 14); perso.position.set(P.x, P.y, P.z); perso.rotation.y = P.cap; animer(dt, v); return v;
}
function camMarche(dt) {
  const s = Math.sin(V.az), c = Math.cos(V.az), ty = P.y + 1.62, h = Math.cos(V.el), px = c * .45 * Math.min(1, V.d / 4), pz = -s * .45 * Math.min(1, V.d / 4), X = P.x + px * .6, Z = P.z + pz * .6, f = V.d > 1.2 ? ville.coupe(P.x, P.z, X + s * h * V.d, Z + c * h * V.d, P.y + 1) : 1, lib = Math.max(.35, V.d * f - (f < 1 ? .35 : 0)); V.dr += (lib - V.dr) * (lib < V.dr ? 1 : Math.min(1, dt * 4)); const prem = V.dr < 1; perso.visible = !prem;
  const d = prem ? 0 : V.dr; camV.position.set(X + s * h * d, ty + Math.sin(V.el) * d + (prem ? 0 : .15), Z + c * h * d); camV.position.y = Math.max(camV.position.y, ville.sol(camV.position.x, camV.position.z) + .35); camV.rotation.set(-V.el, V.az, 0, "YXZ");
}

/* ---------- Vues ---------- */
let vol = null, occupe = 0;
function voler(cam, ctl, pos, but, ms = 1500) { if (calme) { cam.position.copy(pos); ctl.target.copy(but); return; } const p0 = cam.position.clone(), b0 = ctl.target.clone(), t0 = performance.now(), rond = ctl === ctlG, d0 = p0.clone().normalize(), r0 = p0.length(), r1 = pos.length(), q = new THREE.Quaternion().setFromUnitVectors(d0, pos.clone().normalize()), id = new THREE.Quaternion();
  vol = (t) => { let k = Math.min(1, Math.max(0, (t - t0) / ms)); const f = k >= 1; k = k * k * (3 - 2 * k); if (rond) cam.position.copy(d0).applyQuaternion(id.clone().slerp(q, k)).multiplyScalar(r0 + (r1 - r0) * k); else cam.position.lerpVectors(p0, pos, k); ctl.target.lerpVectors(b0, but, k); if (f) vol = null; }; }
for (const c of [ctlG, ctlV]) c.addEventListener("start", () => { vol = null; });
function changer(v) { vol = null; vue = v; document.body.dataset.vue = v; ctlG.enabled = v === "monde"; ctlV.enabled = v === "ciel"; for (const [b, k] of [["v-monde", "monde"], ["v-ciel", "ciel"], ["v-marche", "marche"]]) { $(b).setAttribute("aria-pressed", v === k); if (k !== "monde") $(b).disabled = !ici; } camV.fov = v === "marche" ? 62 : 45; camV.near = v === "marche" ? .12 : 4; perso.visible = v === "marche"; touches.clear(); taille(); lister(); reperes(); }
const proche = (lat, lng) => VILLES.map((v) => [v, Math.hypot(v.lat - lat, (v.lng - lng) * Math.cos(lat * .01745))]).sort((a, b) => a[1] - b[1])[0];
async function aller(p, mode = "marche") { // p : {lat, lng, nom?}
  const no = ++occupe, [v, d] = proche(p.lat, p.lng), dans = d < .06; await inventaire; const cle = Math.floor(lngX(p.lng)) + "-" + Math.floor(latY(p.lat)); if (!pret.has(cle)) { await enDirect; if (!direct) { dire("Cet endroit n'est pas encore préparé dans cette version. La ville ouverte la plus proche est " + v.nom + "."); return false; } } if (no !== occupe) return false;
  const local = ici && Math.hypot(...ville.local(p.lat, p.lng)) < 6000;
  if (!local) { ici = { ...(dans ? v : { nom: p.nom ?? "Lieu choisi", style: enFrance(p.lat, p.lng) ? "pierre" : "moderne" }), lat: p.lat, lng: p.lng, france: enFrance(p.lat, p.lng) && v.pays === "France" || dans && v.pays === "France" }; ville.ouvrir(p.lat, p.lng, ici.style); cabines.clear(); }
  attente("Chargement de " + ici.nom, .1); const [x, z] = ville.local(p.lat, p.lng); P.x = x; P.z = z; P.but = null;
  try { await ville.chargerTuile(Math.floor(lngX(p.lng)), Math.floor(latY(p.lat))); } catch (e) { console.error(e); } if (no !== occupe) return false;
  if (!ville.tuileEn(x, z)?.pret) { attente(); ici = null; dire("Ce lieu n'a pas pu se charger. Réessayez dans un instant."); changer("monde"); return false; }
  poserCabines(); placer(x, z, VILLES.includes(p) ? "demo-" + p.id + "-0" : p.id); changer(mode); replier(mode === "marche"); if (mode === "ciel") survol(x, z, 900, true); reglerHeure(+$("h").value);
  for (let i = 0; i < 90; i++) { const r = ville.maj(P.x, P.z, leger ? 260 : 420, 1); attente("Construction de " + ici.nom, Math.min(.95, .3 + i / 25)); await new Promise((f) => setTimeout(f, 0)); if (!r || no !== occupe) break; } attente(); lister(); reperes(); aide(); return true;
}
function placer(x, z, id) { const c = id && cabines.children.find((c) => c.userData.p.id === id); let r;
  if (c) { const a = c.rotation.y; r = { x: c.position.x + Math.sin(a + .5) * 4.2, z: c.position.z + Math.cos(a + .5) * 4.2 }; V.az = a + .42; }
  else { const s = ville.rueProche(x, z, 400); r = s ? { x: s.x, z: s.z } : { x, z }; if (s) V.az = Math.atan2(-s.dx, -s.dz); }
  const q = { x: r.x, z: r.z }; ville.repousser(q, .4); P.x = q.x; P.z = q.z; P.y = ville.sol(P.x, P.z); const h = ville.pont(P.x, P.z, P.y + 3); if (h != null) P.y = h; P.cap = V.az; V.el = .12; V.d = 5.2; V.dr = 5; }
function survol(x, z, d, net) { const y = ville.sol(x, z), but = new THREE.Vector3(x, y, z), dir = net ? new THREE.Vector3(Math.sin(V.az), 0, Math.cos(V.az)) : camV.position.clone().sub(ctlV.target).setY(0).normalize(), pos = but.clone().addScaledVector(dir, d * .75).setY(y + d * .6); if (net) { camV.position.copy(pos); ctlV.target.copy(but); } else voler(camV, ctlV, pos, but); }
function poserCabines() { cabines.clear(); if (!ici) return; for (const p of [...miens, ...CABINES]) { let [x, z] = ville.local(p.lat, p.lng); if (Math.hypot(x, z) > 7000) continue; const t = ville.tuileEn(x, z); if (!t?.pret) { if (!t) ville.chargerTuile(Math.floor(lngX(p.lng)), Math.floor(latY(p.lat)))?.then(poserCabines); else t.attend?.then(() => t.pret && poserCabines()); continue; }
    const r = ville.rueProche(x, z, 150); let a = 0; if (r) { a = Math.atan2(r.dz, -r.dx); if (p.demo || ville.dansBat(x, z)) { let mieux = null; for (const c of [1, -1]) for (const e of [1.5, 2.1, .9]) for (const g of [0, 6, -6, 13, -13, 22, -22, 32, -32, 45, -45]) { const w = (r.w / 2 + e) * c, X = r.x + r.dx * g - r.dz * w, Z = r.z + r.dz * g + r.dx * w; if (mieux || !ville.libre(X, Z) || ville.dansBat(X, Z) || ville.eauEn(X, Z)) continue; const q = { x: X, z: Z }; ville.repousser(q, 1.05); if (Math.hypot(q.x - X, q.z - Z) > .3) continue; mieux = [X, Z, Math.atan2(r.dz * c, -r.dx * c)]; } if (mieux) [x, z, a] = mieux; else { x = r.x; z = r.z; } } }
    const o = gCab.clone(); o.position.set(x, ville.sol(x, z), z); o.rotation.y = a; o.userData.p = p; cabines.add(o); } }

/* ---------- Interface ---------- */
let tDire; function dire(t) { $("dire").textContent = t; $("dire").hidden = false; clearTimeout(tDire); tDire = setTimeout(() => { $("dire").hidden = true; }, 4500); }
function attente(t, v) { $("attente").hidden = !t; if (t) { $("etape").textContent = t; $("barre").style.width = v * 100 + "%"; } }
let vuAide = false; function aide() { if (vuAide || vue !== "marche") return; vuAide = true; dire(tactile ? "Joystick pour marcher, glissez pour regarder, touchez le sol pour y aller." : "ZQSD ou flèches pour marcher, Maj pour courir, glissez pour regarder, cliquez au sol pour y aller."); }
const sansAccent = (s) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
function lister() {
  const q = sansAccent($("cherche").value.trim()), ok = (...t) => !q || sansAccent(t.filter(Boolean).join(" ")).includes(q), L = $("liste"); L.replaceChildren();
  const groupe = (titre, l) => { if (!l.length) return; L.append(el("h2", "", titre)); for (const [nom, sous, cls, f] of l) { const b = el("button"), t = el("div", "", nom); if (sous) t.append(el("small", "", sous)); b.append(el("i", "pt " + cls), t); b.onclick = () => { if (petit()) replier(true); f(); }; L.append(b); } };
  groupe("Vos emplacements", miens.filter((p) => ok(p.nom, p.statut, p.note)).map((p) => [p.nom, p.statut, "", () => ouvrir(p)]));
  const cab = CABINES.filter((p) => ok(p.nom, p.ville)); if (ici) { const d = (p) => Math.hypot(p.lat - ici.lat, p.lng - ici.lng); cab.sort((a, b) => d(a) - d(b)); }
  if (ici && q) { const l = [...ville.tuiles.values()].flatMap((t) => t.lieux ?? []).filter((p) => ok(p.nom)).slice(0, 14); groupe("Lieux à " + ici.nom, l.map((p) => [p.nom, "", "lieu", () => { const [lat, lng] = ville.geo(p.x, p.z); aller({ lat, lng }, vue === "ciel" ? "ciel" : "marche"); }])); }
  groupe("Villes", VILLES.filter((v) => ok(v.nom, v.pays)).map((v) => [v.nom, v.pays, "lieu", () => { fiche(null); aller(v); }]));
  groupe("Cabines, démos fictives", cab.map((p) => [p.nom, "", "demo", () => ouvrir(p)]));
  if (!L.children.length) L.append(el("p", "", "Aucun résultat."));
}
async function ouvrir(p) { if (vue === "monde" && !(await aller(p))) { fiche(p); voler(camG, ctlG, surSphere(p.lat, p.lng, 1.6), ZERO); return; } if (vue !== "monde" && choisi !== p) { const [x, z] = ville.local(p.lat, p.lng); if (vue === "ciel" && Math.hypot(x, z) < 6000) survol(x, z, 260); else { const c = cabines.children.find((c) => c.userData.p.id === p.id); if (!c || Math.hypot(c.position.x - P.x, c.position.z - P.z) > 9) await aller(p); } } fiche(p); }
function fiche(p) {
  const F = $("fiche"); F.replaceChildren(); F.hidden = !p; choisi = p; if (!p) return; const x = el("button", "ferme", "×"); x.setAttribute("aria-label", "Fermer la fiche"); x.onclick = () => fiche(null);
  F.append(x, el("h2", "", p.nom), el("span", "badge" + (p.demo ? "" : " moi"), p.demo ? "Démo fictive" : p.statut)); F.append(el("p", "", p.demo ? "Exemple de cabine RIPOSE ONE. Aucune cabine n'est installée ici." : p.note || ""));
  const la = p.lat.toFixed(5), ln = p.lng.toFixed(5), r = el("div", "rang"), lien = (t, u) => { const a = el("a", "lien", t); a.href = u; a.target = "_blank"; a.rel = "noopener"; r.append(a); }, bt = (t, f, c = "") => { const b = el("button", c, t); b.onclick = () => f(b); r.append(b); };
  if (vue !== "marche") bt("Y aller à pied", () => { aller(p); }, "plein"); if (p.demo) bt("Garder cet emplacement", () => formulaire({ nom: p.nom, lat: p.lat, lng: p.lng })); lien("Google Maps", `https://www.google.com/maps/search/?api=1&query=${la}%2C${ln}`); lien("Street View", `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${la}%2C${ln}`); lien("Google Earth", `https://earth.google.com/web/@${la},${ln},50a,900d,35y,0h,60t,0r`);
  if (!p.demo) { bt("Modifier", () => formulaire(p)); bt("Supprimer", (b) => { if (b.dataset.sur) supprimer(p); else { b.dataset.sur = 1; b.textContent = "Confirmer la suppression"; } }); } F.append(r);
}
let marques = []; const v3 = new THREE.Vector3();
function reperes() { const R = $("reperes"); R.replaceChildren(); marques = []; const pose = (nom, cls, f, v) => { const b = el(f ? "button" : "div", "rep " + (f ? "" : "lieu")); b.append(el("i", "pt " + cls), el("span", "", nom)); if (f) { b.setAttribute("aria-label", nom); b.onclick = f; } R.append(b); marques.push({ b, v, l: nom.length * 7.6 + 46, f }); };
  if (vue === "monde") { for (const p of miens) pose(p.nom, "", () => ouvrir(p), surSphere(p.lat, p.lng, 1.002)); for (const v of VILLES) pose(v.nom, "demo", () => aller(v), surSphere(v.lat, v.lng, 1.002)); }
  else for (const c of cabines.children) pose(c.userData.p.nom, c.userData.p.demo ? "demo" : "", () => ouvrir(c.userData.p), c.position.clone().setY(c.position.y + (vue === "marche" ? 2.9 : 9))); }
function placerReperes(cam) { const pris = [], W = innerWidth, H = innerHeight; for (const m of marques) { v3.copy(m.v); let cache = vue === "monde" ? v3.dot(cam.position) < 1 : false; if (vue === "marche") { const d = Math.hypot(v3.x - P.x, v3.z - P.z); cache = d > 700; } v3.project(cam); const x = (v3.x + 1) / 2 * W, y = (1 - v3.y) / 2 * H, dehors = cache || v3.z > 1 || x < 0 || x > W || y < 0 || y > H; m.b.style.visibility = dehors ? "hidden" : "visible"; if (dehors) continue; m.b.style.transform = `translate(${x}px,${y}px)`; const b = [x - 12, y - 14, x - 12 + m.l, y + 14], choc = pris.some((c) => b[0] < c[2] && b[2] > c[0] && b[1] < c[3] && b[3] > c[1]); m.b.classList.toggle("muet", choc); if (!choc) pris.push(b); } }
const plan = $("plan"), px = plan.getContext("2d", { willReadFrequently: false }), cvp = document.createElement("canvas"); cvp.width = cvp.height = 512; const cxp = cvp.getContext("2d"); let planC = null, planN = -1;
function majPlan() { const M = 360; if (!planC || Math.hypot(P.x - planC[0], P.z - planC[1]) > 45 || planN !== ville.quartiers.size && ville.quartiers.size < 9) { planC = [P.x, P.z]; planN = ville.quartiers.size; ville.peindre(cxp, 512, P.x - M / 2, P.z - M / 2, M, { fond: "#ddd6c8", plan: true }); }
  const n = plan.width, z = 200, e = n / z; px.setTransform(1, 0, 0, 1, 0, 0); px.clearRect(0, 0, n, n); px.save(); px.beginPath(); px.arc(n / 2, n / 2, n / 2, 0, 7); px.clip(); px.translate(n / 2, n / 2); px.rotate(V.az); px.scale(e, e); px.translate(-P.x, -P.z); px.drawImage(cvp, planC[0] - M / 2, planC[1] - M / 2, M, M); for (const c of cabines.children) { px.fillStyle = "#1f4f68"; px.strokeStyle = "#fff"; px.lineWidth = 1.6; px.beginPath(); px.arc(c.position.x, c.position.z, 5, 0, 7); px.fill(); px.stroke(); } px.restore(); px.translate(n / 2, n / 2); px.rotate(V.az - P.cap); px.fillStyle = "#c8452f"; px.strokeStyle = "#fff"; px.lineWidth = 3; px.beginPath(); px.moveTo(0, -15); px.lineTo(10, 11); px.lineTo(0, 6); px.lineTo(-10, 11); px.closePath(); px.fill(); px.stroke(); }

/* ---------- Ajout et sauvegarde ---------- */
export function lirePosition(t) { const n = "(-?\\d{1,3}(?:\\.\\d+)?)"; for (const e of [`!3d${n}!4d${n}`, `[?&](?:q|query|ll|destination)=${n}(?:,|%2C)\\+?${n}`, `@${n},${n}`, `^\\s*${n}\\s*[,; ]\\s*${n}\\s*$`]) { const m = t.match(new RegExp(e, "i")); if (m && Math.abs(m[1]) <= 90 && Math.abs(m[2]) <= 180) return [+m[1], +m[2]]; } return null; }
function formulaire(p) { edite = p?.id ? p : null; $("dlg-t").textContent = edite ? "Modifier l'emplacement" : "Ajouter un emplacement"; $("f-nom").value = p?.nom ?? ""; $("f-statut").value = p?.statut ?? "Idée"; $("f-note").value = p?.note ?? ""; if (!p && vue === "marche") { const [a, b] = ville.geo(P.x, P.z); p = { lat: a, lng: b }; } $("f-pos").value = p?.lat != null ? p.lat.toFixed(5) + ", " + p.lng.toFixed(5) : ""; $("f-err").textContent = ""; $("dlg").showModal(); }
$("ajouter").onclick = () => formulaire(); $("f-annuler").onclick = () => $("dlg").close();
$("f-carte").onclick = () => { $("dlg").close(); viseur = true; $("viseur").hidden = false; document.body.classList.add("vise"); };
function finViseur() { viseur = false; $("viseur").hidden = true; document.body.classList.remove("vise"); $("dlg").showModal(); } $("annuler-viseur").onclick = finViseur;
$("form").onsubmit = async (e) => { e.preventDefault(); const pos = lirePosition($("f-pos").value), err = (t) => { $("f-err").textContent = t; }; if (!pos) return err(/goo\.gl/.test($("f-pos").value) ? "Les liens courts ne contiennent pas la position. Ouvrez le lien, puis copiez les coordonnées." : "Position non reconnue. Exemple : 43.2951, 5.3740");
  const p = { id: edite?.id ?? "e" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), nom: $("f-nom").value.trim(), statut: $("f-statut").value, note: $("f-note").value.trim(), lat: pos[0], lng: pos[1] }; if (!p.nom) return err("Donnez un nom à l'emplacement.");
  try { const { id, ...d } = p; if (db) await db.doc("emplacements/" + id).set(d); else enregistrerLocal([...miens.filter((m) => m.id !== id), p]); } catch (x) { console.error(x); return err("L'enregistrement a échoué. Réessayez."); }
  recevoir([...miens.filter((m) => m.id !== p.id), p]); $("dlg").close(); $("cherche").value = ""; lister(); choisi = null; ouvrir(p); };
async function supprimer(p) { try { if (db) await db.doc("emplacements/" + p.id).delete(); else enregistrerLocal(miens.filter((m) => m.id !== p.id)); } catch (x) { console.error(x); dire("La suppression a échoué. Réessayez."); return; } recevoir(miens.filter((m) => m.id !== p.id)); fiche(null); }
const CLE = "ripose-carte", enregistrerLocal = (l) => localStorage.setItem(CLE, JSON.stringify(l)), valide = (p) => p && typeof p.nom === "string" && Number.isFinite(p.lat) && Number.isFinite(p.lng);
function recevoir(l) { miens = l.filter(valide).sort((a, b) => a.nom.localeCompare(b.nom, "fr")); poserCabines(); lister(); reperes(); }

/* ---------- Commandes ---------- */
function replier(o) { $("replier").setAttribute("aria-expanded", !o); } $("replier").onclick = () => replier($("replier").getAttribute("aria-expanded") === "true"); if (petit()) replier(true);
$("cherche").oninput = lister; $("h").oninput = (e) => reglerHeure(+e.target.value);
$("v-monde").onclick = () => { fiche(null); occupe++; attente(); changer("monde"); if (ici) camG.position.copy(surSphere(ici.lat, ici.lng, Math.max(2, camG.position.length()))); }; $("v-ciel").onclick = () => { fiche(null); const deja = vue === "marche"; changer("ciel"); if (deja) survol(P.x, P.z, 420, true); }; $("v-marche").onclick = () => { fiche(null); const [x, z] = vue === "ciel" ? [ctlV.target.x, ctlV.target.z] : [P.x, P.z]; if (vue === "ciel" && Math.hypot(x - P.x, z - P.z) > 60) placer(x, z); changer("marche"); aide(); };
const saisie = (e) => /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || $("dlg").open;
addEventListener("keydown", (e) => { if (saisie(e) || e.ctrlKey || e.metaKey || vue !== "marche") return; if (/^(Key[WASD]|Arrow|Shift)/.test(e.code)) { touches.add(e.code); if (/^Arrow/.test(e.code)) e.preventDefault(); } }); addEventListener("keyup", (e) => touches.delete(e.code)); addEventListener("blur", () => touches.clear());
let glisse = null, appui = null; const doigts = new Map(); let ecart = 0; const rayon = new THREE.Raycaster();
canvas.addEventListener("pointerdown", (e) => { appui = [e.clientX, e.clientY, performance.now()]; if (vue !== "marche") return; doigts.set(e.pointerId, [e.clientX, e.clientY]); canvas.setPointerCapture(e.pointerId); if (doigts.size === 1) glisse = [e.clientX, e.clientY]; else { glisse = null; appui = null; const [a, b] = [...doigts.values()]; ecart = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
canvas.addEventListener("pointermove", (e) => { if (vue !== "marche" || !doigts.has(e.pointerId)) return; doigts.set(e.pointerId, [e.clientX, e.clientY]); if (doigts.size === 2) { const [a, b] = [...doigts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); V.d = THREE.MathUtils.clamp(V.d * ecart / d, .3, 14); ecart = d; } else if (glisse) { const s = tactile ? .0062 : .0042; V.az -= (e.clientX - glisse[0]) * s; V.el = THREE.MathUtils.clamp(V.el + (e.clientY - glisse[1]) * s, -1.1, 1.2); glisse = [e.clientX, e.clientY]; } });
for (const n of ["pointerup", "pointercancel"]) canvas.addEventListener(n, (e) => { doigts.delete(e.pointerId); glisse = null; if (n === "pointerup") toucher(e); });
canvas.addEventListener("wheel", (e) => { if (vue !== "marche") return; e.preventDefault(); V.d = THREE.MathUtils.clamp(V.d * Math.exp(e.deltaY * .0012), .3, 14); }, { passive: false });
function toucher(e) {
  if (!appui || Math.hypot(e.clientX - appui[0], e.clientY - appui[1]) > 6 || performance.now() - appui[2] > 450) return; const cam = vue === "monde" ? camG : camV; rayon.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), cam); let g;
  if (vue === "monde") { const t = rayon.intersectObject(terre)[0]; if (!t) return; const p = t.point.normalize(); g = [Math.asin(p.y) * 180 / Math.PI, ((Math.atan2(p.z, -p.x) * 180 / Math.PI - 180 + 540) % 360) - 180]; if (!viseur) { if (camG.position.length() > 1.45 && !direct) return; aller({ lat: g[0], lng: g[1] }); return; } }
  else { if (!viseur) { const c = rayon.intersectObjects(cabines.children, true)[0]; if (c) { let o = c.object; while (!o.userData.p) o = o.parent; ouvrir(o.userData.p); return; } }
    const o = rayon.ray.origin, d = rayon.ray.direction; let s = 0, x, z, ok = false; for (let pas = vue === "marche" ? .3 : 4; s < (vue === "marche" ? 160 : 4000); s += pas) { x = o.x + d.x * s; z = o.z + d.z * s; const y = o.y + d.y * s, h = Math.max(ville.sol(x, z), ville.pont(x, z, P.y) ?? -99); if (y < h) { ok = true; break; } pas = vue === "marche" ? Math.min(2, .3 + s * .012) : 4; } if (!ok) return;
    if (viseur) g = ville.geo(x, z); else if (vue === "marche") { P.but = { x, z }; P.coince = 0; return; } else { placer(x, z); changer("marche"); aide(); return; } }
  finViseur(); $("f-pos").value = g.map((n) => n.toFixed(5)).join(", ");
}
{ const j = $("manche"), b = j.firstElementChild, fin = () => { manche.x = manche.y = 0; manche.id = null; b.style.transform = ""; }; j.addEventListener("pointerdown", (e) => { manche.id = e.pointerId; j.setPointerCapture(e.pointerId); bouge(e); }); const bouge = (e) => { if (e.pointerId !== manche.id) return; const r = j.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / 46, y = (e.clientY - r.top - r.height / 2) / 46; const n = Math.max(1, Math.hypot(x, y)); manche.x = x / n; manche.y = y / n; b.style.transform = `translate(${manche.x * 40}px,${manche.y * 40}px)`; }; j.addEventListener("pointermove", bouge); j.addEventListener("pointerup", fin); j.addEventListener("pointercancel", fin); }

function taille() { rendu.setSize(innerWidth, innerHeight, false); for (const c of [camG, camV]) { c.aspect = innerWidth / innerHeight; if (petit() || (c === camV && vue === "marche")) c.clearViewOffset(); else c.setViewOffset(innerWidth, innerHeight, -150, 0, innerWidth, innerHeight); c.updateProjectionMatrix(); } }
addEventListener("resize", taille); reglerHeure(15); changer("monde");

/* ---------- Boucle ---------- */
let avant = performance.now(), nI = 0, somme = 0, dernierNom = 0; const lum = new THREE.Vector3();
rendu.setAnimationLoop((t) => {
  const brut = t - avant, dt = Math.min(.05, Math.max(0, brut / 1000)); avant = t; vol?.(t); commun.temps.value = t / 1000;
  if (vue === "monde") { ctlG.rotateSpeed = Math.min(.8, (camG.position.length() - 1) * .35); ctlG.update(); soleilG.position.copy(camG.position).add(new THREE.Vector3(-1.5, 1.2, .8)); camG.updateMatrixWorld(); rendu.render(globe, camG); placerReperes(camG); return; }
  const m = vue === "marche"; let cx, cz, large;
  if (m) { marcher(dt); camMarche(dt); cx = P.x; cz = P.z; large = 75; ville.solFin(P.x - Math.sin(V.az) * 14, P.z - Math.cos(V.az) * 14); scene.fog.near = leger ? 250 : 420; scene.fog.far = leger ? 620 : 1050; }
  else { ctlV.update(); camV.position.y = Math.max(camV.position.y, ville.sol(camV.position.x, camV.position.z) + 12); cx = ctlV.target.x; cz = ctlV.target.z; const d = camV.position.distanceTo(ctlV.target); large = Math.min(900, d * .9); scene.fog.near = 1200 + d; scene.fog.far = 2600 + d * 2; if (Math.hypot(cx - P.x, cz - P.z) > 30 && (nI & 31) === 0) commun.finPos.value.x = 1e6, ville.finC = null; }
  ville.maj(cx, cz, m ? (leger ? 520 : 950) : (leger ? 900 : 1700), leger ? 2 : m ? 4 : 6);
  const s = commun.soleilDir.value, o = soleil.shadow.camera, pas = large * 2 / soleil.shadow.mapSize.x * 8, sx = Math.round(cx / pas) * pas, sz = Math.round(cz / pas) * pas, sy = ville.sol(cx, cz); if (o.right !== large) { o.left = o.bottom = -large; o.right = o.top = large; o.near = 1; o.far = m ? 900 : 2600; soleil.shadow.bias = m ? -.00012 : -.0004; soleil.shadow.normalBias = m ? .03 : .3; o.updateProjectionMatrix(); } soleil.target.position.set(sx, sy, sz); soleil.position.set(sx, sy, sz).addScaledVector(s, m ? 520 : 1200);
  dome.position.copy(camV.position); let pr = null, dp = 60; for (const c of cabines.children) { const d = Math.hypot(c.position.x - cx, c.position.z - cz); if (d < dp) { dp = d; pr = c; } } if (pr) lueur.position.set(0, 1.9, 1.5).applyAxisAngle(THREE.Object3D.DEFAULT_UP, pr.rotation.y).add(pr.position); lueur.visible = !!pr;
  camV.updateMatrixWorld(); rendu.render(scene, camV); placerReperes(camV);
  if (m && (nI & 1) === 0) majPlan(); if (m && t - dernierNom > 400) { dernierNom = t; const r = ville.rueProche(P.x, P.z, 40, true); $("rue").textContent = (r?.n ? r.n + ", " : "") + ici.nom; $("pres").hidden = !(pr && dp < 7 && !choisi); if (pr) $("pres").onclick = () => fiche(pr.userData.p); }
  nI++; if (brut < 400) somme += brut; if (nI % 90 === 0) { const f = somme / 90; somme = 0; if (f > 30 && ratio > .9) { ratio = Math.max(.9, ratio * .82); rendu.setPixelRatio(ratio); taille(); } }
});
new THREE.TextureLoader().loadAsync("data/terre.jpg").then((x) => { x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8; terre.material.map = x; terre.material.color.set("#fff"); terre.material.needsUpdate = true; }).catch(console.error).finally(() => { if (!occupe) attente(); });
(async () => { try { recevoir(JSON.parse(localStorage.getItem(CLE) || "[]")); } catch { /* stockage indisponible */ } $("stock").textContent = "Vos emplacements sont enregistrés dans ce navigateur seulement."; try { db = await window.claude?.use?.("db") ?? null; } catch { db = null; } if (!db) return; $("stock").textContent = "Vos emplacements sont enregistrés avec la carte, sur tous vos appareils."; db.collection("emplacements").onSnapshot((s) => recevoir(s.docs.map((d) => ({ ...d.data(), id: d.id }))), (e) => { console.error(e); $("stock").textContent = "Lecture des emplacements impossible. Rechargez la page."; }); })();
window.essai = { P, V, ville, cabines, rendu, get ratio() { return ratio; } };
