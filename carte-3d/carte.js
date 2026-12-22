import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { Ville, commun, majLampes, enseignes } from "./ville.js";
import { fabriquer, lngX, latY, enFrance, U, ZT } from "./tuiles.js";
import { VILLES, CABINES } from "./lieux.js";
import { cabineOne, kiosque, lumieres } from "./cabine.js";
import { Qualite } from "./qualite.js";
import { t as tr, prix, langue, changerLangue, traduirePage } from "./textes.js";
import { vitrine } from "./vitrine.js";
import { Vie } from "./vie.js";
import { Foule, PIECES, cycle } from "./corps.js";
traduirePage();

const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const calme = matchMedia("(prefers-reduced-motion: reduce)").matches, tactile = matchMedia("(pointer: coarse)").matches, petit = () => innerWidth <= 760, leger = tactile || innerWidth <= 760;
let vue = "monde", ici = null, miens = [], choisi = null, viseur = false, db = null, edite = null, direct = null, visite = null;
const params = new URLSearchParams(location.search), CLE = "ripose-carte"; let gestion = params.has("gestion") || !!window.claude; try { gestion ||= (localStorage.getItem(CLE) ?? "[]").length > 2; } catch { /* stockage indisponible */ }
const offres = fetch("data/offres.json").then((r) => r.json()).catch(() => null);

/* ---------- Donnees : villes preparees, ou n'importe ou en direct si le reseau de la page le permet ---------- */
const octets = async (u) => { for (let k = 0; ; k++) { try { const r = await fetch(u); if (!r.ok) throw new Error(r.status); return await r.arrayBuffer(); } catch (e) { if (k > 1) throw e; await new Promise((r) => setTimeout(r, 700)); } } };
const png = async (b) => { const im = await createImageBitmap(new Blob([b]), { colorSpaceConversion: "none", premultiplyAlpha: "none" }), c = new OffscreenCanvas(im.width, im.height).getContext("2d", { willReadFrequently: true }); c.drawImage(im, 0, 0); return c.getImageData(0, 0, im.width, im.height); };
const image = async (u) => { const r = await fetch(u); return r.ok ? createImageBitmap(await r.blob()) : null; };
const decompresser = (b64) => new Response(new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream("gzip"))).json();
const pret = new Set(), photos = new Set();
const inventaire = fetch("data/inventaire.json").then((r) => r.json()).then((l) => l.forEach((e) => (e.k === "t" ? pret : photos).add(e.n))).catch(console.error);
const enDirect = (async () => { try { const c = new AbortController(); setTimeout(() => c.abort(), 6000); const r = await fetch("https://tiles.openfreemap.org/planet", { signal: c.signal }); direct = (await r.json()).tiles[0]; } catch { direct = null; } $("portee").textContent = direct ? tr("Cliquez n'importe où sur le globe pour y aller.") : tr("{n} villes sont ouvertes dans cette version.", { n: VILLES.length }); })();
const source = {
  async tuile(x, y) { await inventaire; if (pret.has(x + "-" + y)) return decompresser(JSON.parse(new TextDecoder().decode(await octets(`data/b/${x}-${y}.json`)))); await enDirect; return direct ? fabriquer(x, y, { octets, png, ofm: direct }) : null; },
  async photo(z, x, y) { await inventaire; const n = `${z}-${x}-${y}`; if (photos.has(n)) return image(`data/p/${n}.webp`); await enDirect; const c = 2 ** z, la = Math.atan(Math.sinh(Math.PI * (1 - 2 * (y + .5) / c))) * 57.2958, lo = (x + .5) / c * 360 - 180; if (!direct || !enFrance(la, lo) || !ici?.france) return null;
    const T = 40075016.6856, t = T / c; return image(`https://data.geopf.fr/wms-r/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&STYLES=&CRS=EPSG:3857&BBOX=${x * t - T / 2},${T / 2 - (y + 1) * t},${(x + 1) * t - T / 2},${T / 2 - y * t}&LAYERS=HR.ORTHOIMAGERY.ORTHOPHOTOS&WIDTH=2048&HEIGHT=2048&FORMAT=image/jpeg`); },
};

/* ---------- Rendu ---------- */
const canvas = $("vue"), rendu = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
const qualite = new Qualite(leger, () => taille()), aniso = Math.min(16, rendu.capabilities.getMaxAnisotropy()); rendu.shadowMap.enabled = true; rendu.shadowMap.type = THREE.PCFShadowMap; rendu.shadowMap.autoUpdate = false; rendu.toneMapping = THREE.ACESFilmicToneMapping; rendu.toneMappingExposure = 1.12; rendu.info.autoReset = true;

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
const dome = new THREE.Mesh(new THREE.SphereGeometry(8000, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: { bruit: commun.bruit, temps: commun.temps, h: commun.cielH, b: commun.cielB, s: commun.soleilDir, nuit: commun.nuit }, vertexShader: "varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "uniform sampler2D bruit;uniform vec3 h,b,s;uniform float nuit,temps;varying vec3 p;void main(){vec3 d=normalize(p);float a=max(0.,dot(d,normalize(s)));vec3 c=mix(b,h,pow(clamp(d.y*1.5,0.,1.),.6));vec2 q=d.xz/(d.y+.13)*.055+temps*.00035;float n=texture2D(bruit,q).r*.62+texture2D(bruit,q*2.7+.3).g*.27+texture2D(bruit,q*7.1).r*.11,o=smoothstep(.5,.68,n)*smoothstep(.02,.22,d.y),e=smoothstep(.5,.85,texture2D(bruit,q+normalize(s.xz+1e-4)*.012).r*.62+n*.38);vec3 nu=mix(vec3(1.),b,.25+nuit*.6)*mix(1.12,.72,e)*(1.-nuit*.82);c=mix(c,nu,o*.82);gl_FragColor=vec4(c+vec3(1.,.8,.55)*(pow(a,900.)*4.*(1.-o)+pow(a,18.)*.2)*(1.-nuit),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}" })); dome.renderOrder = -1; dome.frustumCulled = false; scene.add(dome);
const ville = new Ville(source, { aniso, finPx: leger ? 1536 : 2048, finM: leger ? 56 : 72, moyPx: leger ? 1536 : 2048, moyM: leger ? 260 : 380, fondPx: leger ? 512 : 1024, arbres: leger ? .6 : 1 }); scene.add(ville.groupe);
const cabines = new THREE.Group(); scene.add(cabines);

const TEINTES = [ // heure, zenith, horizon, soleil, force soleil, force ciel, nuit
  [5, "#0c1528", "#2b3553", "#5b6c96", .25, .5, .95], [6.5, "#5b7fb0", "#f0b48c", "#ffb27a", 1.7, 1, .25], [8.5, "#5f9bd6", "#d5e4ee", "#ffe6c4", 2.7, 1.45, 0], [13, "#4a8fd6", "#cfe2f0", "#fff6e8", 3.1, 1.6, 0], [18, "#5a94cf", "#e2e2da", "#ffdca8", 2.7, 1.35, 0], [20, "#4b6596", "#f0a070", "#ff9a5a", 1.9, .95, .25], [21.3, "#151d3a", "#51496a", "#7a78a8", .45, .6, .9], [23, "#060b18", "#16213a", "#6a80b8", .4, .5, 1]];
const melange = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t);
let nuitN = 0; const ombre = { change: true, x: 1e9, z: 0, l: 0, v: -1, n: 0 };
function reglerHeure(h) {
  let i = 0; while (i < TEINTES.length - 2 && h > TEINTES[i + 1][0]) i++; const a = TEINTES[i], b = TEINTES[i + 1], t = Math.min(1, Math.max(0, (h - a[0]) / (b[0] - a[0]))), m = (k) => a[k] + (b[k] - a[k]) * t;
  commun.cielH.value.copy(melange(a[1], b[1], t)); commun.cielB.value.copy(melange(a[2], b[2], t)); scene.fog.color.copy(commun.cielB.value); soleil.color.copy(melange(a[3], b[3], t)); soleil.intensity = m(4) * 1.12; ciel.intensity = m(5) * 1.32; const n = commun.nuit.value = m(6); majLampes(n);
  ciel.color.copy(melange("#dfeaff", "#5f86e6", n)); ciel.groundColor.copy(melange("#a08c74", "#2b3a63", n)); nuitN = n; ombre.change = true; for (const c of lumieres) c.emissiveIntensity = .35 + n * 1.6;
  const an = (h - 5.5) / 16 * Math.PI, sud = ici && ici.lat < 0 ? -1 : 1; commun.soleilDir.value.set(Math.cos(an), Math.max(.22, Math.sin(an) * .95), .55 * sud).normalize();
  $("ho").textContent = Math.floor(h) + " h" + (h % 1 ? " " + String(Math.round(h % 1 * 60)).padStart(2, "0") : "");
}

/* ---------- Cabines ---------- */
const mat = (c, o) => new THREE.MeshLambertMaterial({ color: c, ...o });
const lueur = new THREE.PointLight("#ffd9a0", 0, 14, 1.6); scene.add(lueur); // toujours presente : l'ajouter ou la retirer recompilerait les matieres
const portes = (o) => { const l = []; o.traverse((x) => { if (x.name === "porte") l.push(x); }); return l; };

/* ---------- Personnage ---------- */
const perso = new Foule(1, true); Object.assign(perso, { phase: 0, allure: 0 }); perso.habiller(0, { couleurs: ["#c98f6b", "#24506b", "#2f3542", "#2a1d16", "#cdbfa9"], coiffure: PIECES.court, sac: PIECES.dos, plus: PIECES.capuche, morpho: -.22 }); scene.add(perso);
const tache = (() => { const cv = document.createElement("canvas"); cv.width = cv.height = 64; const g = cv.getContext("2d"), d = g.createRadialGradient(32, 32, 2, 32, 32, 31); d.addColorStop(0, "rgba(20,22,30,.62)"); d.addColorStop(1, "rgba(20,22,30,0)"); g.fillStyle = d; g.fillRect(0, 0, 64, 64); const m = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); scene.add(m); return m; })();
const P = { x: 0, y: 0, z: 0, cap: 0, but: null, coince: 0 }, V = { az: 0, el: .16, d: 5.2, dr: 5.2 };
const touches = new Set(), manche = { x: 0, y: 0, id: null };
function animer(dt, v, perso) { const a = perso.allure += (v - perso.allure) * Math.min(1, dt * 8); perso.phase = (perso.phase + dt * (a > .05 ? 2 * Math.PI * a / cycle(a) : 0)) % (Math.PI * 200); perso.animer(0, perso.phase, a, calme ? 0 : Math.sin(commun.temps.value * .45) * .22 * Math.max(0, 1 - a)); }
function marcher(dt) {
  let ax = manche.x, ay = manche.y; const t = (...k) => k.some((q) => touches.has(q)); if (t("KeyW", "ArrowUp")) ay -= 1; if (t("KeyS", "ArrowDown")) ay += 1; if (t("KeyA", "ArrowLeft")) ax -= 1; if (t("KeyD", "ArrowRight")) ax += 1;
  let n = Math.hypot(ax, ay), v = 0, dx = 0, dz = 0; const court = t("ShiftLeft", "ShiftRight") || Math.hypot(manche.x, manche.y) > .93;
  if (n > .12) { P.but = null; ax /= Math.max(1, n); ay /= Math.max(1, n); v = (court ? 6.5 : 2.6) * Math.min(1, n); const s = Math.sin(V.az), c = Math.cos(V.az); n = Math.hypot(ax, ay); dx = (ax * c + ay * s) / n; dz = (-ax * s + ay * c) / n; }
  else if (P.but) { dx = P.but.x - P.x; dz = P.but.z - P.z; const d = Math.hypot(dx, dz); if (d < .35) P.but = null; else { dx /= d; dz /= d; v = d > 25 ? 6 : 2.8; } }
  if (v) { const q = { x: P.x + dx * v * dt, z: P.z + dz * v * dt }; ville.repousser(q, .38);
    for (const c of cabines.children) { const d = Math.hypot(q.x - c.position.x, q.z - c.position.z); const R = c.userData.p.kiosque ? 2.7 : 1.2; if (d < R && d > .01) { q.x = c.position.x + (q.x - c.position.x) / d * R; q.z = c.position.z + (q.z - c.position.z) / d * R; } }
    const te = ville.tuileEn(q.x, q.z), h = ville.pont(q.x, q.z, P.y), ok = te?.pret && (h != null || !ville.eauEn(q.x, q.z)); if (!ok) { P.but = null; v = 0; if (te && !te.pret && !te.vide) dire(tr("Le quartier suivant se charge.")); else if (!te || te.vide) dire(tr("Vous êtes au bord de la zone préparée.")); } else { const f = Math.hypot(q.x - P.x, q.z - P.z); if (P.but && f < v * dt * .25) { P.coince += dt; if (P.coince > .7) P.but = null; } else P.coince = 0; P.x = q.x; P.z = q.z; }
    const c = Math.atan2(-dx, -dz); let e = c - P.cap; e = Math.atan2(Math.sin(e), Math.cos(e)); P.cap += e * Math.min(1, dt * 11); if (P.but && !glisse) { let r = P.cap - V.az; r = Math.atan2(Math.sin(r), Math.cos(r)); V.az += r * Math.min(1, dt * 1.3); } }
  const s = ville.sol(P.x, P.z), h = ville.pont(P.x, P.z, P.y), y = h != null && h > s - .3 ? Math.max(h + .08, s) : s; P.y += (y - P.y) * Math.min(1, dt * 14); perso.position.set(P.x, P.y, P.z); perso.rotation.y = P.cap; animer(dt, v, perso); return v;
}
/* Visite d'une cabine : debout devant la porte ouverte, ou assis dans le fauteuil */
const vL = new THREE.Vector3(), capObj = (o) => { let a = 0; for (; o; o = o.parent) a += o.rotation.y; return a; };
function visiter(c, poste) { if (!c) return; const cab = c.userData.p.kiosque ? portes(c)[0].parent : c; visite = { c, cab, poste }; fiche(null); touches.clear(); P.but = null; V.az = capObj(cab) + (poste === "siege" ? Math.PI : 0); V.el = poste === "siege" ? .1 : .3; cab.updateWorldMatrix(true, false); visite.pos = cab.localToWorld(vL.set(poste === "siege" ? 0 : .1, poste === "siege" ? 1.2 : 1.62, poste === "siege" ? -.5 : 1.5)).clone(); $("visite").hidden = false; $("v-siege").textContent = tr(poste === "siege" ? "Se lever" : "S'asseoir"); $("pres").hidden = true; taille(); ombre.change = true; }
function sortir() { if (!visite) return; const { cab } = visite, a = capObj(cab), q = cab.localToWorld(vL.set(.5, 0, 3.1)); visite = null; $("visite").hidden = true; P.x = q.x; P.z = q.z; P.cap = V.az = a; V.el = .12; V.d = V.dr = 4.5; taille(); }
function battants(dt, pr, dp) { if (!pr) return; for (const p of portes(pr)) { const dedans = visite?.cab === p.parent, but = dedans ? (visite.poste === "siege" ? -.0 : -1.75) : !pr.userData.p.kiosque && dp < 2.6 ? -1.2 : 0, e = but - p.rotation.y; if (Math.abs(e) > .002) { p.rotation.y += calme ? e : e * Math.min(1, dt * 5); ombre.change = true; } } }
function camMarche(dt) {
  if (visite) { commun.proche.value = 0; perso.visible = false; camV.position.copy(visite.pos); camV.rotation.set(-V.el, V.az, 0, "YXZ"); return; }
  const s = Math.sin(V.az), c = Math.cos(V.az), ty = P.y + 1.62, h = Math.cos(V.el), px = c * .45 * Math.min(1, V.d / 4), pz = -s * .45 * Math.min(1, V.d / 4), X = P.x + px * .6, Z = P.z + pz * .6, f = V.d > 1.2 ? ville.coupe(P.x, P.z, X + s * h * V.d, Z + c * h * V.d, P.y + 1) : 1, lib = Math.max(.35, V.d * f - (f < 1 ? .35 : 0)); V.dr += (lib - V.dr) * (lib < V.dr ? 1 : Math.min(1, dt * 4)); const prem = V.dr < 1; perso.visible = !prem;
  commun.proche.value = prem ? 0 : V.dr; const d = prem ? 0 : V.dr; camV.position.set(X + s * h * d, ty + Math.sin(V.el) * d + (prem ? 0 : .15), Z + c * h * d); camV.position.y = Math.max(camV.position.y, ville.sol(camV.position.x, camV.position.z) + .35); camV.rotation.set(-V.el, V.az, 0, "YXZ");
}

/* ---------- Vues ---------- */
let vol = null, occupe = 0;
function voler(cam, ctl, pos, but, ms = 1500) { if (calme) { cam.position.copy(pos); ctl.target.copy(but); return; } const p0 = cam.position.clone(), b0 = ctl.target.clone(), t0 = performance.now(), rond = ctl === ctlG, d0 = p0.clone().normalize(), r0 = p0.length(), r1 = pos.length(), q = new THREE.Quaternion().setFromUnitVectors(d0, pos.clone().normalize()), id = new THREE.Quaternion();
  vol = (t) => { let k = Math.min(1, Math.max(0, (t - t0) / ms)); const f = k >= 1; k = k * k * (3 - 2 * k); if (rond) cam.position.copy(d0).applyQuaternion(id.clone().slerp(q, k)).multiplyScalar(r0 + (r1 - r0) * k); else cam.position.lerpVectors(p0, pos, k); ctl.target.lerpVectors(b0, but, k); if (f) vol = null; }; }
for (const c of [ctlG, ctlV]) c.addEventListener("start", () => { vol = null; });
function changer(v) { vol = null; vue = v; document.body.dataset.vue = v; ctlG.enabled = v === "monde"; ctlV.enabled = v === "ciel"; for (const [b, k] of [["v-monde", "monde"], ["v-ciel", "ciel"], ["v-marche", "marche"]]) { $(b).setAttribute("aria-pressed", v === k); if (k !== "monde") $(b).disabled = !ici; } if (visite) sortir(); camV.fov = v === "marche" ? 62 : 45; camV.near = v === "marche" ? .12 : 4; perso.visible = v === "marche"; ombre.change = true; document.body.classList.toggle("ville", v !== "monde"); touches.clear(); taille(); lister(); reperes(); }
const proche = (lat, lng) => VILLES.map((v) => [v, Math.hypot(v.lat - lat, (v.lng - lng) * Math.cos(lat * .01745))]).sort((a, b) => a[1] - b[1])[0];
async function aller(p, mode = "marche") { // p : {lat, lng, nom?}
  const no = ++occupe, [v, d] = proche(p.lat, p.lng), dans = d < .06; await inventaire; const cle = Math.floor(lngX(p.lng)) + "-" + Math.floor(latY(p.lat)); if (!pret.has(cle)) { await enDirect; if (!direct) { dire(tr("Cet endroit n'est pas encore préparé dans cette version. La ville ouverte la plus proche est {v}.", { v: tr(v.nom) })); return false; } } if (no !== occupe) return false;
  const local = ici && Math.hypot(...ville.local(p.lat, p.lng)) < 6000;
  if (!local) { ici = { ...(dans ? v : { nom: p.nom ?? tr("Lieu choisi"), style: enFrance(p.lat, p.lng) ? "pierre" : "moderne" }), lat: p.lat, lng: p.lng, france: enFrance(p.lat, p.lng) && v.pays === "France" || dans && v.pays === "France" }; enseignes(enFrance(p.lat, p.lng) || ici.pays === "Suisse"); ville.ouvrir(p.lat, p.lng, ici.style); eviter(); vie.vider(/Royaume|Japon|Singapour|Australie/.test(ici.pays ?? "") ? -1 : 1); cabines.clear(); }
  if (visite) sortir(); attente(tr("Chargement de {v}", { v: tr(ici.nom) }), .1); const [x, z] = ville.local(p.lat, p.lng); P.x = x; P.z = z; P.but = null;
  try { await ville.chargerTuile(Math.floor(lngX(p.lng)), Math.floor(latY(p.lat))); } catch (e) { console.error(e); } if (no !== occupe) return false;
  if (!ville.tuileEn(x, z)?.pret) { attente(); ici = null; dire(tr("Ce lieu n'a pas pu se charger. Réessayez dans un instant.")); changer("monde"); return false; }
  poserCabines(); placer(x, z, VILLES.includes(p) ? "demo-" + p.id + "-0" : p.id); changer(mode); replier(mode === "marche"); if (mode === "ciel") survol(x, z, 900, true); reglerHeure(+$("h").value);
  const cx = mode === "ciel" ? x : P.x, cz = mode === "ciel" ? z : P.z; for (const t0 = performance.now(); performance.now() - t0 < 9000;) { const r = ville.maj(cx, cz, leger ? 230 : 380, 1, 28); attente(tr("Construction de {v}", { v: tr(ici.nom) }), Math.min(.95, .3 + ville.quartiers.size / 12)); await new Promise((f) => setTimeout(f, 0)); if (!r || no !== occupe) break; }
  poserCabines(); if (no !== occupe) return true; attente(); lister(); reperes(); aide(); return true;
}
function placer(x, z, id) { const c = id && cabines.children.find((c) => c.userData.p.id === id); let r;
  if (c) { const a = c.rotation.y, D = c.userData.p.kiosque ? 6.5 : 4.2, C = c.position, b = [.5, -.5, .15, -.15, .85, -.85].map((b) => [b, ville.coupe(C.x + Math.sin(a) * 1.8, C.z + Math.cos(a) * 1.8, C.x + Math.sin(a + b) * (D + 5.5), C.z + Math.cos(a + b) * (D + 5.5), P.y + 1)]).reduce((m, x) => x[1] > m[1] + .03 ? x : m)[0]; r = { x: c.position.x + Math.sin(a + b) * D, z: c.position.z + Math.cos(a + b) * D }; V.az = a + b * .84; }
  else { const s = ville.rueProche(x, z, 400); r = s ? { x: s.x, z: s.z } : { x, z }; if (s) V.az = Math.atan2(-s.dx, -s.dz); }
  const q = { x: r.x, z: r.z }; ville.repousser(q, .4); P.x = q.x; P.z = q.z; P.y = ville.sol(P.x, P.z); const h = ville.pont(P.x, P.z, P.y + 3); if (h != null) P.y = h; P.cap = V.az; V.el = .12; V.d = 5.2; V.dr = 5; }
function survol(x, z, d, net) { const y = ville.sol(x, z), but = new THREE.Vector3(x, y, z), dir = net ? new THREE.Vector3(Math.sin(V.az), 0, Math.cos(V.az)) : camV.position.clone().sub(ctlV.target).setY(0).normalize(), pos = but.clone().addScaledVector(dir, d * .75).setY(y + d * .6); if (net) { camV.position.copy(pos); ctlV.target.copy(but); } else voler(camV, ctlV, pos, but); }
function eviter() { ville.eviter = [...miens, ...CABINES].map((p) => ville.local(p.lat, p.lng)).filter(([x, z]) => Math.hypot(x, z) < 7000); }
const vie = new Vie(ville, scene, leger);
function poserCabines() { ombre.change = true; if (visite) return; cabines.clear(); if (!ici) return; for (const p of [...miens, ...CABINES]) { let [x, z] = ville.local(p.lat, p.lng); if (Math.hypot(x, z) > 7000) continue; const t = ville.tuileEn(x, z); if (!t?.pret) { if (!t) ville.chargerTuile(Math.floor(lngX(p.lng)), Math.floor(latY(p.lat)))?.then(poserCabines); else t.attend?.then(() => t.pret && poserCabines()); continue; }
    const r = ville.rueProche(x, z, 150); let a = 0; if (r) { a = Math.atan2(r.dz, -r.dx); if (p.demo || ville.dansBat(x, z)) { let mieux = null; for (const c of [1, -1]) for (const e of p.kiosque ? [2.6, 4, 6, 8] : [1.5, 2.1, .9]) for (const g of [0, 6, -6, 13, -13, 22, -22, 32, -32, 45, -45]) { const w = (r.w / 2 + e) * c, X = r.x + r.dx * g - r.dz * w, Z = r.z + r.dz * g + r.dx * w; if (mieux || !ville.libre(X, Z) || ville.dansBat(X, Z) || ville.eauEn(X, Z) || p.kiosque && [[2.3, 1.6], [-2.3, 1.6], [2.3, -1.6], [-2.3, -1.6]].some(([a, b]) => !ville.libre(X + r.dx * a - r.dz * b, Z + r.dz * a + r.dx * b))) continue; const q = { x: X, z: Z }; ville.repousser(q, p.kiosque ? 2.9 : 1.05); if (Math.hypot(q.x - X, q.z - Z) > .3) continue; mieux = [X, Z, Math.atan2(r.dz * c, -r.dx * c)]; } if (mieux) [x, z, a] = mieux; else { x = r.x; z = r.z; } } }
    const o = (p.kiosque ? kiosque : cabineOne).clone(); o.position.set(x, ville.sol(x, z), z); o.rotation.y = a; o.userData.p = p; cabines.add(o); } }

/* ---------- Interface ---------- */
let tDire; function dire(t) { $("dire").textContent = t; $("dire").hidden = false; clearTimeout(tDire); tDire = setTimeout(() => { $("dire").hidden = true; }, 4500); }
function attente(t, v) { $("attente").hidden = !t; if (t) { $("etape").textContent = t; $("barre").style.width = v * 100 + "%"; } }
let vuAide = false; function aide() { if (vuAide || vue !== "marche") return; vuAide = true; dire(tr(tactile ? "Joystick pour marcher, glissez pour regarder, touchez le sol pour y aller." : "ZQSD ou flèches pour marcher, Maj pour courir, glissez pour regarder, E pour entrer dans une cabine.")); }
const sansAccent = (s) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
function lister() {
  const q = sansAccent($("cherche").value.trim()), ok = (...t) => !q || sansAccent(t.filter(Boolean).join(" ")).includes(q), L = $("liste"); L.replaceChildren();
  const groupe = (titre, l) => { if (!l.length) return; L.append(el("h2", "", titre)); for (const [nom, sous, cls, f] of l) { const b = el("button"), t = el("div", "", nom); if (sous) t.append(el("small", "", sous)); b.append(el("i", "pt " + cls), t); b.onclick = () => { if (petit()) replier(true); f(); }; L.append(b); } };
  groupe(tr("Vos emplacements"), miens.filter((p) => ok(p.nom, p.statut, p.note)).map((p) => [p.nom, tr(p.statut ?? ""), "", () => ouvrir(p)]));
  const cab = CABINES.filter((p) => ok(p.nom, p.ville)); if (ici) { const d = (p) => Math.hypot(p.lat - ici.lat, p.lng - ici.lng); cab.sort((a, b) => d(a) - d(b)); }
  if (ici && q) { const l = [...ville.tuiles.values()].flatMap((t) => t.lieux ?? []).filter((p) => ok(p.nom)).slice(0, 14); groupe(tr("Lieux à {v}", { v: tr(ici.nom) }), l.map((p) => [p.nom, "", "lieu", () => { const [lat, lng] = ville.geo(p.x, p.z); aller({ lat, lng }, vue === "ciel" ? "ciel" : "marche"); }])); }
  groupe(tr("Villes"), VILLES.filter((v) => ok(v.nom, v.pays, tr(v.nom), tr(v.pays))).map((v) => [tr(v.nom), tr(v.pays), "lieu", () => { fiche(null); aller(v); }]));
  groupe(tr("Cabines, démos fictives"), cab.map((p) => [tr(p.nom), "", "demo", () => ouvrir(p)]));
  if (!L.children.length) L.append(el("p", "", tr("Aucun résultat.")));
}
async function ouvrir(p) { if (vue === "monde" && !(await aller(p))) { fiche(p); voler(camG, ctlG, surSphere(p.lat, p.lng, 1.6), ZERO); return; } if (vue !== "monde" && choisi !== p) { const [x, z] = ville.local(p.lat, p.lng); if (vue === "ciel" && Math.hypot(x, z) < 6000) survol(x, z, 260); else { const c = cabines.children.find((c) => c.userData.p.id === p.id); if (!c || Math.hypot(c.position.x - P.x, c.position.z - P.z) > 9) await aller(p); } } fiche(p); }
function fiche(p) {
  const F = $("fiche"); F.replaceChildren(); F.hidden = !p; choisi = p; if (!p) return; const x = el("button", "ferme", "×"); x.setAttribute("aria-label", tr("Fermer")); x.onclick = () => fiche(null);
  F.append(x, el("h2", "", tr(p.nom)), el("span", "badge" + (p.demo ? "" : " moi"), tr(p.kiosque ? "Projet" : p.demo ? "Démo fictive" : p.statut)));
  if (p.kiosque) F.append(el("p", "", tr("Un point RIPOSE en plein centre de Nice : des cabines ONE côte à côte sous un auvent, un comptoir et un banc pour patienter.")), el("p", "petit", tr("Représentation provisoire. L'adresse, la date et l'aménagement restent à confirmer."))); else F.append(el("p", "", p.demo ? tr("Exemple de cabine RIPOSE ONE. Aucune cabine n'est installée ici.") : p.note || ""));
  if (p.demo) { const q = el("p", "prix"); F.append(q); offres.then((o) => { if (o) q.textContent = tr("Une heure de repos à {p}, 1 h 30 à {q}. Tarifs envisagés.", { p: prix(o.tarifs[0].standard, o.devise), q: prix(o.tarifs[1].standard, o.devise) }); }); }
  const la = p.lat.toFixed(5), ln = p.lng.toFixed(5), r = el("div", "rang"), L = el("div", "liens"), lien = (t, u) => { const a = el("a", "", t); a.href = u; a.target = "_blank"; a.rel = "noopener"; L.append(a); }, bt = (t, f, c = "") => { const b = el("button", c, t); b.onclick = () => f(b); r.append(b); };
  if (vue !== "marche") bt(tr("Y aller à pied"), () => { aller(p); }, "plein"); else if (p.demo) bt(tr("Voir l'intérieur"), () => visiter(cabines.children.find((c) => c.userData.p.id === p.id), "porte"), "plein"); if (p.demo) bt(tr("Caractéristiques et prix"), () => ouvrirVitrine()); if (p.demo && !p.kiosque && gestion) bt(tr("Garder cet emplacement"), () => formulaire({ nom: p.nom, lat: p.lat, lng: p.lng })); lien("Google Maps", `https://www.google.com/maps/search/?api=1&query=${la}%2C${ln}`); lien("Street View", `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${la}%2C${ln}`); lien("Google Earth", `https://earth.google.com/web/@${la},${ln},50a,900d,35y,0h,60t,0r`);
  if (!p.demo) { bt(tr("Modifier"), () => formulaire(p)); bt(tr("Supprimer"), (b) => { if (b.dataset.sur) supprimer(p); else { b.dataset.sur = 1; b.textContent = tr("Confirmer la suppression"); } }); } F.append(r, L);
}
let marques = []; const v3 = new THREE.Vector3();
function reperes() { const R = $("reperes"); R.replaceChildren(); marques = []; const pose = (nom, cls, f, v) => { const b = el(f ? "button" : "div", "rep " + (f ? "" : "lieu")); b.append(el("i", "pt " + cls), el("span", "", nom)); if (f) { b.setAttribute("aria-label", nom); b.onclick = f; } R.append(b); marques.push({ b, v, l: nom.length * 7.6 + 46, f }); };
  if (vue === "monde") { for (const p of miens) pose(p.nom, "", () => ouvrir(p), surSphere(p.lat, p.lng, 1.002)); for (const v of VILLES) pose(tr(v.nom), "demo", () => aller(v), surSphere(v.lat, v.lng, 1.002)); }
  else for (const c of cabines.children) pose(tr(c.userData.p.nom), c.userData.p.demo ? "demo" : "", () => ouvrir(c.userData.p), c.position.clone().setY(c.position.y + (vue === "marche" ? (c.userData.p.kiosque ? 3.4 : 2.75) : 9))); }
function placerReperes(cam) { const pris = [], W = innerWidth, H = innerHeight; for (const m of marques) { v3.copy(m.v); let cache = vue === "monde" ? v3.dot(cam.position) < 1 : false; if (vue === "marche") { const d = Math.hypot(v3.x - P.x, v3.z - P.z); cache = d > 700 || !!visite; } v3.project(cam); const x = (v3.x + 1) / 2 * W, y = (1 - v3.y) / 2 * H, dehors = cache || v3.z > 1 || x < 0 || x > W || y < 0 || y > H; m.b.style.visibility = dehors ? "hidden" : "visible"; if (dehors) continue; m.b.style.transform = `translate(${x}px,${y}px)`; const b = [x - 12, y - 14, x - 12 + m.l, y + 14], choc = pris.some((c) => b[0] < c[2] && b[2] > c[0] && b[1] < c[3] && b[3] > c[1]); m.b.classList.toggle("muet", choc); if (!choc) pris.push(b); } }
const plan = $("plan"), px = plan.getContext("2d", { willReadFrequently: false }), cvp = document.createElement("canvas"); cvp.width = cvp.height = 512; const cxp = cvp.getContext("2d"); let planC = null, planN = -1;
function majPlan() { const M = 360; if (!planC || Math.hypot(P.x - planC[0], P.z - planC[1]) > 45 || planN !== ville.quartiers.size && ville.quartiers.size < 9) { planC = [P.x, P.z]; planN = ville.quartiers.size; ville.peindre(cxp, 512, P.x - M / 2, P.z - M / 2, M, { fond: "#ddd6c8", plan: true }); }
  const n = plan.width, z = 200, e = n / z; px.setTransform(1, 0, 0, 1, 0, 0); px.clearRect(0, 0, n, n); px.save(); px.beginPath(); px.arc(n / 2, n / 2, n / 2, 0, 7); px.clip(); px.translate(n / 2, n / 2); px.rotate(V.az); px.scale(e, e); px.translate(-P.x, -P.z); px.drawImage(cvp, planC[0] - M / 2, planC[1] - M / 2, M, M); for (const c of cabines.children) { px.fillStyle = "#1f4f68"; px.strokeStyle = "#fff"; px.lineWidth = 1.6; px.beginPath(); px.arc(c.position.x, c.position.z, 5, 0, 7); px.fill(); px.stroke(); } px.restore(); px.translate(n / 2, n / 2); px.rotate(V.az - P.cap); px.fillStyle = "#c8452f"; px.strokeStyle = "#fff"; px.lineWidth = 3; px.beginPath(); px.moveTo(0, -15); px.lineTo(10, 11); px.lineTo(0, 6); px.lineTo(-10, 11); px.closePath(); px.fill(); px.stroke(); }

/* ---------- Ajout et sauvegarde ---------- */
export function lirePosition(t) { const n = "(-?\\d{1,3}(?:\\.\\d+)?)"; for (const e of [`!3d${n}!4d${n}`, `[?&](?:q|query|ll|destination)=${n}(?:,|%2C)\\+?${n}`, `@${n},${n}`, `^\\s*${n}\\s*[,; ]\\s*${n}\\s*$`]) { const m = t.match(new RegExp(e, "i")); if (m && Math.abs(m[1]) <= 90 && Math.abs(m[2]) <= 180) return [+m[1], +m[2]]; } return null; }
function formulaire(p) { edite = p?.id ? p : null; $("dlg-t").textContent = tr(edite ? "Modifier l'emplacement" : "Ajouter un emplacement"); $("f-nom").value = p?.nom ?? ""; $("f-statut").value = p?.statut ?? "Idée"; $("f-note").value = p?.note ?? ""; if (!p && vue === "marche") { const [a, b] = ville.geo(P.x, P.z); p = { lat: a, lng: b }; } $("f-pos").value = p?.lat != null ? p.lat.toFixed(5) + ", " + p.lng.toFixed(5) : ""; $("f-err").textContent = ""; $("dlg").showModal(); }
$("ajouter").onclick = () => formulaire(); $("f-annuler").onclick = () => $("dlg").close();
$("f-carte").onclick = () => { $("dlg").close(); viseur = true; $("viseur").hidden = false; document.body.classList.add("vise"); };
function finViseur() { viseur = false; $("viseur").hidden = true; document.body.classList.remove("vise"); $("dlg").showModal(); } $("annuler-viseur").onclick = finViseur;
$("form").onsubmit = async (e) => { e.preventDefault(); const pos = lirePosition($("f-pos").value), err = (t) => { $("f-err").textContent = t; }; if (!pos) return err(tr(/goo\.gl/.test($("f-pos").value) ? "Les liens courts ne contiennent pas la position. Ouvrez le lien, puis copiez les coordonnées." : "Position non reconnue. Exemple : 43.2951, 5.3740"));
  const p = { id: edite?.id ?? "e" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), nom: $("f-nom").value.trim(), statut: $("f-statut").value, note: $("f-note").value.trim(), lat: pos[0], lng: pos[1] }; if (!p.nom) return err(tr("Donnez un nom à l'emplacement."));
  try { const { id, ...d } = p; if (db) await db.doc("emplacements/" + id).set(d); else enregistrerLocal([...miens.filter((m) => m.id !== id), p]); } catch (x) { console.error(x); return err(tr("L'enregistrement a échoué. Réessayez.")); }
  recevoir([...miens.filter((m) => m.id !== p.id), p]); $("dlg").close(); $("cherche").value = ""; lister(); choisi = null; ouvrir(p); };
async function supprimer(p) { try { if (db) await db.doc("emplacements/" + p.id).delete(); else enregistrerLocal(miens.filter((m) => m.id !== p.id)); } catch (x) { console.error(x); dire(tr("La suppression a échoué. Réessayez.")); return; } recevoir(miens.filter((m) => m.id !== p.id)); fiche(null); }
const enregistrerLocal = (l) => localStorage.setItem(CLE, JSON.stringify(l)), valide = (p) => p && typeof p.nom === "string" && Number.isFinite(p.lat) && Number.isFinite(p.lng);
function recevoir(l) { miens = l.filter(valide).sort((a, b) => a.nom.localeCompare(b.nom, "fr")); poserCabines(); lister(); reperes(); }

/* ---------- Commandes ---------- */
function replier(o) { $("replier").setAttribute("aria-expanded", !o); } $("replier").onclick = () => replier($("replier").getAttribute("aria-expanded") === "true"); if (petit()) replier(true);
$("cherche").oninput = lister; $("ajouter").hidden = $("stock").hidden = !gestion;
$("v-siege").onclick = () => visiter(visite.c, visite.poste === "siege" ? "porte" : "siege"); $("v-sortir").onclick = sortir;
const ouvrirVitrine = () => { if (petit()) replier(true); vitrine(offres, { kiosque: () => ouvrir(CABINES.find((c) => c.kiosque)), cabine: () => { const c = visiteProche(); if (vue === "marche" && c) visiter(c, "porte"); else ouvrir(CABINES[0]); } }); }, visiteProche = () => { let m = null, d = 40; for (const c of cabines.children) { const e = Math.hypot(c.position.x - P.x, c.position.z - P.z); if (e < d) { d = e; m = c; } } return m; };
$("v-cabines").onclick = $("p-cabines").onclick = ouvrirVitrine; $("p-kiosque").onclick = () => ouvrir(CABINES.find((c) => c.kiosque)); offres.then((o) => { if (o) $("p-prix").textContent = tr("Une heure à {p}, tarif envisagé.", { p: prix(o.tarifs[0].standard, o.devise) }); });
$("nettete").value = qualite.mode; $("nettete").onchange = (e) => qualite.choisir(e.target.value); $("langue").textContent = langue === "fr" ? "EN" : "FR"; $("langue").lang = langue === "fr" ? "en" : "fr"; $("langue").setAttribute("aria-label", langue === "fr" ? "English" : "Français"); $("langue").onclick = changerLangue;
$("plein-ecran").hidden = !document.fullscreenEnabled; $("plein-ecran").onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {}); $("h").oninput = (e) => reglerHeure(+e.target.value);
$("v-monde").onclick = () => { fiche(null); occupe++; attente(); changer("monde"); if (ici) camG.position.copy(surSphere(ici.lat, ici.lng, Math.max(2, camG.position.length()))); }; $("v-ciel").onclick = () => { fiche(null); const deja = vue === "marche"; changer("ciel"); if (deja) survol(P.x, P.z, 420, true); }; $("v-marche").onclick = () => { fiche(null); const [x, z] = vue === "ciel" ? [ctlV.target.x, ctlV.target.z] : [P.x, P.z]; if (vue === "ciel" && Math.hypot(x - P.x, z - P.z) > 60) placer(x, z); changer("marche"); aide(); };
const saisie = (e) => /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || $("dlg").open || $("vitrine").open;
addEventListener("keydown", (e) => { if (saisie(e) || e.ctrlKey || e.metaKey || vue !== "marche") return; if (e.code === "Escape" && visite) return sortir(); if (e.code === "KeyE") { const c = visiteProche(); if (visite) sortir(); else if (c && Math.hypot(c.position.x - P.x, c.position.z - P.z) < 9) visiter(c, "porte"); return; } if (/^(Key[WASD]|Arrow|Shift)/.test(e.code)) { if (visite && !/^Shift/.test(e.code)) sortir(); touches.add(e.code); if (/^Arrow/.test(e.code)) e.preventDefault(); } }); addEventListener("keyup", (e) => touches.delete(e.code)); addEventListener("blur", () => touches.clear());
let glisse = null, appui = null; const doigts = new Map(); let ecart = 0; const rayon = new THREE.Raycaster();
canvas.addEventListener("pointerdown", (e) => { appui = [e.clientX, e.clientY, performance.now()]; if (vue !== "marche") return; doigts.set(e.pointerId, [e.clientX, e.clientY]); canvas.setPointerCapture(e.pointerId); if (doigts.size === 1) glisse = [e.clientX, e.clientY]; else { glisse = null; appui = null; const [a, b] = [...doigts.values()]; ecart = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
canvas.addEventListener("pointermove", (e) => { if (vue !== "marche" || !doigts.has(e.pointerId)) return; doigts.set(e.pointerId, [e.clientX, e.clientY]); if (doigts.size === 2) { const [a, b] = [...doigts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); V.d = THREE.MathUtils.clamp(V.d * ecart / d, .3, 14); ecart = d; } else if (glisse) { const s = tactile ? .0062 : .0042; V.az -= (e.clientX - glisse[0]) * s; V.el = THREE.MathUtils.clamp(V.el + (e.clientY - glisse[1]) * s, -1.1, 1.2); glisse = [e.clientX, e.clientY]; } });
for (const n of ["pointerup", "pointercancel"]) canvas.addEventListener(n, (e) => { doigts.delete(e.pointerId); glisse = null; if (n === "pointerup") toucher(e); });
canvas.addEventListener("wheel", (e) => { if (vue !== "marche") return; e.preventDefault(); V.d = THREE.MathUtils.clamp(V.d * Math.exp(e.deltaY * .0012), .3, 14); }, { passive: false });
function toucher(e) {
  if (!appui || Math.hypot(e.clientX - appui[0], e.clientY - appui[1]) > 6 || performance.now() - appui[2] > 450) return; if (visite) return; const cam = vue === "monde" ? camG : camV; rayon.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), cam); let g;
  if (vue === "monde") { const t = rayon.intersectObject(terre)[0]; if (!t) return; const p = t.point.normalize(); g = [Math.asin(p.y) * 180 / Math.PI, ((Math.atan2(p.z, -p.x) * 180 / Math.PI - 180 + 540) % 360) - 180]; if (!viseur) { if (camG.position.length() > 1.45 && !direct) return; aller({ lat: g[0], lng: g[1] }); return; } }
  else { if (!viseur) { const c = rayon.intersectObjects(cabines.children, true)[0]; if (c) { let o = c.object; while (!o.userData.p) o = o.parent; ouvrir(o.userData.p); return; } }
    const o = rayon.ray.origin, d = rayon.ray.direction; let s = 0, x, z, ok = false; for (let pas = vue === "marche" ? .3 : 4; s < (vue === "marche" ? 160 : 4000); s += pas) { x = o.x + d.x * s; z = o.z + d.z * s; const y = o.y + d.y * s, h = Math.max(ville.sol(x, z), ville.pont(x, z, P.y) ?? -99); if (y < h) { ok = true; break; } pas = vue === "marche" ? Math.min(2, .3 + s * .012) : 4; } if (!ok) return;
    if (viseur) g = ville.geo(x, z); else if (vue === "marche") { P.but = { x, z }; P.coince = 0; return; } else { placer(x, z); changer("marche"); aide(); return; } }
  finViseur(); $("f-pos").value = g.map((n) => n.toFixed(5)).join(", ");
}
{ const j = $("manche"), b = j.firstElementChild, fin = () => { manche.x = manche.y = 0; manche.id = null; b.style.transform = ""; }; j.addEventListener("pointerdown", (e) => { if (visite) sortir(); manche.id = e.pointerId; j.setPointerCapture(e.pointerId); bouge(e); }); const bouge = (e) => { if (e.pointerId !== manche.id) return; const r = j.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / 46, y = (e.clientY - r.top - r.height / 2) / 46; const n = Math.max(1, Math.hypot(x, y)); manche.x = x / n; manche.y = y / n; b.style.transform = `translate(${manche.x * 40}px,${manche.y * 40}px)`; }; j.addEventListener("pointermove", bouge); j.addEventListener("pointerup", fin); j.addEventListener("pointercancel", fin); }

function taille() { qualite.redimensionner(); rendu.setPixelRatio(qualite.ratio); perso.traverse((o) => { o.castShadow = qualite.vive; }); ombre.change = true; camV.fov = vue === "marche" ? (visite ? (innerWidth < innerHeight ? 86 : 74) : 62) : 45; camV.near = vue === "marche" ? (visite ? .04 : .12) : 4; rendu.setSize(innerWidth, innerHeight, false); for (const c of [camG, camV]) { c.aspect = innerWidth / innerHeight; if (petit() || (c === camV && vue === "marche")) c.clearViewOffset(); else c.setViewOffset(innerWidth, innerHeight, -150, 0, innerWidth, innerHeight); c.updateProjectionMatrix(); } }
addEventListener("resize", taille); changer("monde"); reglerHeure(15);

/* ---------- Boucle ---------- */
let avant = performance.now(), nI = 0, reste = 0, dernierNom = 0; const droite = new THREE.Vector3(-1.5, 1.2, .8);
rendu.setAnimationLoop((t) => {
  const brut = t - avant, dt = Math.min(.05, Math.max(0, brut / 1000)); avant = t; vol?.(t); commun.temps.value = t / 1000;
  if (vue === "monde") { ctlG.rotateSpeed = Math.min(.8, (camG.position.length() - 1) * .35); ctlG.update(); soleilG.position.copy(camG.position).add(droite); camG.updateMatrixWorld(); rendu.render(globe, camG); placerReperes(camG); return; }
  const m = vue === "marche"; let cx, cz, large;
  if (m) { if (!visite) marcher(dt); camMarche(dt); cx = P.x; cz = P.z; large = qualite.vive ? 75 : 95; ville.solFin(P.x - Math.sin(V.az) * 14, P.z - Math.cos(V.az) * 14); const po = qualite.portee; scene.fog.near = (leger ? 280 : 480) * po; scene.fog.far = (leger ? 640 : 1150) * po; }
  else { ctlV.update(); camV.position.y = Math.max(camV.position.y, ville.sol(camV.position.x, camV.position.z) + 12); cx = ctlV.target.x; cz = ctlV.target.z; const d = camV.position.distanceTo(ctlV.target); large = Math.min(900, 1.3 ** Math.ceil(Math.log(d * .9) / Math.log(1.3))); scene.fog.near = 1200 + d; scene.fog.far = 2600 + d * 2; if (Math.hypot(cx - P.x, cz - P.z) > 30 && (nI & 31) === 0) ville.sansFin(); }
  reste = ville.maj(cx, cz, (m ? (leger ? 540 : 1050) : (leger ? 900 : 1700)) * qualite.portee, leger ? 2 : m ? 4 : 6, visite ? 2 : Math.min(28, Math.max(4, brut * .2)));
  const s = commun.soleilDir.value, o = soleil.shadow.camera, pas = m && !qualite.vive ? 16 : large * 2 / soleil.shadow.mapSize.x * 8, sx = Math.round(cx / pas) * pas, sz = Math.round(cz / pas) * pas, sy = ville.sol(cx, cz); if (o.right !== large) { o.left = o.bottom = -large; o.right = o.top = large; o.near = 1; o.far = m ? 900 : 2600; soleil.shadow.bias = m ? -.00012 : -.0004; soleil.shadow.normalBias = m ? .03 : .3; o.updateProjectionMatrix(); } soleil.target.position.set(sx, sy, sz); soleil.position.set(sx, sy, sz).addScaledVector(s, m ? 520 : 1200);
  if (ombre.change || ombre.v !== ville.change && nI - ombre.n > 12 || ombre.x !== sx || ombre.z !== sz || ombre.l !== large || m && qualite.vive && !visite && perso.allure > .02) { Object.assign(ombre, { change: false, x: sx, z: sz, l: large, v: ville.change, n: nI }); rendu.shadowMap.needsUpdate = true; }
  if (!m) commun.proche.value = 0; vie.montrer(m); if (m) vie.maj(dt, P, qualite.portee > .8, cabines.children); dome.position.copy(camV.position); let pr = null, dp = 60; for (const c of cabines.children) { const d = Math.hypot(c.position.x - cx, c.position.z - cz); if (d < dp) { dp = d; pr = c; } } if (pr && !visite) lueur.position.set(0, 1.9, 1.5).applyAxisAngle(THREE.Object3D.DEFAULT_UP, pr.rotation.y).add(pr.position); if (visite) lueur.position.copy(visite.cab.localToWorld(vL.set(0, 1.9, .1))); lueur.intensity = visite ? .6 + nuitN * 2.4 : pr ? nuitN * 14 : 0; if (m) battants(dt, pr, dp);
  tache.visible = m && !qualite.vive && perso.visible; if (tache.visible) tache.position.set(P.x - s.x * .25, P.y + .03, P.z - s.z * .25);
  camV.updateMatrixWorld(); rendu.render(scene, camV); placerReperes(camV);
  if (m && !visite && nI % 3 === 0) majPlan(); if (m && t - dernierNom > 400) { dernierNom = t; const r = ville.rueProche(P.x, P.z, 40, true); $("rue").textContent = (r?.n ? r.n + ", " : "") + tr(ici.nom); $("pres").hidden = !(pr && dp < 9 && !choisi && !visite); if (pr) $("pres").textContent = tr(pr.userData.p.kiosque ? "Voir le kiosque" : "Voir la cabine"); if (pr) $("pres").onclick = () => fiche(pr.userData.p); }
  nI++; qualite.image(brut, reste > 0 || !$("attente").hidden);
});
/* Globe : une image legere d'abord, puis la version fine, puis l'Europe en detail */
const peau = async (u, large) => { const r = await fetch(u); if (!r.ok) throw new Error(u); const o = { imageOrientation: "flipY" }; if (large) Object.assign(o, { resizeWidth: large, resizeQuality: "high" }); const x = new THREE.Texture(await createImageBitmap(await r.blob(), o)); Object.assign(x, { flipY: false, colorSpace: THREE.SRGBColorSpace, anisotropy: aniso, needsUpdate: true }); return x; };
peau("data/terre.jpg").then((x) => { terre.material.map = x; terre.material.color.set("#fff"); terre.material.needsUpdate = true; }).catch(console.error).finally(async () => { if (!occupe) attente(); const max = rendu.capabilities.maxTextureSize;
  try { if (max >= 8192 && !leger) { const x = await peau("data/terre-8k.webp"), v = terre.material.map; terre.material.map = x; v?.dispose(); }
    const R = Math.PI / 180, e = new THREE.Mesh(new THREE.SphereGeometry(1.0006, 80, 52, 168 * R, 40 * R, 30 * R, 26 * R), new THREE.MeshLambertMaterial({ map: await peau("data/europe.webp", leger || max < 8192 ? 4096 : 0) })); globe.add(e); } catch (x) { console.error(x); } });
{ const h = location.hash.slice(1), v = VILLES.find((v) => v.id === h); if (h === "kiosque-nice") ouvrir(CABINES.find((c) => c.kiosque)); else if (h === "cabines") ouvrirVitrine(); else if (v) aller(v); }
(async () => { try { recevoir(JSON.parse(localStorage.getItem(CLE) || "[]")); } catch { /* stockage indisponible */ } $("stock").textContent = tr("Vos emplacements sont enregistrés dans ce navigateur seulement."); try { db = await window.claude?.use?.("db") ?? null; } catch { db = null; } if (!db) return; $("stock").textContent = tr("Vos emplacements sont enregistrés avec la carte, sur tous vos appareils."); db.collection("emplacements").onSnapshot((s) => recevoir(s.docs.map((d) => ({ ...d.data(), id: d.id }))), (e) => { console.error(e); $("stock").textContent = tr("Lecture des emplacements impossible. Rechargez la page."); }); })();
window.essai = { P, V, ville, vie, cabines, rendu, qualite, visiter, sortir, get reste() { return reste; }, camV, get visite() { return visite; }, get ratio() { return qualite.ratio; } };
