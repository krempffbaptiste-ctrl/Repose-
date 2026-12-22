/* Modeles 3D : cabine RIPOSE ONE (2,00 x 1,00 x 2,30 m, porte et interieur) et kiosque provisoire. */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const mat = (c, o) => new THREE.MeshLambertMaterial({ color: c, ...o });
export const lumieres = [mat("#fff3dc", { emissive: "#ffdca0" }), mat("#fff6e6", { emissive: "#ffe2b0" })];
const M = { sable: mat("#cbbfa8"), clair: mat("#e9e3d6"), cadre: mat("#4d5862"), alu: mat("#dfe3e8"), bleu: mat("#1f4f68"), siege: mat("#8a9b86"), siege2: mat("#a9bba8"), bois: mat("#b08a5f"), noir: mat("#20262c"), blanc: mat("#f4f1ea"), sauge: mat("#c4b397"), sol: mat("#77716a"), rouge: mat("#c8452f"), verre: new THREE.MeshLambertMaterial({ color: "#b9d6dc", transparent: true, opacity: .34, emissive: "#6f98a0", emissiveIntensity: .25, depthWrite: false }), lum: lumieres[0], lum2: lumieres[1] };

function panneau(texte, l, h, taille, fond = "#1f4f68", encre = "#f8f7f4", espace = 10) { // enseigne dessinee, nette de pres
  const cv = document.createElement("canvas"); cv.width = 1024; cv.height = Math.round(1024 * h / l); const g = cv.getContext("2d"), t = new THREE.CanvasTexture(cv); Object.assign(t, { colorSpace: THREE.SRGBColorSpace, anisotropy: 8 });
  const ecrit = () => { g.fillStyle = fond; g.fillRect(0, 0, 1024, cv.height); g.fillStyle = encre; g.font = `500 ${cv.height * taille}px Fraunces, Georgia, serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.letterSpacing = espace + "px"; g.fillText(texte, 512 + espace / 2, cv.height * .54, 980); t.needsUpdate = true; }; ecrit(); document.fonts?.load("500 64px Fraunces").then(ecrit).catch(() => {});
  return new THREE.Mesh(new THREE.PlaneGeometry(l, h), new THREE.MeshLambertMaterial({ map: t, emissive: "#ffffff", emissiveMap: t, emissiveIntensity: .12 }));
}
class Assemblage { // regroupe les pieces par matiere : peu d'appels au processeur graphique
  constructor() { this.l = new Map(); }
  g(m, geo) { const k = geo.index ? geo.toNonIndexed() : geo; if (!this.l.has(m)) this.l.set(m, []); this.l.get(m).push(k); return this; }
  b(m, w, h, d, x, y, z, r = 0, rx = 0) { const o = r ? new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d); if (rx) o.rotateX(rx); return this.g(M[m], o.translate(x, y, z)); }
  fin(G = new THREE.Group()) { for (const [m, l] of this.l) { const o = new THREE.Mesh(mergeGeometries(l), m); o.castShadow = !m.transparent; o.receiveShadow = !m.transparent; G.add(o); } return G; }
}
export const cabineOne = (() => {
  const a = new Assemblage();
  a.b("cadre", 1.0, .09, 2.0, 0, .06, 0, .02).b("sol", .88, .02, 1.86, 0, .115, 0).b("alu", 1.05, .08, 2.05, 0, 2.27, 0, .03).b("clair", .88, .03, 1.86, 0, 2.2, 0);
  for (const s of [-1, 1]) { a.b("sable", .03, 2.1, 1.94, s * .478, 1.16, 0).b("clair", .02, 2.08, 1.86, s * .447, 1.16, 0); for (let i = 0; i < 13; i++) a.b("sable", .016, 2.02, .05, s * .498, 1.16, -.84 + i * .14, .006); for (const z of [-.97, .97]) a.b("cadre", .06, 2.2, .06, s * .478, 1.15, z, .018); }
  a.b("sable", .9, 2.1, .03, 0, 1.16, -.975).b("clair", .86, 2.08, .02, 0, 1.16, -.945);
  // encadrement de porte, bandeau, lumiere d'accueil, lecteur
  a.b("bleu", .92, .15, .07, 0, 2.17, .985, .015).b("cadre", .92, .03, .07, 0, .125, .985).b("lum", .7, .02, .03, 0, 2.085, 1.0).b("noir", .06, .15, .02, .452, 1.2, 1.006, .008).b("lum", .03, .03, .008, .452, 1.235, 1.018);
  for (const s of [-1, 1]) a.b("cadre", .09, 2.02, .05, s * .432, 1.13, .955); a.b("cadre", .9, .1, .05, 0, 2.12, .955);
  for (let i = 0; i < 17; i++) a.b("bois", .026, 1.62, .014, -.4 + i * .05, .95, -.928, .004); a.b("blanc", .4, .12, .24, 0, 1.2, -.8, .055, 1.02).b("sauge", .58, .035, .44, 0, .53, -.12, .015); // claustra, oreiller, plaid
  // interieur : fauteuil inclinable, repose-jambes, tablette, prises, aeration, bouton SOS, lumiere douce
  a.b("cadre", .5, .22, .62, 0, .24, -.32, .03).b("siege", .62, .15, .66, 0, .43, -.3, .06).b("siege", .62, .15, .86, 0, .78, -.7, .06, 1.02).b("siege2", .44, .1, .22, 0, 1.09, -.83, .045, 1.02).b("siege", .56, .11, .5, 0, .37, .2, .05, .28);
  for (const s of [-1, 1]) a.b("siege2", .07, .07, .46, s * .335, .6, -.33, .03);
  a.b("bois", .1, .03, .5, .385, .8, .3, .01).b("noir", .012, .09, .17, .432, .93, .25, .004).b("alu", .008, .03, .045, .425, .93, .21).b("alu", .008, .03, .045, .425, .93, .28);
  a.b("rouge", .014, .07, .07, .43, 1.22, .5, .006).b("noir", .012, .16, .1, .432, 1.4, .3, .005).b("lum2", .008, .11, .07, .426, 1.4, .3);
  for (let i = 0; i < 6; i++) a.b("cadre", .34, .012, .01, 0, 2.0 - i * .03, -.932); for (const s of [-1, 1]) a.b("lum2", .018, .018, 1.7, s * .425, 2.17, 0).b("lum2", .012, 1.3, .012, s * .43, 1.3, -.92);
  const G = a.fin(), P = new THREE.Group(), p = new Assemblage(); P.name = "porte"; P.position.set(-.41, 0, .985); // charniere a gauche
  p.b("bleu", .26, 1.94, .045, .13, 1.11, 0, .01).b("bleu", .26, 1.94, .045, .69, 1.11, 0, .01).b("bleu", .34, .5, .045, .41, .39, 0).b("bleu", .34, .24, .045, .41, 1.96, 0).b("verre", .31, 1.2, .018, .41, 1.24, 0).b("cadre", .015, 1.2, .05, .262, 1.24, 0).b("cadre", .015, 1.2, .05, .558, 1.24, 0).b("alu", .028, .46, .028, .74, 1.12, .055, .012).b("alu", .02, .02, .05, .74, .95, .035).b("alu", .02, .02, .05, .74, 1.29, .035).b("alu", .028, .3, .028, .74, 1.12, -.05, .012);
  p.fin(P); G.add(P);
  const e = panneau("RIPOSE", .74, .125, .62); e.position.set(0, 2.17, 1.0215); G.add(e);
  for (const s of [-1, 1]) { const l = panneau("RIPOSE", 1.15, .22, .62); l.position.set(s * .5085, 1.8, 0); l.rotation.y = s * Math.PI / 2; G.add(l); }
  return G;
})();
/* Kiosque : representation provisoire, deux cabines sous un auvent. Son plan reel n'est pas connu. */
export const kiosque = (() => {
  const a = new Assemblage(); a.b("cadre", 4.4, .1, 3.1, 0, .05, 0, .02).b("bois", 4.3, .02, 3.0, 0, .105, 0).b("alu", 4.8, .12, 3.5, 0, 2.86, 0, .04).b("bleu", 4.86, .34, .1, 0, 2.78, 1.74, .02).b("lum", 4.2, .02, .05, 0, 2.785, 1.5).b("lum", 4.2, .02, .05, 0, 2.785, -.4);
  for (const x of [-2.1, 2.1]) for (const z of [-1.4, 1.5]) a.b("cadre", .09, 2.75, .09, x, 1.45, z, .02);
  for (let i = 0; i < 29; i++) a.b("bois", .05, 2.6, .03, -2.03 + i * .145, 1.45, -1.42); // claustra
  a.b("bleu", .8, 1.02, .42, 1.62, .62, .75, .03).b("bois", .88, .04, .5, 1.62, 1.15, .75, .012).b("bois", .5, .07, 1.5, -1.72, .52, .2, .02).b("cadre", .4, .4, .06, -1.72, .31, -.4).b("cadre", .4, .4, .06, -1.72, .31, .8);
  const G = a.fin(); for (const x of [-.75, .55]) { const c = cabineOne.clone(); c.position.set(x, .1, -.3); G.add(c); }
  const e = panneau("RIPOSE NICE", 3.2, .28, .7); e.position.set(0, 2.78, 1.793); G.add(e); return G;
})();
