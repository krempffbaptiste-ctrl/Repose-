// RIPOSE x BEC — maquette d'encombrement — RIPOSE MOUNTAIN HUB (6 MOUNTAIN + module circulation) — Rév. A — 2026-12-15
// DOCUMENT CONFIDENTIEL — RIPOSE — DOSSIER DE PRÉCONCEPTION DESTINÉ À BEC — NON LIBÉRÉ POUR FABRICATION
// Unités : mm. Référentiel : O = coin ext. avant-droit au sol ; +X avant→arrière ; +Y droite→gauche ; +Z haut.
// Paramètres principaux
L = 6000; W = 7600; H = 2800; wall = 165; roof = 200; ff = 235;
show_cat = ["STR","PAR","PLN","TOI","POR","VIT","THM","VEN","ELE","IOT","SEC","MOB"];
module comp(cat, p, s, col) { if (search([cat], show_cat)[0] != []) color(col) translate(p) cube(s); }

comp("STR", [300.0, 0.0, 0.0], [1800.0, 2600.0, 2500.0], [0.48, 0.53, 0.58]); // RIP-HUB-000 Cabine MOUNTAIN D1 (porte côté couloir)
comp("STR", [300.0, 5000.0, 0.0], [1800.0, 2600.0, 2500.0], [0.48, 0.53, 0.58]); // RIP-HUB-010 Cabine MOUNTAIN G1 (porte côté couloir)
comp("STR", [2100.0, 0.0, 0.0], [1800.0, 2600.0, 2500.0], [0.48, 0.53, 0.58]); // RIP-HUB-001 Cabine MOUNTAIN D2 (porte côté couloir)
comp("STR", [2100.0, 5000.0, 0.0], [1800.0, 2600.0, 2500.0], [0.48, 0.53, 0.58]); // RIP-HUB-011 Cabine MOUNTAIN G2 (porte côté couloir)
comp("STR", [3900.0, 0.0, 0.0], [1800.0, 2600.0, 2500.0], [0.48, 0.53, 0.58]); // RIP-HUB-002 Cabine MOUNTAIN D3 (porte côté couloir)
comp("STR", [3900.0, 5000.0, 0.0], [1800.0, 2600.0, 2500.0], [0.48, 0.53, 0.58]); // RIP-HUB-012 Cabine MOUNTAIN G3 (porte côté couloir)
comp("STR", [0.0, 2600.0, 0.0], [6000.0, 2400.0, 2800.0], [0.48, 0.53, 0.58]); // RIP-HUB-100 Module de circulation (couloir 1600 + casiers + racks skis +
comp("POR", [-1200.0, 3000.0, 0.0], [1200.0, 1600.0, 2700.0], [0.18, 0.44, 0.56]); // RIP-HUB-110 Sas d'entrée / issue n°1 (pignon avant)
comp("POR", [6000.0, 3300.0, 0.0], [300.0, 1000.0, 2200.0], [0.18, 0.44, 0.56]); // RIP-HUB-111 Issue n°2 (pignon arrière)
comp("THM", [0.0, 2600.0, 0.0], [300.0, 2400.0, 2800.0], [0.85, 0.33, 0.31]); // RIP-HUB-120 Local technique mutualisé (TGBT, CTA, réseau)
