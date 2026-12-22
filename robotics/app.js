{
const $ = id => document.getElementById(id), D = window.D, RB = window.RB;
const nf = new Intl.NumberFormat('fr-FR'), eur = v => nf.format(Math.round(v)) + ' €', k = v => nf.format(Math.round(v / 1000)) + ' k€', me = v => (v < 0 ? '−' : '') + Math.abs(v / 1e6).toFixed(1).replace('.', ',') + ' M€', dec = (v, n = 1) => v.toFixed(n).replace('.', ',');
const html = (id, arr, f) => $(id).innerHTML = arr.map(f).join('');
const press = (box, b) => box.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
const seg = (id, items, cur, fn) => { html(id, items, ([v, l]) => `<button data-x="${v}" aria-pressed="${v === cur}">${l}</button>`); $(id).onclick = e => { const b = e.target.closest('button'); if (b) { press($(id), b); fn(b.dataset.x); } }; };
const toast = t => { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 2200); };
const meter = (n, of, exp) => `<span class="meter${exp ? ' exp' : ''}" role="img" aria-label="${n} sur ${of}">${'<i class="on"></i>'.repeat(n)}${'<i></i>'.repeat(of - n)}</span>`;
const mod = id => D.modules.find(m => m[0] === id);
const table = (head, rows, right = [], cls = 'stack') => `<table class="${cls}"><thead><tr>${head.map((h, i) => `<th class="${right.includes(i) ? 'r' : ''}">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => `<td data-l="${head[i].replace(/<[^>]*>/g, '')}" class="${right.includes(i) ? 'r' : ''}">${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;

/* ---------- état ---------- */
const typeCfg = id => { const r = D.range.find(x => x.id === id); return { type: id, plat: r.plat, env: r.env, mods: [...r.mods], equip: id === 'sport' ? ['bat2'] : [], ai: ['nav', 'voice', ...(id === 'sport' ? ['pose'] : []), ...(['care', 'senior'].includes(id) ? ['alert'] : []), ...(id === 'indus' ? ['fleet', 'obj'] : []), ...(id === 'one' ? ['obj'] : [])], safe: id === 'edu' ? ['slow', 'shut', 'cliff'] : ['cliff', 'shut', ...(id === 'indus' ? ['s3d', 'remote'] : [])], net: id === 'edu' ? 'local' : ['care', 'senior'].includes(id) ? '5g' : 'site', shell: r.shell }; };
const S = { c: typeCfg('one'), biz: null, t0: '2027-03', shell: '#f3f6f9' };
const undo = [], KEY = 'ripose-robotics-1';
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (_) {} };
const valid = s => s && s.c && D.range.some(r => r.id === s.c.type) && ['mods', 'equip', 'ai', 'safe'].every(a => Array.isArray(s.c[a])) && D.net.some(n => n[0] === s.c.net) && ['P1', 'P2', 'P3'].includes(s.c.plat);

/* ---------- navigation ---------- */
const pages = [['showroom', 'Showroom'], ['modele', 'Modèle 3D'], ['humanoide', 'Humanoïde'], ['fonctions', 'Fonctionnalités'], ['configurateur', 'Configurateur'], ['architecture', 'Architecture'], ['gamme', 'Gamme'], ['industrialisation', 'Industrialisation'], ['business', 'Business'], ['roadmap', 'Roadmap'], ['phase1', 'Phase 1'], ['conformite', 'Conformité']];
html('nav', pages, ([i, l]) => `<a href="#${i}">${l}</a>`);
const lab = { plat: 'P1', mods: ['m1', 'm4'], sel: null, shell: '#f3f6f9' };
const cfg3 = c => ({ plat: c.plat, mods: c.mods, shell: c.shell });
function route(first) {
  const id = pages.some(p => p[0] === location.hash.slice(1)) ? location.hash.slice(1) : 'showroom';
  for (const [p] of pages) $(p).hidden = p !== id;
  document.querySelectorAll('#nav a').forEach(a => { const on = a.hash === '#' + id; on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); if (on) $('nav').scrollLeft = a.offsetLeft - $('nav').offsetLeft - 60; });
  if (first !== true) scrollTo(0, 0);
  RB.hi(null); RB.mode('ext'); RB.explode(0);
  if (id === 'showroom') { RB.host($('stage-hero'), { auto: true }); RB.show({ plat: 'P1', mods: ['m1', 'm4'], shell: S.shell }); RB.view('trois'); RB.host($('stage-hero'), { auto: true }); }
  else if (id === 'modele') { RB.host($('stage-lab'), { pick: pickPart, tag: $('tag') }); showLab(); RB.view('trois'); RB.mode(document.querySelector('#skinmode [aria-pressed=true]').dataset.m); RB.explode($('explode').value / 100); if (lab.sel) RB.hi(lab.sel); }
  else if (id === 'configurateur') { RB.host($('stage-conf')); RB.show(cfg3(S.c)); RB.view('trois'); }
  else RB.host(null);
  if (id === 'gamme') drawRange();
  huma(id === 'humanoide');
}

/* ---------- repli sans WebGL ---------- */
const flat = (p = 'P1') => { const [w, h, b] = { P1: [54, 138, 24], P2: [42, 98, 19], P3: [72, 138, 30] }[p], x = 60 - w / 2, y = 146 - h, a = w * .42; return `<svg viewBox="0 0 120 152" role="img" aria-label="Schéma de face du robot"><path d="M${60 - a + 3} ${146 - b}V${y + a}a${a - 3} ${a - 3} 0 0 1 ${2 * a - 6} 0V${146 - b}" fill="none" stroke="#0b2a63" stroke-width="7"/><rect x="${x}" y="${143 - b}" width="${w}" height="${b - 2}" rx="8" fill="#f3f6f9" stroke="#0b2a63"/><rect x="${60 - a + 9}" y="${y + 11}" width="${2 * a - 18}" height="16" rx="7" fill="#05080f"/><path d="M55 ${y + 16}v6M65 ${y + 16}v6" stroke="#a9dcff" stroke-width="2.4" stroke-linecap="round"/><rect x="${60 - a + 9}" y="${y + 36}" width="${2 * a - 18}" height="19" rx="2" fill="#cfe6f8" stroke="#0b2a63"/><rect x="${60 - a + 9}" y="${y + 62}" width="${2 * a - 18}" height="${Math.max(8, 78 - b - y - 0 + (p === 'P2' ? 0 : 0))}" rx="3" fill="#0b2a63"/></svg>`; };
const shot = (c, y, p, w, h, alt) => RB.ok ? `<img alt="${alt}" width="${w}" height="${h}" src="${RB.snap(c, y, p, w, h)}">` : flat(c.plat);

/* ---------- showroom ---------- */
function finish(h) { S.shell = h; const f = D.finishes.find(x => x[1] === h) || D.finishes[0]; $('fin-n').textContent = `${f[0]}. ${f[2]}`; document.querySelectorAll('#finishes button').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === h)); }
function trio() { const c = { plat: 'P1', mods: ['m1', 'm4'], shell: S.shell }; $('trio').innerHTML = [['Face', 0, .03], ['Profil', Math.PI / 2, .03], ['Trois-quarts', -.65, .12]].map(([l, y, p]) => `<figure>${shot(c, y, p, 640, 860, 'RIPOSE ONE, vue ' + l.toLowerCase())}<figcaption>${l}</figcaption></figure>`).join(''); }
html('finishes', D.finishes, ([n, h]) => `<button data-c="${h}" aria-label="${n}"><i style="background:${h}"></i></button>`);
$('finishes').onclick = e => { const b = e.target.closest('button'); if (!b) return; finish(b.dataset.c); save(); RB.show({ plat: 'P1', mods: ['m1', 'm4'], shell: S.shell }); trio(); };
html('keys', D.keySpecs, ([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`);
html('palette', [['Blanc craie', '#f3f6f9', 'Carters. Mat, lavable.', 0], ['Bleu profond', '#0b2a63', 'Intérieur de l’arche, modules techniques.', 1], ['Bleu clair', '#8cc4ee', 'Lumière d’état, surfaces à toucher.', 0], ['Gris métallisé', '#a3adb8', 'Aluminium apparent : axes, rails.', 0], ['Rouge', '#c01f28', 'Réservé à l’arrêt d’urgence.', 1]], ([n, h, t, d]) => `<div style="background:${h};color:${d ? '#fff' : '#0a1f44'}"><b>${n}</b>${h.toUpperCase()}<br>${t}</div>`);

/* ---------- modèle 3D ---------- */
function showLab() { RB.show({ plat: lab.plat, mods: lab.mods, shell: lab.shell }); }
function pickPart(id) {
  if (id === 'rails' && !RB.has('rails')) id = null;
  lab.sel = id; RB.hi(id); const p = D.parts.find(x => x[0] === id), m = !p && mod(id);
  $('tag').textContent = p ? p[1] : m ? m[1] : id === 'blank' ? 'Panneau de baie' : '';
  $('info').innerHTML = p ? `<h3>${p[1]}</h3><small>${p[2]}</small><p>${p[3]}</p><p>${p[4]}</p><p class="fine">À vérifier : ${p[5]}</p>` : m ? `<h3>Module ${m[1].toLowerCase()}</h3><small>${m[2]}</small><p>${m[9]}</p>` : id === 'blank' ? '<h3>Panneau de baie</h3><p>Ferme la baie lorsqu’aucun module n’est installé.</p>' : '<h3>Aucune pièce sélectionnée</h3><p>Touchez le robot, ou choisissez un composant plus bas. Le mode écorché révèle la batterie, le calculateur et l’automate de sécurité.</p>';
}
const baySet = ['m4', 'm7', 'm8', 'm9'];
function sheet(id) {
  const m = mod(id), p3 = lab.plat === 'P3', ok = m[14].includes(lab.plat);
  press($('modlist'), document.querySelector(`#modlist [data-id=${id}]`));
  $('modsheet').innerHTML = `<h3>${m[1]}</h3><p>${m[9]}</p>${ok ? '' : `<p class="fine">Non compatible avec le châssis affiché : le modèle est repassé sur ${D.plats[m[14][0]][0].toLowerCase()}.</p>`}<dl class="kv"><div><dt>Matériaux</dt><dd>${m[10]}</dd></div><div><dt>Capteurs</dt><dd>${m[11]}</dd></div><div><dt>Mécanismes</dt><dd>${m[12]}</dd></div><div><dt>Contraintes de sécurité</dt><dd>${m[13]}</dd></div><div><dt>Complexité</dt><dd>${meter(m[8], 5, m[8] === 5)}</dd></div><div><dt>Coût industriel estimatif</dt><dd>${m[7]}</dd></div><div><dt>Masse et puissance</dt><dd>${m[3] ? dec(m[3]) + ' kg, ' + m[4] + ' W' : 'Fixée au sol, 600 W en charge'}</dd></div><div><dt>Compatibilité</dt><dd>${m[14].map(x => D.plats[x][0]).join(', ')}</dd></div></dl>`;
}
html('modlist', D.modules, m => `<button data-id="${m[0]}" aria-pressed="false">${m[1]}<small>${m[2]}</small></button>`);
$('modlist').onclick = e => { const b = e.target.closest('button'); if (!b) return; const id = b.dataset.id, m = mod(id); sheet(id);
  if (!m[14].includes(lab.plat)) { lab.plat = m[14][0]; $('labplat').value = lab.plat; }
  lab.mods = id === 'm9' ? ['m9'] : ['m1', ...(baySet.includes(id) || id === 'm1' ? [] : ['m4'])]; if (!lab.mods.includes(id)) lab.mods.push(id); if (lab.plat === 'P2') lab.mods = lab.mods.filter(x => x !== 'm4');
  showLab(); RB.view(id === 'm2' ? 'dos' : 'trois'); pickPart(id); };
$('skinmode').onclick = e => { const b = e.target.closest('button'); if (b) { press($('skinmode'), b); RB.mode(b.dataset.m); } };
$('explode').oninput = e => RB.explode(e.target.value / 100);
$('labplat').onchange = e => { lab.plat = e.target.value; if (!e.isTrusted && $('modele').hidden) return; lab.mods = lab.plat === 'P2' ? ['m9'] : ['m1', 'm4']; showLab(); pickPart(null); };
seg('faces', [['calme', 'Attentif'], ['ecoute', 'Écoute'], ['joie', 'Accueil'], ['repos', 'Repos'], ['alerte', 'Alerte']], 'calme', v => RB.face(v));
document.querySelector('#stage-lab .pad').onclick = e => { const b = e.target.closest('button'); if (!b) return; b.dataset.v ? RB.view(b.dataset.v) : RB.zoom(+b.dataset.z); };
html('partchips', D.parts, p => `<button data-id="${p[0]}">${p[1]}</button>`);
$('partchips').onclick = e => { const b = e.target.closest('button'); if (!b) return; const id = b.dataset.id;
  if (id === 'deck' && lab.plat !== 'P3') { lab.plat = $('labplat').value = 'P3'; lab.mods = ['m1']; showLab(); } else if (id !== 'deck' && !RB.has(id)) { lab.plat = $('labplat').value = 'P1'; lab.mods = ['m1', 'm4']; showLab(); }
  if (['battery', 'compute', 'safety', 'drive', 'rails', 'caster'].includes(id)) { press($('skinmode'), document.querySelector('[data-m=xray]')); RB.mode('xray'); }
  RB.view(id === 'spine' ? 'dos' : 'trois'); pickPart(id); $('stage-lab').scrollIntoView({ block: 'start', behavior: 'smooth' }); };

/* ---------- fonctionnalités ---------- */
const F = { cat: 'all', trl: 'all' };
const mat = t => t >= 8 ? ['ok', 'Disponible'] : t >= 6 ? ['mid', 'À intégrer'] : ['exp', 'Expérimental'];
function feats() {
  const q = $('fsearch').value.trim().toLowerCase(), l = D.feats.filter(f => (F.cat === 'all' || f[0] === F.cat) && (F.trl === 'all' || mat(f[7])[0] === F.trl) && (!q || f.join(' ').toLowerCase().includes(q)));
  $('fcount').textContent = l.length ? `${l.length} fonction${l.length > 1 ? 's' : ''} affichée${l.length > 1 ? 's' : ''}. Ouvrez-en une pour lire matériel, logiciel et limites.` : 'Aucune fonction ne correspond. Élargissez la recherche.';
  $('feats').innerHTML = l.map(f => `<details><summary><b>${f[1]}</b><span>${meter(f[7], 9, f[7] < 6)}</span><span>${f[2]}</span></summary><dl><dt>Maturité</dt><dd>${mat(f[7])[1]}, niveau ${f[7]} sur 9</dd><dt>Utilité</dt><dd>${f[3]}</dd><dt>Publics</dt><dd>${f[4]}</dd><dt>Matériel</dt><dd>${f[5]}</dd><dt>Logiciel</dt><dd>${f[6]}</dd><dt>Limites</dt><dd>${f[8]}</dd></dl></details>`).join('');
}
seg('fcat', [['all', 'Toutes'], ...Object.entries(D.cats)], 'all', v => { F.cat = v; feats(); });
seg('ftrl', [['all', 'Toute maturité'], ['ok', 'Disponible, 8 à 9'], ['mid', 'À intégrer, 6 à 7'], ['exp', 'Expérimental, 5 et moins']], 'all', v => { F.trl = v; feats(); });
$('fsearch').oninput = feats; feats();
html('frontier', D.frontier, ([a, b, c], i) => `<div class="${i === 3 ? 'last' : ''}"><h3>${a}</h3>${b}<small>${c}</small></div>`);
html('gens', D.gens, ([n, a, u, p]) => `<div><h3>${n}</h3><p class="note">${a}</p><ul>${u.map(x => `<li>${x}</li>`).join('')}</ul><b>Protections</b><ul>${p.map(x => `<li>${x}</li>`).join('')}</ul></div>`);

/* ---------- coûts ---------- */
const bomSum = i => D.bom.reduce((s, b) => s + b[2 + i], 0);
const scenCost = i => { const s = D.scen[i], mat = bomSum(i), lab = s.h * s.rate, test = s.th * s.rate, sub = mat + lab + test + s.tool, prov = sub * s.prov; return { mat, lab, test, tool: s.tool, prov, tot: sub + prov }; };
const unit = q => { const a = Math.log(scenCost(1).tot), b = Math.log(scenCost(2).tot), x = Math.max(-.25, Math.min(1, Math.log(q / 100) / Math.log(20))); return Math.exp(a + (b - a) * x); };

/* ---------- configurateur ---------- */
const BASE = { P1: { m: [[52, .14], [11, .75], [2.4, 1.16], [5, .35], [7.6, .5]], wh: 1536, w: 82, c: 0, half: .21, pay: 20, py: .5, v: .8 }, P2: { m: [[23, .11], [5, .52], [1.8, .82], [4.2, .36]], wh: 920, w: 62, c: -10500, half: .16, pay: 5, py: .4, v: .5 }, P3: { m: [[146, .17], [13, .78], [2.4, 1.16], [13.6, .4]], wh: 3070, w: 132, c: 9800, half: .29, pay: 150, py: .5, v: .8 } };
const pickItems = c => [...D.modules.filter(m => c.mods.includes(m[0])).map(m => ({ n: m[1], m: m[3], w: m[4], h: c.plat === 'P2' ? m[5] * .72 : m[5], c: m[6] })), ...D.equip.filter(e => c.equip.includes(e[0])).map(e => ({ n: e[1], m: e[2], w: e[3], h: .14, c: e[4] })), ...D.ai.filter(e => c.ai.includes(e[0])).map(e => ({ n: e[1], m: e[2], w: e[3], h: .3, c: e[4] })), ...D.safe.filter(e => c.safe.includes(e[0])).map(e => ({ n: e[1], m: e[2], w: e[3], h: .5, c: e[4] })), ...D.net.filter(e => c.net === e[0]).map(e => ({ n: e[1], m: .1, w: e[3], h: .3, c: e[4] }))];
function calc(c) {
  const B = BASE[c.plat], it = pickItems(c); let m = 0, mh = 0, w = B.w, x = 0;
  for (const [a, h] of B.m) { m += a; mh += a * h; } for (const i of it) { m += i.m; mh += i.m * i.h; w += i.w; x += i.c; }
  x -= c.mods.includes('m1') ? mod('m1')[6] : 0; // écran déjà compté dans la nomenclature de base
  const pay = Math.max(0, B.pay - (c.mods.includes('m3') ? 10 : 0) - (c.mods.includes('m7') || c.mods.includes('m9') ? B.pay - 2 : 0)), mt = m + pay, cg = (mh + pay * B.py) / mt, tip = Math.atan(B.half / cg) * 180 / Math.PI;
  const v = c.safe.includes('slow') ? .3 : c.mods.includes('m2') ? .4 : B.v, wh = c.equip.includes('bat2') ? B.wh * 1.5 : B.wh, drive = 18 + mt * .08, P = w + drive;
  const cost = scenCost(1).tot + B.c * 1.1 + x * 1.18, price = Math.round(cost / .74 / 500) * 500;
  return { m, pay, cg, tip, v, wh, P, h: wh * .8 / P, stop: v * .25 + v * v / 2, cost, price };
}
function alerts(c, r) {
  const a = [], g = [], has = x => c.mods.includes(x);
  const kids = c.env === 'École' || c.type === 'edu', care = ['Hôpital', 'EHPAD'].includes(c.env);
  if (has('m2')) a.push('L’appui à la marche est une fonction de recherche. Vente impossible avant évaluation clinique et, probablement, marquage CE médical.');
  if (has('m3') && kids) a.push('Bras déconseillés à proximité d’enfants. Retirez-les pour cet environnement.');
  if (has('m3') && c.env === 'Domicile') a.push('Bras à domicile : manipulation non fiable à ce jour, usage en laboratoire uniquement.');
  if (c.ai.includes('vla')) a.push('Manipulation apprise : niveau de maturité 4. Interdite en présence du public.');
  if (has('m6') && c.env !== 'Usine') a.push('Nettoyage : à programmer hors présence du public, sol mouillé balisé.');
  if (kids && !c.safe.includes('slow')) a.push('Ajoutez le bridage à 0,3 m/s pour un lieu accueillant des enfants.');
  if (kids && c.net !== 'local') a.push('Données de mineurs : le mode local est recommandé.');
  if (['EHPAD', 'Hôpital', 'Domicile'].includes(c.env) && !c.ai.includes('alert')) a.push('Sans alerte vers un humain, limitez le robot aux usages collectifs ou logistiques : aucun suivi individuel.');
  if (c.ai.includes('alert') && c.net === 'local') a.push('L’alerte à distance ne peut pas partir en mode local. Choisissez un réseau.');
  if (c.ai.includes('fleet') && c.net === 'local') a.push('La gestion de flotte exige au moins le réseau du site.');
  if (!c.safe.includes('cliff')) a.push('Sans détection de vide renforcée, interdisez les zones proches d’un escalier.');
  if (c.env === 'Usine' && c.plat !== 'P3') a.push('Pour une usine, le châssis industriel est mieux adapté.');
  if (c.plat === 'P3' && ['Domicile', 'École'].includes(c.env)) a.push('Châssis industriel trop lourd pour ce lieu.');
  if (r.h < 6) a.push('Autonomie inférieure à 6 h : prévoyez la batterie renforcée ou la station de recharge.');
  if (r.tip < 20) a.push('Angle de basculement inférieur à la cible de 20°. Configuration à refuser sans lest.');
  g.push('Machines (UE) 2023/1230', c.plat === 'P3' ? 'ISO 3691-4 et EN ISO 13849-1' : 'ISO 13482 et EN ISO 13849-1', 'IA : informer que l’on parle à une machine', 'Cyber-résilience (UE) 2024/2847');
  g.push(kids || care || c.ai.includes('pose') || c.env === 'Domicile' ? 'RGPD avec analyse d’impact préalable' : 'RGPD, analyse d’impact à évaluer');
  if (has('m2')) g.push('Dispositifs médicaux (UE) 2017/745, qualification à trancher');
  if (r.wh > 2000) g.push('Batterie de plus de 2 kWh : passeport numérique à partir de février 2027');
  if (care && ['cloud', '5g'].includes(c.net)) g.push('Hébergement certifié HDS si des données de soin sont concernées');
  return { a, g };
}
const groups = [['type', 'Type de robot', () => D.range.map(r => [r.id, r.n.replace('RIPOSE ', '')]), 1], ['env', 'Environnement', () => D.env.map(e => [e, e]), 1], ['mods', 'Modules', () => D.modules.map(m => [m[0], m[1]])], ['equip', 'Équipements', () => D.equip.map(e => [e[0], e[1]])], ['ai', 'Capacités d’IA', () => D.ai.map(e => [e[0], e[1]])], ['safe', 'Options de sécurité', () => D.safe.map(e => [e[0], e[1]])], ['net', 'Connectivité', () => D.net.map(e => [e[0], e[1]]), 1], ['shell', 'Finition', () => D.finishes.map(f => [f[1], f[0]]), 1]];
let last = null;
function drawConf(only3d) {
  const c = S.c, r = calc(c), { a, g } = alerts(c, r), R = D.range.find(x => x.id === c.type), net = D.net.find(n => n[0] === c.net);
  $('cform').innerHTML = groups.map(([key, l, items, one]) => `<fieldset><legend>${l}</legend><div class="opt" data-g="${key}">${items().map(([v, n]) => { const on = one ? c[key] === v : c[key].includes(v), off = key === 'mods' && !mod(v)[14].includes(c.plat); return `<button type="button" id="o-${key}-${v.replace(/\W/g, '')}" data-v="${v}" aria-pressed="${on}" ${off ? `disabled title="Incompatible avec le châssis ${D.plats[c.plat][0].toLowerCase()}"` : ''}>${n}${key === 'type' ? '' : ''}</button>`; }).join('')}</div>${key === 'mods' ? '<p class="note">Un seul module de baie à la fois. Bras et poignées partagent les montants. Les modules grisés ne vont pas sur ce châssis.</p>' : key === 'net' ? `<p class="note">${net[2]}</p>` : ''}</fieldset>`).join('');
  const rows = [['Châssis', D.plats[c.plat][0]], ['Dimensions', D.plats[c.plat][1]], ['Masse à vide', nf.format(Math.round(r.m)) + ' kg'], ['Charge utile restante', nf.format(r.pay) + ' kg'], ['Vitesse en présence', dec(r.v) + ' m/s'], ['Distance d’arrêt', dec(r.stop, 2) + ' m'], ['Puissance moyenne', Math.round(r.P) + ' W'], ['Autonomie calculée', dec(r.h) + ' h'], ['Angle de basculement', Math.round(r.tip) + '°'], ['Coût de revient', k(r.cost)]];
  const names = [...c.mods.map(m => mod(m)[1]), ...D.equip.filter(e => c.equip.includes(e[0])).map(e => e[1])];
  $('fiche').innerHTML = `<h2>${R.n}</h2><p>${c.env}. ${names.length ? names.join(', ') + '.' : 'Aucun module.'}</p><p class="price">${eur(r.price)}</p><p class="note">Prix indicatif hors taxes, petite série. Hypothèse, pas une offre.</p><dl>${rows.map(([x, y]) => `<div><dt>${x}</dt><dd>${y}</dd></div>`).join('')}</dl>${a.length ? `<h3>À corriger ou à surveiller</h3><ul class="warn">${a.map(x => `<li>${x}</li>`).join('')}</ul>` : '<h3>Aucune incompatibilité relevée</h3>'}<h3>Textes à étudier</h3><ul>${g.map(x => `<li>${x}</li>`).join('')}</ul><button class="btn" id="copy">Copier la fiche</button>`;
  last = [`${R.n} — fiche de configuration (hypothèses, non contractuel)`, `Environnement : ${c.env}`, `Modules et équipements : ${names.join(', ') || 'aucun'}`, `IA : ${D.ai.filter(e => c.ai.includes(e[0])).map(e => e[1]).join(', ') || 'aucune'}`, `Sécurité : ${D.safe.filter(e => c.safe.includes(e[0])).map(e => e[1]).join(', ') || 'équipement de base'}`, `Connectivité : ${net[1]}`, `Finition : ${(D.finishes.find(f => f[1] === c.shell) || D.finishes[0])[0]}`, ...rows.map(x => x.join(' : ')), `Prix indicatif HT : ${eur(r.price)}`, a.length ? 'Points à traiter :\n- ' + a.join('\n- ') : '', 'Textes à étudier :\n- ' + g.join('\n- ')].filter(Boolean).join('\n');
  $('undo').disabled = !undo.length; $('undo').style.opacity = undo.length ? 1 : .45;
  if (!$('configurateur').hidden) RB.show(cfg3(c));
}
const push = () => { undo.push(JSON.stringify(S.c)); if (undo.length > 40) undo.shift(); };
$('cform').onclick = e => { const b = e.target.closest('button'); if (!b) return; const key = b.parentNode.dataset.g, v = b.dataset.v, id = b.id, c = S.c; push();
  if (key === 'type') S.c = typeCfg(v); else if (['env', 'net', 'shell'].includes(key)) c[key] = v;
  else { const on = c[key].includes(v); c[key] = c[key].filter(x => x !== v); if (!on) { if (key === 'mods') { const sets = [baySet, ['m2', 'm3'], ['m1', 'm9']]; const out = sets.filter(s => s.includes(v)).flat(); const gone = c.mods.filter(x => out.includes(x)); c.mods = c.mods.filter(x => !out.includes(x)); if (gone.length) toast(`${gone.map(x => mod(x)[1]).join(', ')} : retiré, même emplacement`); } c[key].push(v); } }
  drawConf(); save(); $(id) && $(id).focus({ preventScroll: true }); };
$('undo').onclick = () => { if (undo.length) { S.c = JSON.parse(undo.pop()); drawConf(); save(); } };
$('reset').onclick = () => { push(); S.c = typeCfg(S.c.type); drawConf(); save(); };
$('fiche').onclick = async e => { if (e.target.id !== 'copy') return; try { await navigator.clipboard.writeText(last); toast('Fiche copiée'); } catch (_) { const t = document.createElement('textarea'); t.value = last; t.rows = 12; t.readOnly = true; t.style.cssText = 'width:100%;margin-top:12px;font-size:16px'; t.setAttribute('aria-label', 'Fiche à copier'); e.target.replaceWith(t); t.select(); } };

/* ---------- architecture ---------- */
const N = { mic: [0, 0, 'Microphones'], asr: [1, 0, 'Voix vers texte'], llm: [2, 0, 'Dialogue|et intention'], guard: [3, 0, 'Garde-fous'], tts: [4, 0, 'Écran, voix,|visage'], cam: [0, 1, 'Caméras,|profondeur'], per: [1, 1, 'Perception'], map: [2, 1, 'Carte et zones'], plan: [3, 1, 'Planificateur|de missions'], app: [4, 1, 'Superviseur|et applications'], lid: [0, 2, 'Télémètres,|inertie, codeurs'], slam: [1, 2, 'Localisation'], nav: [2, 2, 'Navigation'], mot: [3, 2, 'Contrôle moteur'], act: [4, 2, 'Moteurs, bras'], scan: [0, 3, 'Scrutateurs,|ceinture tactile'], plc: [2, 3, 'Automate|de sécurité'], sto: [3, 3, 'Coupure|du couple'], brk: [4, 3, 'Freins'], estop: [0, 4, 'Arrêts d’urgence'] };
const E = [['mic', 'asr', 'son'], ['asr', 'llm', 'texte'], ['llm', 'guard', 'projet'], ['guard', 'tts', 'réponse'], ['guard', 'plan', 'action'], ['cam', 'per', 'images'], ['per', 'map', 'objets'], ['map', 'plan', 'lieux'], ['plan', 'app', 'état'], ['map', 'nav', 'zones'], ['plan', 'nav', ''], ['lid', 'slam', 'mesures'], ['slam', 'nav', 'position'], ['nav', 'mot', 'vitesse'], ['mot', 'act', 'courant'], ['scan', 'plc', 'double canal'], ['estop', 'plc', 'double canal'], ['plc', 'sto', 'autorise'], ['sto', 'brk', 'libère'], ['sto', 'mot', 'coupe']];
function flow(i) {
  const f = D.flows[i], on = f[2].map(s => s[0]), W = 140, H = 50, X = c => 5 + c * 212, Y = r => 14 + r * 96;
  let s = '<defs><marker id="ar" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" style="fill:var(--ti);stroke:none"/></marker></defs>';
  for (const [a, b, l] of E) { const [c1, r1] = N[a], [c2, r2] = N[b], x1 = X(c1), y1 = Y(r1), x2 = X(c2), y2 = Y(r2), m = 'marker-end="url(#ar)"';
    if (r1 === r2) s += `<line x1="${x1 + W}" y1="${y1 + H / 2}" x2="${x2 - 3}" y2="${y2 + H / 2}" ${m}/><text class="lbl" x="${(x1 + W + x2) / 2}" y="${y1 + H / 2 - 7}">${l}</text>`;
    else if (c1 === c2) { const dn = r2 > r1; s += `<line x1="${x1 + W / 2}" y1="${dn ? y1 + H : y1}" x2="${x1 + W / 2}" y2="${dn ? y2 - 3 : y2 + H + 3}" ${m}/><text class="lbl" x="${x1 + W / 2 + 28}" y="${(y1 + y2 + H) / 2 + 4}">${l}</text>`; }
    else if (a === 'estop') s += `<path d="M${x1 + W} ${y1 + H / 2}H${x2 + W / 2}V${y2 + H + 3}" ${m}/><text class="lbl" x="${x1 + W + 60}" y="${y1 + H / 2 - 7}">${l}</text>`;
    else s += `<path d="M${x1 + 24} ${y1 + H}V${y1 + H + 22}H${x2 + W - 20}V${y2 - 3}" ${m}/>`; }
  for (const [id, [c, r, t]] of Object.entries(N)) { const n = on.indexOf(id), L = t.split('|'), x = X(c), y = Y(r); s += `<g class="n ${r > 2 ? 'safe' : ''} ${n >= 0 ? 'on' : ''}"><rect x="${x}" y="${y}" width="${W}" height="${H}" rx="8"/>${L.map((q, j) => `<text x="${x + W / 2}" y="${y + H / 2 + 5 + (j - (L.length - 1) / 2) * 17}">${q}</text>`).join('')}</g>${n >= 0 ? `<circle cx="${x + 4}" cy="${y + 2}" r="11" style="fill:var(--act)"/><text x="${x + 4}" y="${y + 7}" style="fill:var(--actink);font-weight:700;font-size:13px">${n + 1}</text>` : ''}`; }
  s += `<text class="lbl" style="text-anchor:end" x="995" y="${Y(4) + 30}">En teinte rouge : chaîne de sécurité indépendante de l’IA</text>`;
  $('flow').innerHTML = s; $('flowcap').innerHTML = `<p><b>${f[1]}</b></p><ol>${f[2].map(x => `<li>${x[1]}</li>`).join('')}</ol>`;
}
seg('flowbtn', D.flows.map((f, i) => [String(i), f[0]]), '0', v => flow(+v)); flow(0);
function dims(p) {
  const [w, d, h, b, aw] = { P1: [540, 620, 1380, 240, 460], P2: [420, 460, 980, 190, 380], P3: [720, 1020, 1380, 300, 520] }[p], az = { P1: -40, P2: -20, P3: -380 }[p], q = .27, G = 420, a = 'marker-start="url(#d1)" marker-end="url(#d1)"', st = 'fill="none" stroke="currentColor" stroke-width="1.8"', dl = 'stroke="currentColor" stroke-width="1"';
  const F = 230, P = 620, top = G - h * q, ax = aw * q / 2, t = 52 * q, hy = top + t + 22, sc = 450; const scr = G - h * .655 * q;
  const dimV = (x, y1, y2, l, s = -1) => `<line x1="${x}" y1="${y1}" x2="${x}" y2="${y2}" ${dl} ${a}/><text transform="translate(${x + s * 8} ${(y1 + y2) / 2}) rotate(-90)">${l}</text>`, dimH = (y, x1, x2, l) => `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" ${dl} ${a}/><text x="${(x1 + x2) / 2}" y="${y + 18}">${l}</text>`;
  const bx = (c, W) => `<rect x="${c - W * q / 2}" y="${G - b * q}" width="${W * q}" height="${b * q - 9}" rx="10" ${st}/><line x1="${c - W * q / 2 + 8}" x2="${c + W * q / 2 - 8}" y1="${G - 14}" y2="${G - 14}" style="stroke:var(--act)" stroke-width="2.5"/><circle cx="${c}" cy="${G - 100 * q * (p === 'P2' ? .75 : 1)}" r="${100 * q * (p === 'P2' ? .75 : 1)}" ${st} stroke-dasharray="4 3"/>`;
  $('dims').innerHTML = `<defs><marker id="d1" viewBox="0 0 8 8" refX="4" refY="4" markerWidth="7" markerHeight="7"><circle cx="4" cy="4" r="2.4" fill="currentColor"/></marker></defs><line x1="60" x2="850" y1="${G}" y2="${G}" ${dl}/>${bx(F, w)}<path d="M${F - ax} ${G - b * q}V${top + ax}a${ax} ${ax} 0 0 1 ${2 * ax} 0V${G - b * q}M${F - ax + t} ${G - b * q}V${top + ax}a${ax - t} ${ax - t} 0 0 1 ${2 * (ax - t)} 0V${G - b * q}" ${st}/><rect x="${F - ax + t + 7}" y="${hy}" width="${2 * (ax - t) - 14}" height="46" rx="20" ${st}/><path d="M${F - 12} ${hy + 17}v12M${F + 12} ${hy + 17}v12" style="stroke:var(--act)" stroke-width="4" stroke-linecap="round"/><rect x="${F - ax + t + 2}" y="${scr - 24}" width="${2 * (ax - t) - 4}" height="48" rx="4" ${st}/>${bx(P, d)}<rect x="${P + (az - 62) * q}" y="${top}" width="${125 * q}" height="${(h - b) * q}" rx="14" ${st}/><rect x="${P + (az + 70) * q - 2}" y="${scr - 24}" width="6" height="48" rx="2" transform="rotate(-11 ${P + (az + 70) * q} ${scr})" ${st}/><rect x="${P + (az + 63) * q}" y="${hy + 4}" width="12" height="38" rx="5" ${st}/>
  ${dimV(F - w * q / 2 - 42, top, G, nf.format(h))}${dimV(F + w * q / 2 + 34, G - b * q, G, b, 2.4)}${dimH(G + 16, F - w * q / 2, F + w * q / 2, w)}${dimH(G + 16, P - d * q / 2, P + d * q / 2, nf.format(d))}${dimV(P + d * q / 2 + 46, scr, G, 'axe écran ' + nf.format(Math.round(h * .655 / 10) * 10), 2.4)}<text x="${F}" y="${top - 14}">Face</text><text x="${P + az * q}" y="${top - 14}">Profil</text>`;
}
seg('dimbtn', [['P1', 'Arche'], ['P2', 'Compacte'], ['P3', 'Industrielle']], 'P1', dims); dims('P1');
const SL = { D: 'Documenté', E: 'Estimé', H: 'Hypothèse' };
html('specs', D.specs, ([t, l]) => `<div><h3>${t}</h3><dl>${l.map(([a, b, s]) => `<div><dt>${a}</dt><dd>${b}</dd><i class="st ${s}">${SL[s]}</i></div>`).join('')}</dl></div>`);
html('tests', D.tests, ([a, b]) => `<div><h3>${a}</h3><p>${b}</p></div>`);

/* ---------- gamme ---------- */
let ranged = false;
function drawRange() { if (ranged) return; ranged = true;
  html('range', D.range, (r, i) => { const P = D.plats[r.plat]; return `<article><div class="pic">${shot({ plat: r.plat, mods: r.mods, shell: r.shell, face: ['joie', 'calme', 'repos', 'joie', 'joie', 'calme', 'ecoute'][i] }, r.id === 'senior' ? 2.35 : i % 2 ? -.6 : .6, .1, 640, 760, r.n)}</div><div class="txt"><h2>${r.n}</h2><p>${r.s}</p><dl class="kv"><div><dt>Différence technique</dt><dd>${r.tech}</dd></div><div><dt>Approche commerciale</dt><dd>${r.com}</dd></div><div><dt>Châssis</dt><dd>${P[0]}, ${P[1]}</dd></div><div><dt>Masse du châssis et charge</dt><dd>${P[2]} sans module, charge jusqu’à ${P[3]}</dd></div><div><dt>Prix visé hors taxes</dt><dd>${r.price}</dd></div><div><dt>Première livraison visée</dt><dd>${r.first}</dd></div></dl><button class="btn small" data-id="${r.id}">Configurer ce modèle</button></div></article>`; });
  $('scale').innerHTML = [['P2', ['m9'], '#9ccbee', 71], ['P1', ['m1', 'm4'], '#f3f6f9', 100], ['P3', ['m1', 'm4'], '#a3adb8', 100]].map(([p, m, s, z]) => `<figure><div style="height:${z * 3.6}px;display:grid;justify-content:center"><div style="height:${z * 3.6}px;overflow:hidden;display:flex;align-items:flex-end">${shot({ plat: p, mods: m, shell: s }, 0, 0, 500, 600, D.plats[p][0]).replace('<img', '<img style="height:112%;margin-bottom:-6%;object-fit:contain"')}</div></div></figure>`).join('');
  $('scale').insertAdjacentHTML('afterend', `<div style="display:flex;gap:16px;text-align:center">${['P2', 'P1', 'P3'].map(p => `<p style="flex:1;margin-top:12px"><b>${D.plats[p][0]}</b><br><span class="note">${D.plats[p][1]}<br>${D.plats[p][2]}, charge ${D.plats[p][3]}</span></p>`).join('')}</div>`);
}
$('range').onclick = e => { const b = e.target.closest('button'); if (b) { push(); S.c = typeCfg(b.dataset.id); drawConf(); save(); location.hash = 'configurateur'; } };

/* ---------- industrialisation ---------- */
function scen(i) { const c = scenCost(i), s = D.scen[i], L = [['Composants et matières', c.mat, '--deep2'], ['Assemblage', c.lab], ['Étalonnage et essais', c.test], ['Outillage amorti', c.tool], ['Rebuts et garantie', c.prov]].filter(x => x[1]), col = ['light-dark(#0a2456,#8cc8f7)', 'light-dark(#0f57c0,#4f97dd)', 'light-dark(#6db1e8,#2f6cb8)', 'light-dark(#8b97a4,#8fa0b5)', 'light-dark(#c3ccd5,#4a5e7e)'];
  $('cost').innerHTML = `<p class="total">${eur(Math.round(c.tot / 100) * 100)}</p><p>par robot, pour ${s.q}. ${s.note}</p><div class="stack2">${L.map((x, j) => `<i style="width:${x[1] / c.tot * 100}%;background:${col[j]}"></i>`).join('')}</div><div class="leg">${L.map((x, j) => `<span><i style="background:${col[j]}"></i>${x[0]} : <b>${eur(x[1])}</b></span>`).join('')}</div>`;
  const cl = j => j === i ? ' cur' : '';
  $('bom').innerHTML = `<table class="stack"><thead><tr><th>Poste</th><th>Matériaux</th>${D.scen.map(x => `<th class="r">${x.n}</th>`).join('')}<th>Pistes à consulter</th></tr></thead><tbody>${D.bom.map(b => `<tr><td data-l="Poste"><b>${b[0]}</b></td><td data-l="Matériaux">${b[1]}</td>${[0, 1, 2].map(j => `<td class="r${cl(j)}" data-l="${D.scen[j].n}">${eur(b[2 + j])}</td>`).join('')}<td data-l="Pistes">${b[5]}</td></tr>`).join('')}</tbody><tfoot><tr><td data-l="Poste">Total composants</td><td></td>${[0, 1, 2].map(j => `<td class="r${cl(j)}" data-l="${D.scen[j].n}">${eur(bomSum(j))}</td>`).join('')}<td></td></tr></tfoot></table>`; }
seg('scenbtn', D.scen.map((s, i) => [String(i), `${s.n}, ${s.q}`]), '1', v => scen(+v)); scen(1);
html('fab', D.fab, ([a, b, c]) => `<li><b>${a}</b>${b}<small>${c}</small></li>`);
$('maint').innerHTML = table(['Échéance', 'Opération', 'Qui'], D.maint);
$('repair').innerHTML = D.repair.map(([a, b]) => `<h3>${a}</h3><p style="margin-bottom:16px">${b}</p>`).join('');

/* ---------- business ---------- */
const RD = D.phases.reduce((s, p) => s + p[3], 0) * 1e6;
const PRE = { Prudent: { v: 40, g: 60, p: 32, l: 45, r: 850, s: 90, f: 3.2 }, Central: { v: 70, g: 75, p: 34, l: 35, r: 990, s: 120, f: 4 }, Ambitieux: { v: 120, g: 95, p: 36, l: 30, r: 1090, s: 150, f: 5.5 } };
const SLI = [['v', 'Robots livrés la première année', 10, 300, 10, v => nf.format(v)], ['g', 'Croissance annuelle', 20, 200, 10, v => v + ' %'], ['p', 'Prix de vente moyen', 18, 60, 1, v => v + ' k€'], ['l', 'Part en location', 0, 100, 5, v => v + ' %'], ['r', 'Loyer mensuel, entretien compris', 400, 2000, 10, v => nf.format(v) + ' €'], ['s', 'Abonnement logiciel mensuel', 0, 400, 10, v => v + ' €'], ['f', 'Charges fixes de première année', 1, 12, .1, v => dec(+v) + ' M€']];
function biz() {
  const b = S.biz; let sold = 0, rent = 0, cash = -RD, Y = [], cum = [['R&D', cash]], be = null, co = [];
  for (let y = 1; y <= 7; y++) { const n = Math.round(b.v * Math.pow(1 + b.g / 100, Math.min(y - 1, 4)) * (y > 5 ? Math.pow(1.25, y - 5) : 1)), nr = Math.round(n * b.l / 100), ns = n - nr, u = unit(n), r0 = rent, s0 = sold; sold += ns; co.push(nr); rent += nr - (co[y - 6] || 0); // un robot loué sort du parc après 5 ans
    const avgR = (r0 + rent) / 2, avgS = (s0 + sold) / 2, sale = ns * b.p * 1e3, loc = avgR * b.r * 12, sub = (avgR + avgS) * b.s * 12, mnt = avgS * .08 * b.p * 1e3, rev = sale + loc + sub + mnt, cogs = n * u, svc = (avgR * 1100 + avgS * 900), fix = b.f * 1e6 * Math.pow(1.22, y - 1), net = rev - cogs - svc - fix; cash += net; if (be === null && net > 0) be = y; Y.push([y, n, sale, loc + sub + mnt, cogs + svc, fix, net, u]); cum.push(['An ' + y, cash]); }
  const lo = Math.min(...cum.map(c => c[1])), hi = Math.max(0, ...cum.map(c => c[1])), sp = hi - lo || 1, o = -lo / sp * 100, pay = cum.findIndex(c => c[1] >= 0);
  $('bizfind').textContent = `${be ? `L’exploitation devient positive en année ${be}.` : 'L’exploitation reste déficitaire sur sept ans.'} Besoin de financement cumulé : ${me(-lo)}.${pay > 0 ? ` Tout est remboursé en année ${pay}.` : ' L’investissement n’est pas remboursé en sept ans.'}`;
  $('chart').innerHTML = `<p class="note" style="margin-bottom:10px">Trésorerie cumulée en fin d’année, avant impôt, hors financement et besoin en fonds de roulement. Un robot loué quitte le parc après cinq ans.</p><div class="bars" style="--o:${o}%">${cum.map(([l, v]) => `<div><span>${l}</span><span class="z"><i class="${v < 0 ? 'neg' : ''}" style="${v < 0 ? `left:${(v - lo) / sp * 100}%;width:${-v / sp * 100}%` : `left:${o}%;width:${v / sp * 100}%`}"></i></span><b class="r">${me(v)}</b></div>`).join('')}</div>`;
  $('biztab').innerHTML = table(['Année', 'Robots livrés', 'Ventes', 'Revenus récurrents', 'Coûts de production et service', 'Charges fixes', 'Résultat de trésorerie', 'Coût de revient unitaire'], Y.map(r => ['An ' + r[0], nf.format(r[1]), me(r[2]), me(r[3]), me(-r[4]), me(-r[5]), me(r[6]), k(r[7])]), [1, 2, 3, 4, 5, 6, 7]);
  for (const s of SLI) { $('bz-' + s[0]).value = b[s[0]]; $('bv-' + s[0]).textContent = s[5](b[s[0]]); }
}
html('sliders', SLI, ([id, l, a, z, st]) => `<label for="bz-${id}"><span>${l}</span><b id="bv-${id}"></b></label><input type="range" id="bz-${id}" min="${a}" max="${z}" step="${st}">`);
$('sliders').oninput = e => { S.biz[e.target.id.slice(3)] = +e.target.value; press($('bizpre'), null); biz(); save(); };
seg('bizpre', Object.keys(PRE).map(x => [x, x]), 'Central', v => { S.biz = { ...PRE[v] }; biz(); save(); });
html('markets', D.markets, m => `<div><b>${m[1]}</b><h3>${m[0]}</h3><p>${m[2]}. Source : ${m[3]}.</p></div>`);
$('comps').className = 'hb'; { const v = [16800 / 1.2, 30000, 34000]; html('comps', D.comps, (c, i) => `<div><p><span>${c[0]}</span><span>${c[1]}</span></p><i class="${i === 2 ? 'me' : ''}" style="width:${v[i] / 340}%"></i><small class="fine">${c[2]}${i === 0 ? '. Barre ramenée hors taxes' : ''}</small></div>`); }
$('clients').innerHTML = table(['Client', 'Premier usage', 'Décideur', 'Point clé'], D.clients);
html('revs', D.revs, ([a, b]) => `<div><h3>${a}</h3><p>${b}</p></div>`);
html('strat', [['Prouver', 'Trois sites pilotes en France', 'Temps de marche épargné, mesuré avant et après'], ['Installer', 'Location de 36 mois, entretien compris', 'Hôpitaux, hôtels, résidences'], ['Étendre', 'Modules ajoutés au parc existant', 'Animation, bien-être, inspection'], ['Exporter', 'Benelux, Allemagne, Suisse', 'Avec un intégrateur local et les langues du pays']], ([a, b, c], i) => `<div style="background:var(--pane)"><h3>${a}</h3>${b}<small>${c}</small></div>`);

/* ---------- roadmap ---------- */
let ph = 0; const mon = m => { const [y, q] = S.t0.split('-').map(Number), d = new Date(y, q - 1 + m, 1); return d.toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' }); };
function gantt() { $('gantt').innerHTML = D.phases.map((p, i) => `<button data-i="${i}" aria-pressed="${i === ph}"><span>${i + 1}. ${p[0]}</span><span><i style="left:${p[1] / 60 * 100}%;width:${(p[2] - p[1]) / 60 * 100}%"></i></span></button>`).join('') + `<div class="axis"><span></span><div>${[0, 12, 24, 36, 48].map(m => `<span>${mon(m)}</span>`).join('')}</div></div>`;
  const p = D.phases[ph]; $('phase').innerHTML = `<h2>${p[0]}</h2><p>${mon(p[1])} à ${mon(p[2])}, soit ${p[2] - p[1]} mois. Budget indicatif de <b>${dec(p[3], 2)} M€</b> sur un programme de ${dec(RD / 1e6)} M€.</p><dl class="kv"><div><dt>Livrables</dt><dd>${p[4]}</dd></div><div><dt>Compétences</dt><dd>${p[5]}</dd></div><div><dt>Risque principal</dt><dd>${p[6]}</dd></div><div><dt>Critère de validation</dt><dd>${p[7]}</dd></div></dl>`; }
$('gantt').onclick = e => { const b = e.target.closest('button'); if (b) { ph = +b.dataset.i; gantt(); document.querySelector(`#gantt [data-i="${ph}"]`).focus({ preventScroll: true }); } };
$('t0').onchange = e => { if (/^\d{4}-\d\d$/.test(e.target.value)) { S.t0 = e.target.value; gantt(); save(); } };
html('protos', [['Maquette d’aspect', 'Mousse et impression 3D, échelle 1', 'Juger la présence, la hauteur, la peur ou la confiance'], ['Châssis lesté', 'Base roulante sans carter', 'Mesurer freinage, bruit et stabilité'], ['Prototype fonctionnel', 'Trois robots, sécurité complète', 'Essais en laboratoire, puis sites volontaires'], ['Présérie', 'Vingt robots sur outillage pilote', 'Prouver la répétabilité et le coût']], ([a, b, c]) => `<div><h3>${a}</h3>${b}<small>${c}</small></div>`);

/* ---------- phase 1 ---------- */
{ const P = D.p1, sc = u => u[1].reduce((s, n, i) => s + n * P.crit[i][1], 0) / 5, bar = (l, v, w, me, n) => `<div><p><span>${l}</span><span>${v}</span></p><i class="${me ? 'me' : ''}" style="width:${w}%"></i>${n ? `<small class="fine">${n}</small>` : ''}</div>`;
  html('p1picks', P.picks, u => `<div><h2>${u[0]}</h2><h3>${u[1]}</h3><p>${u[2]}</p><dl><dt>Modules</dt><dd>${u[3]}</dd><dt>Exclus au départ</dt><dd>${u[4]}</dd><dt>Mesure</dt><dd>${u[5]}</dd><dt>Cible</dt><dd><b>${u[6]}</b></dd><dt>On abandonne si</dt><dd>${u[7]}</dd></dl></div>`);
  html('p1score', P.uses, (u, i) => bar(u[0], Math.round(sc(u)), sc(u), i < 3, u[2]));
  $('p1crit').innerHTML = `Poids : ${P.crit.map(c => `${c[0].toLowerCase()} ${c[1]} %`).join(', ')}.`;
  $('p1lots').innerHTML = P.lots.map(l => `<div class="lot"><div><b>${l[0]}</b><small>Semaines ${l[1]} à ${l[2]}</small></div><div><span class="z"><i style="left:${(l[1] - 1) / P.weeks * 100}%;width:${(l[2] - l[1] + 1) / P.weeks * 100}%"></i></span><p>${l[3]}.</p><p><b>Livrable :</b> ${l[4].replace(/^./, x => x.toLowerCase())}.</p></div></div>`).join('');
  html('p1gates', P.gates, g => `<div><small style="margin:0 0 6px">${g[0]}</small><h3>${g[1]}</h3>${g[2]}<small>${g[3]}</small></div>`);
  const etp = P.team.reduce((s, t) => s + t[1], 0), pay = etp * 6 * P.rate / 1000, ex = P.ext.reduce((s, e) => s + e[1], 0), B = [['Équipe', pay, `${dec(etp)} temps pleins pendant 6 mois, à ${nf.format(P.rate)} € chargés par mois`], ...P.ext, ['Aléas', P.total - pay - ex, `${Math.round((P.total - pay - ex) / P.total * 100)} % du budget`]];
  html('p1bud', B, b => bar(b[0], nf.format(Math.round(b[1])) + ' k€', b[1] / pay * 100, b[0] === 'Équipe', b[2]));
  $('p1team').innerHTML = table(['Rôle', 'Temps plein'], [...P.team.map(t => [t[0], dec(t[1])]), ['<b>Total</b>', `<b>${dec(etp)}</b>`]], [1], '');
  html('p1people', P.people, p => bar(p[0], p[1], p[1] / 12 * 100, true));
  html('p1risks', P.risks, r => `<div><h3>${r[0]}</h3><p>${r[1]}</p></div>`); html('p1first', P.first, x => `<li>${x}</li>`);
  $('p1conf').onclick = () => { push(); S.c = { type: 'one', plat: 'P1', env: 'EHPAD', mods: ['m1', 'm4'], equip: ['rfid'], ai: ['nav', 'voice'], safe: ['cliff', 'shut', 's3d', 'remote'], net: 'site', shell: '#f3f6f9' }; drawConf(); save(); location.hash = 'configurateur'; }; }

/* ---------- conformité ---------- */
function stop() { const v = $('spd').value / 10, t = $('react').value / 100, a = v * t, b = v * v / 2, W = 1.6, pct = x => x / W * 100; $('spdv').textContent = dec(v) + ' m/s'; $('reactv').textContent = dec(t, 2) + ' s';
  $('stopviz').innerHTML = `<p class="find" style="margin:0">Il faut ${dec(a + b, 2)} m pour s’arrêter.</p><p class="note">${v > .8 ? 'Vitesse réservée aux zones sans public.' : v > .3 ? 'Vitesse admise en présence de personnes, avec ralentissement à l’approche.' : 'Vitesse de proximité, pour enfants et personnes fragiles.'}</p><div class="track"><i class="b" style="width:${pct(a + b)}%"></i><i class="a" style="width:${pct(a)}%"></i><svg viewBox="0 0 40 112" style="left:${Math.min(95, pct(a + b + .22))}%" aria-hidden="true"><circle cx="20" cy="12" r="10" fill="currentColor"/><path d="M8 28h24v38h-5v46H13V66H8z" fill="currentColor"/></svg></div><div class="leg"><span><i style="background:var(--sky)"></i>Réaction : ${dec(a, 2)} m</span><span><i style="background:var(--act)"></i>Freinage : ${dec(b, 2)} m</span></div>`; }
$('spd').oninput = $('react').oninput = stop; stop();
$('risks').className = 'rk'; html('risks', D.risks, ([n, g, p, m, g2, p2]) => `<div><b>${n}</b><span>${m}</span><span><span style="--w:${g * p / 25 * 72}%"><i style="background:var(--red)"></i><em>${g * p} avant</em></span><span style="--w:${g2 * p2 / 25 * 72}%"><i style="background:var(--act)"></i><em>${g2 * p2} après, visé</em></span></span></div>`);
html('regs', D.regs, ([a, b, d, t, c]) => `<article><div><h3>${a}</h3><small>${b}</small><small>${d}</small></div><p>${t}</p><p>${c.replace('Décision : ', '').replace(/^./, x => x.toUpperCase())}</p></article>`);
html('norms', D.norms, ([a, b]) => `<span><b>${a}</b>${b}</span>`);
html('sources', D.sources, ([a, u]) => `<li><a href="${u}">${a}</a></li>`);

/* ---------- humanoïde ---------- */
const HM = D.huma, HU = window.HU; let hsel = null, hfin = '0';
function hpart(id) { hsel = id; HU.hi(id); const p = HM.parts.find(x => x[0] === id); $('htag').textContent = p ? p[1] : ''; $('hpart').value = p ? id : ''; $('hinfo').innerHTML = p ? `<h3>${p[1]}</h3><small>${p[2]}</small><p>${p[3]}</p>` : '<h3>Aucune pièce sélectionnée</h3><p>Touchez le robot ou choisissez une pièce dans la liste.</p>'; }
function huma(show) {
  if (!show) { HU.host(null); return; }
  if (!HU.host($('stage-hu'), { pick: hpart, tag: $('htag') })) { if (!$('stage-hu').querySelector('.nogl')) $('stage-hu').insertAdjacentHTML('afterbegin', '<div class="nogl"><p>La 3D n’est pas disponible sur cet appareil. Les caractéristiques restent lisibles plus bas.</p></div>'); return; }
  HU.finish(...HM.fin[hfin].slice(1)); hpart(hsel);
}
seg('hpose', HM.poses.map(p => [p[0], p[1]]), 'debout', v => { HU.pose(v); $('hposet').textContent = HM.poses.find(p => p[0] === v)[2]; $('hplay').disabled = v === 'debout'; });
seg('hmode', [['ext', 'Extérieur'], ['xray', 'Écorché']], 'ext', v => HU.mode(v));
seg('hfoc', [['corps', 'Entier'], ['tete', 'Tête'], ['torse', 'Torse'], ['main', 'Main'], ['genou', 'Genou'], ['pied', 'Pied']], 'corps', v => { HU.focus(v); if (v !== 'corps') HU.view(v === 'main' ? 1.3 : .7, .1); });
seg('hfin', HM.fin.map((x, i) => [String(i), x[0]]), '0', v => { hfin = v; HU.finish(...HM.fin[v].slice(1)); });
$('hplay').onclick = e => { const on = e.target.textContent === 'Reprendre'; HU.play(on); e.target.textContent = on ? 'Pause' : 'Reprendre'; };
$('hex').oninput = e => HU.explode(e.target.value / 100);
$('hpart').innerHTML = '<option value="">Choisir une pièce</option>' + HM.parts.map(p => `<option value="${p[0]}">${p[1]}</option>`).join(''); $('hpart').onchange = e => hpart(e.target.value || null);
$('hpad').onclick = e => { const b = e.target.closest('button'); if (!b) return; b.dataset.z ? HU.zoom(+b.dataset.z) : HU.view(...b.dataset.v.split(',').map(Number)); };
html('hkeys', HM.keys, ([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`);
{ const n = HM.dof.reduce((s, d) => s + d[1] * d[2], 0); $('hdof').innerHTML = table(['Zone', 'Axes actifs', 'Mouvements'], [...HM.dof.map(d => [d[0], d[2] > 1 ? `${d[1]} × ${d[2]}` : d[1], d[3]]), ['<b>Total</b>', `<b>${n}</b>`, 'Orteils et dernières phalanges passifs ou couplés']], [1]); }
$('hcmp').innerHTML = table(HM.cmp[0], HM.cmp.slice(1), []);
html('hspec', HM.spec, r => `<div><dt>${r[0]}</dt><dd>${r[1]}</dd><i class="st ${r[2]}">${{ E: 'Estimé', H: 'Hypothèse' }[r[2]]}</i></div>`);
html('hsteps', HM.steps, s => `<div><h3>${s[0]}</h3>${s[1]}<small>${s[2]}</small></div>`);

/* ---------- démarrage ---------- */
function start(d) {
  let s = d && d.S; if (!valid(s)) { try { s = JSON.parse(localStorage.getItem(KEY)); } catch (_) {} } if (valid(s)) Object.assign(S, s);
  if (!S.biz || SLI.some(x => typeof S.biz[x[0]] !== 'number')) S.biz = { ...PRE.Central }; else { const n = Object.keys(PRE).find(x => SLI.every(q => PRE[x][q[0]] === S.biz[q[0]])); press($('bizpre'), n ? document.querySelector(`#bizpre [data-x=${n}]`) : null); }
  if (!/^\d{4}-\d\d$/.test(S.t0)) S.t0 = '2027-03'; $('t0').value = S.t0;
  if (!RB.init()) for (const i of ['stage-hero', 'stage-lab', 'stage-conf']) $(i).insertAdjacentHTML('afterbegin', `<div class="nogl"><div>${flat()}<p>La 3D n’est pas disponible sur cet appareil. Voici un schéma de principe.</p></div></div>`);
  finish(D.finishes.some(f => f[1] === S.shell) ? S.shell : '#f3f6f9'); drawConf(); biz(); gantt(); pickPart(null); sheet('m4'); trio(); route(true);
  addEventListener('hashchange', route);
}
window.claude?.hot?.snapshot?.(() => ({ S }));
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
}
