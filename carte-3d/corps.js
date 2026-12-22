/* Personnages : un seul maillage modele par sections, anime dans le shader (hanches, genoux, chevilles, coudes).
   Une instance par personne : morphologie, coiffure, vetements et couleurs varient sans maillage supplementaire. */
import * as THREE from "three";
import { commun } from "./ville.js";
const PI = Math.PI, g1 = (x) => Math.exp(-x * x);
export const PIECES = { court: 1, long: 2, chignon: 3, bonnet: 4, manteau: 12, jupe: 13, capuche: 14, echarpe: 15, dos: 21, epaule: 22 };
const PEAU = 0, HAUT = 1, BAS = 2, CHEV = 3, SAC = 4, CHAUSS = 5, TRONC = 0, JAMBE = 1, BRAS = 2, PAN = 3;

function modele(fin) {
  const pos = [], os = [], id = [], N = fin ? 22 : 10;
  const grille = (l, n, o, ferme = true, bouts = true) => { // l : anneaux de n points
    const b = pos.length / 3; for (const r of l) for (const p of r) { pos.push(...p); os.push(...o); }
    for (let i = 0; i < l.length - 1; i++) for (let j = 0; j < (ferme ? n : n - 1); j++) { const a = b + i * n + j, c = b + i * n + (j + 1) % n; id.push(a, a + n, c, c, a + n, c + n); }
    if (bouts) for (const [i, s] of [[0, 1], [l.length - 1, 0]]) { const m = pos.length / 3, c = [0, 0, 0]; for (const p of l[i]) for (let k = 0; k < 3; k++) c[k] += p[k] / n; pos.push(...c); os.push(...o); for (let j = 0; j < n; j++) { const a = b + i * n + j, e = b + i * n + (j + 1) % n; s ? id.push(m, a, e) : id.push(m, e, a); } } };
  const lisse = (l) => { if (!fin) return l; const o = []; for (let i = 0; i < l.length - 1; i++) { const a = l[Math.max(0, i - 1)], b = l[i], c = l[i + 1], d = l[Math.min(l.length - 1, i + 2)]; o.push(b, b.map((_, k) => (9 * (b[k] + c[k]) - a[k] - d[k]) / 16)); } o.push(l[l.length - 1]); return o; };
  /* anneaux horizontaux [y, rx, rz, cx, cz], du haut vers le bas */
  const tube = (l, o, e = 2.2, n = N, bouts = true) => grille(lisse(l.map((r) => [r[0], r[1], r[2], r[3] ?? 0, r[4] ?? 0])).map(([y, a, b, x, z]) => Array.from({ length: n }, (_, j) => { const t = j / n * 2 * PI, c = Math.cos(t), s = Math.sin(t), q = (v) => Math.sign(v) * Math.abs(v) ** (2 / e); return [x + a * q(c), y, z + b * q(s)]; })), n, o, true, bouts);
  const O = (type, cote, role, piece = 0) => [type, cote, role, piece];
  // buste, bassin, cou
  tube([[1.505, .06, .06, 0, .012], [1.478, .072, .068, 0, .012], [1.452, .112, .078, 0, .01], [1.425, .16, .09, 0, .006], [1.385, .186, .102, 0, .002], [1.32, .186, .116, 0, -.004], [1.24, .174, .119, 0, -.008], [1.14, .158, .112, 0, -.004], [1.05, .157, .111, 0, 0], [.96, .172, .122, 0, .004], [.895, .176, .127, 0, .006], [.875, .168, .12, 0, .006]], O(TRONC, 0, HAUT), 2.35, fin ? 30 : 12);
  tube([[.99, .15, .108, 0, 0], [.92, .166, .119, 0, .006], [.85, .165, .12, 0, .01], [.79, .12, .098, 0, .008], [.765, .05, .06, 0, 0]], O(TRONC, 0, BAS), 2.4);
  tube([[1.6, .05, .056, 0, .012], [1.54, .05, .054, 0, .014], [1.5, .056, .058, 0, .014], [1.45, .075, .065, 0, .012]], O(TRONC, 0, PEAU));
  // tete : sphere deformee, plus dense devant
  const tete = (m, n, ep, f) => { const l = []; for (let i = 0; i <= m; i++) { const r = []; for (let j = 0; j < n; j++) { const u = j / n * 2 - 1, a = PI * (.42 * u + .58 * u ** 3), th = f ? f(i / m, a) : .02 + (PI - .04) * i / m; r.push(surface(a, th, ep, !f)); } l.push(r); } return l; };
  const surface = (a, th, ep, traits) => { const dy = Math.cos(th), h = Math.sin(th), dx = Math.sin(a) * h, dz = -Math.cos(a) * h, bas = Math.max(0, -dy);
    let x = dx * (.0745 + ep) * (1 - .3 * bas ** 2.2) * (dy > 0 ? 1 + .03 * dy : 1), y = dy * (.122 + ep), z = dz * (.093 + ep) * (dz > 0 ? 1.06 : 1); if (dz > 0) z *= 1 - .32 * bas; else z = z * (1 - .1 * bas) - .012 * bas * bas * Math.max(0, -dz);
    if (traits && dz < 0) { const f = Math.min(1, -dz * 2.2), ax = Math.abs(x);
      const nz = y < .026 && y > -.036 ? Math.min(1, (.026 - y) / .044) : 0, bout = nz * Math.min(1, (y + .036) / .009); z -= f * (.005 + .0155 * bout) * bout ** .6 * g1(x / (.0075 + .007 * nz)) + f * .004 * g1(x / .01) * g1((y - .024) / .02);
      z += f * .0085 * g1((ax - .031) / .017) * g1((y - .012) / .0125); z -= f * .0035 * g1((y - .034) / .009) * g1((ax - .026) / .024);
      z -= f * .0055 * g1(x / .021) * (g1((y + .053) / .0055) + .9 * g1((y + .0655) / .006)); z += f * .002 * g1(x / .021) * g1((y + .0592) / .0025);
      z -= f * .005 * g1(x / .02) * g1((y + .096) / .014); z -= f * .003 * g1((ax - .045) / .017) * g1((y + .018) / .02); }
    return [x, 1.662 + y, z - .004]; };
  const nT = fin ? 52 : 18, mT = fin ? 46 : 15; grille(tete(mT, nT, 0), nT, O(TRONC, 0, PEAU), true, false);
  const boule = (c, r, o, e = 2, n = fin ? 14 : 7, m = fin ? 10 : 5) => { const q = (v) => Math.sign(v) * Math.abs(v) ** (2 / e), l = []; for (let i = 0; i <= m; i++) { const t = .03 + (PI - .06) * i / m, a = []; for (let j = 0; j < n; j++) { const u = j / n * 2 * PI; a.push([c[0] + r[0] * q(Math.sin(t)) * q(Math.cos(u)), c[1] + r[1] * q(Math.cos(t)), c[2] + r[2] * q(Math.sin(t)) * q(Math.sin(u))]); } l.push(a); } grille(l, n, o, true, false); };
  for (const k of [-1, 1]) boule([k * .0755, 1.655, .008], [.008, .029, .017], O(TRONC, 0, PEAU), 2, fin ? 10 : 5, fin ? 8 : 4);
  // coiffures : meme surface, decollee du crane, jusqu'a la ligne des cheveux
  const nC = fin ? 44 : 16, mC = fin ? 14 : 6, borne = (a, dev, cote, arr) => { const c = Math.abs(a) / PI, s = (x, y, v) => { const t = Math.min(1, Math.max(0, (v - x) / (y - x))); return t * t * (3 - 2 * t); }; return dev + (cote - dev) * s(.2, .4, c) + (arr - cote) * s(.55, .8, c); };
  const calotte = (piece, dev, cote, arr, ep, role = CHEV) => { const l = []; for (let i = 0; i <= mC; i++) { const r = []; for (let j = 0; j < nC; j++) { const u = j / nC * 2 - 1, a = PI * (.7 * u + .3 * u ** 3), t = i / mC, e = ep * (1 - .8 * t ** 5) * (.8 + .35 * Math.sin(a * 9 + t * 7) * (role === CHEV ? .35 : 0) + .2); r.push(surface(a, .02 + (borne(a, dev, cote, arr) - .02) * t, e, false)); } l.push(r); } grille(l, nC, O(TRONC, 0, role, piece), true, false); };
  calotte(PIECES.court, .98, 1.62, 2.12, .021); calotte(PIECES.chignon, .97, 1.5, 1.95, .012); boule([0, 1.752, .098], [.038, .036, .034], O(TRONC, 0, CHEV, PIECES.chignon)); calotte(PIECES.bonnet, 1.12, 1.5, 1.72, .02, SAC);
  { const l = []; for (let i = 0; i <= mC + 6; i++) { const r = []; for (let j = 0; j < nC; j++) { const u = j / nC * 2 - 1, a = PI * (.7 * u + .3 * u ** 3), t = Math.min(1, i / mC), p = surface(a, .02 + (borne(a, .95, 1.62, 1.75) - .02) * t, .016 + .006 * Math.sin(a * 11), false), d = Math.max(0, i - mC) / 6, c = Math.min(1, Math.max(0, (Math.abs(a) / PI - .27) / .12)); p[1] -= d * .2 * c; p[2] += d * .016 * c; p[0] *= 1 + .16 * c * Math.sin(d * 2.4); if (d) p[0] *= 1 - .18 * d * d * c; r.push(p); } l.push(r); } grille(l, nC, O(TRONC, 0, CHEV, PIECES.long), true, false); }
  for (const k of [-1, 1]) {
    // jambe et chaussure
    const X = k * .088; tube([[.93, .08, .098, X * .95, .004], [.84, .087, .104, X, .006], [.74, .081, .094, X, .002], [.62, .068, .08, X, -.002], [.52, .06, .068, X, -.006], [.45, .058, .066, X, -.002], [.34, .059, .073, X, .012], [.22, .052, .062, X, .01], [.12, .054, .064, X, .004], [.07, .058, .07, X, 0]], O(JAMBE, k, BAS), 2.1, fin ? 18 : 8);
    const s = lisse([[.082, .016, .045], [.074, .033, .078], [.03, .04, .1], [-.03, .043, .092], [-.09, .049, .066], [-.14, .046, .054], [-.178, .03, .044], [-.19, .012, .03]]), n = fin ? 16 : 8; grille(s.map(([z, w, h]) => Array.from({ length: n }, (_, j) => { const t = j / n * 2 * PI, c = Math.cos(t), v = Math.sin(t); return [X + k * .004 + w * Math.sign(c) * Math.abs(c) ** .7, v < 0 ? .012 * (1 + v) : .012 + (h - .012) * v, z]; })).reverse(), n, O(JAMBE, k, CHAUSS));
    // bras et main
    tube([[1.425, .03, .04, k * .155, .004], [1.405, .046, .055, k * .17, .003], [1.36, .051, .062, k * .184, .002], [1.26, .049, .057, k * .204, .002], [1.17, .045, .052, k * .216, .003], [1.11, .043, .05, k * .222, .003], [1.02, .042, .047, k * .228, 0], [.92, .036, .04, k * .232, -.004], [.878, .036, .04, k * .233, -.005]], O(BRAS, k, HAUT), 2, fin ? 16 : 7);
    tube([[.9, .022, .027, k * .233, -.005], [.862, .021, .031, k * .234, -.006], [.82, .019, .041, k * .235, -.008], [.785, .018, .042, k * .234, -.01], [.745, .016, .037, k * .23, -.012], [.71, .013, .031, k * .225, -.012], [.69, .007, .018, k * .222, -.012]], O(BRAS, k, PEAU), 2.3, fin ? 14 : 6); tube([[.85, .01, .012, k * .23, -.03], [.81, .012, .013, k * .226, -.052], [.775, .01, .011, k * .222, -.06], [.758, .004, .005, k * .22, -.06]], O(BRAS, k, PEAU), 2, fin ? 8 : 5);
    // bretelles
    if (fin) { const c = [[.075, 1.4, .098], [.082, 1.452, .06], [.088, 1.462, .005], [.094, 1.42, -.082], [.1, 1.32, -.123], [.108, 1.2, -.122], [.125, 1.09, -.092], [.15, 1.06, -.02]], l = []; for (const [x, y, z] of lisse(c)) l.push([[k * x - .017, y, z], [k * x + .017, y, z], [k * x + .017, y + .006, z - .006], [k * x - .017, y + .006, z - .006]]); grille(l, 4, O(TRONC, 0, SAC, PIECES.dos)); }
  }
  // manteau, jupe, capuche, echarpe, sacs
  tube([[1.02, .163, .118, 0, 0], [.92, .184, .135, 0, .006], [.78, .19, .143, 0, .006], [.62, .2, .152, 0, .006], [.52, .206, .158, 0, .006]], O(PAN, 0, HAUT, PIECES.manteau), 2.3, N, false);
  tube([[.99, .14, .1, 0, 0], [.9, .162, .114, 0, .006], [.868, .18, .131, 0, .006], [.75, .2, .155, 0, .006], [.58, .222, .18, 0, .004]], O(PAN, 0, BAS, PIECES.jupe), 2.1, N, false);
  { const l = []; for (let i = 0; i <= 5; i++) { const r = [], n = fin ? 18 : 8; for (let j = 0; j < n; j++) { const u = j / (n - 1) * 2 - 1, a = u * 2.25, f = Math.cos(u * 1.5), t = i / 5 * 2 * PI, R = .078 + .03 * f; r.push([Math.sin(a) * (R + .016 * Math.cos(t)) * 1.05, 1.478 + .03 * f + (.02 + .02 * f) * Math.sin(t) - .03 * f * f, Math.cos(a) * (R + .02 * Math.cos(t)) + .02]); } l.push(r); } grille(l, l[0].length, O(TRONC, 0, HAUT, PIECES.capuche), false, false); }
  tube([[1.535, .068, .07, 0, .008], [1.52, .086, .086, 0, .004], [1.49, .1, .094, 0, 0], [1.462, .102, .092, 0, 0], [1.445, .08, .075, 0, 0]], O(TRONC, 0, SAC, PIECES.echarpe), 2, N); boule([.035, 1.36, -.128], [.034, .11, .014], O(TRONC, 0, SAC, PIECES.echarpe), 3);
  boule([0, 1.215, .185], [.142, .205, .078], O(TRONC, 0, SAC, PIECES.dos), 3.4, fin ? 24 : 10, fin ? 16 : 6); boule([0, 1.13, .262], [.104, .092, .026], O(TRONC, 0, SAC, PIECES.dos), 3.4);
  boule([-.232, .97, .1], [.042, .105, .14], O(TRONC, 0, SAC, PIECES.epaule), 4); if (fin) { const l = lisse([[-.2, 1.07, .13], [-.1, 1.25, .135], [.03, 1.4, .1], [.09, 1.455, .02], [.06, 1.39, -.105], [-.05, 1.22, -.135], [-.16, 1.05, -.09], [-.215, 1.0, .02]]).map(([x, y, z]) => [[x - .012, y - .009, z], [x + .012, y + .009, z], [x + .012, y + .012, z + .004 * Math.sign(z)], [x - .012, y - .006, z + .004 * Math.sign(z)]]); grille(l, 4, O(TRONC, 0, SAC, PIECES.epaule)); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("os", new THREE.Float32BufferAttribute(os, 4)); g.setIndex(id); g.computeVertexNormals(); return g;
}

const MARCHE = `attribute vec4 os,allure,tenue;
void tour(inout vec3 p,inout vec3 n,vec2 piv,float a){float c=cos(a),s=sin(a);vec2 d=p.yz-piv;p.yz=piv+vec2(c*d.x-s*d.y,s*d.x+c*d.y);n.yz=vec2(c*n.y-s*n.z,s*n.y+c*n.z);}
float bosse(float x,float w){float s=sin(x*.5)/w;return exp(-s*s);}
void marche(inout vec3 p,inout vec3 n){
  if(os.w>.5&&all(greaterThan(abs(vec4(os.w)-tenue),vec4(.5)))){p=vec3(0.);return;}
  p.y-=.02*smoothstep(1.5,1.56,p.y);float m=allure.w,v=allure.y,s=smoothstep(.05,.9,v),run=smoothstep(3.2,5.2,v),A=s*asin(min(.56,.34*(.75+.5*v))),ph=allure.x,y0=p.y,t=temps*1.5+allure.w*40.;
  if(os.x<.5||os.x>2.5){p.x*=1.-.07*m*smoothstep(1.2,1.38,y0)*step(y0,1.5)+.06*m*smoothstep(1.02,.9,y0)-.05*m*bosse((y0-1.08)*12.,.6);p.z-=.016*max(m,0.)*bosse((y0-1.3)*14.,.5)*step(p.z,-.03)*step(os.z,1.5);p.z+=.0025*sin(t)*smoothstep(1.,1.25,y0)*step(y0,1.45)*sign(p.z);}
  if(os.x>1.5&&os.x<2.5)p.x-=os.y*.013*m;
  float f1=ph,f2=ph+3.14159;vec2 h=vec2(cos(f1),cos(f2))*A+.07*s+.16*run; // hanches : cote +x, cote -x
  if(os.x>.5&&os.x<1.5){float f=os.y>0.?f1:f2,ha=os.y>0.?h.x:h.y,ge=s*(.1+(.92+.55*run)*bosse(f-4.45,.42)+.14*bosse(f-.8,.35)),ap=smoothstep(-.1,.4,sin(f))*(1.-.6*run),ch=s*mix(.12-.25*bosse(f-3.9,.35),ge-ha,ap);
    tour(p,n,vec2(.085,.0),ch*smoothstep(.135,.08,y0));tour(p,n,vec2(.485,.005),-ge*smoothstep(.565,.415,y0));tour(p,n,vec2(.9,.0),ha*smoothstep(1.,.8,y0));}
  else if(os.x>1.5&&os.x<2.5){float f=os.y>0.?f2:f1,co=.16+s*(.2+.16*cos(f))+run*1.25;tour(p,n,vec2(.86,-.005),.12*smoothstep(.9,.8,y0));tour(p,n,vec2(1.14,.003),co*smoothstep(1.21,1.07,y0));tour(p,n,vec2(1.39,.002),(cos(f)*A*(.72+.25*run)-.03*s-.25*run)*smoothstep(1.44,1.36,y0));}
  else if(os.x>2.5){float w=smoothstep(.98,.6,y0),c=smoothstep(-.12,.12,p.x),a=mix(h.y,h.x,c)*.72;if(p.z<0.)a=max(a,mix(h.y,h.x,1.-c)*.3);else a=min(a,.1);tour(p,n,vec2(.92,.0),a*w);}
  float tw=(-.11*smoothstep(1.,1.35,y0)+.06*smoothstep(1.,.88,y0))*cos(ph)*s,te=smoothstep(1.52,1.6,y0)*step(os.x,.5)*step(abs(p.x),.13)*(1.-step(20.,os.w));tw=mix(tw,allure.z,te);
  float c=cos(tw),d=sin(tw);p.xz=vec2(c*p.x+d*p.z,c*p.z-d*p.x);n.xz=vec2(c*n.x+d*n.z,c*n.z-d*n.x);
  tour(p,n,vec2(.92,0.),-(.03*s+.16*run)*step(.5,y0)*smoothstep(.9,1.2,y0));
  float cp=cos(ph);p.y-=.88*(1.-cos(A))*cp*cp*.8*(1.-run)-.05*run*(1.-cp*cp);p.x+=.014*s*sin(ph)*(1.-run)*smoothstep(.0,.9,y0);
}\n`;
const mCorps = new THREE.MeshLambertMaterial(), mOmbre = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
const POSE = "vec3 pose=position;vec3 objectNormal=normal;marche(pose,objectNormal);";
mCorps.onBeforeCompile = (s) => { Object.assign(s.uniforms, { bruit: commun.bruit, temps: commun.temps, cielH: commun.cielH, nuit: commun.nuit });
  s.vertexShader = "uniform float temps;\n" + MARCHE + "attribute vec3 cPeau,cHaut,cBas,cChev,cSac;varying vec3 vR,vC,vC2;flat varying vec4 vO;flat varying vec4 vT;\n" + s.vertexShader.replace("#include <beginnormal_vertex>", POSE).replace("#include <begin_vertex>", "vec3 transformed=pose;vR=position;vO=os;vT=vec4(tenue.y,allure.w,tenue.x,fract(allure.w*37.3+tenue.z*.13));vC=os.z<.5?cPeau:os.z<1.5?cHaut:os.z<2.5?cBas:os.z<3.5?cChev:os.z<4.5?cSac:mix(vec3(.045),vec3(.75),step(.45,fract(allure.w*17.)));vC2=cChev;");
  s.fragmentShader = `uniform sampler2D bruit;uniform vec3 cielH;uniform float nuit;varying vec3 vR,vC,vC2;flat varying vec4 vO,vT;float hau=0.;
    float el(vec2 p,vec2 c,vec2 r,float a){return 1.-smoothstep(1.-a/r.y,1.+a/r.y,length((p-c)/r));}\n` + s.fragmentShader.replace("#include <color_fragment>", `
    vec3 c=vC,p=vR;float a=fwidth(p.y)+fwidth(p.x)*.5+1e-4,pr=1.-smoothstep(.004,.02,a),dev=step(p.z,0.),ax=abs(p.x),k=vT.w;vec2 u=vec2(atan(p.x,-p.z)*.16,p.y);float g=texture2D(bruit,u*5.).r-.5,f=texture2D(bruit,u*vec2(2.2,1.1)+k).g-.5,tr=texture2D(bruit,p.xy*34.+p.z*21.).r-.5;
    if(vO.z<.5){ // peau
      c*=1.+g*.1*pr;if(vO.x<.5&&p.y>1.54&&p.z<.02){vec2 q=vec2(ax,p.y-1.662);float jo=el(q,vec2(.044,-.022),vec2(.026,.022),.012);c=mix(c,c*vec3(1.13,.87,.83),jo*.55);c*=1.-.24*el(q,vec2(.031,.011),vec2(.024,.015),.008);
        if(p.z<-.045){float ou=.0068,oe=el(q,vec2(.0315,.0108),vec2(.0148,ou),a);vec2 re=vec2(vT.y*.001,0.);float ir=el(q,vec2(.0315,.0112),vec2(.0062,.0062),a),pu=el(q,vec2(.0315,.0112),vec2(.0028,.0028),a),re2=el(vec2(p.x,q.y),vec2(p.x>0.?.0295:-.0335,.0136),vec2(.0014,.0014),a);
          vec3 iris=k<.55?vec3(.1,.05,.025):k<.8?vec3(.09,.14,.06):vec3(.11,.2,.28);vec3 o=mix(vec3(.5,.47,.44),iris,ir);o=mix(o,vec3(.008),pu)+re2*.7;o*=mix(.45,1.,smoothstep(.0175,.0115,q.y));c=mix(c,mix(o,vec3(.07,.05,.045),smoothstep(.0012,.0035,a)),oe*(1.-.35*smoothstep(.003,.012,a)));
          float cil=el(q,vec2(.032,.0135),vec2(.0168,.0072),a)*(1.-el(q,vec2(.0318,.0104),vec2(.0155,.0074),a));c=mix(c,vec3(.02,.013,.01),cil*.9*step(.008,q.y));
          float so=el(q,vec2(.032,.0315-(ax-.03)*(ax-.03)*9.),vec2(.019,.0036),a*.8+.001);c=mix(c,vC2*.6+.01,so*(.75+tr*.5));
          vec2 l=vec2(p.x,q.y);vec3 lev=mix(c*vec3(.95,.62,.58),vec3(.42,.07,.07),.25*step(.25,vT.y));float bo=max(el(l,vec2(0.,-.0545),vec2(.0225,.0052),a),el(l,vec2(0.,-.0645),vec2(.019,.0062),a));c=mix(c,lev,bo*.85);c*=1.-.7*el(l,vec2(0.,-.0592+l.x*l.x*2.5),vec2(.0205,.0011),a);
          c*=1.-.6*el(q,vec2(.0068,-.0338),vec2(.0042,.0022),a);
          if(k>.35&&k<.62&&vT.y<0.){float ba=smoothstep(-.028,-.05,q.y+ax*.25-.012)*(1.-bo)*(1.-el(q,vec2(.0,-.045),vec2(.0,.0),.01));c=mix(c,vC2*.7+.012,ba*(.55+tr*.6));}}}
      if(vO.x>1.5){float d=1.-smoothstep(.0,.0022+a,abs(abs(fract((p.z+.052)/.0205)-.5)-.5)*.0205);c*=1.-.4*d*step(p.y,.775)*step(-.054,p.z);}
    }else if(vO.z<1.5){ // haut
      float corps=step(vO.x,.5)*step(vO.w,1.);float ouv=corps*dev*step(1.06,p.y)*(1.-smoothstep(-a,a,ax-(.012+max(0.,p.y-1.06)*.17)))*step(.35,k);vec3 ch=k<.6?vec3(.72):k<.8?vec3(.5,.55,.6):vec3(.06);
      if(k<.3&&vO.w<.5)c=mix(c,vec3(.7),step(.5,fract(p.y/.045))*step(k,.12));c*=1.+tr*.07*pr+g*.07;
      float zi=dev*(1.-smoothstep(.0035,.0035+a,ax))*step(vO.x,.5)+dev*step(2.5,vO.x)*(1.-smoothstep(.004,.004+a,ax));hau+=.006*smoothstep(.022,.018,ax)*dev*step(vO.x,.5);c=mix(c,c*.35+.05,zi);
      float po=corps*dev*(1.-smoothstep(.0,.002+a,abs(abs(ax-.1+(p.y-1.)*.35)-.0)))*step(.955,p.y)*step(p.y,1.06);c*=1.-.6*po;float bord=(vO.x<.5?smoothstep(.912,.908,p.y):vO.x<2.5?smoothstep(.916,.912,p.y):0.);c=mix(c,c*(.72+.25*step(.5,fract(u.x*120.))),bord*pr);
      c=mix(c,ch*(1.+tr*.1),ouv);hau-=ouv*.008;c*=1.-.45*smoothstep(.012,.0,abs(ax-(.012+max(0.,p.y-1.06)*.17)))*corps*dev*step(1.06,p.y)*step(.35,k)*(1.-ouv);
      float cou=vO.x>1.5&&vO.x<2.5?exp(-pow((p.y-1.13)/.07,2.)):.0,ta=vO.x<.5?exp(-pow((p.y-1.02)/.09,2.)):0.;hau+=.003*(cou+ta*.8)*sin(p.y*95.+g*5.+p.x*18.)+f*.004;
    }else if(vO.z<2.5){ // bas
      if(vT.x>12.5&&vO.w<1.)c=mix(vC,vec3(.03),.75);else{float us=exp(-pow((p.y-.68)/.13,2.))*dev;c*=1.+tr*.16*pr+us*.22*step(.4,k);c*=1.-.35*(1.-smoothstep(.0012,.0012+a,abs(p.z-.004)))*step(vO.x,1.5)*step(.5,vO.x);
        float ge=exp(-pow((p.y-.49)/.075,2.)),bl=exp(-pow((p.y-.1)/.06,2.)),en=exp(-pow((p.y-.86)/.05,2.));hau+=.003*(ge*step(-.02,p.z)+bl*.9+en*.5)*sin(p.y*95.+g*5.+atan(p.z,ax-.088)*1.4)+f*.004;c=mix(c,vec3(.025,.018,.014),step(.972,p.y)*step(vO.x,.5));}
    }else if(vO.z<3.5){float me=texture2D(bruit,vec2(atan(p.x,p.z+.0)*1.1,p.y*.35+length(p.xz)*.8)*vec2(3.,1.)).r-.5,m2=texture2D(bruit,vec2(atan(p.x,p.z)*4.,p.y*.9)).g-.5;c*=1.+me*.7+m2*.7*pr;hau+=me*.005+m2*.002;}
    else if(vO.z<4.5){c*=1.+tr*.09*pr+g*.08;if(vO.w>20.5&&vO.w<21.5&&p.z>.1){float z1=1.-smoothstep(.002,.002+a,abs(p.y-1.335+p.x*p.x*2.)),z2=1.-smoothstep(.002,.002+a,abs(p.y-1.205));c*=1.-.55*max(z1,z2*step(ax,.1));}if(vO.w<4.5&&vO.w>3.5){c*=.75+.35*step(.4,fract(atan(p.x,p.z)*9.));hau+=.004*sin(atan(p.x,p.z)*56.);c*=1.-.25*smoothstep(1.7,1.69,p.y);}if(vO.w>14.5&&vO.w<15.5)hau+=.006*sin(p.y*110.+g*22.);}
    else{float se=step(p.y,.022);c=mix(c*(1.+tr*.15),vec3(.62,.6,.56),se);float la=step(-.105,p.z)*step(p.z,-.03)*step(.055,p.y)*(1.-smoothstep(.022,.024,abs(ax-.092)));c=mix(c,vec3(.7)*(1.-.6*step(.3,vC.r))+.1,la*step(.55,fract(p.z/.017)));c*=1.-.4*(1.-smoothstep(.001,.002+a,abs(p.y-.024)));}
    c*=mix(.72,1.,smoothstep(.0,.9,p.y));if(vO.x<.5&&vO.z<.5)c*=mix(.55,1.,smoothstep(1.535,1.565,p.y+max(0.,-p.z)*.1));
    diffuseColor.rgb=c;hau*=pr;`)
    .replace("#include <normal_fragment_maps>", `{vec3 vp=-vViewPosition,sx=dFdx(vp),sy=dFdy(vp),r1=cross(sy,normal),r2=cross(normal,sx);float de=dot(sx,r1)*faceDirection;normal=normalize(abs(de)*normal-sign(de)*(dFdx(hau)*r1+dFdy(hau)*r2));}`)
    .replace("#include <emissivemap_fragment>", `{float fr=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),3.);totalEmissiveRadiance+=cielH*fr*(vO.z<.5?.1:vO.z>2.5&&vO.z<3.5?.09:.05)*(1.-nuit*.85);if(vO.z<.5)totalEmissiveRadiance+=diffuseColor.rgb*vec3(.16,.06,.04)*(1.-nuit*.8);}`); };
mOmbre.onBeforeCompile = (s) => { s.uniforms.temps = commun.temps; s.vertexShader = "uniform float temps;\n" + MARCHE + s.vertexShader.replace("#include <begin_vertex>", POSE + "vec3 transformed=pose;"); };
mCorps.customProgramCacheKey = () => "corps"; mOmbre.customProgramCacheKey = () => "corps-ombre"; mCorps.side = THREE.DoubleSide;

const modeles = [], COUL = ["cPeau", "cHaut", "cBas", "cChev", "cSac"];
/* n personnes ; fin : maillage detaille */
export class Foule extends THREE.InstancedMesh {
  constructor(n, fin) { const m = modeles[+fin] ??= modele(fin), g = new THREE.BufferGeometry(); g.index = m.index; for (const k of ["position", "normal", "os"]) g.setAttribute(k, m.attributes[k]);
    super(g, mCorps, n); const A = (k, t, dyn) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * t), t); if (dyn) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; };
    this.al = A("allure", 4, true); this.te = A("tenue", 4); this.co = COUL.map((k) => A(k, 3)); this.customDepthMaterial = mOmbre; this.frustumCulled = false; this.receiveShadow = true; const M = new THREE.Matrix4(); for (let i = 0; i < n; i++) this.setMatrixAt(i, M); }
  habiller(i, { couleurs, coiffure = 1, bas = 0, sac = 0, plus = 0, morpho = 0 }) { couleurs.forEach((c, k) => { const q = new THREE.Color(c); this.co[k].setXYZ(i, q.r, q.g, q.b); this.co[k].needsUpdate = true; }); this.te.setXYZW(i, coiffure, bas, sac, plus); this.te.needsUpdate = true; this.al.setW(i, morpho); }
  animer(i, phase, v, tete = 0) { this.al.setX(i, phase); this.al.setY(i, v); this.al.setZ(i, tete); this.al.needsUpdate = true; }
}
/* Longueur d'un cycle de marche, en metres : les pieds ne glissent pas */
export const cycle = (v) => .75 + .5 * v;
