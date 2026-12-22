/* Étude d'humanoïde RIPOSE HUMA. Unités : mètres. y vers le haut, z vers l'avant, x vers la gauche du robot.
   Dessin original : coques tendues sur des sections, chaîne articulée, jambes en cinématique inverse. */
window.HU = (() => {
  const T = window.THREE, PI = Math.PI, H = PI / 2;
  const L1 = .40, L2 = .385, HIP = .87, ANK = .085;
  let R, scene, cam, root, floor, host = null, ro, tag = null, pick = null, M = {}, J = {}, parts = [], box3 = {}, prop, loop = 0, last = 0, slow = 0, qual = 0, prev = 0;
  let mode = 'ext', hi = null, ex = 0, exTo = 0, dirty = true, playing = true, clock = 0, name = 'debout', from = null, cur = null, mix = 1, focus = null;
  let yaw = .55, pitch = .06, zoom = 1, yawTo = .55, pitchTo = .06, zoomTo = 1, look = null, reach = 0;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const col = h => new T.Color(h).convertSRGBToLinear(), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;

  /* ---------- matières ---------- */
  function tex(w, h, draw, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.anisotropy = 8; if (rep) t.wrapS = t.wrapT = T.RepeatWrapping; return t; }
  function mats() {
    const s = (c, r, m, o) => new T.MeshStandardMaterial(Object.assign({ color: col(c), roughness: r, metalness: m }, o));
    const knit = tex(32, 32, (x, w) => { x.fillStyle = '#555'; x.fillRect(0, 0, w, w); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const g = x.createRadialGradient(i * 8 + 4, j * 8 + (i % 2) * 4 + 2, 0, i * 8 + 4, j * 8 + (i % 2) * 4 + 2, 4); g.addColorStop(0, '#fff'); g.addColorStop(1, '#333'); x.fillStyle = g; x.fillRect(i * 8, j * 8 - 4, 8, 12); } }, true);
    M = {
      shell: new T.MeshPhysicalMaterial({ color: col('#f1f4f7'), roughness: .36, metalness: .02, clearcoat: .55, clearcoatRoughness: .22 }),
      deep: new T.MeshPhysicalMaterial({ color: col('#0b2a63'), roughness: .34, metalness: .15, clearcoat: .6, clearcoatRoughness: .2 }),
      suit: s('#1b222d', .82, .05, { bumpMap: knit, bumpScale: .0011 }), dark: s('#12171f', .48, .25), ti: s('#a9b2bc', .3, .88), steel: s('#d5dae0', .2, .95),
      glass: new T.MeshPhysicalMaterial({ color: col('#04070d'), roughness: .06, metalness: .2, clearcoat: 1, clearcoatRoughness: .03 }), rub: s('#1a1f27', .9, 0), pad: s('#56677c', .85, 0),
      sky: s('#8cc4ee', .4, .05), cu: s('#c98a4b', .35, .8), red: s('#d5232b', .4, 0), pcb: s('#1d5a8f', .55, .1), cable: s('#2b3340', .6, .1), linen: s('#e9f1f7', .95, 0),
      led: new T.MeshBasicMaterial({ color: col('#86ccff'), toneMapped: false }),
      ghost: new T.MeshStandardMaterial({ color: col('#9cc6e6'), transparent: true, opacity: .1, roughness: .3, depthWrite: false })
    };
  }

  /* ---------- géométrie ---------- */
  const mk = (g, m) => new T.Mesh(g, m), at = (o, x, y, z) => (o.position.set(x, y, z), o), rot = (o, x, y, z) => (o.rotation.set(x || 0, y || 0, z || 0), o), skin = o => (o.userData.skin = 1, o);
  // Section interpolée : [y, demi-largeur, avant, arrière, cx, cz, exposant]
  function sec(S, y) {
    const up = S[S.length - 1][0] > S[0][0]; let i = 0; while (i < S.length - 2 && (up ? y > S[i + 1][0] : y < S[i + 1][0])) i++;
    const a = S[i], b = S[i + 1], h = b[0] - a[0], t = clamp((y - a[0]) / h, 0, 1), p = S[i - 1] || a, q = S[i + 2] || b, o = [y], t2 = t * t, t3 = t2 * t;
    for (let k = 1; k < 7; k++) { const d = k === 6 ? 2.3 : 0, A = a[k] ?? d, B = b[k] ?? d, ma = ((b[k] ?? d) - (p[k] ?? d)) / (b[0] - p[0]), mb = ((q[k] ?? d) - (a[k] ?? d)) / (q[0] - a[0]);
      o[k] = (2 * t3 - 3 * t2 + 1) * A + (t3 - 2 * t2 + t) * h * ma + (3 * t2 - 2 * t3) * B + (t3 - t2) * h * mb; }
    return o;
  }
  const sp = (v, p) => Math.sign(v) * Math.pow(Math.abs(v), p);
  function on(s, th, off) { // point et normale (dans le plan) sur une section
    const c = Math.cos(th), n = Math.sin(th), rz = n > 0 ? s[2] : s[3], e = s[6]; let nx = sp(c, 2 - 2 / e) / s[1], nz = sp(n, 2 - 2 / e) / rz; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
    return [s[4] + s[1] * sp(c, 2 / e) + nx * off, s[0], s[5] + rz * sp(n, 2 / e) + nz * off, nx, nz];
  }
  function grid(pts, nu, nv, flip, wrap) {
    const g = new T.BufferGeometry(), p = [], uv = [], ix = []; for (const q of pts) { p.push(q[0], q[1], q[2]); uv.push(q[3], q[4]); }
    for (let j = 0; j < nv - 1; j++) for (let i = 0; i < nu - 1; i++) { const a = j * nu + i, b = a + 1, c = a + nu, d = c + 1; flip ? ix.push(a, b, c, b, d, c) : ix.push(a, c, b, b, c, d); }
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
    if (wrap) { const n = g.attributes.normal; for (let j = 0; j < nv; j++) { const a = j * nu, b = a + nu - 1, v = new T.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); } }
    return g;
  }
  // Volume fermé, extrémités arrondies de rayon r
  function body(S, m, r = .01, off = 0, nu = 37) {
    const y0 = S[0][0], y1 = S[S.length - 1][0], d = Math.sign(y1 - y0), rows = [], N = Math.max(10, Math.round(Math.abs(y1 - y0) / .017)), pts = [];
    const cap = (y, s, list) => list.map(a => { const q = sec(S, y), i = r * (1 - Math.cos(a)); q[1] = Math.max(q[1] - i, 1e-4); q[2] = Math.max(q[2] - i, 1e-4); q[3] = Math.max(q[3] - i, 1e-4); q[0] = y + s * r * Math.sin(a); return q; });
    const end = (y, s) => { const q = cap(y, s, [H])[0]; q[1] = q[2] = q[3] = 1e-4; return q; };
    rows.push(end(y0, -d), ...cap(y0, -d, [H, 1.2, .8, .4])); for (let i = 0; i <= N; i++) rows.push(sec(S, lerp(y0, y1, i / N))); rows.push(...cap(y1, d, [.4, .8, 1.2, H]), end(y1, d));
    rows.forEach(s => { for (let i = 0; i < nu; i++) { const q = on(s, i / (nu - 1) * 2 * PI, s[1] < .001 ? 0 : off); pts.push([q[0], q[1], q[2], i / (nu - 1) * 60, s[0] * 160]); } });
    return mk(grid(pts, nu, rows.length, d < 0, true), m);
  }
  const f = v => typeof v === 'function' ? v : () => v;
  // Panneau de coque : bords rabattus, d'où de vrais joints entre pièces
  function panel(S, a0, a1, y0, y1, t, m, o = {}) {
    const w = o.w || .007, A0 = f(a0), A1 = f(a1), Y0 = f(y0), Y1 = f(y1), nu = Math.max(6, Math.round((o.nu || 26) * .62)), nv = Math.max(4, Math.round((o.nv || 24) * .55)), pts = [], s0 = sec(S, (Y0(.5) + Y1(.5)) / 2), rad = (s0[1] + (s0[2] + s0[3]) / 2) / 2;
    const ax = (n, len) => { const e = Math.min(w / len, .3), l = [0, e * .08, e * .3, e * .62, e]; for (let i = 1; i < n; i++) l.push(lerp(e, 1 - e, i / n)); return [...l, 1 - e, 1 - e * .62, 1 - e * .3, 1 - e * .08, 1]; };
    const U = ax(nu, Math.abs(A1(.5) - A0(.5)) * rad), V = ax(nv, Math.abs(Y1(.5) - Y0(.5))), prof = (x, len) => { const d = clamp(Math.min(x, 1 - x) * len / w, 0, 1); return Math.sqrt(1 - (1 - d) * (1 - d)); };
    for (const v of V) for (const u of U) { const th = lerp(A0(v), A1(v), u), y = lerp(Y0(u), Y1(u), v), p = Math.min(prof(u, Math.abs(A1(v) - A0(v)) * rad), prof(v, Math.abs(Y1(u) - Y0(u)))), q = on(sec(S, y), th, (o.base ?? -.002) + t * p); pts.push([q[0], q[1], q[2], u, v]); }
    const k = mk(grid(pts, U.length, V.length, (Y1(.5) < Y0(.5)) !== (A1(.5) < A0(.5))), m); return o.in ? k : skin(k);
  }
  const lathe = (P, m, ax, n = 32) => { const g = new T.LatheGeometry(P.map(p => new T.Vector2(p[0], p[1])), n); if (ax === 'x') g.rotateZ(-H); if (ax === 'z') g.rotateX(H); return mk(g, m); };
  const cyl = (r, h, m, ax, n = 28) => { const c = Math.min(r, h) * .14; return lathe([[1e-5, -h / 2], [r - c, -h / 2], [r - c, -h / 2], [r, -h / 2 + c], [r, -h / 2 + c], [r, h / 2 - c], [r, h / 2 - c], [r - c, h / 2], [r - c, h / 2], [1e-5, h / 2]], m, ax, n); };
  const tor = (r, t, m, ax, n = 48) => { const g = new T.TorusGeometry(r, t, 7, Math.round(n * .75)); if (ax === 'x') g.rotateY(H); if (ax === 'y') g.rotateX(H); return mk(g, m); };
  const ball = (r, m) => mk(new T.SphereGeometry(r, 20, 14), m);
  function rbox(w, h, d, r, m) { const s = new T.Shape(), x = w / 2 - r, y = h / 2 - r; r = Math.min(r, d / 2 - 1e-4); s.moveTo(-x, -y); s.lineTo(x, -y); s.lineTo(x, y); s.lineTo(-x, y); s.closePath(); const c = new T.Shape(); const q = Math.min(r, .8 * Math.min(w, h) / 2);
    const X = w / 2 - r, Y = h / 2 - r; c.moveTo(-X + q, -Y); c.lineTo(X - q, -Y); c.quadraticCurveTo(X, -Y, X, -Y + q); c.lineTo(X, Y - q); c.quadraticCurveTo(X, Y, X - q, Y); c.lineTo(-X + q, Y); c.quadraticCurveTo(-X, Y, -X, Y - q); c.lineTo(-X, -Y + q); c.quadraticCurveTo(-X, -Y, -X + q, -Y);
    const g = new T.ExtrudeGeometry(c, { depth: Math.max(d - 2 * r, 1e-4), bevelSize: r, bevelThickness: r, bevelSegments: 2, curveSegments: 3 }); g.translate(0, 0, -d / 2 + r); return mk(g, m); }
  const tube = (P, r, m, n = 40) => mk(new T.TubeGeometry(new T.CatmullRomCurve3(P.map(p => new T.Vector3(...p))), n, r, 6), m);
  const rod = (a, b, r, m) => { const A = new T.Vector3(...a), B = new T.Vector3(...b), o = cyl(r, A.distanceTo(B), m, 'y', 20); o.position.copy(A).lerp(B, .5); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.sub(A).normalize()); return o; };
  const face = (o, n) => (o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(...n).normalize()), o);
  function screw(p, n, r = .0032) { const g = new T.Group(); const c = new T.CylinderGeometry(r * .82, r, .003, 10), d = new T.CircleGeometry(r * .5, 6); d.rotateX(-H); g.add(mk(c, M.steel), at(mk(d, M.dark), 0, .00156, 0)); g.position.set(...p); return face(g, n); }
  const bolts = (n, r, x, s, ax = 'x', q = .003) => Array.from({ length: n }, (_, i) => { const a = i / n * 2 * PI + .2, c = r * Math.cos(a), d = r * Math.sin(a); return ax === 'x' ? screw([x, c, d], [s, 0, 0], q) : ax === 'z' ? screw([c, d, x], [0, 0, s], q) : screw([c, x, d], [0, s, 0], q); });
  const pinS = (S, th, y, off, r) => { const q = on(sec(S, y), th, off); return skin(screw([q[0], q[1], q[2]], [q[3], 0, q[4]], r)); };
  // Actionneur rotatif : carter à ailettes, couronne, moyeu, visserie
  function act(r, l, ax, c = M.ti) {
    const h = l / 2, P = [[r * .55, -h], [r * .9, -h], [r, -h + r * .1]], F = 5; for (let i = 0; i < F; i++) { const a = -h + l * (.2 + .6 * i / F), b = l * .6 / F; P.push([r, a], [r, a + b * .55], [r * .93, a + b * .6], [r * .93, a + b * .95]); } P.push([r, h - l * .2], [r, h - r * .1], [r * .9, h], [r * .55, h]);
    const g = new T.Group(); g.add(lathe(P.flatMap(p => [p, p]), c, ax, r < .03 ? 20 : 32)); for (const s of [-1, 1]) { const hub = cyl(r * .58, .006, M.dark, ax), cap = cyl(r * .3, .01, M.steel, ax), k = s * (h - .001); for (const o of [hub, cap]) o.position[ax] = k; g.add(hub, cap, ...bolts(8, r * .75, s * (h + .0005), s, ax, r * .06)); } return g;
  }
  // Vérin électrique : corps, tige, chapes
  const ram = (a, b, r) => { const p = a.map((v, i) => lerp(v, b[i], .62)), q = a.map((v, i) => lerp(v, b[i], .1)), g = new T.Group(); g.add(rod(q, p, r, M.ti), rod(a.map((v, i) => lerp(v, b[i], .56)), p.map((v, i) => lerp(v, b[i], .06)), r * 1.12, M.dark), rod(p, b, r * .48, M.steel), at(ball(r * .9, M.dark), ...a), at(ball(r * .85, M.dark), ...b), at(tor(r * .95, r * .22, M.steel, 'x', 20), ...b)); return g; };
  const bellows = (y0, y1, rx, rz, n, m) => { const g = new T.Group(); for (let i = 0; i < n; i++) { const t = tor(1, .5 * (y1 - y0) / n / rx * 1.25, m, 'y', 40); t.scale.set(rx, rx, rz); g.add(at(t, 0, lerp(y0, y1, (i + .5) / n), 0)); } return g; };

  /* ---------- assemblage ---------- */
  function joint(p, id, x, y, z, jo = [0, 0, 0]) { const g = new T.Group(); g.position.set(x, y, z); g.userData = { home: [x, y, z], jo }; p.add(g); J[id] = g; return g; }
  function part(j, pid, off, ...ms) { // fusion par matière pour limiter les appels de rendu
    const src = new T.Group(); src.add(...ms.flat()); src.updateMatrixWorld(true); const by = new Map(), g = new T.Group();
    src.traverse(o => { if (!o.isMesh) return; let s = 0; for (let q = o; q; q = q.parent) if (q.userData.skin) s = 1; const k = o.material.uuid + s; (by.get(k) || by.set(k, { m: o.material, s, l: [] }).get(k)).l.push(o); });
    for (const { m, s, l } of by.values()) { let n = 0; const P = [], N = [], U = [], I = [];
      for (const o of l) { const q = o.geometry; q.applyMatrix4(o.matrixWorld); const a = q.attributes, c = a.position.count; for (let i = 0; i < c * 3; i++) { P.push(a.position.array[i]); N.push(a.normal.array[i]); } for (let i = 0; i < c * 2; i++) U.push(a.uv.array[i]); if (q.index) for (const i of q.index.array) I.push(i + n); else for (let i = 0; i < c; i++) I.push(i + n); n += c; }
      const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); q.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); q.setIndex(I);
      const o = mk(q, m); o.castShadow = o.receiveShadow = true; o.userData = { pid, skin: s, mat: m }; g.add(o); }
    g.userData = { off, pid }; j.add(g); parts.push(g); return g;
  }

  function buildHead(neck) {
    const S = [[-.012, .040, .062, .050, 0, .012, 2.3], [.012, .056, .080, .070, 0, .006, 2.4], [.05, .070, .090, .088, 0, 0, 2.5], [.10, .077, .092, .098, 0, -.004, 2.5], [.145, .076, .086, .097, 0, -.006, 2.4], [.18, .064, .070, .083, 0, -.008, 2.3], [.205, .042, .045, .057, 0, -.01, 2.1], [.216, .02, .02, .028, 0, -.012, 2]];
    const fr = (a, b) => [H - a, H + (b ?? a)], F = 1.02;
    part(neck, 'visor', [0, 0, .11], panel(S, ...fr(F), .052, .148, .0055, M.glass, { w: .006, nu: 40 }),
      ...[-1, 1].map(s => panel(S, H + s * .36 - .05, H + s * .36 + .05, .088, .118, .0016, M.led, { base: .0036, w: .003, nu: 8, nv: 10 })));
    part(neck, 'head', [0, .1, 0],
      skin(body(S.slice(0, 7), M.dark, .004, -.006)), skin(body([[.2015, .049, .052, .064, 0, -.0095, 2.15], [.208, .041, .044, .055, 0, -.0105, 2.1], [.2135, .029, .031, .039, 0, -.0115, 2.05], [.217, .012, .013, .017, 0, -.012, 2]], M.shell, .0015, .003)),
      panel(S, H - 1.16, H + 1.16, .1725, .1985, .0055, M.shell, { nu: 40 }), // front
      panel(S, H + 1.2, H + 2 * PI - 1.2, .118, .1985, .0055, M.shell, { nu: 48 }), // calotte
      panel(S, H + 1.2, H + 2 * PI - 1.2, .03, .1135, .0055, M.deep, { nu: 48 }),
      panel(S, H - 1.16, H + 1.16, -.006, .0475, .0055, M.shell, { nu: 40 }), // mâchoire
      ...[-1, 1].flatMap(s => [skin(at(cyl(.027, .012, M.shell, 'x', 44), s * .079, .098, -.006)), skin(at(tor(.0205, .0016, M.led, 'x'), s * .0852, .098, -.006)), skin(at(cyl(.0175, .005, M.dark, 'x', 36), s * .084, .098, -.006)), ...[0, 1, 2, 3, 4, 5].map(i => skin(at(cyl(.0016, .002, M.steel, 'x', 10), s * .0868, .098 + .0105 * Math.cos(i * PI / 3), -.006 + .0105 * Math.sin(i * PI / 3)))), skin(at(cyl(.0016, .002, M.steel, 'x', 10), s * .0868, .098, -.006))]),
      ...Array.from({ length: 9 }, (_, i) => { const q = on(sec(S, .02), H - .32 + i * .08, .0036); return skin(at(rbox(.0032, .013, .003, .001, M.dark), q[0], .02, q[2])); }), // haut-parleur
      ...[-1, 1].flatMap(s => [pinS(S, H + s * 1.08, .18, .0036, .0022), pinS(S, -H + s * .25, .05, .0036, .0024)]));
    const lens = (a, r, m = M.glass) => { const q = on(sec(S, .1605), H + a, .0036), g = new T.Group(); g.add(cyl(r * 1.35, .004, M.ti, 'y', 24), at(cyl(r, .005, m, 'y', 24), 0, .0006, 0), at(tor(r * 1.12, .0005, M.steel, 'y', 24), 0, .002, 0)); g.position.set(q[0], .1605, q[2]); return face(g, [q[3], 0, q[4]]); };
    part(neck, 'eyes', [0, .14, .16], panel(S, H - .98, H + .98, .1525, .1685, .004, M.glass, { nu: 40, nv: 8, w: .004, in: 1 }), lens(-.5, .0052), lens(.5, .0052), lens(0, .0036), lens(-.2, .0018, M.red), lens(.2, .0018, M.dark), at(rbox(.11, .05, .003, .001, M.pcb), 0, .13, .045), at(rbox(.03, .03, .006, .001, M.dark), 0, .13, .049), ...[-1, 1].map(s => at(rbox(.014, .014, .004, .001, M.ti), s * .038, .13, .048)));
    part(neck, 'neck', [0, .03, 0], act(.026, .062, 'x'), at(rbox(.02, .08, .05, .004, M.ti), 0, .04, -.012), at(rbox(.075, .006, .07, .002, M.ti), 0, .078, -.01), ...[-1, 1].map(s => tube([[s * .02, -.04, -.045], [s * .03, 0, -.055], [s * .024, .05, -.045], [s * .012, .08, -.02]], .0035, M.cable)));
  }

  function buildTorso(t) {
    const S = [[-.005, .098, .082, .080, 0, .0, 2.5], [.05, .104, .088, .084, 0, 0, 2.5], [.12, .122, .098, .092, 0, .002, 2.6], [.20, .143, .112, .100, 0, .004, 2.7], [.27, .152, .116, .104, 0, .002, 2.7], [.335, .146, .104, .100, 0, -.004, 2.6], [.385, .112, .078, .084, 0, -.008, 2.4], [.418, .062, .052, .062, 0, -.010, 2.2]];
    const A = .52, yb = .145, ys = .245, yt = .318, g = .035, dome = u => ys + (yt - ys) * Math.sqrt(Math.max(0, 1 - Math.pow(2 * u - 1, 2)));
    part(t, 'chest', [0, 0, .17],
      panel(S, H - A, H + A, yb, dome, .005, M.deep, { nu: 40, nv: 34 }),
      panel(S, H - A, H + A, u => dome(u) + .006, .392, .008, M.shell, { nu: 40 }),
      ...[-1, 1].flatMap(s => [panel(S, H + s * (A + g), H + s * 1.42, yb, y => .352 - .02 * y, .008, M.shell, { nu: 30, nv: 32 }), pinS(S, H + s * .62, .162, .006), pinS(S, H + s * 1.3, .162, .006), pinS(S, H + s * 1.3, .325, .006)]),
      (() => { const P = [], y = [yb + .004]; for (let i = 0; i <= 8; i++) P.push([H - A - g / 2, lerp(yb + .004, ys, i / 8)]); for (let i = 1; i <= 24; i++) { const u = i / 24; P.push([H - (A + g / 2) * Math.cos(u * PI), ys + (yt - ys + .004) * Math.sin(u * PI)]); } for (let i = 1; i <= 8; i++) P.push([H + A + g / 2, lerp(ys, yb + .004, i / 8)]); return skin(tube(P.map(([a, h]) => on(sec(S, h), a, .003).slice(0, 3)), .0032, M.led, 160)); })(),
      (() => { const q = on(sec(S, .215), H, .0045), c = tex(512, 160, (x, w, h) => { x.fillStyle = '#fff'; x.font = '700 104px Archivo,Arial'; x.textAlign = 'center'; x.fillText('RIPOSE', w / 2, 116); }), m = new T.MeshBasicMaterial({ map: c, transparent: true, polygonOffset: true, polygonOffsetFactor: -4 }); const o = mk(new T.PlaneGeometry(.082, .0256), m); return skin(at(o, 0, .215, q[2])); })());
    part(t, 'lidar', [0, .1, .2], at(cyl(.021, .014, M.dark, 'z', 40), 0, .352, .092), at(cyl(.0165, .012, M.glass, 'z', 40), 0, .352, .101), at(tor(.019, .0012, M.steel, 'z'), 0, .352, .1005));
    part(t, 'abdomen', [0, -.02, .12], ...[0, 1, 2].flatMap(i => { const y = .004 + i * .046, w = .95 - i * .06; return [panel(S, H - w, H + w, y, y + .041, .006, i === 1 ? M.shell : M.shell, { nu: 34, nv: 10 })]; }),
      ...[-1, 1].flatMap(s => [0, 1, 2, 3, 4, 5].map(i => { const y = .02 + i * .02, q = on(sec(S, y), H + s * 1.32, .001); return skin(rot(at(rbox(.034, .009, .005, .0015, M.pad), q[0], y, q[2]), 0, Math.atan2(q[3], q[4]), 0)); })));
    part(t, 'back', [0, 0, -.2], skin(body(S, M.suit, .006, -.006, 65)),
      panel(S, -H - .62, -H + .62, .06, .29, .009, M.deep, { nu: 36, nv: 30 }),
      ...[-1, 1].flatMap(s => [panel(S, -H + s * .66, -H + s * 1.5, .09, .352, .008, M.shell, { nu: 30, nv: 30 }), pinS(S, -H + s * .52, .078, .007), pinS(S, -H + s * .52, .272, .007), pinS(S, -H + s * 1.36, .11, .006)]),
      panel(S, -H - .95, -H + .95, .297, .392, .008, M.shell, { nu: 36 }),
      ...[0, 1, 2, 3, 4, 5].flatMap(i => [-1, 1].map(s => { const y = .315 + i * .009, q = on(sec(S, y), -H + s * .3, .0055); return skin(rot(at(rbox(.036, .004, .004, .001, M.dark), q[0], y, q[2]), 0, -s * .12, 0)); })),
      skin(at(rbox(.088, .02, .016, .006, M.ti), 0, .262, -.113)), skin(at(rbox(.07, .009, .018, .003, M.dark), 0, .262, -.115)), skin(at(rbox(.036, .005, .004, .001, M.led), 0, .088, -.0985)));
    part(t, 'estop', [0, .08, -.26], at(cyl(.021, .008, M.ti, 'z', 40), 0, .352, -.1), at(cyl(.0155, .02, M.red, 'z', 40), 0, .352, -.109));
    part(t, 'battery', [0, 0, -.36], at(rbox(.13, .19, .062, .008, M.pcb), 0, .165, -.055), ...[0, 1, 2, 3, 4, 5, 6].map(i => at(rbox(.134, .006, .066, .002, M.deep), 0, .09 + i * .025, -.055)), at(rbox(.05, .012, .02, .004, M.cu), 0, .067, -.045), at(rbox(.06, .02, .012, .004, M.ti), 0, .235, -.09));
    part(t, 'brain', [0, .02, .3], at(rbox(.15, .12, .004, .001, M.pcb), 0, .225, .045), at(rbox(.075, .07, .016, .002, M.ti), 0, .235, .056), ...Array.from({ length: 11 }, (_, i) => at(rbox(.0022, .066, .02, .0008, M.steel), -.034 + i * .0068, .235, .07)), ...[-1, 1].flatMap(s => [at(cyl(.016, .008, M.dark, 'z'), s * .056, .19, .051), at(rbox(.02, .012, .007, .001, M.dark), s * .06, .25, .05), at(rbox(.012, .02, .007, .001, M.cu), s * .06, .272, .05)]), at(rbox(.05, .012, .008, .002, M.dark), 0, .176, .05));
    part(t, 'frame', [0, 0, 0], at(rbox(.03, .33, .022, .005, M.ti), 0, .2, 0), at(rbox(.27, .036, .034, .008, M.ti), 0, .345, -.01), at(rbox(.2, .022, .026, .006, M.ti), 0, .1, 0), ...[-1, 1].flatMap(s => [rod([s * .09, .1, 0], [s * .125, .335, -.008], .008, M.ti), tube([[s * .02, .03, -.015], [s * .045, .12, -.01], [s * .06, .26, -.02], [s * .13, .345, -.03]], .005, M.cable), tube([[s * .012, .03, .012], [s * .03, .1, .025], [s * .05, .17, .035]], .0035, M.cu), at(act(.036, .05, 'x'), s * .148, .345, -.006)]), at(cyl(.032, .05, M.ti, 'y'), 0, .405, -.01), at(bellows(.41, .45, .034, .034, 4, M.rub), 0, 0, -.008));
  }

  function buildPelvis(p) {
    const S = [[-.075, .05, .05, .055, 0, -.005, 2.3], [-.05, .095, .07, .078, 0, -.006, 2.5], [-.01, .122, .084, .09, 0, -.004, 2.6], [.035, .118, .084, .086, 0, 0, 2.6], [.058, .1, .074, .074, 0, 0, 2.5]];
    part(p, 'pelvis', [0, 0, .001], skin(body(S, M.suit, .006, -.005, 57)),
      panel(S, H - .8, H + .8, -.06, .05, .007, M.shell, { nu: 34 }), panel(S, -H - .8, -H + .8, -.06, .05, .007, M.shell, { nu: 34 }),
      ...[-1, 1].flatMap(s => [panel(S, (s > 0 ? 0 : PI) - .72, (s > 0 ? 0 : PI) + .72, .004, .05, .007, M.deep, { nu: 26, nv: 12 }), pinS(S, H + s * .68, .035, .005), pinS(S, -H + s * .68, .035, .005)]),
      skin(at(rbox(.05, .006, .004, .0015, M.led), 0, .022, .0915)), at(rbox(.17, .04, .05, .008, M.ti), 0, -.01, 0), at(rbox(.06, .012, .05, .003, M.pcb), 0, .025, 0));
    part(p, 'waist', [0, .03, 0], at(bellows(.052, .108, .088, .072, 6, M.rub), 0, 0, 0), at(cyl(.052, .05, M.ti, 'y'), 0, .08, 0), at(act(.032, .1, 'x'), 0, .1, 0), at(act(.03, .09, 'z'), 0, .075, 0));
  }

  function buildArm(t, s, k) {
    const m = new T.Group(); m.scale.x = s; t.add(m); const n = q => q + k;
    const a = joint(m, n('sp'), .194, .345, -.006, [.09, .03, 0]), b = joint(a, n('sr'), 0, 0, 0), c = joint(b, n('sy'), 0, 0, 0);
    const D = [[.052, .026, .03, .03, .002, 0, 2.1], [.034, .046, .052, .052, .004, 0, 2.2], [0, .054, .060, .060, .004, 0, 2.3], [-.045, .052, .056, .056, .003, 0, 2.4], [-.082, .043, .046, .046, .001, 0, 2.4]];
    part(a, 'shoulder', [-.02, 0, 0], at(act(.038, .044, 'x', M.dark), -.038, 0, 0), at(tor(.041, .003, M.sky, 'x'), -.054, 0, 0));
    part(c, 'shoulder', [.07, .02, 0], skin(body(D.slice(1), M.suit, .006, -.006)), skin(body([[.036, .044, .05, .05, .004, 0, 2.2], [.046, .035, .04, .04, .003, 0, 2.15], [.053, .021, .024, .024, .002, 0, 2.1]], M.shell, .004, .003)), panel(D, -1.75, 1.75, .032, -.076, .008, M.shell, { nu: 38, nv: 26 }), ...[-1, 1].flatMap(q => [pinS(D, q * 1.3, -.055, .006), pinS(D, q * .5, -.064, .006)]), act(.036, .06, 'z'));
    const U = [[-.078, .042, .045, .045, 0, 0, 2.4], [-.12, .044, .051, .046, 0, .003, 2.4], [-.18, .042, .048, .046, 0, .002, 2.4], [-.235, .036, .040, .042, 0, 0, 2.3], [-.255, .031, .034, .036, 0, 0, 2.3]];
    part(c, 'upperarm', [0, 0, 0], skin(body(U, M.suit, .005, -.005)), panel(U, -1.25, 1.25, -.092, -.236, .007, M.shell, { nu: 30 }), panel(U, PI - 1.2, PI + 1.2, -.092, -.225, .006, M.deep, { nu: 30 }), at(cyl(.022, .17, M.ti, 'y'), 0, -.17, 0), at(act(.031, .055, 'y'), 0, -.125, 0), tube([[-.02, -.07, -.03], [-.026, -.16, -.031], [-.01, -.25, -.034]], .0035, M.cable), ram([.0, -.13, -.03], [0, -.262, -.03], .009));
    const e = joint(c, n('el'), 0, -.285, 0, [0, -.06, 0]);
    part(e, 'elbow', [0, 0, 0], act(.033, .07, 'x'), ...[-1, 1].flatMap(q => [skin(at(cyl(.0275, .006, M.shell, 'x', 40), q * .0385, 0, 0)), skin(at(tor(.019, .0014, q > 0 ? M.sky : M.ti, 'x'), q * .0415, 0, 0)), ...bolts(6, .0125, q * .0422, q, 'x', .0022).map(skin)]));
    const w = joint(e, n('wy'), 0, 0, 0), Fo = [[-.03, .032, .038, .036, 0, 0, 2.3], [-.07, .040, .047, .041, .001, .003, 2.4], [-.12, .037, .042, .037, 0, .002, 2.4], [-.18, .030, .033, .030, 0, 0, 2.4], [-.222, .027, .029, .027, 0, 0, 2.4]];
    part(w, 'forearm', [0, 0, 0], skin(body(Fo, M.suit, .005, -.005)), panel(Fo, -1.42, 1.42, -.042, -.2, .007, M.shell, { nu: 32 }), panel(Fo, PI - 1.62, PI + 1.62, -.055, -.2, .006, M.shell, { nu: 32 }), panel(Fo, -1.7, 2 * PI - 1.7, -.2045, -.218, .006, M.deep, { nu: 50, nv: 6, w: .004 }), skin(at(rbox(.003, .042, .005, .0012, M.led), .0405, -.13, .002)), pinS(Fo, 1.2, -.06, .005, .0026), pinS(Fo, -1.2, -.06, .005, .0026), pinS(Fo, 1.2, -.185, .005, .0026), at(cyl(.013, .2, M.ti, 'y'), 0, -.12, 0), ...[-1, 1].flatMap(q => [ram([q * .016, -.05, .014], [q * .014, -.235, .012], .0075), at(cyl(.0085, .06, M.dark, 'y'), q * .015, -.09, -.017), tube([[q * .015, -.12, -.017], [q * .012, -.19, -.014], [q * .008, -.24, -.008]], .0016, M.steel)]));
    const wp = joint(w, n('wp'), 0, -.25, 0, [0, -.05, 0]), hd = joint(wp, n('wr'), 0, 0, 0);
    part(wp, 'wrist', [0, .02, 0], at(bellows(.004, .03, .023, .026, 4, M.rub), 0, 0, 0), act(.0155, .044, 'z'), at(act(.0145, .046, 'x'), 0, 0, 0));
    // Main : paume vers l'intérieur (−x), index vers l'avant
    const Pm = [[-.006, .016, .024, .024, 0, 0, 2.6], [-.025, .0175, .036, .034, 0, .001, 2.8], [-.06, .0165, .042, .040, 0, .001, 3], [-.088, .013, .041, .040, .001, 0, 3]];
    part(hd, 'hand', [0, -.03, 0], body(Pm, M.dark, .005, -.001), panel(Pm, -1.1, 1.1, -.014, -.084, .0045, M.shell, { nu: 26, w: .005 }), panel(Pm, PI - .95, PI + .95, -.024, -.082, .004, M.pad, { nu: 26, w: .005, in: 1 }), ...[.029, .0095, -.0105, -.029].map(z => at(rbox(.0035, .03, .008, .0015, M.ti), .0185, -.066, z)), ...[.029, .0095, -.0105, -.029].map(z => at(cyl(.0085, .015, M.ti, 'z', 24), .001, -.092, z)), at(rbox(.012, .003, .02, .001, M.led), .012, -.012, 0));
    const seg = (j, l, r, tip, pid = 'fingers') => { const Q = [[-.004, r * .86, r * .86, r * .86, 0, 0, 2.5], [-l * .5, r * .95, r * .98, r * .98, 0, 0, 2.7], [-l + .005, r * .84, r * .86, r * .86, 0, 0, 2.5]]; part(j, pid, [0, 0, 0], cyl(r * .92, r * 2.15, M.ti, 'z', 24), at(cyl(r * .45, r * 2.35, M.steel, 'z', 14), 0, 0, 0), body(Q, M.dark, tip ? r * .8 : .003, 0, 21), panel(Q, -1.3, 1.3, -.007, -l + (tip ? .002 : .007), .0022, M.shell, { nu: 14, nv: 12, w: .003 }), panel(Q, PI - .95, PI + .95, -.007, -l + (tip ? .001 : .007), .002, tip ? M.pad : M.rub, { nu: 14, nv: 12, w: .003, in: 1 })); };
    [['i', .029, .043, .027, .022, 0], ['m', .0095, .047, .030, .023, 0], ['a', -.0105, .044, .028, .022, 0], ['o', -.029, .034, .022, .020, 0]].forEach(([q, z, l1, l2, l3], i) => { const r = i === 3 ? .0074 : .0082, x = joint(hd, n('f1' + q), .001, -.094 + (i === 3 ? .005 : 0), z, [0, -.014, 0]); x.rotation.x = -(z / .03) * .05; seg(x, l1, r); const y = joint(x, n('f2' + q), 0, -l1, 0, [0, -.01, 0]); seg(y, l2, r * .94); const v = joint(y, n('f3' + q), 0, -l2, 0, [0, -.01, 0]); seg(v, l3, r * .88, 1); });
    const t0 = joint(hd, n('t0'), -.006, -.03, .034, [0, 0, .02]); part(t0, 'fingers', [0, 0, 0], ball(.0125, M.ti), at(tor(.0118, .0014, M.steel, 'y', 24), 0, 0, 0)); const t1 = joint(t0, n('t1'), 0, 0, 0); seg(t1, .042, .0098); const t2 = joint(t1, n('t2'), 0, -.042, 0, [0, -.01, 0]); seg(t2, .032, .009, 0); const t3 = joint(t2, n('t3'), 0, -.032, 0, [0, -.01, 0]); seg(t3, .025, .0084, 1);
  }

  function buildLeg(p, s, k) {
    const m = new T.Group(); m.scale.x = s; p.add(m); const n = q => q + k;
    const a = joint(m, n('hp'), .098, HIP - .93, 0, [.05, -.05, 0]), b = joint(a, n('hr'), 0, 0, 0), c = joint(b, n('hy'), 0, 0, 0);
    const Th = [[.045, .040, .05, .055, .006, 0, 2.2], [.01, .062, .072, .076, .006, 0, 2.4], [-.06, .070, .083, .080, .003, .004, 2.5], [-.15, .067, .082, .074, .001, .008, 2.5], [-.24, .058, .070, .064, 0, .006, 2.5], [-.31, .050, .057, .056, 0, .002, 2.4], [-.345, .044, .046, .050, 0, 0, 2.4]];
    part(a, 'hip', [.05, .02, 0], at(act(.047, .042, 'x'), .062, .0, 0), skin(at(cyl(.038, .007, M.shell, 'x', 44), .086, 0, 0)), skin(at(tor(.027, .0018, M.led, 'x'), .0898, 0, 0)), ...bolts(6, .017, .0905, 1, 'x', .0028).map(skin), at(act(.04, .07, 'z', M.dark), 0, 0, 0));
    part(c, 'thigh', [0, 0, 0], skin(body(Th, M.suit, .008, -.006, 57)),
      panel(Th, H - .98, H + .98, u => -.052 - .05 * Math.pow(2 * u - 1, 2), u => -.288 + .03 * Math.pow(2 * u - 1, 2), .008, M.shell, { nu: 38, nv: 34 }),
      panel(Th, -.53, .53, u => -.075 - .02 * u, -.292, .007, M.deep, { nu: 22, nv: 34 }),
      panel(Th, -H - .98, -H + .98, u => -.06 - .03 * Math.pow(2 * u - 1, 2), -.255, .008, M.shell, { nu: 34, nv: 30 }), panel(Th, PI - .53, PI + .53, -.1, -.28, .006, M.shell, { nu: 20, nv: 26 }),
      ...[-.86, .86].flatMap(q => [pinS(Th, H + q, -.125, .006), pinS(Th, H + q, -.24, .006), pinS(Th, -H + q, -.12, .006), pinS(Th, -H + q, -.235, .006)]), skin(at(rbox(.004, .07, .005, .0015, M.sky), .0735, -.15, .006)),
      at(cyl(.024, .3, M.ti, 'y'), 0, -.19, 0), at(act(.05, .06, 'y'), 0, -.09, 0), ram([0, -.12, -.044], [0, -.35, -.042], .016), at(rbox(.05, .07, .012, .003, M.pcb), 0, -.2, .042), at(rbox(.03, .03, .01, .002, M.dark), 0, -.2, .05), tube([[.02, .0, -.03], [.034, -.12, -.02], [.03, -.28, -.02], [.018, -.38, -.03]], .0045, M.cable));
    const kn = joint(c, n('kn'), 0, -L1, 0, [0, -.09, 0]);
    const Kc = [[.052, .03, .044, .03, 0, .006, 2.3], [.025, .040, .056, .03, 0, .006, 2.4], [-.01, .042, .059, .03, 0, .006, 2.4], [-.045, .034, .050, .03, 0, .006, 2.3]];
    part(kn, 'knee', [0, 0, 0], act(.045, .084, 'x'), panel(Kc, H - 1.05, H + 1.05, .046, -.04, .006, M.shell, { nu: 30 }), panel(Kc, H - .4, H + .4, .024, -.018, .004, M.rub, { nu: 16, nv: 12, base: .003 }), ...[-1, 1].flatMap(q => [skin(at(cyl(.036, .008, M.shell, 'x', 44), q * .047, 0, 0)), skin(at(tor(.0255, .0018, q > 0 ? M.led : M.ti, 'x'), q * .0512, 0, 0)), skin(at(cyl(.02, .003, M.dark, 'x', 36), q * .051, 0, 0)), ...bolts(6, .0145, q * .0528, q, 'x', .0026).map(skin)]));
    const Sh = [[-.035, .040, .044, .048, 0, 0, 2.4], [-.08, .049, .049, .064, .001, -.004, 2.4], [-.13, .050, .048, .068, .001, -.006, 2.4], [-.20, .042, .043, .055, 0, -.004, 2.4], [-.27, .033, .036, .040, 0, 0, 2.4], [-.325, .030, .033, .034, 0, 0, 2.4]];
    part(kn, 'shin', [0, -.03, 0], skin(body(Sh, M.suit, .006, -.006, 53)), panel(Sh, H - 1.12, H + 1.12, u => -.062 - .012 * Math.pow(2 * u - 1, 2), -.312, .008, M.shell, { nu: 36, nv: 34 }),
      panel(Sh, -H - 1.12, -H + 1.12, u => -.05 - .02 * Math.pow(2 * u - 1, 2), u => -.205 + .025 * Math.pow(2 * u - 1, 2), .008, M.shell, { nu: 34, nv: 28 }), ...[0, PI].map(q => panel(Sh, q - .4, q + .4, -.07, -.2, .006, M.deep, { nu: 16, nv: 24 })),
      ...[-1, 1].flatMap(q => [pinS(Sh, H + q, -.09, .006, .0028), pinS(Sh, H + q, -.29, .006, .0028), pinS(Sh, -H + q, -.085, .006, .0028)]), at(cyl(.02, .27, M.ti, 'y'), 0, -.2, .004), tube([[.015, -.03, .02], [.022, -.14, .024], [.018, -.33, .02], [.02, -.375, .026]], .0035, M.cable));
    for (const q of [-1, 1]) { const u = joint(kn, n('ra' + q), q * .023, -.12, -.034), v = joint(u, n('rb' + q), 0, 0, 0); part(u, 'shin', [0, 0, 0], ball(.0105, M.dark), at(cyl(.0115, .13, M.ti, 'y'), 0, -.075, 0), at(cyl(.013, .018, M.dark, 'y'), 0, -.14, 0)); part(v, 'shin', [0, 0, 0], at(cyl(.0055, .14, M.steel, 'y'), 0, .07, 0), ball(.0098, M.dark), at(tor(.011, .0025, M.steel, 'x', 20), 0, 0, 0)); }
    const ap = joint(kn, n('ap'), 0, -L2, 0, [0, -.07, 0]), ar = joint(ap, n('ar'), 0, 0, 0);
    part(ap, 'ankle', [0, .02, 0], act(.021, .066, 'x'), act(.019, .06, 'z'), ...[-1, 1].map(q => skin(at(cyl(.0195, .005, M.shell, 'x', 36), q * .036, 0, 0))), at(bellows(.022, .056, .029, .031, 5, M.rub), 0, 0, 0));
    // Pied : sections dressées le long de z, puis basculées
    const lay = o => (o.geometry.rotateX(H), o), Ft = [[-.068, .024, .012, .022, 0, .062, 2.4], [-.05, .036, .017, .036, 0, .062, 2.5], [0, .041, .017, .046, 0, .062, 2.6], [.05, .044, .017, .032, 0, .062, 2.6], [.1, .049, .017, .017, 0, .062, 2.6], [.124, .050, .017, .012, 0, .062, 2.6]];
    const To = [[.129, .050, .017, .012, 0, .062, 2.6], [.155, .048, .017, .007, 0, .062, 2.6], [.182, .036, .015, .002, 0, .062, 2.4]];
    const sole = (z0, z1, w0, w1, pts) => { const q = new T.Shape(); pts.forEach((v, i) => i ? q.lineTo(v[0], v[1]) : q.moveTo(v[0], v[1])); const g = new T.ExtrudeGeometry(q, { depth: .008, bevelSize: .003, bevelThickness: .003, bevelSegments: 2, curveSegments: 4 }); g.rotateX(-H); return at(mk(g, M.rub), 0, -ANK + .003, 0); };
    const edge = (S, y0, y1) => { const l = [], r = [], N = 22; for (let i = 0; i <= N; i++) { const y = lerp(y0, y1, i / N), w = sec(S, y)[1]; l.push([-w, -y]); r.unshift([w, -y]); } return [...l, ...r]; };
    const tread = (S, a, b) => { const o = []; for (let y = a; y < b; y += .012) { const w = sec(S, y)[1]; o.push(at(rbox(w * 1.7, .003, .006, .001, M.dark), 0, -ANK + .0016, y)); } return o; };
    part(ar, 'foot', [0, -.02, 0], skin(lay(body(Ft, M.dark, .006, -.001, 53))), skin(lay(panel(Ft, PI + .22, 2 * PI - .22, .052, .12, .005, M.shell, { nu: 34, nv: 18 }))), ...[-1, 1].map(q => skin(lay(panel(Ft, q > 0 ? -1.0 : PI + .22, q > 0 ? -.22 : PI + 1.0, -.052, .046, .005, M.shell, { nu: 16, nv: 24 })))), skin(lay(panel(Ft, .1, PI - .1, -.055, .12, .003, M.sky, { nu: 26, nv: 26 }))), sole(0, 0, 0, 0, edge(Ft, -.066, .121)), ...tread(Ft, -.055, .118), at(rbox(.05, .014, .1, .004, M.ti), 0, -.052, .02), ...[-1, 1].map(q => rod([q * .023, -.05, -.036], [q * .023, .004, -.05], .006, M.ti)), ...[-1, 1].flatMap(q => [0, 1].map(i => at(cyl(.008, .008, M.cu, 'y'), q * .022, -.066, -.03 + i * .11))));
    const to = joint(ar, n('to'), 0, -.066, .126, [0, 0, .04]), sh = o => (o.position.y += .066, o.position.z -= .126, o);
    part(to, 'foot', [0, 0, 0], sh(skin(lay(body(To, M.dark, .006, -.001, 53)))), sh(skin(lay(panel(To, PI + .2, 2 * PI - .2, .131, .178, .004, M.shell, { nu: 30, nv: 14 })))), sh(sole(0, 0, 0, 0, edge(To, .131, .186))), ...tread(To, .134, .18).map(sh));
  }

  function build() {
    root = new T.Group(); scene.add(root); const p = joint(root, 'pel', 0, .93, 0); buildPelvis(p);
    const w = joint(p, 'wa', 0, .108, 0, [0, .07, 0]); buildTorso(w); const ny = joint(w, 'ny', 0, .456, -.006, [0, .07, 0]); buildHead(ny);
    buildArm(w, 1, 'L'); buildArm(w, -1, 'R'); buildLeg(p, 1, 'L'); buildLeg(p, -1, 'R');
    prop = new T.Group(); w.add(prop); part(prop, 'prop', [0, 0, 0], at(rbox(.29, .13, .2, .012, M.sky), 0, .07, .33), at(rbox(.25, .03, .17, .01, M.linen), 0, .145, .33), at(rbox(.24, .026, .165, .01, M.linen), 0, .172, .33), ...[-1, 1].map(s => at(rbox(.006, .022, .08, .002, M.deep), s * .146, .1, .33))); prop.visible = false;
  }

  /* ---------- postures ---------- */
  const base = () => ({ py: -.006, pz: 0, px: 0, wy: 0, wr: 0, wp: .01, ny: 0, np: .03, fzL: 0, fyL: 0, fpL: 0, toL: 0, fzR: 0, fyR: 0, fpR: 0, toR: 0, spL: .03, srL: .09, syL: 0, elL: -.24, wyL: 0, wpL: 0, wrL: 0, cL: .26, spR: .03, srR: .09, syR: 0, elR: -.24, wyR: 0, wpR: 0, wrR: 0, cR: .26, box: 0 });
  const ST = .19, TC = 1.15; // demi-pas, durée du cycle
  const POSES = {
    debout: () => base(),
    marche: t => { const o = base(), ph = t / TC % 1; for (const [k, d] of [['L', 0], ['R', .5]]) { const q = (ph + d) % 1; let z, y = 0, a = 0, b = 0;
        if (q < .6) { const u = q / .6; z = ST - 2 * ST * u; if (u < .15) a = -.22 * (1 - u / .15); if (u > .7) { const v = (u - .7) / .3; a = .42 * v * v; b = -a * .9; } }
        else { const u = (q - .6) / .4, e = u * u * (3 - 2 * u); z = -ST + 2 * ST * e; y = .055 * Math.sin(PI * u); a = lerp(.42, -.22, e); b = -.38 * Math.max(0, 1 - 2.4 * u); }
        y += a > 0 ? .1 * Math.sin(a) : .05 * Math.sin(-a); o['fz' + k] = z; o['fy' + k] = y; o['fp' + k] = a; o['to' + k] = b; }
      const s = Math.sin(2 * PI * (ph + .2)), c = Math.cos(2 * PI * ph); o.py = -.03 + .008 * Math.cos(4 * PI * (ph - .3)); o.px = .014 * Math.sin(2 * PI * (ph - .05)); o.wy = -.09 * c; o.wr = -.02 * s; o.wp = .05; o.ny = .07 * c; o.spL = .05 + .38 * c; o.spR = .05 - .38 * c; o.elL = -.5 + .16 * c; o.elR = -.5 - .16 * c; o.cL = o.cR = .42; return o; },
    salut: t => { const o = base(), s = Math.sin(t * 4.2); Object.assign(o, { srR: .62, spR: -.42, syR: 1.5, elR: -2.05, wyR: -.1, wrR: .16 * s, cR: .04, np: .06, ny: -.08, wr: -.03 }); o.syR += .2 * s; return o; },
    porter: t => { const o = base(); return Object.assign(o, { spL: -.12, spR: -.12, srL: .0, srR: .0, elL: -1.42, elR: -1.42, wrL: 0, wrR: 0, cL: .1, cR: .1, np: .16 + .03 * Math.sin(t * 1.2), wp: -.03, box: 1 }); },
    respirer: t => { const o = base(), q = t % 10, u = q < 4 ? q / 4 : 1 - (q - 4) / 6, e = u * u * (3 - 2 * u); return Object.assign(o, { srL: .14 + 2.35 * e, srR: .14 + 2.35 * e, elL: -.22 - .1 * e, elR: -.22 - .1 * e, spL: -.1, spR: -.1, np: .08 - .22 * e, wp: .02 - .05 * e, cL: .16, cR: .16, py: -.012 + .008 * e }); },
    flechi: t => { const o = base(), e = .5 - .5 * Math.cos(t * 1.1); return Object.assign(o, { py: -.02 - .27 * e, pz: -.13 * e, wp: .02 + .5 * e, spL: -.05 - 1.35 * e, spR: -.05 - 1.35 * e, elL: -.3, elR: -.3, np: .03 - .38 * e }); }
  };
  const REST = { debout: 0, marche: .16, salut: .3, porter: 0, respirer: 3.2, flechi: 2.6 };
  function setPose(o) {
    const g = (k, x, y, z) => { const j = J[k]; j.rotation.set(x || 0, y || 0, z || 0); }; J.pel.userData.pose = [o.px, o.py, o.pz];
    J.wa.rotation.set(o.wp, o.wy, o.wr, 'YZX'); J.ny.rotation.set(o.np, o.ny, 0, 'YXZ'); prop.visible = o.box > .6;
    for (const k of ['L', 'R']) {
      const hy = HIP + o.py, dz = o['fz' + k] - o.pz, dy = ANK + o['fy' + k] - hy, d = Math.min(Math.hypot(dy, dz), L1 + L2 - 1e-4), kn = PI - Math.acos(clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1)), al = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)), hp = -(Math.atan2(dz, -dy) + al), side = Math.atan2(o.px, .785) * (k === 'L' ? 1 : -1);
      g('hp' + k, hp); g('hr' + k, 0, 0, -side); g('kn' + k, kn); g('ap' + k, -hp - kn + o['fp' + k]); g('ar' + k, 0, 0, side); g('to' + k, o['to' + k]);
      g('sp' + k, o['sp' + k]); g('sr' + k, 0, 0, o['sr' + k]); g('sy' + k, 0, o['sy' + k]); g('el' + k, o['el' + k]); g('wy' + k, 0, o['wy' + k]); g('wp' + k, 0, 0, o['wp' + k]); g('wr' + k, o['wr' + k]);
      const an = J['ap' + k].rotation.x, ey = .004 * Math.cos(an) + .05 * Math.sin(an) - L2 + .12, ez = .004 * Math.sin(an) - .05 * Math.cos(an) + .034; // tige : de la chape du mollet à celle du pied
      for (const q of [-1, 1]) { J['ra' + q + k].rotation.x = Math.atan2(-ez, -ey); J['rb' + q + k].userData.pose = [0, -Math.hypot(ey, ez), 0]; }
      const c = o['c' + k]; 'imao'.split('').forEach((f, i) => { J['f1' + f + k].rotation.z = -c * (1 + i * .12); J['f2' + f + k].rotation.z = -c * (1.25 + i * .1); J['f3' + f + k].rotation.z = -c * .8; });
      g('t0' + k, -.75, 0, -.35 - c * .4); g('t1' + k, .1 + c * .35, 0, -.1); g('t2' + k, .22 + c * .6, 0, 0); g('t3' + k, .12 + c * .5, 0, 0);
    }
    place();
  }
  function place() { for (const j of Object.values(J)) { const { home: h, jo, pose: p = [0, 0, 0] } = j.userData; j.position.set(h[0] + jo[0] * ex + p[0], h[1] + jo[1] * ex + p[1], h[2] + jo[2] * ex + p[2]); } for (const g of parts) { const o = g.userData.off; g.position.set(o[0] * ex, o[1] * ex, o[2] * ex); } }
  function paint() { root.traverse(o => { if (!o.isMesh) return; const u = o.userData, on = hi && u.pid === hi; if (on && u.mat.emissive) { if (!u.hot) { u.hot = u.mat.clone(); u.hot.emissive = col('#1d7fe0'); u.hot.emissiveIntensity = .6; } o.material = u.hot; } else o.material = mode === 'xray' && u.skin ? M.ghost : u.mat; o.castShadow = !(mode === 'xray' && u.skin); }); dirty = true; }

  /* ---------- cadrage et boucle ---------- */
  const FOC = { corps: null, tete: ['ny', [0, .085, 0], .155], torse: ['wa', [0, .22, 0], .27], main: ['wrL', [0, -.09, .01], .125], genou: ['knL', [0, -.02, 0], .2], pied: ['apL', [0, -.035, .05], .15] };
  function aim(k) {
    const w = host.clientWidth, h = host.clientHeight, asp = w / h, tan = Math.tan(cam.fov * PI / 360); let c, r, q = FOC[focus];
    if (q) { c = J[q[0]].localToWorld(new T.Vector3(...q[1])); r = q[2] * (1 + ex * .6); } else { c = new T.Vector3(0, .815 - ex * .03 + (name === 'respirer' ? .13 : 0), 0); r = Math.max(.985 + (name === 'respirer' ? .13 : 0) + ex * .42, (.5 + ex * .36 + (name === 'respirer' ? .32 : 0)) / asp); }
    look = look && k < 1 ? look.lerp(c, k) : c; reach = reach && k < 1 ? lerp(reach, r, k) : r; const d = reach / tan * (q ? 1.08 / Math.min(1, asp) : 1.06) / zoom;
    cam.aspect = asp; cam.position.set(look.x + Math.sin(yaw) * Math.cos(pitch) * d, Math.max(.05, look.y + Math.sin(pitch) * d), look.z + Math.cos(yaw) * Math.cos(pitch) * d); cam.near = Math.max(.02, d - 3); cam.far = d + 6; cam.lookAt(look); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    return look.distanceTo(c) > 1e-4 || Math.abs(reach - r) > 1e-4;
  }
  function draw() { R.render(scene, cam); if (!tag) return; const l = hi && parts.filter(g => g.userData.pid === hi); if (l && l.length) { const v = new T.Box3().setFromObject(l[0]).getCenter(new T.Vector3()).project(cam), w = host.clientWidth, h = host.clientHeight; tag.hidden = false; tag.style.left = clamp((v.x + 1) / 2 * w, 90, w - 90) + 'px'; tag.style.top = clamp((1 - v.y) / 2 * h, 90, h - 60) + 'px'; } else tag.hidden = true; }
  function frame(now) {
    if (!host) { loop = 0; return; } loop = requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; if (document.hidden || !host.clientWidth) return;
    const run = playing && !still && name !== 'debout'; if (run) { clock += dt; dirty = true; } if (mix < 1) { mix = still ? 1 : Math.min(1, mix + dt / .7); dirty = true; }
    const k = still ? 1 : 1 - Math.pow(.0005, dt); for (const [a, b] of [[yawTo - yaw, 0], [pitchTo - pitch, 1], [zoomTo - zoom, 2], [exTo - ex, 3]]) if (Math.abs(a) > 1e-4) { dirty = true; b === 0 ? yaw += a * k : b === 1 ? pitch += a * k : b === 2 ? zoom += a * k : ex += a * k; }
    // Appareil lent pendant une animation : moins de pixels, puis ombres simplifiées
    if (run && qual < 2) { slow = now - prev > 45 ? slow + 1 : Math.max(0, slow - 1); if (slow > 25) { slow = 0; qual++; if (qual === 2) R.shadowMap.autoUpdate = false; size(); } } prev = now;
    if (!dirty) return; dirty = false; step(run ? dt : 0); if (aim(k)) dirty = true; draw();
  }
  function step(dt) { const p = POSES[name](clock), e = mix * mix * (3 - 2 * mix); cur = {}; for (const q in p) cur[q] = from ? lerp(from[q], p[q], e) : p[q]; setPose(cur); root.updateMatrixWorld(true); if (name === 'marche') floor.material.map.offset.y += dt * (2 * ST / (.6 * TC)) / .5; }
  function size() { if (!host || !host.clientWidth) return; R.setPixelRatio(Math.min(devicePixelRatio || 1, [2, 1.25, 1][qual])); R.setSize(host.clientWidth, host.clientHeight, false); dirty = true; }
  function init() {
    if (R) return true; if (!T) return false; try { R = new T.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { return false; }
    R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
    scene = new T.Scene(); cam = new T.PerspectiveCamera(22, 1, .05, 30); mats();
    const room = new T.Scene(), bx = (c, x, y, z, w, h, d) => { const o = mk(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(c, c, c * 1.04), side: T.DoubleSide })); o.position.set(x, y, z); room.add(o); };
    bx(.34, 0, 0, 0, 12, 12, 12); bx(5, 0, 5.8, 1.5, 5, .1, 4); bx(3.6, -5.8, 1.5, 2, .1, 7, 2.2); bx(2.2, 5.8, 1, 0, .1, 7, 1.4); bx(1.2, 1.8, 1.5, 5.8, 1.2, 7, .1); bx(2.4, -2, 2, -5.8, 1.4, 6, .1); bx(.12, 0, -5.8, 0, 12, .1, 12);
    scene.environment = new T.PMREMGenerator(R).fromScene(room, .03).texture;
    const L = new T.DirectionalLight(0xffffff, 1.2); L.position.set(-1.3, 4.4, 2); L.target.position.set(0, .85, 0); L.castShadow = true; L.shadow.mapSize.set(2048, 2048); Object.assign(L.shadow.camera, { left: -1.3, right: 1.3, top: 1.4, bottom: -1.4, near: .5, far: 8 }); L.shadow.bias = -.0003; L.shadow.normalBias = .006; L.shadow.radius = 4; scene.add(L, L.target);
    const rim = new T.DirectionalLight(0xbfe0ff, .5); rim.position.set(2, 2, -3); scene.add(rim);
    const lines = tex(256, 256, (x, w) => { x.clearRect(0, 0, w, w); x.fillStyle = 'rgba(255,255,255,.75)'; x.fillRect(0, 0, w, 3); x.fillRect(0, 0, 3, w); }, true); lines.repeat.set(6, 6);
    const fade = (a, b) => tex(256, 256, (x, w) => { const g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, a); g.addColorStop(.35, a); g.addColorStop(1, b); x.fillStyle = '#000'; x.fillRect(0, 0, w, w); x.fillStyle = g; x.fillRect(0, 0, w, w); });
    floor = mk(new T.PlaneGeometry(3, 3), new T.MeshBasicMaterial({ map: lines, alphaMap: null, transparent: true, opacity: .9, depthWrite: false }));
    floor.material.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position.xy;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vP;').replace('#include <alphamap_fragment>', 'diffuseColor.a*=1.-smoothstep(.35,1.4,length(vP));'); };
    floor.rotation.x = -H; floor.position.y = -.002; const sh = mk(new T.PlaneGeometry(4, 4), new T.ShadowMaterial({ opacity: .2, color: col('#04102c') })); sh.rotation.x = -H; sh.position.y = -.001; sh.receiveShadow = true;
    const ao = mk(new T.PlaneGeometry(.95, .95), new T.MeshBasicMaterial({ color: col('#04102c'), transparent: true, opacity: .45, depthWrite: false, alphaMap: fade('#777', '#000') })); ao.rotation.x = -H; scene.add(floor, ao, sh);
    build(); setPose(base()); paint();
    const c = R.domElement; c.className = 'gl'; c.tabIndex = 0; c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Modèle 3D conceptuel de l’humanoïde. Flèches pour tourner, plus et moins pour zoomer.');
    const pt = new Map(); let moved = 0, pd = 0;
    c.addEventListener('pointerdown', e => { pt.set(e.pointerId, [e.clientX, e.clientY]); if (pt.size === 1) moved = 0; try { c.setPointerCapture(e.pointerId); } catch (_) {} });
    c.addEventListener('pointermove', e => { const a = pt.get(e.pointerId); if (!a) return; const dx = e.clientX - a[0], dy = e.clientY - a[1]; moved += Math.abs(dx) + Math.abs(dy); pt.set(e.pointerId, [e.clientX, e.clientY]); if (pt.size === 1) { yawTo -= dx * .009; pitchTo = clamp(pitchTo + dy * .006, -.15, 1.2); } else { const [p, q] = [...pt.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (pd) api.zoom(d / pd); pd = d; } });
    const up = e => { if (e.type === 'pointerup' && pt.size === 1 && moved < 6 && pick) { const b = c.getBoundingClientRect(), rc = new T.Raycaster(); rc.setFromCamera({ x: (e.clientX - b.left) / b.width * 2 - 1, y: 1 - (e.clientY - b.top) / b.height * 2 }, cam); const h = rc.intersectObjects(root.children, true).find(i => i.object.userData.pid && !(mode === 'xray' && i.object.userData.skin) && !(i.object.userData.pid === 'prop')); pick(h ? h.object.userData.pid : null); } pt.delete(e.pointerId); pd = 0; };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    c.addEventListener('wheel', e => { if (!e.ctrlKey && document.activeElement !== c) return; e.preventDefault(); api.zoom(Math.exp(-e.deltaY * .0015)); }, { passive: false });
    c.addEventListener('keydown', e => { const k = { ArrowLeft: () => yawTo -= .25, ArrowRight: () => yawTo += .25, ArrowUp: () => pitchTo = Math.min(1.2, pitchTo + .12), ArrowDown: () => pitchTo = Math.max(-.15, pitchTo - .12), '+': () => api.zoom(1.2), '=': () => api.zoom(1.2), '-': () => api.zoom(1 / 1.2) }[e.key]; if (k) { e.preventDefault(); k(); } });
    ro = new ResizeObserver(size); return true;
  }
  const api = {
    host(el, o = {}) { if (!el) { if (ro) ro.disconnect(); host = null; return true; } if (!init()) return false; host = el; pick = o.pick; tag = o.tag; el.prepend(R.domElement); ro.observe(el); size(); if (!loop) { last = performance.now(); loop = requestAnimationFrame(frame); } return true; },
    pose(n) { from = cur; mix = from ? 0 : 1; name = n; clock = still ? REST[n] : 0; dirty = true; }, play(v) { playing = v; },
    view(a, b) { const t = PI * 2; let d = ((a - yaw + PI) % t + t) % t - PI; yawTo = yaw + d; pitchTo = b; zoomTo = 1; }, zoom(f) { zoomTo = clamp(zoomTo * f, .6, 5); },
    focus(n) { focus = n; zoomTo = 1; dirty = true; }, explode(v) { exTo = v; dirty = true; }, mode(m) { mode = m; if (R) paint(); }, hi(p) { hi = p; if (R) paint(); },
    finish(a, b, c) { if (!R) return; M.shell.color.copy(col(a)); M.deep.color.copy(col(b)); M.shell.metalness = c; root.traverse(o => { if (o.userData.hot) { o.userData.hot.dispose(); delete o.userData.hot; } }); paint(); },
    // Pour les vérifications : pose figée et bilan du modèle
    stat() { let t = 0, d = 0; const by = {}; root.traverse(o => { if (o.isMesh) { const n = o.geometry.index.count / 3; t += n; d++; by[o.userData.pid] = (by[o.userData.pid] || 0) + n; } }); const lo = k => new T.Box3().setFromObject(J['ap' + k]).min.y; root.updateMatrixWorld(true); const b = new T.Box3().setFromObject(root); return { by, tris: t, draws: d, min: b.min.toArray(), max: b.max.toArray(), L: lo('L'), R: lo('R') }; },
    freeze(n, t) { name = n; clock = t; mix = 1; from = null; playing = false; yaw = yawTo; pitch = pitchTo; zoom = zoomTo; ex = exTo; step(0); aim(1); draw(); }
  };
  return api;
})();
