/* Simulateur de descente : une jambe à deux segments, hanche guidée à la verticale.
   Même modèle que calculs/descente_genou.py. Le freinage passe de c1 à c2 (N·m·s/rad) près du sol. */
window.FREIN = (() => {
  const L1 = .4, L2 = .385, G = 9.81, H0 = .776, HF = .396;
  const lim = { tMin: .8, tMax: 1.6, v: .5, T: 300 };
  const run = (m, c1, c2, o = {}) => {
    const { zone = .15, fr = 5, I = .15, h0 = H0, delay = .02, v0 = 0, log } = o, dt = 5e-4;
    let h = h0, v = v0, t = 0, T = 0, n = 0; const path = [];
    while (h > HF && t < 6) {
      const k = Math.PI - Math.acos((L1 * L1 + L2 * L2 - h * h) / (2 * L1 * L2)), J = L1 * L2 * Math.sin(k) / h;
      const u = Math.min(1, Math.max(0, (zone + .06 - (h - HF)) / .06)), c = t >= delay ? c1 + (c2 - c1) * u : 0, q = c * v / J + fr;
      T = Math.max(T, q); v = Math.max(0, v + (m * G - q / J) / (m + I / J ** 2) * dt);
      if (log && n++ % 8 === 0) path.push([t, h, v]);
      h -= v * dt; t += dt;
    }
    if (log) path.push([t, HF, v]);
    return { t, v, T, path, fall: h > HF };
  };
  const ok = r => !r.fall && r.t >= lim.tMin && r.t <= lim.tMax && r.v <= lim.v && r.T <= lim.T;
  // Cent cas tirés une fois pour toutes : charge, température, frottement, posture, retard, élan
  let s = 7; const rnd = (a, b) => { s = (s * 16807) % 2147483647; return a + (b - a) * s / 2147483647; };
  for (let i = 0; i < 20; i++) rnd(0, 1);
  const cases = Array.from({ length: 100 }, () => ({ m: rnd(40, 53), k: rnd(.72, 1.1), fr: rnd(2, 12), h0: rnd(.74, .776), delay: rnd(.005, .03), v0: rnd(0, .15) }));
  const many = (c1, c2, zone) => cases.map(c => ok(run(c.m, c1 * c.k, c2 * c.k, { ...c, zone })));
  // Genou en avant de la ligne hanche-cheville, pour le dessin
  const knee = h => { const a = (L2 * L2 - L1 * L1 + h * h) / (2 * h); return [Math.sqrt(Math.max(0, L2 * L2 - a * a)), a]; };
  return { run, many, ok, knee, lim, H0, HF };
})();
