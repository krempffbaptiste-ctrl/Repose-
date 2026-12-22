// Modèle paramétrique du kiosque, en millimètres. Source unique de la 3D, des plans, façades, coupes et nomenclatures.
// Repère : x de gauche à droite vu de la façade avant, y de l'avant (0) vers l'arrière (4000), z vertical depuis le sol fini.
const b = (x, y, z, w, d, h, m, o) => ({ x, y, z, w, d, h, m, ...o });
// Cylindre vertical, exprimé aussi par sa boîte englobante
const c = (cx, cy, z, r, h, m, o) => ({ x: cx - r, y: cy - r, z, w: 2 * r, d: 2 * r, h, m, cyl: 1, ...o });

const E = [];
const el = (id, name, zone, ex, info, parts) => E.push({ id, name, zone, ex, ...info, parts });

el('SOL', "Sol de l'emprise", 'S', [0, 0, -500], { mat: ['floor', 'alu'], desc: "Plancher de répartition sans percement du sol du terminal, revêtu de grès cérame. Profil chanfreiné en rive : ressaut à limiter à 20 mm au plus." },
  [b(0, 0, -12, 5000, 4000, 12, 'floor')]);

el('OSS', 'Ossature aluminium', 'S', [0, 0, 500], { mat: ['alu'], desc: 'Quatre poteaux 80 × 80 et une ceinture haute. Assemblage par platines boulonnées, démontable et transportable en éléments de 2,5 m au plus.' },
  [b(0, 0, 0, 80, 80, 2450, 'alu'), b(4920, 0, 0, 80, 80, 2450, 'alu'), b(0, 3920, 0, 80, 80, 2450, 'alu'), b(4920, 3920, 0, 80, 80, 2450, 'alu')]);

const slats = []; for (let i = 0; i < 24; i++) slats.push(b(150 + i * 202, 130, 2600, 45, 3740, 110, 'oak'));
el('TOI', 'Bandeau et plafond ajouré', 'S', [0, 0, 1500], { mat: ['night', 'oak', 'led'], desc: "Bandeau périphérique de 450 mm aux angles arrondis et tasseaux de chêne espacés. L'ouverture du plafond, environ 77 %, vise à laisser agir la détection et l'extinction du terminal : à valider." },
  [b(0, 0, 2450, 5000, 110, 450, 'night', { fascia: 1 }), b(0, 3890, 2450, 5000, 110, 450, 'night', { fascia: 1 }), b(0, 110, 2450, 110, 3780, 450, 'night', { fascia: 1 }), b(4890, 110, 2450, 110, 3780, 450, 'night', { fascia: 1 }), ...slats]);

el('PAR', 'Parois et cloisons', 'S', [0, 700, 0], { mat: ['night', 'med', 'oak'], desc: 'Paroi gauche et arrière en stratifié bleu nuit, cloison centrale habillée de chêne côté boutique. Porte de service coulissante de 900 mm, passage libre à vérifier avec la quincaillerie retenue.' },
  [b(0, 760, 0, 80, 3160, 2450, 'night'), b(80, 3940, 0, 50, 60, 2450, 'night'), b(1030, 3940, 0, 3890, 60, 2450, 'night'), b(130, 3940, 2100, 900, 60, 350, 'night'),
   b(110, 3895, 0, 940, 40, 2110, 'med', { door: 1 }), b(420, 3990, 950, 16, 10, 240, 'steel'),
   b(4920, 2100, 0, 80, 1820, 2450, 'night'), b(3100, 60, 0, 50, 2890, 2450, 'oak'), b(980, 2400, 0, 2120, 60, 2450, 'med'),
   b(3150, 2950, 0, 370, 50, 2450, 'med'), b(4520, 2950, 0, 400, 50, 2450, 'med'), b(3520, 2950, 2060, 1000, 50, 390, 'med'),
   b(4560, 3998, 300, 340, 8, 1500, 'alu', { hatch: 1 })]);

el('VIT1', 'Vitrine réfrigérée', 'B', [0, -900, 0], { mat: ['oak', 'glass', 'steel'], eq: ['E01'], desc: 'Vitrine de 1200 mm pour sandwichs, salades, wraps et fruits, servie depuis le poste de travail. Groupe logé en socle avec grille de ventilation.' },
  [b(80, 80, 100, 1200, 670, 720, 'oak', { flute: 1 }), b(100, 110, 0, 1160, 620, 100, 'steel'), b(80, 50, 820, 1200, 700, 40, 'top'), b(120, 90, 860, 1120, 620, 14, 'steel'),
   b(110, 130, 1100, 1140, 330, 8, 'glass'), b(80, 50, 860, 1200, 8, 490, 'glass'), b(80, 58, 860, 8, 692, 490, 'glass'), b(1272, 58, 860, 8, 692, 490, 'glass'), b(80, 50, 1350, 1200, 700, 14, 'glass'),
   b(100, 70, 1330, 1160, 20, 16, 'led'), b(100, 740, 860, 580, 8, 480, 'glass'), b(690, 732, 860, 580, 8, 480, 'glass')]);

el('VIT2', 'Vitrine à pâtisseries', 'B', [0, -900, 0], { mat: ['oak', 'glass'], eq: ['E02'], desc: 'Vitrine ambiante de 500 mm, deux niveaux sur plateaux de chêne.' },
  [b(1280, 80, 100, 500, 670, 720, 'oak', { flute: 1 }), b(1280, 110, 0, 500, 620, 100, 'steel'), b(1280, 50, 820, 500, 700, 40, 'top'), b(1310, 100, 862, 440, 580, 16, 'oak'),
   b(1300, 120, 1100, 460, 330, 8, 'glass'), b(1280, 50, 860, 500, 8, 490, 'glass'), b(1772, 58, 860, 8, 692, 490, 'glass'), b(1280, 50, 1350, 500, 700, 14, 'glass'), b(1300, 70, 1330, 460, 20, 16, 'led')]);

el('CAI', 'Comptoir de caisse', 'A', [0, -900, 0], { mat: ['oak', 'top', 'led'], eq: ['E03'], desc: 'Prise de commande et encaissement, plan à 900 mm. Présentoir à snacks à portée de main.' },
  [b(1780, 80, 100, 520, 670, 760, 'oak', { flute: 1 }), b(1780, 110, 0, 520, 620, 100, 'steel'), b(1780, 50, 860, 520, 700, 40, 'top'),
   b(1900, 470, 900, 260, 180, 20, 'black'), b(2010, 545, 920, 40, 40, 160, 'black'), b(1850, 520, 1060, 360, 26, 240, 'black', { screen: 'pos' }), b(1810, 90, 900, 450, 190, 12, 'oak')]);

el('PMR', 'Tablette accessible et retrait', 'A', [0, -900, 0], { mat: ['oak', 'top', 'steel'], eq: ['E04'], desc: 'Paiement et retrait des commandes à 780 mm. Vide sous tablette : 740 mm de haut, 300 mm de profondeur et 760 mm de large.' },
  [b(2300, 50, 740, 800, 700, 40, 'top'), b(2300, 350, 100, 800, 400, 640, 'oak', { flute: 1 }), b(2300, 370, 0, 800, 360, 100, 'steel'), b(2300, 50, 0, 40, 300, 740, 'top'),
   b(2390, 170, 780, 80, 180, 60, 'black', { screen: 'tpe' }), b(2560, 120, 780, 480, 520, 14, 'oak')]);

el('BB', 'Arrière-bar', 'C', [0, 200, 0], { mat: ['steel', 'top'], eq: ['E19'], desc: "Plan de 2120 mm dos à la réserve. L'allée de 1000 mm permet à deux personnes de se croiser." },
  [b(980, 1770, 100, 400, 630, 760, 'steel'), b(2000, 1770, 100, 1100, 630, 760, 'steel', { doors: 2 }), b(980, 1800, 0, 2120, 600, 100, 'black'), b(980, 1750, 860, 2120, 650, 40, 'top'), b(980, 2200, 1500, 2120, 200, 24, 'oak'), b(990, 2200, 1494, 2100, 14, 6, 'led')]);

el('LAV', 'Lave-mains', 'E', [0, 200, 300], { mat: ['steel'], eq: ['E10'], desc: 'Poste dédié au lavage des mains, à commande non manuelle, séparé de la plonge.' },
  [b(1040, 1810, 896, 280, 300, 10, 'steel'), b(1070, 1840, 903, 220, 240, 5, 'black'), c(1180, 2170, 900, 12, 220, 'steel'), b(1168, 1990, 1110, 24, 190, 20, 'steel'), b(1010, 2380, 1150, 90, 20, 200, 'white')]);

el('PRE', 'Préparation et four rapide', 'B', [0, 200, 300], { mat: ['steel'], eq: ['E08', 'E09'], desc: "Assemblage à froid et remise en température. Aucune friture ni cuisson grasse n'est prévue." },
  [b(1390, 1770, 100, 600, 630, 760, 'steel', { doors: 3 }), b(1480, 1800, 900, 400, 560, 480, 'black'), b(1500, 1792, 960, 300, 10, 340, 'steel'), b(1520, 1784, 1310, 260, 12, 20, 'alu')]);

el('CAF', 'Machine à café et moulin', 'C', [0, 200, 500], { mat: ['steel'], eq: ['E06', 'E07'], desc: 'Machine deux groupes tournée vers le poste de travail, visible depuis la file. Réservation 750 × 540 × 520 mm, à ajuster au modèle retenu.' },
  [b(2060, 1830, 950, 750, 500, 90, 'steel', { mach: 1 }), b(2060, 2010, 1040, 750, 320, 230, 'night', { mach: 1 }), b(2060, 1830, 1270, 750, 500, 150, 'night', { mach: 1 }), b(2080, 1850, 1420, 710, 460, 30, 'steel', { mach: 1 }),
   c(2110, 1880, 900, 18, 50, 'black'), c(2760, 1880, 900, 18, 50, 'black'), c(2110, 2280, 900, 18, 50, 'black'), c(2760, 2280, 900, 18, 50, 'black'),
   c(2260, 1920, 1200, 38, 70, 'steel'), c(2610, 1920, 1200, 38, 70, 'steel'), b(2248, 1780, 1205, 24, 110, 24, 'black'), b(2598, 1780, 1205, 24, 110, 24, 'black'),
   b(2860, 1900, 900, 180, 300, 300, 'black'), c(2950, 2050, 1200, 80, 230, 'glass'), c(2950, 2050, 1200, 62, 130, 'coffee')]);

el('ECR', 'Écrans de menu', 'A', [0, 0, 700], { mat: ['black'], eq: ['E05'], desc: 'Trois écrans de 32 pouces au-dessus du poste café, lisibles depuis la file. Contenu piloté à distance ; les prix suivent le catalogue.' },
  [0, 1, 2].map(i => b(1000 + i * 705, 2350, 1780, 690, 40, 400, 'black', { screen: 'menu' + i })));

el('FRO', 'Armoire froide de réserve', 'E', [0, 900, 0], { mat: ['steel'], eq: ['E11'], desc: 'Stock froid positif du jour. Température relevée et enregistrée.' },
  [b(980, 2460, 100, 600, 620, 1800, 'steel'), b(1000, 2480, 0, 560, 580, 100, 'black'), b(990, 3080, 110, 580, 16, 1780, 'steel'), b(1530, 3096, 900, 16, 26, 400, 'black')]);

el('PLO', 'Plonge et chauffe-eau', 'E', [0, 900, 0], { mat: ['steel'], eq: ['E12'], desc: 'Bac de plonge distinct du lave-mains, chauffe-eau de 15 litres sous plan.' },
  [b(1580, 2460, 860, 700, 600, 40, 'steel'), b(1600, 2480, 0, 40, 560, 860, 'steel'), b(2220, 2480, 0, 40, 560, 860, 'steel'), b(1700, 2540, 620, 460, 420, 236, 'steel'), b(1720, 2560, 897, 420, 380, 5, 'black'), c(1930, 2500, 900, 13, 330, 'steel'), b(1918, 2500, 1215, 24, 200, 22, 'steel'), c(1930, 2760, 60, 160, 420, 'white')]);

el('RAY', 'Rayonnages de réserve', 'E', [0, 900, 0], { mat: ['steel'], eq: ['E14'], desc: 'Réserve sèche et réassort textile. Premier niveau à 200 mm du sol pour le nettoyage.' },
  [...[200, 700, 1200, 1700].map(z => b(2280, 2460, z, 500, 450, 25, 'steel')), ...[[2280, 2460], [2755, 2460], [2280, 2885], [2755, 2885]].map(([x, y]) => b(x, y, 0, 25, 25, 2000, 'steel')),
   b(2320, 2490, 225, 200, 360, 260, 'carton'), b(2540, 2490, 225, 200, 360, 220, 'carton'), b(2320, 2490, 725, 420, 360, 280, 'carton'), b(2320, 2490, 1225, 200, 360, 240, 'med'), b(2540, 2490, 1225, 200, 360, 300, 'carton'),
   ...[200, 800, 1400].map(z => b(3160, 3030, z, 340, 840, 25, 'steel')), b(3170, 3050, 225, 310, 380, 340, 'carton'), b(3170, 3460, 225, 310, 380, 300, 'carton'), b(3170, 3050, 825, 310, 780, 320, 'carton'),
   ...[[3160, 3030], [3475, 3030], [3160, 3845], [3475, 3845]].map(([x, y]) => b(x, y, 0, 25, 25, 1900, 'steel'))]);

el('DEC', 'Meuble de tri', 'E', [0, 900, 0], { mat: ['steel'], eq: ['E15'], desc: 'Trois flux : biodéchets, emballages, résiduel. Collecte à caler sur le local déchets du terminal.' },
  [0, 1, 2].map(i => b(2790 , 2470 + i * 190, 0, 300, 180, 850, ['plant', 'yellow', 'black'][i])));

el('TGB', 'Tableau électrique', 'E', [0, 900, 0], { mat: ['alu'], eq: ['E16'], desc: "Tableau divisionnaire accessible par une trappe verrouillée depuis l'arrière. Volume séparé des arrivées d'eau." },
  [b(4560, 3700, 300, 340, 220, 1400, 'white')]);

el('BOI', 'Réfrigérateur à boissons', 'C', [0, 0, 1000], { mat: ['glass', 'black'], eq: ['E13'], desc: 'Libre-service depuis la boutique, deux portes battantes vitrées. Lame d’air de 270 mm à l’arrière pour évacuer la chaleur.' },
  [b(3520, 3020, 0, 30, 630, 2050, 'black'), b(4490, 3020, 0, 30, 630, 2050, 'black'), b(3550, 3620, 150, 940, 30, 1750, 'white'), b(3550, 3020, 0, 940, 630, 150, 'black'), b(3550, 3020, 1900, 940, 630, 150, 'black'),
   ...[480, 830, 1180, 1530].map(z => b(3550, 3060, z, 940, 540, 10, 'alu')), b(3530, 2960, 150, 485, 40, 1750, 'glass', { frame: 1 }), b(4025, 2960, 150, 485, 40, 1750, 'glass', { frame: 1 }), b(3985, 2935, 800, 14, 25, 450, 'steel'), b(4041, 2935, 800, 14, 25, 450, 'steel'), b(3530, 3024, 160, 14, 14, 1730, 'led'), b(4496, 3024, 160, 14, 14, 1730, 'led')]);

const bays = [0, 1, 2].map(i => 800 + i * 700);
el('TEX', 'Présentoir textile', 'D', [900, 0, 0], { mat: ['oak', 'med', 'led'], desc: 'Trois travées de 700 mm. Vêtements présentés de face, piles en dessous, casquettes en partie haute.' },
  [b(3150, 800, 100, 18, 2100, 1950, 'med'), ...[800, 1491, 2191, 2882].map(y => b(3150, y, 0, 350, 18, 2068, 'oak')), ...bays.flatMap(y => [b(3150, y + 18, 80, 350, 673, 22, 'oak'), b(3150, y + 18, 430, 350, 673, 22, 'oak'), b(3150, y + 18, 760, 350, 673, 22, 'oak'), b(3150, y + 18, 1790, 350, 673, 22, 'oak'), b(3470, y + 18, 1782, 16, 673, 8, 'led'), b(3168, y + 60, 1690, 14, 590, 14, 'steel')])]);

el('POD', "Podium d'entrée", 'D', [900, -300, 0], { mat: ['oak', 'top'], desc: 'Mise en avant du kit confort et du tote bag, visible depuis le flux principal.' },
  [b(3150, 110, 0, 350, 670, 100, 'black'), b(3150, 90, 100, 350, 700, 640, 'oak', { flute: 1 }), b(3150, 80, 740, 350, 710, 30, 'top'), b(3150, 100, 1350, 250, 670, 22, 'oak'), b(3150, 100, 1000, 14, 670, 350, 'med'), b(3160, 130, 1740, 14, 610, 14, 'steel')]);

el('ACC', 'Présentoir accessoires', 'D', [900, 0, 0], { mat: ['oak', 'med', 'led'], desc: 'Coussins, masques, plaids, gourdes et mugs. Niveau courant entre 450 et 1650 mm.' },
  [b(4902, 2100, 100, 18, 800, 1950, 'med'), b(4570, 2100, 0, 350, 18, 2068, 'oak'), b(4570, 2882, 0, 350, 18, 2068, 'oak'), ...[80, 480, 860, 1220, 1580].map(z => b(4570, 2118, z, 350, 764, 22, 'oak')), ...[472, 852, 1212, 1572].map(z => b(4580, 2118, z, 16, 764, 8, 'led')), b(4570, 2100, 2050, 350, 800, 18, 'oak')]);

el('ENS', 'Enseignes RIPOSE', 'S', [0, -700, 1500], { mat: ['led', 'white'], eq: ['E18'], desc: "Lettres rétroéclairées de 240 mm sur les façades avant et droite, croissant sur la paroi gauche. Luminance et implantation soumises à la charte de l'aéroport." },
  [b(1550, -30, 2560, 1900, 28, 240, 'sign', { sign: 'front' }), b(5002, 1100, 2580, 28, 1500, 200, 'sign', { sign: 'right' }), b(-12, 1700, 1000, 12, 1100, 1100, 'sign', { sign: 'moon' })]);

el('LUM', 'Éclairage LED', 'S', [0, 0, 1100], { mat: ['led', 'alu'], eq: ['E17'], desc: 'Corniche indirecte, spots orientables sur rail et rubans intégrés. Quatre circuits commandés séparément.' },
  [b(300, 118, 2452, 4400, 20, 14, 'led', { cornice: 1 }), b(4860, 300, 2452, 20, 1700, 14, 'led', { cornice: 1 }), b(400, 1250, 2560, 2500, 34, 34, 'black'), b(4180, 400, 2560, 34, 2300, 34, 'black'),
   ...[700, 1300, 1900, 2500].map(x => c(x, 1267, 2440, 34, 120, 'black', { spot: 1 })), ...[700, 1300, 1900, 2500].map(y => c(4197, y, 2440, 34, 120, 'black', { spot: 1 }))]);

el('PLA', 'Plantes', 'D', [900, 0, 500], { mat: ['oak'], desc: "Une jardinière au-dessus de l'arrière-bar et un olivier en pot. Végétaux stabilisés pour limiter l'entretien et l'allergie ; classement au feu à vérifier." },
  [c(4760, 1930, 0, 130, 380, 'white', { pot: 1 }), b(1000, 2230, 1524, 520, 130, 110, 'white', { planter: 1 })]);

export const ELEMENTS = E;
export const byId = Object.fromEntries(E.map(e => [e.id, e]));
export const bbox = e => { const p = e.parts; const m = (f, g) => g(...p.map(f)); const x0 = m(q => q.x, Math.min), y0 = m(q => q.y, Math.min), z0 = m(q => q.z, Math.min); return { x: x0, y: y0, z: z0, w: m(q => q.x + q.w, Math.max) - x0, d: m(q => q.y + q.d, Math.max) - y0, h: m(q => q.z + q.h, Math.max) - z0 }; };

// Découpage fonctionnel : pavage exact des 20 m²
export const ZONES = {
  A: { name: 'Accueil et commande', color: '#1f6fb2', r: [[1780, 0, 1370, 750]] },
  B: { name: 'Restauration', color: '#c98a3c', r: [[0, 0, 1780, 750], [980, 1750, 1020, 680]] },
  C: { name: 'Boissons', color: '#5aa7c7', r: [[2000, 1750, 1150, 680], [3500, 2950, 1040, 1050]] },
  D: { name: 'Boutique RIPOSE', color: '#33507d', r: [[3150, 0, 1850, 2950]] },
  P: { name: 'Poste de travail', color: '#d8b483', r: [[0, 750, 3150, 1000]] },
  E: { name: 'Stockage et exploitation', color: '#8a949e', r: [[0, 1750, 980, 680], [0, 2430, 3150, 1570], [3150, 2950, 350, 1050], [4540, 2950, 460, 1050]] },
};
export const zoneArea = k => ZONES[k].r.reduce((a, r) => a + r[2] * r[3], 0) / 1e6;
export const TURN = { x: 4250, y: 1000, r: 750 };
export const CABIN = { x: 6100, y: 700, L: 2000, P: 1500, H: 2000 };

// Emplacements des produits : [élément, produit, x, y, z, rotation°, pas x, pas y, nombre x, nombre y, échelle?]
const rows = [];
const put = (elId, pid, x, y, z, ry, dx = 0, dy = 0, nx = 1, ny = 1, extra) => { for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) rows.push({ el: elId, pid, x: x + i * dx, y: y + j * dy, z, ry, ...extra }); };
put('VIT1', 'sandwich', 230, 190, 874, 0, 0, 105, 1, 5); put('VIT1', 'sandwich', 450, 190, 874, 0, 0, 105, 1, 5);
put('VIT1', 'premium', 650, 200, 874, 0, 0, 160, 1, 3); put('VIT1', 'premium', 800, 200, 874, 0, 0, 160, 1, 3);
put('VIT1', 'wrap', 970, 170, 874, 90, 90, 230, 3, 2);
put('VIT1', 'salade', 210, 240, 1108, 0, 190, 0, 3, 1); put('VIT1', 'fruits', 760, 200, 1108, 0, 115, 130, 4, 2);
put('VIT2', 'croissant', 1420, 190, 878, 20, 180, 130, 2, 4); put('VIT2', 'painchoc', 1395, 190, 1108, 0, 0, 105, 1, 3); put('VIT2', 'painchoc', 1530, 190, 1108, 0, 0, 105, 1, 3); put('VIT2', 'cookie', 1675, 190, 1108, 0, 0, 110, 1, 3, { stack: 3 });
put('CAI', 'snack', 1880, 150, 912, 0, 125, 60, 4, 2);
put('CAF', 'espresso', 2260, 1905, 1040, 180); put('CAF', 'espresso', 2610, 1905, 1040, 180); put('CAF', 'espresso', 2130, 1930, 1450, 0, 75, 75, 3, 4);
put('CAF', 'cappuccino', 2420, 1930, 1450, 0, 95, 95, 2, 3); put('CAF', 'latte', 2640, 1940, 1450, 0, 100, 100, 2, 3);
put('CAF', 'the', 2150, 2280, 1524, 0, 105, 0, 8, 1);
put('PMR', 'latte', 2680, 250, 794, 0); put('PMR', 'cappuccino', 2800, 270, 794, 0); put('PMR', 'sandwich', 2920, 430, 794, 20);
[150, 490, 840, 1190, 1540].forEach((z, i) => { const p = ['eau', 'eau', 'jus', 'soda', 'soda'][i]; put('BOI', p, 3600, 3090, z, 0, 88, 110, 11, 3, {}); });
[['hoodie', 0], ['sweat', 1], ['tshirt', 2]].forEach(([p, i]) => { const y = 800 + i * 700; put('TEX', p, 3290, y + 350, 1000, 90, 0, 0, 1, 1, { hang: 1 }); [[3320, 190], [3320, 510]].forEach(([x, dy]) => { put('TEX', p, x, y + dy, 452, 90, 0, 0, 1, 1, { fold: 1 }); put('TEX', p, x, y + dy, 102, 90, 0, 0, 1, 1, { fold: 1 }); }); });
put('TEX', 'casquette', 3330, 950, 1812, 90, 0, 225, 1, 9);
put('POD', 'kit', 3340, 220, 770, 90, 0, 240, 1, 3); put('POD', 'tote', 3230, 290, 1300, 90, 0, 310, 1, 2, { hang: 1 }); put('POD', 'kit', 3280, 220, 1372, 90, 0, 240, 1, 3);
put('ACC', 'coussin', 4745, 2310, 102, -90, 0, 370, 1, 2, { stack: 2 }); put('ACC', 'plaid', 4740, 2240, 502, -90, 0, 170, 1, 4, { stack: 2 });
put('ACC', 'gourde', 4680, 2180, 882, -90, 0, 92, 1, 8); put('ACC', 'gourde', 4800, 2180, 882, -90, 0, 92, 1, 8);
put('ACC', 'mug', 4680, 2190, 1242, -90, 0, 128, 1, 6); put('ACC', 'mug', 4810, 2190, 1242, -90, 0, 128, 1, 6);
put('ACC', 'masque', 4700, 2250, 1602, -90, 0, 250, 1, 3);
export const PLACES = rows;

export const totalKW = eq => eq.reduce((a, e) => a + e.q * e.kw, 0);
