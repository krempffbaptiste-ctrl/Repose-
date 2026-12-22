/* Modèle 3D paramétrique RIPOSE. Unités : mètres. y vers le haut, z vers l'avant.
   Une seule source pour les vues, la gamme et le configurateur. */
window.RB = (() => {
  const T = window.THREE;
  const PLAT = {
    P1: { bw: .54, bd: .62, bh: .24, aw: .46, top: 1.38, az: -.04, hs: 1 },
    P2: { bw: .42, bd: .46, bh: .19, aw: .38, top: .98, az: -.02, hs: .84 },
    P3: { bw: .72, bd: 1.02, bh: .30, aw: .52, top: 1.38, az: -.38, hs: .9 }
  };
  let R, scene, cam, env, root, parts = {}, host = null, ro, raf = 0, dirty = true;
  let cur = null, mode = 'ext', ex = 0, exTo = 0, hi = null, auto = false, faceName = 'calme', faceTex;
  let yaw = .6, pitch = .12, zoom = 1, yawTo = .6, pitchTo = .12, zoomTo = 1, box = null, pick = null, tag = null;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const col = h => new T.Color(h).convertSRGBToLinear();
  let M = {};

  function mats() {
    const s = (c, r, m, o) => new T.MeshStandardMaterial(Object.assign({ color: col(c), roughness: r, metalness: m, envMapIntensity: 1 }, o));
    const glow = c => new T.MeshBasicMaterial({ color: col(c), toneMapped: false });
    M = { shell: s('#f3f6f9', .34, .02), deep: s('#0b2a63', .38, .1), sky: s('#8cc4ee', .45, .02), ti: s('#a3adb8', .32, .85), dark: s('#141a24', .5, .1),
      glass: s('#05080f', .08, .3), rub: s('#20262f', .85, 0), red: s('#d5232b', .4, 0), led: glow('#7cc8ff'), cu: s('#c98a4b', .35, .8), pcb: s('#1d5a8f', .6, .1),
      soft: s('#c9dfee', .95, 0), ghost: new T.MeshStandardMaterial({ color: col('#9cc6e6'), transparent: true, opacity: .16, roughness: .3, depthWrite: false }) };
  }
  // Normales lissées sous un angle de pli : ExtrudeGeometry livre des facettes.
  function smooth(g, ang = .7) {
    g = g.index ? g.toNonIndexed() : g; g.computeVertexNormals();
    const p = g.attributes.position, n = g.attributes.normal, map = new Map(), k = i => `${Math.round(p.getX(i) * 2e4)},${Math.round(p.getY(i) * 2e4)},${Math.round(p.getZ(i) * 2e4)}`;
    const src = n.array.slice(), c = Math.cos(ang);
    for (let i = 0; i < p.count; i++) { const q = k(i); (map.get(q) || map.set(q, []).get(q)).push(i); }
    for (const l of map.values()) for (const i of l) {
      let x = 0, y = 0, z = 0; const a = src[i * 3], b = src[i * 3 + 1], d = src[i * 3 + 2];
      for (const j of l) { const e = src[j * 3], f = src[j * 3 + 1], h = src[j * 3 + 2]; if (a * e + b * f + d * h > c) { x += e; y += f; z += h; } }
      const m = Math.hypot(x, y, z) || 1; n.setXYZ(i, x / m, y / m, z / m);
    }
    return g;
  }
  function rr(w, h, r) {
    const s = new T.Shape(), x = w / 2, y = h / 2; r = Math.min(r, x - 1e-4, y - 1e-4);
    s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false);
    s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2, false);
    s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false);
    s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false); return s;
  }
  // Points doublés aux raccords d'arcs : ils casseraient le chanfrein.
  const clean = (s, seg) => { const p = s.extractPoints(seg).shape, o = p.filter((a, i) => a.distanceTo(p[(i + 1) % p.length]) > 1e-5); return new T.Shape(o); };
  const ext = (s, d, b, seg = 14) => (s = clean(s, seg)) && smooth(new T.ExtrudeGeometry(s, { depth: Math.max(d - 2 * b, 1e-4), bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: b > .008 ? 6 : 2, curveSegments: seg }));
  const mesh = (g, m) => { const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };
  // dalle : plan arrondi (w × d) monté de y=0 à y=h
  function slab(w, d, h, r, m, b = .012) { const g = ext(rr(w - 2 * b, d - 2 * b, r - b), h, b, 20); g.rotateX(-Math.PI / 2); g.translate(0, b, 0); return mesh(g, m); }
  // plaque : face avant (w × h), épaisseur d centrée
  function plate(w, h, d, r, m, b = .006) { const g = ext(rr(w - 2 * b, h - 2 * b, Math.max(r - b, .002)), d, b); g.translate(0, 0, -d / 2 + b); return mesh(g, m); }
  const cyl = (r, h, m, ax, r2) => { const g = new T.CylinderGeometry(r2 ?? r, r, h, 40); if (ax === 'x') g.rotateZ(Math.PI / 2); if (ax === 'z') g.rotateX(Math.PI / 2); return mesh(g, m); };
  const ball = (r, m) => mesh(new T.SphereGeometry(r, 32, 24), m);
  const at = (o, x, y, z) => (o.position.set(x, y, z), o);
  function arc(w, t, y0, top, d, m, b) {
    const s = new T.Shape(), x = w / 2 - b, tt = t - 2 * b, yt = top - b - x;
    s.moveTo(-x, y0); s.lineTo(-x, yt); s.absarc(0, yt, x, Math.PI, 0, true); s.lineTo(x, y0); s.lineTo(x - tt, y0); s.lineTo(x - tt, yt);
    s.absarc(0, yt, x - tt, 0, Math.PI, false); s.lineTo(-x + tt, y0); s.closePath();
    const g = ext(s, d, b, 40); g.translate(0, 0, -d / 2 + b); return mesh(g, m);
  }
  function tex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; }
  function drawFace(x, w, h) {
    x.fillStyle = '#05080f'; x.fillRect(0, 0, w, h); x.strokeStyle = x.fillStyle = '#a9dcff'; x.lineCap = 'round'; x.lineWidth = 24;
    const e = [w * .32, w * .68], y = h * .5;
    for (const c of e) { x.beginPath();
      if (faceName === 'repos') { x.arc(c, y - 16, 40, .15 * Math.PI, .85 * Math.PI); x.stroke(); }
      else if (faceName === 'joie') { x.arc(c, y + 26, 40, 1.15 * Math.PI, 1.85 * Math.PI); x.stroke(); }
      else if (faceName === 'ecoute') { x.arc(c, y, 34, 0, 7); x.stroke(); }
      else if (faceName === 'alerte') { x.moveTo(c - 36, y); x.lineTo(c + 36, y); x.stroke(); }
      else { x.moveTo(c, y - 32); x.lineTo(c, y + 32); x.stroke(); } }
  }
  function drawUI(x, w, h) {
    x.fillStyle = '#f7fafc'; x.fillRect(0, 0, w, h); x.fillStyle = '#0a1f44'; x.font = '600 58px Archivo,Arial'; x.fillText('Bonjour', 44, 96);
    x.fillStyle = '#4a5b74'; x.font = '30px Archivo,Arial'; x.fillText('Que souhaitez-vous faire ?', 44, 146);
    ['Respirer', 'Bouger', 'Appeler', 'Me guider'].forEach((s, i) => { const a = 44 + (i % 2) * 292, b = 186 + (i >> 1) * 118; x.fillStyle = i === 0 ? '#0b2a63' : '#cfe6f8'; x.fillRect(a, b, 272, 98); x.fillStyle = i === 0 ? '#fff' : '#0a1f44'; x.font = '600 34px Archivo,Arial'; x.fillText(s, a + 24, b + 62); });
  }

  function build(cfg) {
    const P = PLAT[cfg.plat], g = new T.Group(), H = {}, mods = new Set(cfg.mods || []);
    const part = (id, skin, off, ...o) => { const q = new T.Group(); o.forEach(m => q.add(m)); q.userData = { id, off, skin }; q.traverse(m => { m.userData.pid = id; m.userData.skin = skin; m.userData.mat = m.material; }); g.add(q); H[id] = q; return q; };
    const shell = M.shell.clone(); shell.color = col(cfg.shell || '#f3f6f9'); if (cfg.shell === '#a3adb8') { shell.metalness = .6; }
    const { bw, bd, bh, aw, top, az, hs } = P, r = Math.min(bw, bd) * .42, t = .052, inW = aw - 2 * t, gy = .035;
    // ----- base roulante
    part('skirt', true, [0, 0, 0], at(slab(bw - .03, bd - .03, .05, r - .015, M.rub, .008), 0, gy, 0));
    part('base', true, [0, .16, 0], at(slab(bw, bd, bh - .095, r, shell, .03), 0, gy + .062, 0));
    part('halo', true, [0, .08, 0], at(slab(bw + .001, bd + .001, .009, r, M.led, .002), 0, gy + .051, 0));
    const wh = [], wr = cfg.plat === 'P2' ? .075 : .1;
    for (const s of [-1, 1]) wh.push(at(cyl(wr, .042, M.rub, 'x'), s * (bw / 2 - .05), wr, 0), at(cyl(wr * .62, .046, M.ti, 'x'), s * (bw / 2 - .05), wr, 0), at(cyl(.042, .1, M.cu, 'x'), s * (bw / 2 - .125), wr, 0));
    part('drive', false, [0, -.02, 0], ...wh);
    const ca = []; for (const s of [-1, 1]) for (const z of [-1, 1]) ca.push(at(cyl(.035, .026, M.rub, 'x'), s * bw * .27, .035, z * bd * .35));
    part('caster', false, [0, -.02, 0], ...ca);
    part('battery', false, [0, .02, .62], at(slab(bw * .46, bd * .42, .085, .02, M.deep), 0, .06, .02), at(slab(bw * .3, .03, .03, .008, M.cu, .003), 0, .145, .02));
    part('compute', false, [.62, .1, 0], at(slab(.13, .11, .045, .01, M.ti, .004), bw * .16, .152, -bd * .27), at(slab(.12, .1, .006, .008, M.pcb, .001), bw * .16, .2, -bd * .27));
    part('safety', false, [-.62, .1, 0], at(slab(.11, .11, .05, .01, M.red, .004), -bw * .16, .152, -bd * .27));
    const sl = []; for (const z of [-1, 1]) sl.push(at(cyl(.042, .034, M.glass), 0, gy + bh - .108, z * (bd / 2 - .016)), at(cyl(.044, .008, M.ti), 0, gy + bh - .088, z * (bd / 2 - .016)));
    part('scan', true, [0, .1, .2], ...sl);
    // ----- arche
    const y0 = bh - .02;
    part('arche', true, [0, .34, 0], at(arc(aw, t, y0, top, .125, shell, .018), 0, 0, az));
    part('rails', false, [0, .34, 0], at(arc(aw - 2 * t + .016, .012, y0, top - t + .008, .085, M.deep, .002), 0, 0, az),
      ...[-1, 1].map(s => at(mesh(new T.BoxGeometry(.007, top * .5, .026), M.ti), s * (inW / 2 - .006), y0 + top * .27, az)));
    // ----- tête sur tourillons
    const hy = top - t - .155 * hs, hw = inW - .05;
    faceTex = tex(512, 340, drawFace); const fm = new T.MeshBasicMaterial({ map: faceTex, toneMapped: false });
    const vis = plate(hw - .035, .185 * hs - .035, .012, .07 * hs, M.glass, .004), eyes = new T.Mesh(new T.PlaneGeometry(hw - .09, .185 * hs - .08), fm);
    const head = part('head', true, [0, .52, .1], plate(hw, .185 * hs, .135, .088 * hs, shell, .034), at(vis, 0, 0, .064), at(eyes, 0, 0, .0715), at(cyl(.022, inW - .004, M.ti, 'x'), 0, 0, 0));
    head.position.set(0, hy, az + .025); head.userData.home = head.position.clone(); head.rotation.x = -.06;
    part('vision', true, [0, .42, .34], at(cyl(.011, .012, M.glass, 'z'), 0, top - t / 2, az + .062), at(cyl(.007, .012, M.glass, 'z'), .032, top - t / 2 - .004, az + .06), at(cyl(.007, .012, M.glass, 'z'), -.032, top - t / 2 - .004, az + .06));
    part('estop', true, [.2, .2, .1], ...[[1, 1], [-1, -1]].flatMap(([s, z]) => [at(cyl(.021, .008, M.ti, 'z'), s * (aw / 2 - t / 2), top * .56, az + z * .066), at(cyl(.016, .022, M.red, 'z'), s * (aw / 2 - t / 2), top * .56, az + z * .078)]));
    part('spine', true, [0, .1, -.42], at(plate(inW - .012, top * .3, .03, .03, M.deep), 0, y0 + top * .17, az - .042), ...[0, 1, 2, 3, 4].map(i => at(mesh(new T.BoxGeometry(inW * .5, .005, .004), M.ti), 0, y0 + top * .11 + i * .02, az - .059)));
    // ----- modules
    const bayB = y0 + .035, bayT = top * .555, bh2 = bayT - bayB, bm = (bayB + bayT) / 2, bz = az + .06, cy = top * .655;
    const add = (id, off, ...o) => part(id, false, off, ...o);
    const hasEdu = mods.has('m9');
    if (mods.has('m1') || hasEdu) {
      const w = inW - .012, h = Math.min(w * .66, .2), ui = tex(640, 422, drawUI), s = new T.Mesh(new T.PlaneGeometry(w - .026, h - .026), new T.MeshBasicMaterial({ map: ui, color: 0xdddddd }));
      const q = add('m1', [0, .3, .46], plate(w, h, .022, .02, M.dark), at(s, 0, 0, .0118), at(plate(w * .6, .05, .05, .01, M.ti), 0, 0, -.034));
      q.position.set(0, cy, az + .085); q.userData.home = q.position.clone(); q.rotation.x = -.2;
    }
    if (hasEdu) add('m9', [0, .04, .5], at(slab(inW + .06, .2, .022, .05, M.sky, .006), 0, bm + .06, bz + .09), ...[[-.09, 0], [0, .04], [.09, -.01]].map(([x, z], i) => at(i === 1 ? ball(.028, M.deep) : slab(.05, .05, .05, .012, i ? M.shell : M.deep, .004), x, bm + (i === 1 ? .11 : .083), bz + .09 + z)), at(plate(inW - .02, bh2 * .55, .06, .03, M.sky), 0, bayB + bh2 * .3, bz - .03));
    if (mods.has('m4') && cfg.plat !== 'P3') { const n = 3, h = bh2 / n; add('m4', [0, 0, .55], ...[0, 1, 2].flatMap(i => [at(plate(inW - .016, h - .012, .2, .018, i === 2 ? M.sky : M.shell, .008), 0, bayB + h * (i + .5), bz + .02), at(plate(inW * .42, .016, .012, .006, M.deep, .002), 0, bayB + h * (i + .78), bz + .124)])); }
    if (mods.has('m8')) add('m8', [0, 0, .55], at(plate(inW - .016, bh2 * .5, .2, .02, M.shell, .008), 0, bayB + bh2 * .26, bz + .02), at(plate(inW - .016, bh2 * .27, .2, .02, M.shell, .008), 0, bayB + bh2 * .67, bz + .02), at(plate(.05, .05, .008, .01, M.glass, .002), .09, bayB + bh2 * .67, bz + .122), at(plate(inW * .42, .016, .012, .006, M.deep, .002), 0, bayB + bh2 * .4, bz + .124), at(slab(inW + .04, .28, .014, .04, M.ti, .004), 0, bayT - .02, bz + .09), at(slab(inW, .24, .004, .03, M.sky, .001), 0, bayT - .005, bz + .09));
    if (mods.has('m7')) add('m7', [0, 0, .55], at(plate(inW - .016, bh2 - .01, .17, .07, M.soft, .03), 0, bm, bz), at(cyl(.085, .012, M.led, 'z'), 0, bm + bh2 * .15, bz + .083), at(cyl(.07, .016, M.soft, 'z'), 0, bm + bh2 * .15, bz + .085), ...[-1, 0, 1].map(s => at(cyl(.012, .01, M.deep, 'z'), s * .05, bm - bh2 * .26, bz + .085)));
    if (!['m4', 'm7', 'm8', 'm9'].some(m => mods.has(m)) && cfg.plat !== 'P3') part('blank', true, [0, 0, .4], at(plate(inW - .016, bh2 - .01, .1, .03, M.deep, .012), 0, bm, bz - .035));
    if (mods.has('m3')) for (const s of cfg.oneArm ? [1] : [-1, 1]) {
      const y = top * .74, x = s * (aw / 2 + .045), seg = (a, b, rad, m) => { const v = new T.Vector3().subVectors(b, a), o = cyl(rad, v.length(), m, 0, rad * .86); o.position.copy(a).addScaledVector(v, .5); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize()); return o; };
      const A = new T.Vector3(x, y, az), B = new T.Vector3(x + s * .035, y - .29, az + .03), C = new T.Vector3(x - s * .015, y - .23, az + .29), D = new T.Vector3(x - s * .015, y - .215, az + .37);
      add('m3' + (s > 0 ? 'd' : 'g'), [s * .4, .2, .1], at(cyl(.05, .07, M.deep, 'x'), x - s * .01, y, az), at(ball(.05, shell), A.x + s * .01, A.y, A.z), seg(A, B, .042, shell), at(cyl(.043, .085, M.deep, 'x'), B.x, B.y, B.z), seg(B, C, .036, shell), at(ball(.034, M.ti), C.x, C.y, C.z), seg(C, D, .028, M.dark),
        ...[-1, 1].map(k => at(plate(.014, .024, .085, .006, M.dark, .002), D.x + k * .024, D.y, D.z + .045)));
      g.children[g.children.length - 1].traverse(m => m.userData.pid = 'm3'); H.m3 = H['m3d'];
    }
    if (mods.has('m2')) add('m2', [0, .1, -.5], ...[-1, 1].flatMap(s => [at(cyl(.014, .34, M.ti, 'z'), s * (aw / 2 + .03), top * .665, az - .2), at(cyl(.02, .15, M.rub, 'z'), s * (aw / 2 + .03), top * .665, az - .31), at(plate(.03, .1, .06, .012, M.deep), s * (aw / 2 + .018), top * .665, az), at(mesh(new T.BoxGeometry(.012, .008, .1), M.sky), s * (aw / 2 + .03), top * .665 + .03, az - .31)]));
    if (mods.has('m5')) add('m5', [0, .75, 0], at(cyl(.02, .3, M.ti), 0, top + .13, az), at(cyl(.014, .26, M.ti), 0, top + .38, az), at(cyl(.05, .07, M.shell), 0, top + .53, az), at(cyl(.052, .03, M.glass), 0, top + .53, az), at(cyl(.02, .02, M.glass, 'z'), 0, top + .53, az + .047), at(cyl(.04, .02, M.deep), 0, top + .575, az));
    if (mods.has('m6')) { const z = bd / 2 + .13; add('m6', [0, 0, .5], at(slab(bw + .04, .27, .1, .1, M.deep, .02), 0, .05, z), ...[-1, 1].flatMap(s => [at(cyl(.12, .026, M.sky), s * (bw * .26), .022, z), at(cyl(.045, .02, M.ti), s * (bw * .26), .155, z)]), at(slab(bw - .08, .07, .05, .03, M.rub), 0, .01, -bd / 2 - .03)); }
    if (cfg.plat === 'P3') { const y = gy + bh - .035; add('deck', [0, .35, .2], at(slab(bw - .08, bd * .68, .018, .05, M.ti, .004), 0, y, .13));
      if (mods.has('m4')) add('m4', [0, .55, .2], ...[[-1, 0, 0], [1, 0, 0], [-1, 1, 0], [1, 1, 0], [-1, 0, 1], [1, 0, 1]].map(([s, k, j]) => at(slab(.29, .29, .17, .03, k ? M.sky : M.deep, .008), s * .155, y + .02 + k * .18, -.05 + j * .31))); }
    if (mods.has('m10')) add('m10', [0, 0, -.5], at(plate(bw + .06, .5, .09, .05, shell, .02), 0, .25, -bd / 2 - .19), at(plate(bw * .5, .05, .03, .012, M.cu, .004), 0, .12, -bd / 2 - .14), at(plate(.2, .008, .004, .003, M.led, .001), 0, .4, -bd / 2 - .143), at(slab(bw + .1, .26, .012, .03, M.ti, .003), 0, 0, -bd / 2 - .1));
    // ombre au sol
    const sh = new T.Mesh(new T.PlaneGeometry(bw * 2.3, bd * 2.1), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: tex(256, 256, (x, w) => { const q = x.createRadialGradient(w / 2, w / 2, 12, w / 2, w / 2, w / 2); q.addColorStop(0, 'rgba(4,16,44,.62)'); q.addColorStop(.42, 'rgba(4,16,44,.34)'); q.addColorStop(1, 'rgba(4,16,44,0)'); x.fillStyle = q; x.fillRect(0, 0, w, w); }) }));
    sh.rotation.x = -Math.PI / 2; sh.position.y = .001; sh.userData.floor = 1; g.add(sh);
    g.userData.H = H; return g;
  }
  const free = g => g && g.traverse(o => { o.geometry && o.geometry.dispose(); if (o.material && o.material.map) { o.material.map.dispose(); o.material.dispose(); } });
  const bounds = g => { const b = new T.Box3(); g.children.forEach(c => c.userData.floor || b.expandByObject(c)); return b; };
  function aim(b, y, p, z, asp) {
    const c = b.getCenter(new T.Vector3()), s = b.getSize(new T.Vector3()), f = Math.tan(cam.fov * Math.PI / 360);
    const w = Math.abs(s.x * Math.cos(y)) + Math.abs(s.z * Math.sin(y)), h = s.y * Math.cos(p) + Math.hypot(s.x, s.z) * Math.abs(Math.sin(p)) * .8;
    const d = Math.max(h / 2 * 1.1 / f, w / 2 * 1.14 / (f * asp)) / z + Math.hypot(s.x, s.z) / 3;
    cam.position.set(c.x + Math.sin(y) * Math.cos(p) * d, c.y + Math.sin(p) * d, c.z + Math.cos(y) * Math.cos(p) * d); cam.lookAt(c); cam.aspect = asp; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  }
  function apply() { if (!root) return;
    for (const q of Object.values(root.userData.H)) { const h = q.userData.home || new T.Vector3(), o = q.userData.off; q.position.set(h.x + o[0] * ex, h.y + o[1] * ex, h.z + o[2] * ex); }
    root.traverse(m => { if (!m.isMesh || m.userData.floor) return; const on = hi && m.userData.pid === hi, base = m.userData.mat;
      if (on && base.emissive) { if (!m.userData.hot) { m.userData.hot = base.clone(); m.userData.hot.emissive = col('#1d7fe0'); m.userData.hot.emissiveIntensity = .75; } m.material = m.userData.hot; }
      else m.material = mode === 'xray' && m.userData.skin ? M.ghost : base; });
  }
  function frame() {
    raf = requestAnimationFrame(frame); if (!host || !root || document.hidden) return;
    const k = still ? 1 : .14; if (auto && !still) { yawTo += .0022; dirty = true; }
    for (const [a, b] of [[yawTo - yaw, 'y'], [pitchTo - pitch, 'p'], [zoomTo - zoom, 'z'], [exTo - ex, 'e']]) if (Math.abs(a) > 1e-4) { dirty = true; if (b === 'y') yaw += a * k; if (b === 'p') pitch += a * k; if (b === 'z') zoom += a * k; if (b === 'e') { ex += a * k; apply(); box = bounds(root); } }
    if (!dirty) return; dirty = false; const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
    aim(box, yaw, pitch, zoom, w / h); R.render(scene, cam);
    if (tag) { const q = hi && root.userData.H[hi]; if (q) { const v = new T.Box3().expandByObject(q).getCenter(new T.Vector3()).project(cam); tag.hidden = false; tag.style.left = Math.min(w - 90, Math.max(90, (v.x + 1) / 2 * w)) + 'px'; tag.style.top = Math.max(40, (1 - v.y) / 2 * h) + 'px'; } else tag.hidden = true; }
  }
  function size() { if (!host) return; R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.setSize(host.clientWidth, host.clientHeight, false); dirty = true; }

  return {
    ok: false,
    init() {
      if (!T) return false;
      try { R = new T.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { return false; }
      R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.02; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
      scene = new T.Scene(); cam = new T.PerspectiveCamera(24, 1, .1, 40); mats();
      const room = new T.Scene(), bx = (c, x, y, z, w, h, d) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(c, c, c * 1.04), side: T.DoubleSide })); o.position.set(x, y, z); room.add(o); };
      bx(.42, 0, 0, 0, 12, 12, 12); bx(5, 0, 5.8, 1, 6, .1, 5); bx(3, -5.8, 1.5, 2, .1, 6, 3); bx(1.6, 5.8, 1, 0, .1, 6, 2); bx(1.4, 0, 1.5, 5.8, 3, 6, .1); bx(.16, 0, -5.8, 0, 12, .1, 12);
      const pm = new T.PMREMGenerator(R); env = pm.fromScene(room, .035).texture; scene.environment = env;
      const L = new T.DirectionalLight(0xffffff, 1.15); L.position.set(-1.6, 3.2, 2.4); L.castShadow = true; L.shadow.mapSize.set(2048, 2048); Object.assign(L.shadow.camera, { left: -1.4, right: 1.4, top: 2, bottom: -1.4, near: .5, far: 9 }); L.shadow.bias = -.0004; L.shadow.normalBias = .012; L.shadow.radius = 5; scene.add(L);
      const c = R.domElement; c.className = 'gl'; c.tabIndex = 0; c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Modèle 3D conceptuel du robot. Flèches pour tourner, plus et moins pour zoomer.');
      const pt = new Map(); let moved = 0, pd = 0;
      c.addEventListener('pointerdown', e => { pt.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; try { c.setPointerCapture(e.pointerId); } catch (_) {} auto = false; });
      c.addEventListener('pointermove', e => { const a = pt.get(e.pointerId); if (!a) return; const dx = e.clientX - a[0], dy = e.clientY - a[1]; moved += Math.abs(dx) + Math.abs(dy); pt.set(e.pointerId, [e.clientX, e.clientY]);
        if (pt.size === 1) { yawTo -= dx * .009; pitchTo = Math.max(-.12, Math.min(1.2, pitchTo + dy * .006)); } else { const [p, q] = [...pt.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (pd) RB.zoom(d / pd); pd = d; } });
      const up = e => { if (e.type === 'pointerup' && pt.size === 1 && moved < 6 && pick) { const b = c.getBoundingClientRect(), rc = new T.Raycaster(); rc.setFromCamera({ x: (e.clientX - b.left) / b.width * 2 - 1, y: 1 - (e.clientY - b.top) / b.height * 2 }, cam); const h = rc.intersectObjects(root.children, true).find(i => i.object.userData.pid && !(mode === 'xray' && i.object.userData.skin)); pick(h ? h.object.userData.pid : null); } pt.delete(e.pointerId); pd = 0; };
      c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
      c.addEventListener('wheel', e => { if (!e.ctrlKey && document.activeElement !== c) return; e.preventDefault(); RB.zoom(Math.exp(-e.deltaY * .0015)); }, { passive: false });
      c.addEventListener('keydown', e => { const k = { ArrowLeft: () => yawTo -= .25, ArrowRight: () => yawTo += .25, ArrowUp: () => pitchTo = Math.min(1.2, pitchTo + .12), ArrowDown: () => pitchTo = Math.max(-.12, pitchTo - .12), '+': () => RB.zoom(1.2), '=': () => RB.zoom(1.2), '-': () => RB.zoom(1 / 1.2) }[e.key]; if (k) { e.preventDefault(); auto = false; k(); } });
      ro = new ResizeObserver(size); this.ok = true; frame(); return true;
    },
    // Déplace l'unique canvas WebGL vers la zone de la page visible.
    host(el, o = {}) { if (!this.ok) return; ro.disconnect(); host = el; pick = o.pick || null; tag = o.tag || null; auto = !!o.auto; if (!el) return; el.prepend(R.domElement); ro.observe(el); size(); },
    show(cfg) { if (!this.ok) return; const o = root; root = build(cfg); cur = cfg; if (o) { scene.remove(o); free(o); } scene.add(root); if (hi && !root.userData.H[hi]) hi = null; const e = ex; ex = 0; apply(); ex = e; apply(); box = bounds(root); dirty = true; },
    view(n) { const v = { trois: [.62, .12], avant: [0, .04], arriere: [Math.PI, .04], dos: [2.4, .16], gauche: [-Math.PI / 2, .04], droite: [Math.PI / 2, .04], dessus: [.4, 1.1] }[n]; auto = false; const t = Math.PI * 2; yaw = ((yaw % t) + t) % t; let d = v[0] - yaw; d = ((d + Math.PI) % t + t) % t - Math.PI; yawTo = yaw + d; pitchTo = v[1]; if (n !== 'x') zoomTo = 1; },
    zoom(f) { zoomTo = Math.max(.6, Math.min(4, zoomTo * f)); },
    explode(v) { exTo = v; }, mode(m) { mode = m; apply(); dirty = true; },
    hi(id) { hi = id; if (root) { apply(); dirty = true; } },
    has: id => !!(root && root.userData.H[id]),
    face(n) { faceName = n; if (faceTex) { const c = faceTex.image; drawFace(c.getContext('2d'), c.width, c.height); faceTex.needsUpdate = true; dirty = true; } },
    snap(cfg, y, p, w, h) { if (!this.ok) return ''; const keep = faceTex, o = root, fn = faceName; if (o) scene.remove(o); faceName = cfg.face || 'calme'; const g = build(cfg); scene.add(g); R.setPixelRatio(1); R.setSize(w, h, false); aim(bounds(g), y, p, 1, w / h); R.render(scene, cam); const u = R.domElement.toDataURL('image/png'); scene.remove(g); free(g); faceTex = keep; faceName = fn; if (o) scene.add(o); size(); return u; }
  };
})();
