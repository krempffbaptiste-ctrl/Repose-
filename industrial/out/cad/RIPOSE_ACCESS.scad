// RIPOSE x BEC — maquette d'encombrement — RIPOSE ACCESS (accessible UFR) — Rév. A — 2026-12-15
// DOCUMENT CONFIDENTIEL — RIPOSE — DOSSIER DE PRÉCONCEPTION DESTINÉ À BEC — NON LIBÉRÉ POUR FABRICATION
// Unités : mm. Référentiel : O = coin ext. avant-droit au sol ; +X avant→arrière ; +Y droite→gauche ; +Z haut.
// Paramètres principaux
L = 3800; W = 3000; H = 2400; wall = 62; roof = 62; ff = 50;
show_cat = ["STR","PAR","PLN","TOI","POR","VIT","THM","VEN","ELE","IOT","SEC","MOB"];
module comp(cat, p, s, col) { if (search([cat], show_cat)[0] != []) color(col) translate(p) cube(s); }

comp("STR", [0.0, 0.0, 0.0], [120.0, 120.0, 20.0], [0.48, 0.53, 0.58]); // RIP-STR-001 Pied réglable vérin #1
comp("STR", [3680.0, 0.0, 0.0], [120.0, 120.0, 20.0], [0.48, 0.53, 0.58]); // RIP-STR-001 Pied réglable vérin #2
comp("STR", [0.0, 2880.0, 0.0], [120.0, 120.0, 20.0], [0.48, 0.53, 0.58]); // RIP-STR-001 Pied réglable vérin #3
comp("STR", [3680.0, 2880.0, 0.0], [120.0, 120.0, 20.0], [0.48, 0.53, 0.58]); // RIP-STR-001 Pied réglable vérin #4
comp("STR", [1206.7, 0.0, 0.0], [120.0, 120.0, 20.0], [0.48, 0.53, 0.58]); // RIP-STR-001 Pied réglable vérin #5
comp("STR", [2473.3, 0.0, 0.0], [120.0, 120.0, 20.0], [0.48, 0.53, 0.58]); // RIP-STR-001 Pied réglable vérin #6
comp("STR", [1206.7, 2880.0, 0.0], [120.0, 120.0, 20.0], [0.48, 0.53, 0.58]); // RIP-STR-001 Pied réglable vérin #7
comp("STR", [2473.3, 2880.0, 0.0], [120.0, 120.0, 20.0], [0.48, 0.53, 0.58]); // RIP-STR-001 Pied réglable vérin #8
comp("STR", [0.0, 0.0, 20.0], [62.0, 3000.0, 30.0], [0.48, 0.53, 0.58]); // RIP-STR-013 Lisse basse périphérique avant (pied de paroi, sans châssis 
comp("STR", [3738.0, 0.0, 20.0], [62.0, 3000.0, 30.0], [0.48, 0.53, 0.58]); // RIP-STR-013 Lisse basse périphérique arrière (pied de paroi, sans châssi
comp("STR", [62.0, 0.0, 20.0], [3676.0, 62.0, 30.0], [0.48, 0.53, 0.58]); // RIP-STR-013 Lisse basse périphérique droite (pied de paroi, sans châssis
comp("STR", [62.0, 2938.0, 20.0], [3676.0, 62.0, 30.0], [0.48, 0.53, 0.58]); // RIP-STR-013 Lisse basse périphérique gauche (pied de paroi, sans châssis
comp("PLN", [62.0, 62.0, 20.0], [3676.0, 2876.0, 27.0], [0.73, 0.66, 0.56]); // RIP-PLN-001 Cassette de plancher
comp("PLN", [62.0, 62.0, 47.0], [3676.0, 2876.0, 3.0], [0.73, 0.66, 0.56]); // RIP-PLN-002 Revêtement de sol PVC/caoutchouc antidérapant R10/R11
comp("STR", [0.0, 0.0, 50.0], [62.0, 62.0, 2288.0], [0.48, 0.53, 0.58]); // RIP-STR-020 Poteau d'angle #1
comp("STR", [3738.0, 0.0, 50.0], [62.0, 62.0, 2288.0], [0.48, 0.53, 0.58]); // RIP-STR-020 Poteau d'angle #2
comp("STR", [0.0, 2938.0, 50.0], [62.0, 62.0, 2288.0], [0.48, 0.53, 0.58]); // RIP-STR-020 Poteau d'angle #3
comp("STR", [3738.0, 2938.0, 50.0], [62.0, 62.0, 2288.0], [0.48, 0.53, 0.58]); // RIP-STR-020 Poteau d'angle #4
comp("PAR", [3738.0, 62.0, 50.0], [62.0, 2876.0, 2288.0], [0.85, 0.83, 0.78]); // RIP-PAR-002 Paroi arrière
comp("PAR", [62.0, 0.0, 50.0], [3676.0, 62.0, 2288.0], [0.85, 0.83, 0.78]); // RIP-PAR-003 Paroi latérale droite
comp("PAR", [62.0, 2938.0, 50.0], [3676.0, 62.0, 2288.0], [0.85, 0.83, 0.78]); // RIP-PAR-004 Paroi latérale gauche
comp("PAR", [0.0, 62.0, 50.0], [62.0, 200.0, 2288.0], [0.85, 0.83, 0.78]); // RIP-PAR-001 Paroi avant — trumeau droit
comp("PAR", [0.0, 1262.0, 50.0], [62.0, 1676.0, 2288.0], [0.85, 0.83, 0.78]); // RIP-PAR-001 Paroi avant — trumeau gauche
comp("PAR", [0.0, 262.0, 2150.0], [62.0, 1000.0, 188.0], [0.85, 0.83, 0.78]); // RIP-PAR-001 Paroi avant — imposte
comp("TOI", [0.0, 0.0, 2338.0], [3800.0, 3000.0, 62.0], [0.79, 0.81, 0.84]); // RIP-TOI-001 Cassette de toiture
comp("TOI", [62.0, 62.0, 2318.0], [3676.0, 2876.0, 20.0], [0.79, 0.81, 0.84]); // RIP-TOI-002 Faux-plafond acoustique démontable (absorbant revêtu lavable
comp("POR", [0.0, 262.0, 50.0], [62.0, 1000.0, 2100.0], [0.18, 0.44, 0.56]); // RIP-POR-002 Huisserie aluminium
comp("POR", [0.0, 297.0, 55.0], [45.0, 930.0, 2080.0], [0.18, 0.44, 0.56]); // RIP-POR-001 Vantail de porte acoustique
comp("POR", [62.0, 322.0, 1050.0], [60.0, 150.0, 60.0], [0.18, 0.44, 0.56]); // RIP-POR-003 Poignée intérieure de sortie libre (béquille ou barre, mécan
comp("POR", [0.0, 237.0, 950.0], [62.0, 25.0, 250.0], [0.18, 0.44, 0.56]); // RIP-POR-004 Verrouillage électromécanique côté extérieur (gâche à ruptur
comp("POR", [62.0, 262.0, 2070.0], [40.0, 300.0, 60.0], [0.18, 0.44, 0.56]); // RIP-POR-005 Ferme-porte à glissière côté intérieur (effort ≤ 50 N) + arr
comp("VIT", [0.0, 637.0, 1150.0], [45.0, 250.0, 600.0], [0.62, 0.83, 0.9]); // RIP-VIT-001 Oculus de porte — verre feuilleté de sécurité 44.2 + film de
comp("STR", [2838.0, 1938.0, 2138.0], [900.0, 1000.0, 180.0], [0.48, 0.53, 0.58]); // RIP-STR-040 Plénum technique arrière-gauche
comp("MOB", [1738.0, 962.0, 50.0], [2000.0, 900.0, 480.0], [0.36, 0.62, 0.36]); // RIP-MOB-002 Lit à hauteur 450–500 mm (transfert latéral), barre d'appui 
comp("MOB", [2038.0, 882.0, 750.0], [700.0, 80.0, 60.0], [0.36, 0.62, 0.36]); // RIP-MOB-030 Barre d'appui relevable côté transfert
comp("MOB", [662.0, 2908.0, 800.0], [600.0, 30.0, 300.0], [0.36, 0.62, 0.36]); // RIP-MOB-010 Tablette rabattable (charge 15 kg, bords arrondis)
comp("MOB", [82.0, 2878.0, 1250.0], [100.0, 60.0, 100.0], [0.36, 0.62, 0.36]); // RIP-MOB-011 Patère double renforcée
comp("MOB", [1262.0, 2538.0, 50.0], [500.0, 380.0, 600.0], [0.36, 0.62, 0.36]); // RIP-MOB-012 Rangement sac (casier ouvert, ≥ 30 L)
comp("VEN", [2858.0, 1958.0, 2148.0], [600.0, 400.0, 160.0], [0.36, 0.75, 0.87]); // RIP-VEN-001 Unité de ventilation double flux simple (insufflation + extr
comp("VEN", [112.0, 2798.0, 2228.0], [600.0, 140.0, 20.0], [0.36, 0.75, 0.87]); // RIP-VEN-003 Diffuseur d'insufflation basse vitesse (fente linéaire)
comp("VEN", [3338.0, 2338.0, 2128.0], [200.0, 200.0, 10.0], [0.36, 0.75, 0.87]); // RIP-VEN-004 Bouche d'extraction (démontable sans outil)
comp("ELE", [62.0, 2798.0, 2228.0], [3676.0, 140.0, 90.0], [0.94, 0.68, 0.31]); // RIP-ELE-010 Corniche technique (gaine plate d'air + chemin de câbles + L
comp("ELE", [3478.0, 1958.0, 2148.0], [240.0, 160.0, 150.0], [0.94, 0.68, 0.31]); // RIP-ELE-001 Coffret électrique (disjoncteur différentiel 30 mA, protecti
comp("ELE", [3218.0, 2768.0, 2148.0], [220.0, 150.0, 120.0], [0.94, 0.68, 0.31]); // RIP-ELE-002 Batterie/ASI 24 V des fonctions de sécurité (≥ 1 h, à dimens
comp("ELE", [3238.0, 62.0, 1350.0], [60.0, 60.0, 60.0], [0.94, 0.68, 0.31]); // RIP-ELE-021 Liseuse LED orientable
comp("ELE", [3338.0, 62.0, 750.0], [80.0, 40.0, 80.0], [0.94, 0.68, 0.31]); // RIP-ELE-030 Prise 230 V 2P+T (sous protection 30 mA)
comp("ELE", [3438.0, 62.0, 750.0], [80.0, 40.0, 80.0], [0.94, 0.68, 0.31]); // RIP-ELE-031 Chargeur USB-C PD (≥ 45 W)
comp("IOT", [2858.0, 2758.0, 2148.0], [200.0, 150.0, 60.0], [0.56, 0.42, 0.75]); // RIP-IOT-001 Contrôleur local RIPOSE EDGE (automate/SBC industriel, watch
comp("IOT", [0.0, 1292.0, 1100.0], [25.0, 100.0, 160.0], [0.56, 0.42, 0.75]); // RIP-IOT-002 Lecteur extérieur QR + NFC + clavier encastré (IP65 si ext.)
comp("IOT", [3238.0, 62.0, 950.0], [180.0, 30.0, 120.0], [0.56, 0.42, 0.75]); // RIP-IOT-003 Écran de commande intérieur 7" tactile (lumière, ventilation
comp("IOT", [3338.0, 2358.0, 2088.0], [80.0, 80.0, 30.0], [0.56, 0.42, 0.75]); // RIP-IOT-004 Module capteurs T / HR / CO₂ (NDIR) + COV
comp("IOT", [1900.0, 1500.0, 2288.0], [60.0, 60.0, 30.0], [0.56, 0.42, 0.75]); // RIP-IOT-005 Détecteur de présence non intrusif (radar mmWave ou IR passi
comp("SEC", [3438.0, 62.0, 850.0], [60.0, 30.0, 60.0], [0.89, 0.14, 0.1]); // RIP-SEC-001 Bouton SOS #1 (bouton à accrochage + tirette si couchage, si
comp("SEC", [72.0, 182.0, 950.0], [60.0, 60.0, 60.0], [0.89, 0.14, 0.1]); // RIP-SEC-001 Bouton SOS #2 (bouton à accrochage + tirette si couchage, si
comp("SEC", [2738.0, 1872.0, 350.0], [60.0, 60.0, 60.0], [0.89, 0.14, 0.1]); // RIP-SEC-001 Bouton SOS #3 (bouton à accrochage + tirette si couchage, si
comp("SEC", [1700.0, 1450.0, 2268.0], [100.0, 100.0, 50.0], [0.89, 0.14, 0.1]); // RIP-SEC-002 Détecteur de fumée optique (autonome ou relié au SSI du site
comp("SEC", [62.0, 662.0, 2170.0], [40.0, 200.0, 60.0], [0.89, 0.14, 0.1]); // RIP-SEC-003 Bloc d'éclairage de sécurité / balisage sortie (autonomie ≥ 
comp("SEC", [0.0, 202.0, 2100.0], [10.0, 50.0, 50.0], [0.89, 0.14, 0.1]); // RIP-SEC-004 Signal extérieur d'alerte (flash + buzzer) et voyant d'état,
comp("PLN", [-500.0, 262.0, 0.0], [500.0, 1000.0, 50.0], [0.73, 0.66, 0.56]); // RIP-PLN-012 Rampe d'accès intégrée (ressaut 50 mm, pente ≤ 10 % — longue
