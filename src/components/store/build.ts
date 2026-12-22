import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { ALCOVES, BOOKSHELF, DESK, DOORS, FOOD_BACK, FOOD_COUNTER, HYDRATION, KIOSK, LOUNGERS, MIND_DESK, PLANTER_IN, PLANTERS_OUT, POD, PODS, STORE, AREAS } from "@/lib/store/plan";

/**
 * Procedural 3D model of the RIPOSE Store concept. No external asset is loaded.
 * Helpers take plan coordinates (x, depth y, height h) and convert to Three.js (x, h, -y).
 */
const FONT = '"Inter Variable", Inter, system-ui, sans-serif';
const NAVY = "#13254a";

function canvasTexture(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, srgb = true) {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  draw(cv.getContext("2d")!);
  const tex = new THREE.CanvasTexture(cv);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
/** Deterministic noise: the same store is generated on every visit. */
function rng(seed: number) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
}

function woodTexture() {
  const r = rng(7);
  const tex = canvasTexture(1024, 1024, (c) => {
    for (let p = 0; p < 8; p++) {
      const l = 70 + r() * 7;
      c.fillStyle = `hsl(33 ${40 + r() * 6}% ${l}%)`;
      c.fillRect(p * 128, 0, 128, 1024);
      for (let i = 0; i < 46; i++) {
        c.strokeStyle = `hsla(28 45% ${40 + r() * 20}% / ${0.05 + r() * 0.13})`;
        c.lineWidth = 0.6 + r() * 1.6;
        const x = p * 128 + r() * 128;
        c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x + r() * 10 - 5, 340, x + r() * 10 - 5, 680, x, 1024); c.stroke();
      }
      c.fillStyle = "rgba(60,35,10,.28)"; c.fillRect(p * 128, 0, 1.5, 1024);
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}
function floorTexture(base: string, seed: number, joints: boolean) {
  const r = rng(seed);
  const tex = canvasTexture(1024, 1024, (c) => {
    c.fillStyle = base; c.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 5200; i++) {
      c.fillStyle = `hsla(${25 + r() * 25} ${r() * 18}% ${45 + r() * 50}% / ${0.12 + r() * 0.22})`;
      const s = 0.8 + r() * 3;
      c.fillRect(r() * 1024, r() * 1024, s, s);
    }
    if (joints) { c.strokeStyle = "rgba(70,75,85,.35)"; c.lineWidth = 2; c.strokeRect(0, 0, 512, 512); c.strokeRect(512, 512, 512, 512); c.strokeRect(0, 0, 1024, 1024); }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}
const radial = (inner: string, outer: string) => canvasTexture(128, 128, (c) => {
  const g = c.createRadialGradient(64, 64, 4, 64, 64, 64);
  g.addColorStop(0, inner); g.addColorStop(1, outer);
  c.fillStyle = g; c.fillRect(0, 0, 128, 128);
});

export type StoreModel = {
  root: THREE.Group;
  /** hidden in plan / isometric views */
  roof: THREE.Group;
  terminal: THREE.Group;
  breathing: THREE.Mesh;
  setEvening(evening: boolean): void;
  dispose(): void;
};

export async function buildStore(): Promise<StoreModel> {
  try { await Promise.all([document.fonts.load(`700 80px ${FONT}`), document.fonts.load(`400 40px ${FONT}`)]); } catch { /* system font fallback */ }

  const std = (color: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...o });
  const glow = (color: string, k = 1.6) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k) });
  const M = {
    wood: std("#ffffff", { map: woodTexture(), roughness: 0.55 }),
    floor: std("#ffffff", { map: floorTexture("#cfc8bc", 11, false), roughness: 0.28 }),
    concourse: std("#ffffff", { map: floorTexture("#b4b9bf", 23, true), roughness: 0.55 }),
    navy: std(NAVY, { roughness: 0.45 }),
    navySoft: std("#24406f", { roughness: 0.9 }),
    white: std("#f6f5f1", { roughness: 0.8 }),
    ceiling: std("#f1eee7", { roughness: 0.95 }),
    stone: std("#fbfaf7", { roughness: 0.25 }),
    fabric: std("#7e95b5", { roughness: 0.95 }),
    fabricLight: std("#d8dfe8", { roughness: 0.95 }),
    linen: std("#f4f1ea", { roughness: 1 }),
    sand: std("#cbb797", { roughness: 0.95 }),
    rugBlue: std("#9db8d6", { roughness: 1 }),
    rugSand: std("#d9cbb2", { roughness: 1 }),
    metal: std("#2a2f38", { roughness: 0.35, metalness: 0.7 }),
    steel: std("#c9ced4", { roughness: 0.25, metalness: 0.9 }),
    dark: std("#10151f", { roughness: 0.3 }),
    pot: std("#eceae4", { roughness: 0.6 }),
    leaf: std("#3f7a4a", { roughness: 0.75, side: THREE.DoubleSide }),
    leaf2: std("#5d9a5a", { roughness: 0.75, side: THREE.DoubleSide }),
    pastry: std("#c98a45", { roughness: 0.8 }),
    green: std("#7fae62", { roughness: 0.8 }),
    red: std("#c4574b", { roughness: 0.6 }),
    amber: std("#d99a3a", { roughness: 0.5 }),
    skin: std("#c4bdb3", { roughness: 0.8 }),
    figure: std("#75859b", { roughness: 0.9 }),
    figure2: std("#4d5b72", { roughness: 0.9 }),
    glass: new THREE.MeshStandardMaterial({ color: "#cfe3f2", transparent: true, opacity: 0.16, roughness: 0.04, metalness: 0.2, depthWrite: false, side: THREE.DoubleSide }),
    podGlass: new THREE.MeshStandardMaterial({ color: "#28456f", transparent: true, opacity: 0.5, roughness: 0.08, metalness: 0.3, depthWrite: false, side: THREE.DoubleSide }),
    warm: glow("#ffd9a0", 1.5),
    lamp: glow("#fff1d6", 1.4),
    cool: glow("#8fc4ff", 1.2),
    shadow: new THREE.MeshBasicMaterial({ map: radial("rgba(20,22,35,.42)", "rgba(20,22,35,0)"), transparent: true, depthWrite: false }),
    halo: new THREE.MeshBasicMaterial({ map: radial("rgba(255,205,130,.55)", "rgba(255,205,130,0)"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
  };
  type Mat = THREE.Material;

  const root = new THREE.Group(), store = new THREE.Group(), roof = new THREE.Group(), terminal = new THREE.Group();
  root.add(store, roof, terminal);

  const add = (g: THREE.Object3D, geo: THREE.BufferGeometry, mat: Mat, x: number, h: number, y: number) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, h, -y);
    g.add(m);
    return m;
  };
  /** Box between plan bounds (x0..x1, y0..y1) and heights (h0..h1); r = edge radius. */
  const box = (g: THREE.Object3D, mat: Mat, x0: number, x1: number, y0: number, y1: number, h0: number, h1: number, r = 0) => {
    const w = x1 - x0, h = h1 - h0, d = y1 - y0;
    const geo = r > 0 ? new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d);
    return add(g, geo, mat, (x0 + x1) / 2, (h0 + h1) / 2, (y0 + y1) / 2);
  };
  const cyl = (g: THREE.Object3D, mat: Mat, x: number, y: number, h0: number, h1: number, rt: number, rb = rt, seg = 24) =>
    add(g, new THREE.CylinderGeometry(rt, rb, h1 - h0, seg), mat, x, (h0 + h1) / 2, y);
  const ball = (g: THREE.Object3D, mat: Mat, x: number, h: number, y: number, r: number) => add(g, new THREE.SphereGeometry(r, 16, 12), mat, x, h, y);
  const flat = (g: THREE.Object3D, mat: Mat, x: number, y: number, h: number, w: number, d: number) => {
    const m = add(g, new THREE.PlaneGeometry(w, d), mat, x, h, y);
    m.rotation.x = -Math.PI / 2;
    return m;
  };
  const shadow = (x: number, y: number, w: number, d: number, g: THREE.Object3D = store) => flat(g, M.shadow, x, y, 0.012, w, d);

  /** Sign plane. `yaw` 0 faces the concourse; π/2 faces right (+x); -π/2 faces left (-x). */
  const sign = (g: THREE.Object3D, w: number, h: number, x: number, hh: number, y: number, yaw: number, draw: (c: CanvasRenderingContext2D, W: number, H: number) => void, lit = true) => {
    const px = Math.min(320, 2048 / w);
    const W = Math.round(w * px), H = Math.round(h * px);
    const map = canvasTexture(W, H, (c) => { c.textAlign = "center"; c.textBaseline = "middle"; draw(c, W, H); });
    const mat = lit ? new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false, depthWrite: false }) : new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 0.7, depthWrite: false });
    const m = add(g, new THREE.PlaneGeometry(w, h), mat, x, hh, y);
    m.rotation.y = yaw;
    m.renderOrder = 2;
    m.userData.keep = true;
    return m;
  };
  const text = (c: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, o: { color?: string; weight?: number; spacing?: number; align?: CanvasTextAlign } = {}) => {
    c.font = `${o.weight ?? 700} ${size}px ${FONT}`;
    if ("letterSpacing" in c) c.letterSpacing = `${(o.spacing ?? 0.06) * size}px`;
    c.textAlign = o.align ?? "center";
    c.fillStyle = o.color ?? "#ffffff";
    c.fillText(s, x, y);
  };
  const panel = (label: string) => (c: CanvasRenderingContext2D, W: number, H: number) => {
    c.fillStyle = NAVY; c.beginPath(); c.roundRect(0, 0, W, H, H * 0.16); c.fill();
    text(c, label, W / 2, H * 0.53, Math.min(H * 0.52, (W / label.length) * 1.15));
  };

  /** Plant: pot + crossed curved leaves. */
  const plant = (g: THREE.Object3D, x: number, y: number, base: number, size: number, seed: number, pot = true) => {
    const r = rng(seed * 97 + 13);
    let h0 = base;
    if (pot) { cyl(g, M.pot, x, y, base, base + size * 0.32, size * 0.2, size * 0.15); h0 = base + size * 0.3; if (base === 0) shadow(x, y, size * 0.9, size * 0.9, g); }
    for (let i = 0; i < 16; i++) {
      const len = size * (0.5 + r() * 0.35), wide = size * (0.055 + r() * 0.04);
      const geo = new THREE.PlaneGeometry(wide * 2, len, 2, 6);
      const p = geo.attributes.position as THREE.BufferAttribute;
      const bend = 0.35 + r() * 0.7;
      for (let k = 0; k < p.count; k++) {
        const t = p.getY(k) / len + 0.5;
        p.setXYZ(k, p.getX(k) * Math.sin(Math.PI * Math.min(0.97, t * 0.9 + 0.08)), t * len * (1 - bend * 0.3 * t), t * t * len * bend * 0.8 - Math.abs(p.getX(k)) * 0.3);
      }
      geo.computeVertexNormals();
      const m = add(g, geo, r() > 0.45 ? M.leaf : M.leaf2, x, h0, y);
      m.rotation.y = i * 2.4 + r();
    }
  };
  const planter = (g: THREE.Object3D, r: { x0: number; y0: number; x1: number; y1: number }, seed: number) => {
    box(g, M.navy, r.x0, r.x1, r.y0, r.y1, 0, 0.5, 0.03);
    shadow((r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2, (r.x1 - r.x0) * 1.5, (r.y1 - r.y0) * 1.8, g);
    const alongX = r.x1 - r.x0 > r.y1 - r.y0, len = alongX ? r.x1 - r.x0 : r.y1 - r.y0, n = Math.max(3, Math.round(len / 0.32));
    for (let i = 0; i < n; i++) {
      const k = ((i + 0.5) / n) * len;
      plant(g, alongX ? r.x0 + k : (r.x0 + r.x1) / 2, alongX ? (r.y0 + r.y1) / 2 : r.y0 + k, 0.46, 0.62, seed + i, false);
    }
  };
  /** Stylised figure without a face: gives scale only. */
  const person = (g: THREE.Object3D, x: number, y: number, mat: Mat, o: { bag?: boolean; h?: number } = {}) => {
    const k = (o.h ?? 1.72) / 1.72;
    for (const s of [-1, 1]) cyl(g, M.figure2, x + s * 0.09, y, 0, 0.84 * k, 0.085, 0.06, 12);
    add(g, new THREE.CapsuleGeometry(0.19, 0.42 * k, 6, 16), mat, x, 1.13 * k, y).scale.z = 0.72;
    for (const s of [-1, 1]) add(g, new THREE.CapsuleGeometry(0.055, 0.5 * k, 4, 10), mat, x + s * 0.25, 1.08 * k, y).rotation.z = s * 0.1;
    ball(g, M.skin, x, 1.58 * k, y, 0.115);
    shadow(x, y, 0.8, 0.8, g);
    if (o.bag) { box(g, M.navySoft, x + 0.35, x + 0.6, y - 0.18, y + 0.18, 0.05, 0.62, 0.05); box(g, M.metal, x + 0.45, x + 0.48, y - 0.1, y - 0.07, 0.6, 1); }
  };

  // --- Envelope -------------------------------------------------------------
  const { width: W, depth: D, height: H } = STORE;
  flat(store, M.floor, W / 2, D / 2, 0.004, W, D);
  box(store, M.navy, -0.12, 0, -0.06, D + 0.12, 0, H);
  box(store, M.navy, W, W + 0.12, -0.06, D + 0.12, 0, H);
  box(store, M.white, 0, W, D, D + 0.12, 0, H);
  box(store, M.wood, W - 0.02, W, 0, D, 0, H);
  // Floor finishes guide visitors without text
  const rug = (mat: Mat, x: number, y: number, rx: number, ry: number, h = 0.012) => { const m = add(store, new THREE.CircleGeometry(1, 64), mat, x, h, y); m.rotation.x = -Math.PI / 2; m.scale.set(rx, ry, 1); };
  rug(M.rugSand, DESK.cx, DESK.cy, 1.9, 1.75);
  rug(M.floor, DESK.cx, DESK.cy, 1.8, 1.65, 0.014);
  box(store, M.rugBlue, 3.7, 8.05, 5.75, 7.95, 0.004, 0.016, 0.005);
  box(store, M.rugSand, 8.7, 11, 5.5, 7.4, 0.004, 0.016, 0.005);
  for (const [d, dir] of [[DOORS.entry, 1], [DOORS.exit, -1]] as const) {
    const x = (d.x0 + d.x1) / 2;
    box(store, M.navySoft, d.x0 + 0.1, d.x1 - 0.1, 0.12, 0.95, 0.004, 0.016);
    const s = sign(store, 1.3, 0.62, x, 0.02, 0.54, 0, (c, w, h) => {
      text(c, dir > 0 ? "ENTRÉE · ENTRY" : "SORTIE · EXIT", w / 2, h * 0.75, h * 0.24);
      c.strokeStyle = "#fff"; c.lineWidth = h * 0.06; c.lineCap = "round"; c.lineJoin = "round";
      const a = h * 0.1, b = h * 0.5, tip = dir > 0 ? a : b, back = dir > 0 ? 1 : -1;
      c.beginPath(); c.moveTo(w / 2, a); c.lineTo(w / 2, b); c.moveTo(w / 2 - h * 0.13, tip + back * h * 0.14); c.lineTo(w / 2, tip); c.lineTo(w / 2 + h * 0.13, tip + back * h * 0.14); c.stroke();
    }, false);
    s.rotation.x = -Math.PI / 2;
  }

  // --- Façade ---------------------------------------------------------------
  const spans: [number, number][] = [[0, DOORS.entry.x0], [DOORS.entry.x1, DOORS.exit.x0], [DOORS.exit.x1, W]];
  for (const [a, b] of spans) {
    box(store, M.glass, a, b, -0.02, 0.02, 0.08, 2.7);
    box(store, M.metal, a, b, -0.05, 0.05, 0, 0.08);
    const n = Math.max(1, Math.round((b - a) / 1.25));
    for (let i = 0; i <= n; i++) { const x = a + ((b - a) * i) / n; box(store, M.metal, x - 0.025, x + 0.025, -0.05, 0.05, 0, 2.72); }
  }
  box(roof, M.metal, 0, W, -0.05, 0.05, 2.7, 2.78);
  box(roof, M.navy, -0.3, W + 0.3, -0.45, 0.06, 2.78, 3.95, 0.18);
  box(roof, M.navy, -0.3, -0.12, -0.3, D + 0.12, 2.78, 3.95, 0.05);
  box(roof, M.navy, W + 0.12, W + 0.3, -0.3, D + 0.12, 2.78, 3.95, 0.05);
  box(roof, M.warm, 0, W, -0.42, -0.38, 2.755, 2.785);
  box(store, M.navy, -0.3, 0.02, -0.42, 0.02, 0, 2.8, 0.1);
  box(store, M.navy, W - 0.02, W + 0.3, -0.42, 0.02, 0, 2.8, 0.1);
  for (let i = 0; i < 7; i++) { box(store, M.wood, 0.1 + i * 0.12, 0.15 + i * 0.12, -0.2, -0.08, 0, 2.76); box(store, M.wood, W - 0.15 - i * 0.12, W - 0.1 - i * 0.12, -0.2, -0.08, 0, 2.76); }
  sign(roof, 4.2, 1.05, W / 2, 3.39, -0.462, 0, (c, w, h) => {
    c.shadowColor = "rgba(150,200,255,.9)"; c.shadowBlur = h * 0.1;
    text(c, "RIPOSE", w / 2, h * 0.42, h * 0.62, { spacing: 0.1 });
    c.strokeStyle = "#8fc4ff"; c.lineWidth = h * 0.055; c.lineCap = "round";
    c.beginPath(); c.moveTo(w * 0.38, h * 0.8); c.quadraticCurveTo(w / 2, h * 0.98, w * 0.62, h * 0.8); c.stroke();
  });
  sign(roof, 3.3, 0.3, 10.1, 3.33, -0.462, 0, (c, w, h) => text(c, "TRAVEL · REST · FOOD · WELLNESS · MIND", w / 2, h / 2, h * 0.42, { weight: 500, color: "#dbe8f7" }));
  for (const [x, yaw] of [[-0.302, -Math.PI / 2], [W + 0.302, Math.PI / 2]] as const) sign(roof, 3, 0.7, x, 3.38, 2, yaw, (c, w, h) => text(c, "RIPOSE", w / 2, h / 2, h * 0.7, { spacing: 0.1 }));
  sign(store, 0.95, 1.5, 1.8, 1.65, -0.035, 0, (c, w, h) => {
    c.fillStyle = NAVY; c.fillRect(0, 0, w, h);
    ["WELCOME", "REST", "FOOD", "WELLNESS", "MIND"].forEach((s, i) => text(c, s, w * 0.12, h * (0.12 + i * 0.19), h * 0.075, { align: "left" }));
  });
  PLANTERS_OUT.forEach((p, i) => planter(store, p, 40 + i * 9));

  // --- Ceiling --------------------------------------------------------------
  box(roof, M.ceiling, 0, W, 0, D, H, H + 0.08);
  const ellipse = (rx: number, ry: number, mat: Mat, h0: number, h1: number) => { const m = cyl(roof, mat, DESK.cx, DESK.cy, h0, h1, 1, 1, 72); m.scale.set(rx, 1, ry); };
  ellipse(2.62, 2.02, M.warm, 3.06, 3.09);
  ellipse(2.55, 1.95, M.wood, 2.94, 3.06);
  ellipse(1.75, 1.25, M.warm, 2.925, 2.945);
  ellipse(1.7, 1.2, M.ceiling, 2.915, 2.945);
  for (const [x, y] of [[4.4, 0.9], [7.3, 0.9], [2.8, 1.5], [2.8, 3.5], [2.8, 5.5], [2.8, 7.3], [8.9, 1], [8.9, 2.6], [11, 1], [11, 2.8], [4.5, 5.6], [5.9, 5.6], [7.3, 5.6], [9.8, 6], [9.8, 7]] as const) {
    cyl(roof, M.lamp, x, y, H - 0.012, H - 0.002, 0.065);
  }
  // Indirect LED cove along the back and right walls
  box(roof, M.warm, 3.5, W - 0.1, D - 0.05, D - 0.02, 3.1, 3.13);
  box(roof, M.warm, W - 0.05, W - 0.02, 0.1, 3.9, 3.1, 3.13);

  // --- WELCOME --------------------------------------------------------------
  const arc = (rIn: number, rOut: number, h0: number, h1: number, mat: Mat, open = 0.62) => {
    const s = new THREE.Shape();
    const a0 = Math.PI / 2 + open, a1 = Math.PI / 2 - open + Math.PI * 2; // opening towards the back wall (staff access)
    s.absarc(0, 0, rOut, a0, a1, false); s.absarc(0, 0, rIn, a1, a0, true); s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: h1 - h0, bevelEnabled: false, curveSegments: 72 });
    const m = add(store, geo, mat, DESK.cx, h0, DESK.cy);
    m.rotation.x = -Math.PI / 2;
  };
  shadow(DESK.cx, DESK.cy, 3.5, 3.5);
  arc(0.72, 1.06, 0.08, 1.0, M.white);
  arc(0.6, 1.15, 1.0, 1.06, M.stone);
  arc(1.0, 1.1, 0.03, 0.07, M.warm);
  arc(1.0, 1.1, 0.94, 0.965, M.warm);
  for (let i = 0; i < 96; i++) { // vertical wooden slats
    const a = Math.PI / 2 + 0.66 + (i / 95) * (Math.PI * 2 - 1.32);
    const m = box(store, M.wood, -0.012, 0.012, -0.02, 0.02, 0.1, 0.93);
    m.position.set(DESK.cx + Math.cos(a) * 1.075, 0.515, -(DESK.cy + Math.sin(a) * 1.075));
    m.rotation.y = a;
  }
  const front = sign(store, 1.25, 0.3, DESK.cx, 0.62, DESK.cy, 0, panel("WELCOME")); // wrapped around the round desk
  front.geometry.dispose();
  front.geometry = new THREE.CylinderGeometry(1.12, 1.12, 0.3, 40, 1, true, -0.558, 1.116);
  for (const s of [-1, 1]) {
    box(store, M.dark, DESK.cx + s * 0.5 - 0.22, DESK.cx + s * 0.5 + 0.22, DESK.cy - 0.62, DESK.cy - 0.6, 1.12, 1.4);
    cyl(store, M.metal, DESK.cx + s * 0.5, DESK.cy - 0.62, 1.06, 1.16, 0.02);
    box(store, M.dark, DESK.cx + s * 0.92 - 0.05, DESK.cx + s * 0.92 + 0.05, DESK.cy - 0.32, DESK.cy - 0.18, 1.06, 1.09); // payment terminal
  }
  plant(store, DESK.cx, DESK.cy - 0.88, 1.06, 0.34, 3);
  person(store, DESK.cx + 0.05, DESK.cy - 0.1, M.navy, { h: 1.7 });
  // Self-service kiosk, screen facing the entrance side
  box(store, M.white, KIOSK.x0 + 0.06, KIOSK.x1 - 0.02, KIOSK.y0 + 0.06, KIOSK.y1 - 0.06, 0.04, 1.62, 0.04);
  box(store, M.metal, KIOSK.x0, KIOSK.x1, KIOSK.y0, KIOSK.y1, 0, 0.04);
  shadow(5.9, 0.4, 0.8, 0.9);
  sign(store, 0.32, 0.62, KIOSK.x0 + 0.055, 1.25, 0.4, -Math.PI / 2, (c, w, h) => {
    c.fillStyle = "#0f2144"; c.beginPath(); c.roundRect(0, 0, w, h, 8); c.fill();
    text(c, "RIPOSE", w / 2, h * 0.1, h * 0.07);
    ["REST", "FOOD", "WELLNESS", "MIND"].forEach((s, i) => { c.fillStyle = "#24498a"; c.beginPath(); c.roundRect(w * 0.12, h * (0.2 + i * 0.18), w * 0.76, h * 0.14, 6); c.fill(); text(c, s, w / 2, h * (0.272 + i * 0.18), h * 0.05); });
  });
  // Information screen on the storage room wall, facing the centre
  const res = AREAS.reserve;
  box(store, M.white, res.x0, res.x1, res.y0, res.y1, 0, H);
  box(store, M.wood, res.x0 - 0.02, res.x0, res.y0, res.y1, 0, H);
  sign(store, 0.72, 1.24, res.x0 - 0.03, 1.55, (res.y0 + res.y1) / 2, -Math.PI / 2, (c, w, h) => {
    c.fillStyle = "#0f2144"; c.beginPath(); c.roundRect(0, 0, w, h, 10); c.fill();
    text(c, "INFO", w / 2, h * 0.1, h * 0.08);
    text(c, "RIPOSE Store", w / 2, h * 0.18, h * 0.04, { weight: 400, color: "#a9c8ee" });
    ["REST", "FOOD", "WELLNESS", "MIND"].forEach((s, i) => { const y = h * (0.32 + i * 0.13); text(c, s, w * 0.12, y, h * 0.055, { align: "left" }); c.fillStyle = "#8fc4ff"; c.fillRect(w * 0.12, y + h * 0.045, w * 0.76, 2); });
    text(c, "Maquette · Concept", w / 2, h * 0.92, h * 0.034, { weight: 400, color: "#a9c8ee" });
  });
  // Door between storage and the staff side of FOOD
  box(store, M.navySoft, 10.6, 11.4, res.y0 - 0.015, res.y0, 0, 2.05);
  box(store, M.steel, 10.68, 10.71, res.y0 - 0.06, res.y0 - 0.015, 0.95, 1.12);

  // --- REST -----------------------------------------------------------------
  const px = POD.depth, ph = POD.height;
  for (const p of PODS) {
    const y0 = p.y0, yi = y0 + POD.wall, y1 = p.y1, door = y0 + POD.doorFrom;
    box(store, M.wood, 0, px, y0, yi, 0, ph);
    box(roof, M.navy, 0, px, y0, y1, ph, ph + 0.06);
    box(store, M.navySoft, 0, 0.03, yi, y1, 0, ph);
    box(store, M.rugBlue, 0.03, px - 0.1, yi, y1, 0.004, 0.016);
    // glazed front, sliding door parked open
    box(store, M.podGlass, px - 0.05, px - 0.02, yi, door, 0.05, ph - 0.05);
    box(store, M.podGlass, px + 0.01, px + 0.03, yi + 0.05, door + 0.05, 0.05, ph - 0.05);
    for (const y of [yi, door]) box(store, M.metal, px - 0.08, px, y - 0.025, y + 0.025, 0, ph);
    box(store, M.steel, px + 0.03, px + 0.06, door - 0.05, door - 0.02, 0.9, 1.3);
    box(store, M.metal, px - 0.08, px + 0.04, y0, y1, ph - 0.05, ph + 0.01);
    box(roof, M.warm, 0.1, px - 0.15, y1 - 0.05, y1 - 0.03, ph - 0.06, ph - 0.03);
    if (p.kind === "bed") {
      box(store, M.wood, 0.05, 2.05, yi + 0.01, y0 + 0.9, 0.08, 0.32, 0.02);
      box(store, M.linen, 0.07, 2.03, yi + 0.02, y0 + 0.88, 0.32, 0.52, 0.07);
      box(store, M.fabric, 0.75, 2.04, yi + 0.01, y0 + 0.89, 0.5, 0.555, 0.025);
      box(store, M.white, 0.12, 0.5, yi + 0.12, y0 + 0.78, 0.5, 0.64, 0.06);
      box(store, M.warm, 0.1, 2, y0 + 0.86, y0 + 0.88, 0.05, 0.07);
    } else {
      const cy = y0 + 0.5;
      box(store, M.fabric, 0.62, 1.32, cy - 0.33, cy + 0.33, 0.3, 0.48, 0.08);
      const back = box(store, M.fabric, 0.05, 0.85, cy - 0.33, cy + 0.33, 0.55, 0.73, 0.08); back.rotation.z = -0.72;
      const leg = box(store, M.fabric, 1.28, 1.95, cy - 0.3, cy + 0.3, 0.3, 0.44, 0.07); leg.rotation.z = 0.12;
      for (const s of [-1, 1]) box(store, M.navy, 0.55, 1.3, cy + s * 0.36 - 0.05, cy + s * 0.36 + 0.05, 0.12, 0.62, 0.04);
      box(store, M.metal, 0.6, 1.3, cy - 0.3, cy + 0.3, 0.06, 0.3, 0.03);
      const head = box(store, M.white, 0.12, 0.34, cy - 0.2, cy + 0.2, 0.96, 1.08, 0.05); head.rotation.z = -0.72;
    }
    // shelf, sockets, reading light, ventilation grille
    box(store, M.wood, 0.04, 0.3, y0 + 1.05, y1 - 0.1, 0.72, 0.76, 0.01);
    box(store, M.white, 0.03, 0.045, y0 + 1.2, y0 + 1.55, 0.88, 0.97, 0.005);
    for (const k of [0, 1, 2]) box(store, k === 2 ? M.cool : M.dark, 0.044, 0.05, y0 + 1.23 + k * 0.11, y0 + 1.29 + k * 0.11, 0.9, 0.95);
    ball(store, M.lamp, 0.16, 1.35, y0 + 0.98, 0.06);
    box(store, M.warm, 0.03, 0.045, yi + 0.1, y1 - 0.1, 1.72, 1.74);
    for (let k = 0; k < 5; k++) box(store, M.steel, 0.03, 0.05, y0 + 1.1, y0 + 1.6, 2.02 + k * 0.045, 2.04 + k * 0.045);
    sign(store, 0.3, 0.3, px + 0.034, 1.62, yi + 0.42, Math.PI / 2, (c, w, h) => text(c, `0${p.index + 1}`, w / 2, h / 2, h * 0.62, { weight: 600 }));
  }
  box(store, M.wood, 0, px, 7.9, 8, 0, ph);
  box(store, M.navy, px - 0.08, px + 0.06, 0, D, ph + 0.01, H);
  sign(store, 2.2, 0.55, px + 0.065, 2.8, 3.9, Math.PI / 2, panel("REST"));
  box(store, M.warm, px + 0.05, px + 0.075, 0.1, D - 0.1, ph + 0.02, ph + 0.045);

  // --- FOOD -----------------------------------------------------------------
  const fc = FOOD_COUNTER, fb = FOOD_BACK;
  shadow((fc.x0 + fc.x1) / 2, (fc.y0 + fc.y1) / 2, 1.5, 3.6);
  box(store, M.wood, fc.x0 + 0.04, fc.x1, fc.y0, 1.95, 0.08, 0.98);
  box(store, M.stone, fc.x0 - 0.02, fc.x1 + 0.02, fc.y0 - 0.02, 1.95, 0.98, 1.03, 0.01);
  box(store, M.warm, fc.x0 + 0.03, fc.x0 + 0.045, fc.y0, fc.y1, 0.06, 0.08);
  // refrigerated display
  box(store, M.navy, fc.x0 + 0.04, fc.x1, 1.95, fc.y1, 0.08, 0.72);
  box(store, M.white, fc.x0 + 0.06, fc.x1, 1.97, fc.y1 - 0.02, 0.72, 0.75);
  box(store, M.glass, fc.x0 + 0.05, fc.x1 - 0.02, 1.95, fc.y1, 0.75, 1.38);
  box(store, M.stone, fc.x0 + 0.03, fc.x1, 1.94, fc.y1 + 0.01, 1.38, 1.41);
  box(store, M.lamp, fc.x0 + 0.08, fc.x0 + 0.11, 2, fc.y1 - 0.05, 1.355, 1.375);
  box(store, M.steel, fc.x0 + 0.1, fc.x1 - 0.12, 1.98, fc.y1 - 0.03, 1.06, 1.075);
  const fr = rng(31);
  for (let i = 0; i < 8; i++) for (const [h, xs] of [[0.75, [9.88, 10.08, 10.28]], [1.075, [9.95, 10.18]]] as const) for (const x of xs) {
    const y = 2.06 + i * 0.147, m = [M.pastry, M.green, M.red, M.amber][Math.floor(fr() * 4)]!;
    if (h > 1 || i % 2) box(store, m, x - 0.05, x + 0.05, y - 0.045, y + 0.045, h, h + 0.07, 0.025); else cyl(store, m, x, y, h, h + 0.1, 0.045);
  }
  // till, cups, espresso machine
  box(store, M.dark, 10.05, 10.35, 0.75, 0.78, 1.1, 1.32); box(store, M.metal, 10.17, 10.23, 0.74, 0.8, 1.03, 1.12);
  for (let i = 0; i < 4; i++) cyl(store, M.white, 9.95 + (i % 2) * 0.1, 1.55 + Math.floor(i / 2) * 0.12, 1.03, 1.2, 0.04, 0.032);
  box(store, M.navy, fb.x0, fb.x1, fb.y0, fb.y1, 0.08, 0.9);
  box(store, M.stone, fb.x0 - 0.02, fb.x1, fb.y0, 2.75, 0.9, 0.94);
  box(store, M.steel, 11.5, 11.92, 1.2, 1.95, 0.98, 1.4, 0.04); box(store, M.dark, 11.47, 11.51, 1.28, 1.87, 1.08, 1.2);
  cyl(store, M.dark, 11.7, 0.95, 0.94, 1.4, 0.09, 0.07); cyl(store, M.dark, 11.7, 0.7, 0.94, 1.4, 0.09, 0.07);
  for (const h of [1.62, 2.02]) {
    box(store, M.wood, 11.68, 11.98, 0.3, 2.65, h, h + 0.035);
    box(store, M.warm, 11.95, 11.975, 0.32, 2.63, h - 0.03, h - 0.01);
    for (let i = 0; i < 15; i++) cyl(store, i % 4 === 1 ? M.navySoft : i % 5 === 0 ? M.sand : M.white, 11.82, 0.42 + i * 0.15, h + 0.035, h + 0.13 + (i % 3) * 0.05, 0.045, 0.038);
  }
  // drinks fridge
  box(store, M.dark, 11.42, 12, 2.85, 3.85, 0, 2.05, 0.02);
  box(store, M.lamp, 11.415, 11.42, 2.9, 3.8, 1.93, 1.99);
  for (let s = 0; s < 5; s++) {
    box(store, M.steel, 11.405, 11.42, 2.92, 3.78, 0.2 + s * 0.35, 0.215 + s * 0.35);
    for (let i = 0; i < 8; i++) cyl(store, [M.cool, M.amber, M.green, M.white][(i + s) % 4]!, 11.4, 2.98 + i * 0.106, 0.215 + s * 0.35, 0.44 + s * 0.35, 0.036, 0.036, 12);
  }
  box(store, M.glass, 11.33, 11.35, 2.88, 3.82, 0.08, 1.95);
  box(roof, M.navy, 9.7, 9.82, 0.2, 3.95, 2.45, H); // fascia above the counter
  box(roof, M.warm, 9.69, 9.71, 0.2, 3.95, 2.44, 2.465);
  sign(roof, 1.9, 0.5, 9.69, 2.82, 2, -Math.PI / 2, panel("FOOD"));
  sign(store, 1.5, 0.55, 11.97, 2.55, 1.5, -Math.PI / 2, (c, w, h) => { c.fillStyle = "#0f1a30"; c.fillRect(0, 0, w, h); text(c, "Café · Thé · Snacks", w / 2, h * 0.32, h * 0.2, { weight: 500, color: "#ffe2b5" }); text(c, "Produits frais · À emporter", w / 2, h * 0.68, h * 0.15, { weight: 400 }); });
  for (const y of [0.9, 1.6, 2.3, 3]) { cyl(roof, M.metal, 10.1, y, 2.35, 3.2, 0.008, 0.008, 6); add(roof, new THREE.SphereGeometry(0.11, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.navy, 10.1, 2.28, y); ball(roof, M.lamp, 10.1, 2.28, y, 0.05); }
  person(store, 10.97, 1.6, M.sand, { h: 1.74 });

  // --- WELLNESS -------------------------------------------------------------
  box(store, M.wood, 3.42, 8.54, D - 0.04, D, 0, 2.35);
  for (let i = 0; i < 52; i++) box(store, M.wood, 3.46 + i * 0.098, 3.49 + i * 0.098, D - 0.075, D - 0.04, 0, 2.35);
  box(store, M.warm, 3.42, 8.54, D - 0.06, D - 0.02, 2.36, 2.385);
  sign(store, 2.4, 0.5, 5.95, 2.75, D - 0.01, 0, panel("WELLNESS"));
  for (const l of LOUNGERS) {
    const x0 = l.x - 0.31, x1 = l.x + 0.31;
    shadow(l.x, 7, 1.5, 2.2);
    box(store, M.sand, x0, x1, 6.75, 7.35, 0.32, 0.5, 0.08);
    const back = box(store, M.sand, x0, x1, 7.05, 7.95, 0.62, 0.82, 0.09); back.rotation.x = 0.85; back.position.set(l.x, 0.75, -7.42);
    const head = box(store, M.linen, x0 + 0.1, x1 - 0.1, 7.5, 7.75, 1, 1.12, 0.05); head.rotation.x = 0.85; head.position.set(l.x, 1.02, -7.55);
    const leg = box(store, M.sand, x0 + 0.03, x1 - 0.03, 6.2, 6.8, 0.28, 0.42, 0.06); leg.rotation.x = -0.18;
    for (const s of [-1, 1]) box(store, M.navy, l.x + s * 0.36 - 0.055, l.x + s * 0.36 + 0.055, 6.72, 7.5, 0.1, 0.62, 0.05);
    box(store, M.metal, x0 + 0.05, x1 - 0.05, 6.6, 7.4, 0.02, 0.3, 0.04);
  }
  for (const x of [5.2, 6.6]) { cyl(store, M.wood, x, 7.35, 0.42, 0.46, 0.2); cyl(store, M.metal, x, 7.35, 0.02, 0.42, 0.025); cyl(store, M.metal, x, 7.35, 0, 0.02, 0.14); cyl(store, M.glass, x, 7.32, 0.46, 0.58, 0.035); }
  ball(store, M.lamp, 5.26, 0.55, 7.43, 0.07); ball(store, M.lamp, 6.66, 0.55, 7.43, 0.07);
  const hy = HYDRATION;
  box(store, M.white, hy.x0, hy.x1, hy.y0, hy.y1, 0, 0.95, 0.03); box(store, M.wood, hy.x0 - 0.01, hy.x1 + 0.01, hy.y0 - 0.01, hy.y1, 0.95, 0.98);
  cyl(store, M.glass, 3.74, 7.78, 1.05, 1.42, 0.12); cyl(store, M.steel, 3.74, 7.78, 0.98, 1.05, 0.13); cyl(store, M.cool, 3.74, 7.78, 1.06, 1.3, 0.105);
  for (let i = 0; i < 3; i++) cyl(store, M.glass, 3.57 + i * 0.03, 7.62, 0.98, 1.08, 0.03);
  planter(store, PLANTER_IN, 71);
  plant(store, 8.1, 5.95, 0, 0.01, 5, false);

  // --- MIND -----------------------------------------------------------------
  for (let i = 0; i < 13; i++) box(store, M.wood, 8.57, 8.63, 6.36 + i * 0.128, 6.41 + i * 0.128, 0, 2.5); // acoustic / visual slat screen
  box(store, M.navy, 8.55, 8.65, 4.9, D, 2.5, H);
  box(store, M.warm, 8.535, 8.55, 4.95, D - 0.05, 2.5, 2.525);
  sign(store, 1.3, 0.45, 8.545, 2.86, 5.7, -Math.PI / 2, panel("MIND"));
  box(store, M.navySoft, 8.65, W, D - 0.03, D, 0, H);
  for (const a of ALCOVES) {
    const ym = (a.y0 + a.y1) / 2;
    box(store, M.wood, a.x0, a.x1, a.y0, a.y0 + 0.05, 0, 2.1); box(store, M.wood, a.x0, a.x1, a.y1 - 0.05, a.y1, 0, 2.1); box(store, M.wood, a.x0, a.x1, a.y0, a.y1, 2.05, 2.1);
    box(store, M.fabric, a.x1 - 0.12, a.x1 - 0.02, a.y0 + 0.05, a.y1 - 0.05, 0.4, 1.5, 0.04);
    box(store, M.wood, a.x1 - 0.62, a.x1 - 0.02, a.y0 + 0.05, a.y1 - 0.05, 0, 0.36);
    box(store, M.fabricLight, a.x1 - 0.64, a.x1 - 0.1, a.y0 + 0.06, a.y1 - 0.06, 0.36, 0.48, 0.05);
    box(store, M.navy, a.x1 - 0.3, a.x1 - 0.14, ym + 0.15, ym + 0.5, 0.47, 0.82, 0.07);
    cyl(store, M.wood, a.x0 + 0.2, ym, 0.68, 0.71, 0.18); cyl(store, M.metal, a.x0 + 0.2, ym, 0, 0.68, 0.02);
    box(store, M.warm, a.x0 + 0.03, a.x0 + 0.05, a.y0 + 0.06, a.y1 - 0.06, 2.03, 2.05);
    box(store, M.white, a.x1 - 0.13, a.x1 - 0.115, a.y0 + 0.12, a.y0 + 0.3, 0.6, 0.68);
  }
  const md = MIND_DESK;
  box(store, M.wood, md.x0, md.x1, md.y0, md.y1, 0.72, 0.76, 0.01);
  for (const x of [md.x0 + 0.05, md.x1 - 0.05]) box(store, M.metal, x - 0.02, x + 0.02, md.y0 + 0.05, md.y1 - 0.05, 0, 0.72);
  for (const x of [9.3, 10.3]) {
    cyl(store, M.fabricLight, x, 7.2, 0.42, 0.52, 0.19); cyl(store, M.metal, x, 7.2, 0.02, 0.42, 0.025); cyl(store, M.metal, x, 7.2, 0, 0.02, 0.17);
    cyl(store, M.metal, x + 0.33, 7.85, 0.76, 1.1, 0.01); const s = cyl(store, M.navy, x + 0.33, 7.8, 1.08, 1.17, 0.03, 0.08); s.rotation.x = 0.3; ball(store, M.lamp, x + 0.33, 1.08, 7.79, 0.035);
    box(store, M.white, x - 0.12, x - 0.04, 7.93, 7.97, 0.82, 0.9);
  }
  box(store, M.linen, 9.2, 9.42, 7.55, 7.72, 0.76, 0.785); box(store, M.navy, 10.15, 10.37, 7.55, 7.72, 0.76, 0.79);
  const bs = BOOKSHELF, br = rng(53);
  for (const h of [0.02, 0.45, 0.88, 1.31, 1.74, 2.1]) box(store, M.wood, bs.x0, bs.x1, bs.y0, bs.y1, h, h + 0.03);
  for (const x of [bs.x0, (bs.x0 + bs.x1) / 2, bs.x1]) box(store, M.wood, x - 0.015, x + 0.015, bs.y0, bs.y1, 0, 2.13);
  for (const h of [0.48, 0.91, 1.34, 1.77]) for (let x = bs.x0 + 0.05; x < bs.x1 - 0.1;) {
    const w = 0.02 + br() * 0.03;
    if (br() > 0.22) box(store, [M.navy, M.fabric, M.linen, M.sand, M.navySoft][Math.floor(br() * 5)]!, x, x + w, bs.y0 + 0.03, bs.y1 - 0.05, h, h + 0.19 + br() * 0.09);
    x += w + 0.003;
  }
  plant(store, 9, 6.55 + 0.35, 0, 0.75, 17);
  // Guided breathing light
  const breathing = new THREE.Mesh(new THREE.CircleGeometry(0.3, 64), new THREE.MeshBasicMaterial({ color: "#9fd0ff", transparent: true, opacity: 0.9 }));
  breathing.position.set(9.8, 1.75, -(D - 0.05));
  breathing.userData.keep = true;
  const ring = add(store, new THREE.RingGeometry(0.47, 0.485, 96), M.cool, 9.8, 1.75, D - 0.045); ring.userData.keep = true;
  store.add(breathing);

  // Overhead blades facing the entrance: the domains are readable from the doors
  for (const [label, x, y] of [["REST", 2.85, 1.1], ["FOOD", 9.05, 1.1], ["MIND", 8.62, 4.35]] as const) {
    box(roof, M.navy, x - 0.5, x + 0.5, y, y + 0.05, 2.5, 2.82, 0.02);
    for (const s of [-0.4, 0.4]) cyl(roof, M.metal, x + s, y + 0.025, 2.8, H, 0.008, 0.008, 6);
    sign(roof, 0.94, 0.28, x, 2.66, y - 0.004, 0, panel(label));
    const b = sign(roof, 0.94, 0.28, x, 2.66, y + 0.054, Math.PI, panel(label)); b.rotation.y = Math.PI;
  }
  const exitSign = sign(roof, 1.3, 0.3, 7.3, 2.95, 0.1, Math.PI, (c, w, h) => { c.fillStyle = "#1f7a45"; c.beginPath(); c.roundRect(0, 0, w, h, 10); c.fill(); text(c, "SORTIE · EXIT", w / 2, h * 0.53, h * 0.5); });
  exitSign.rotation.y = Math.PI;

  // --- Concourse (generic, no real airport or station is represented) ---------
  flat(terminal, M.concourse, W / 2, -7, 0, 64, 42);
  box(terminal, M.white, -26, -0.3, D + 0.12, D + 0.3, 0, 8.6); box(terminal, M.white, W + 0.3, 38, D + 0.12, D + 0.3, 0, 8.6); box(terminal, M.white, -0.3, W + 0.3, D + 0.12, D + 0.3, 3.2, 8.6);
  box(terminal, M.white, -26, 38, -28, D + 0.3, 8.6, 8.7);
  for (const x of [-9, 0 - 3.4, 15.4, 21]) for (const y of [-9.5, -19]) { cyl(terminal, M.white, x, y, 0, 8.6, 0.34, 0.34, 32); cyl(terminal, M.navy, x, y, 0, 0.9, 0.355, 0.355, 32); }
  for (let i = 0; i < 12; i++) box(terminal, M.steel, -24 + i * 5.4, -23.75 + i * 5.4, -27, 7.5, 8, 8.4);
  for (let i = 0; i < 9; i++) for (let k = 0; k < 4; k++) box(terminal, M.lamp, -20 + i * 6.5, -18.4 + i * 6.5, -24 + k * 6.5, -23.88 + k * 6.5, 7.92, 7.95);
  const sky = canvasTexture(64, 512, (c) => { const g = c.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, "#6fa9e0"); g.addColorStop(0.62, "#cfe4f5"); g.addColorStop(0.8, "#f3efe4"); g.addColorStop(0.81, "#9aa6ad"); g.addColorStop(1, "#838d92"); c.fillStyle = g; c.fillRect(0, 0, 64, 512); });
  const skyMat = new THREE.MeshBasicMaterial({ map: sky, toneMapped: false });
  const skyM = add(terminal, new THREE.PlaneGeometry(130, 26), skyMat, W / 2, 7.5, -44); skyM.rotation.y = Math.PI; skyM.userData.keep = true;
  for (let i = 0; i <= 16; i++) box(terminal, M.metal, -26 + i * 4 - 0.06, -26 + i * 4 + 0.06, -28.1, -27.9, 0, 8.6);
  for (const h of [0.05, 2.8, 5.6]) box(terminal, M.metal, -26, 38, -28.06, -27.94, h, h + 0.09);
  // aircraft silhouette on the apron
  const jet = new THREE.Group();
  const jm = (geo: THREE.BufferGeometry, mat: Mat, x: number, h: number, z: number, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, h, z); m.rotation.set(0, ry, rz); jet.add(m); return m; };
  jm(new THREE.CapsuleGeometry(1.5, 19, 10, 28), M.white, 0, 3.6, 0, 0, Math.PI / 2);
  const wing = new THREE.Shape(); wing.moveTo(-2, 0); wing.lineTo(2.4, 0); wing.lineTo(-1.6, 9.5); wing.lineTo(-3, 9.5); wing.closePath();
  const wg = new THREE.ExtrudeGeometry(wing, { depth: 0.25, bevelEnabled: false });
  jm(wg, M.white, 0.5, 3, 0).rotation.x = -Math.PI / 2; jm(wg, M.white, 0.5, 3, 0).rotation.x = Math.PI / 2;
  const tail = new THREE.Shape(); tail.moveTo(-1.6, 0); tail.lineTo(2, 0); tail.lineTo(-0.9, 4.2); tail.lineTo(-2.5, 4.2); tail.closePath();
  jm(new THREE.ExtrudeGeometry(tail, { depth: 0.22, bevelEnabled: false }), M.navy, -9.3, 4.6, -0.1);
  for (let i = 0; i < 22; i++) jm(new THREE.BoxGeometry(0.28, 0.38, 0.06), M.dark, -7 + i * 0.68, 4, -1.45);
  jet.position.set(14, 0, 37); terminal.add(jet);
  for (const x of [-5.5, 16.5]) { // waiting seats
    box(terminal, M.metal, x - 1.6, x + 1.6, -8.05, -7.95, 0.3, 0.36); for (const s of [-1.4, 1.4]) box(terminal, M.metal, x + s - 0.03, x + s + 0.03, -8.25, -7.75, 0, 0.36);
    for (let i = 0; i < 5; i++) { const sx = x - 1.3 + i * 0.65; box(terminal, M.navySoft, sx - 0.28, sx + 0.28, -8.25, -7.75, 0.36, 0.44, 0.03); box(terminal, M.navySoft, sx - 0.28, sx + 0.28, -8.3, -8.22, 0.44, 0.9, 0.03); }
  }
  for (const [x, y, bag, m] of [[-2.2, -4, true, 0], [13.6, -3.1, true, 1], [15, -5.5, false, 0], [-5, -11, true, 1], [9.5, -12.5, true, 0], [2, -14, false, 1], [18, -13, true, 0]] as const) person(terminal, x, y, m ? M.figure : M.fabric, { bag, h: 1.62 + ((x * 7) % 3) * 0.05 });
  const way = (c: CanvasRenderingContext2D, w: number, h: number) => { c.fillStyle = "#17233b"; c.fillRect(0, 0, w, h); text(c, "Portes · Gates", w * 0.05, h * 0.32, h * 0.26, { align: "left", color: "#ffd34d" }); text(c, "Gare · Trains", w * 0.05, h * 0.72, h * 0.26, { align: "left" }); text(c, "→", w * 0.9, h * 0.5, h * 0.6, { color: "#ffd34d" }); };
  box(terminal, M.dark, 13.2, 16.8, -2.6, -2.5, 4.1, 5.1);
  sign(terminal, 3.6, 1, 15, 4.6, -2.61, 0, way);
  for (const x of [13.6, 16.4]) box(terminal, M.metal, x - 0.02, x + 0.02, -2.57, -2.53, 5.1, 8.6);

  // --- Merge static geometry by material: hundreds of parts become a few draw calls ----------
  const disposables: { dispose(): void }[] = [];
  const planar = new Set<Mat>([M.shadow, M.halo]);
  const merge = (g: THREE.Group, castShadow: boolean) => {
    g.updateMatrixWorld(true);
    const by = new Map<Mat, THREE.BufferGeometry[]>();
    const gone: THREE.Mesh[] = [];
    g.traverse((o) => {
      if (!(o instanceof THREE.Mesh) || o.userData.keep) return;
      const src = o.geometry as THREE.BufferGeometry, mat = o.material as Mat;
      const geo = src.index ? src.toNonIndexed() : src.clone();
      for (const n of Object.keys(geo.attributes)) if (!["position", "normal", "uv"].includes(n)) geo.deleteAttribute(n);
      // Wood grain follows the longest side: remember the local size before placing the part.
      src.computeBoundingBox();
      const size = src.boundingBox!.getSize(new THREE.Vector3());
      const vertical = size.y >= Math.max(size.x, size.z) * 0.25;
      geo.applyMatrix4(o.matrixWorld);
      if (!planar.has(mat)) { // UVs in metres so textures keep a real-world scale
        const p = geo.attributes.position!, n = geo.attributes.normal!, uv = geo.attributes.uv!;
        for (let i = 0; i < p.count; i++) {
          const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
          let u: number, v: number;
          if (ay > ax && ay > az) { u = p.getZ(i); v = p.getX(i); if (size.z > size.x && mat === M.wood) { u = p.getX(i); v = p.getZ(i); } }
          else { const along = ax > az ? p.getZ(i) : p.getX(i); u = along; v = p.getY(i); if (!vertical && mat === M.wood) { u = p.getY(i); v = along; } }
          const k = mat === M.concourse ? 0.42 : mat === M.floor ? 0.5 : 0.8;
          uv.setXY(i, u * k, v * k);
        }
      }
      by.set(mat, [...(by.get(mat) ?? []), geo]);
      gone.push(o);
    });
    for (const o of gone) { o.removeFromParent(); (o.geometry as THREE.BufferGeometry).dispose(); }
    for (const [mat, geos] of by) {
      const geo = mergeGeometries(geos);
      geos.forEach((x) => x.dispose());
      const mesh = new THREE.Mesh(geo, mat);
      const lit = mat instanceof THREE.MeshStandardMaterial && !mat.transparent;
      mesh.castShadow = castShadow && lit;
      mesh.receiveShadow = lit;
      if (mat === M.shadow) mesh.renderOrder = 1;
      g.add(mesh);
    }
  };
  merge(store, true); merge(roof, false); merge(terminal, false);

  root.traverse((o) => { if (o instanceof THREE.Mesh) { disposables.push(o.geometry as THREE.BufferGeometry); const m = o.material as THREE.MeshBasicMaterial; disposables.push(m); if (m.map) disposables.push(m.map); } });

  return {
    root, roof, terminal, breathing,
    setEvening(evening) {
      skyMat.color.set(evening ? "#1b2a4d" : "#ffffff");
      M.warm.color.set("#ffd9a0").multiplyScalar(evening ? 2.1 : 1.5);
    },
    dispose() { for (const d of disposables) d.dispose(); },
  };
}
