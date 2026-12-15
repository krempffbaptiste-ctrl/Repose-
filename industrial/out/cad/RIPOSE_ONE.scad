// RIPOSE x BEC — maquette d'encombrement — RIPOSE ONE (référence — fauteuil inclinable) — Rév. A — 2026-12-15
// DOCUMENT CONFIDENTIEL — RIPOSE — DOSSIER DE PRÉCONCEPTION DESTINÉ À BEC — NON LIBÉRÉ POUR FABRICATION
// Unités : mm. Référentiel : O = coin ext. avant-droit au sol ; +X avant→arrière ; +Y droite→gauche ; +Z haut.
// Paramètres principaux
L = 2000; W = 1000; H = 2300; wall = 62; roof = 62; ff = 140;
show_cat = ["STR","PAR","PLN","TOI","POR","VIT","THM","VEN","ELE","IOT","SEC","MOB"];
module comp(cat, p, s, col) { if (search([cat], show_cat)[0] != []) color(col) translate(p) cube(s); }

comp("STR", [0.0, 0.0, 0.0], [120.0, 120.0, 40.0], [0.48, 0.53, 0.58]); // RIP-STR-001 Pied réglable vérin #1
comp("STR", [1880.0, 0.0, 0.0], [120.0, 120.0, 40.0], [0.48, 0.53, 0.58]); // RIP-STR-001 Pied réglable vérin #2
comp("STR", [0.0, 880.0, 0.0], [120.0, 120.0, 40.0], [0.48, 0.53, 0.58]); // RIP-STR-001 Pied réglable vérin #3
comp("STR", [1880.0, 880.0, 0.0], [120.0, 120.0, 40.0], [0.48, 0.53, 0.58]); // RIP-STR-001 Pied réglable vérin #4
comp("STR", [0.0, 0.0, 40.0], [2000.0, 80.0, 80.0], [0.48, 0.53, 0.58]); // RIP-STR-010 Longeron châssis droit
comp("STR", [0.0, 920.0, 40.0], [2000.0, 80.0, 80.0], [0.48, 0.53, 0.58]); // RIP-STR-011 Longeron châssis gauche
comp("STR", [0.0, 80.0, 40.0], [80.0, 840.0, 80.0], [0.48, 0.53, 0.58]); // RIP-STR-012 Traverse châssis #1
comp("STR", [640.0, 80.0, 40.0], [80.0, 840.0, 80.0], [0.48, 0.53, 0.58]); // RIP-STR-012 Traverse châssis #2
comp("STR", [1280.0, 80.0, 40.0], [80.0, 840.0, 80.0], [0.48, 0.53, 0.58]); // RIP-STR-012 Traverse châssis #3
comp("STR", [1920.0, 80.0, 40.0], [80.0, 840.0, 80.0], [0.48, 0.53, 0.58]); // RIP-STR-012 Traverse châssis #4
comp("PLN", [62.0, 62.0, 120.0], [1876.0, 876.0, 17.0], [0.73, 0.66, 0.56]); // RIP-PLN-001 Cassette de plancher
comp("PLN", [62.0, 62.0, 137.0], [1876.0, 876.0, 3.0], [0.73, 0.66, 0.56]); // RIP-PLN-002 Revêtement de sol PVC/caoutchouc antidérapant R10/R11
comp("STR", [0.0, 0.0, 120.0], [62.0, 62.0, 2118.0], [0.48, 0.53, 0.58]); // RIP-STR-020 Poteau d'angle #1
comp("STR", [1938.0, 0.0, 120.0], [62.0, 62.0, 2118.0], [0.48, 0.53, 0.58]); // RIP-STR-020 Poteau d'angle #2
comp("STR", [0.0, 938.0, 120.0], [62.0, 62.0, 2118.0], [0.48, 0.53, 0.58]); // RIP-STR-020 Poteau d'angle #3
comp("STR", [1938.0, 938.0, 120.0], [62.0, 62.0, 2118.0], [0.48, 0.53, 0.58]); // RIP-STR-020 Poteau d'angle #4
comp("PAR", [1938.0, 62.0, 120.0], [62.0, 876.0, 2118.0], [0.85, 0.83, 0.78]); // RIP-PAR-002 Paroi arrière
comp("PAR", [62.0, 0.0, 120.0], [1876.0, 62.0, 2118.0], [0.85, 0.83, 0.78]); // RIP-PAR-003 Paroi latérale droite
comp("PAR", [62.0, 938.0, 120.0], [1876.0, 62.0, 2118.0], [0.85, 0.83, 0.78]); // RIP-PAR-004 Paroi latérale gauche
comp("PAR", [0.0, 62.0, 2140.0], [62.0, 876.0, 98.0], [0.85, 0.83, 0.78]); // RIP-PAR-001 Paroi avant — imposte
comp("TOI", [0.0, 0.0, 2238.0], [2000.0, 1000.0, 62.0], [0.79, 0.81, 0.84]); // RIP-TOI-001 Cassette de toiture
comp("TOI", [62.0, 62.0, 2218.0], [1876.0, 876.0, 20.0], [0.79, 0.81, 0.84]); // RIP-TOI-002 Faux-plafond acoustique démontable (absorbant revêtu lavable
comp("POR", [0.0, 62.0, 140.0], [62.0, 876.0, 2000.0], [0.18, 0.44, 0.56]); // RIP-POR-002 Huisserie aluminium
comp("POR", [0.0, 90.0, 145.0], [45.0, 820.0, 1980.0], [0.18, 0.44, 0.56]); // RIP-POR-001 Vantail de porte acoustique
comp("POR", [62.0, 122.0, 1140.0], [60.0, 150.0, 60.0], [0.18, 0.44, 0.56]); // RIP-POR-003 Poignée intérieure de sortie libre (béquille ou barre, mécan
comp("POR", [0.0, 37.0, 1040.0], [62.0, 25.0, 250.0], [0.18, 0.44, 0.56]); // RIP-POR-004 Verrouillage électromécanique côté extérieur (gâche à ruptur
comp("POR", [62.0, 62.0, 2060.0], [40.0, 300.0, 60.0], [0.18, 0.44, 0.56]); // RIP-POR-005 Ferme-porte à glissière côté intérieur (effort ≤ 50 N) + arr
comp("VIT", [0.0, 375.0, 1240.0], [45.0, 250.0, 600.0], [0.62, 0.83, 0.9]); // RIP-VIT-001 Oculus de porte — verre feuilleté de sécurité 44.2 + film de
comp("STR", [1038.0, 62.0, 2038.0], [900.0, 876.0, 180.0], [0.48, 0.53, 0.58]); // RIP-STR-040 Plénum technique arrière (caisson acoustique, trappe d'accès
comp("MOB", [898.0, 140.0, 140.0], [960.0, 720.0, 1050.0], [0.36, 0.62, 0.36]); // RIP-MOB-001 Fauteuil inclinable « zéro gravité » à mécanisme manuel (ret
comp("MOB", [362.0, 908.0, 890.0], [350.0, 30.0, 280.0], [0.36, 0.62, 0.36]); // RIP-MOB-010 Tablette rabattable (charge 15 kg, bords arrondis)
comp("MOB", [82.0, 62.0, 1790.0], [100.0, 60.0, 100.0], [0.36, 0.62, 0.36]); // RIP-MOB-011 Patère double renforcée
comp("MOB", [998.0, 240.0, 200.0], [500.0, 520.0, 280.0], [0.36, 0.62, 0.36]); // RIP-MOB-012 Rangement sac (casier ouvert, ≥ 30 L)
comp("VEN", [1058.0, 82.0, 2048.0], [600.0, 400.0, 160.0], [0.36, 0.75, 0.87]); // RIP-VEN-001 Unité de ventilation double flux simple (insufflation + extr
comp("VEN", [112.0, 798.0, 2128.0], [400.0, 140.0, 20.0], [0.36, 0.75, 0.87]); // RIP-VEN-003 Diffuseur d'insufflation basse vitesse (fente linéaire)
comp("VEN", [1638.0, 400.0, 2028.0], [200.0, 200.0, 10.0], [0.36, 0.75, 0.87]); // RIP-VEN-004 Bouche d'extraction (démontable sans outil)
comp("ELE", [62.0, 798.0, 2128.0], [1876.0, 140.0, 90.0], [0.94, 0.68, 0.31]); // RIP-ELE-010 Corniche technique (gaine plate d'air + chemin de câbles + L
comp("ELE", [1678.0, 82.0, 2048.0], [240.0, 160.0, 150.0], [0.94, 0.68, 0.31]); // RIP-ELE-001 Coffret électrique (disjoncteur différentiel 30 mA, protecti
comp("ELE", [1418.0, 768.0, 2048.0], [220.0, 150.0, 120.0], [0.94, 0.68, 0.31]); // RIP-ELE-002 Batterie/ASI 24 V des fonctions de sécurité (≥ 1 h, à dimens
comp("ELE", [888.0, 908.0, 1440.0], [60.0, 60.0, 60.0], [0.94, 0.68, 0.31]); // RIP-ELE-021 Liseuse LED orientable
comp("ELE", [988.0, 908.0, 840.0], [80.0, 40.0, 80.0], [0.94, 0.68, 0.31]); // RIP-ELE-030 Prise 230 V 2P+T (sous protection 30 mA)
comp("ELE", [1088.0, 908.0, 840.0], [80.0, 40.0, 80.0], [0.94, 0.68, 0.31]); // RIP-ELE-031 Chargeur USB-C PD (≥ 45 W)
comp("IOT", [1058.0, 758.0, 2048.0], [200.0, 150.0, 60.0], [0.56, 0.42, 0.75]); // RIP-IOT-001 Contrôleur local RIPOSE EDGE (automate/SBC industriel, watch
comp("IOT", [122.0, 0.0, 1190.0], [100.0, 25.0, 160.0], [0.56, 0.42, 0.75]); // RIP-IOT-002 Lecteur extérieur QR + NFC + clavier encastré (IP65 si ext.)
comp("IOT", [888.0, 908.0, 1040.0], [180.0, 30.0, 120.0], [0.56, 0.42, 0.75]); // RIP-IOT-003 Écran de commande intérieur 7" tactile (lumière, ventilation
comp("IOT", [1638.0, 420.0, 1988.0], [80.0, 80.0, 30.0], [0.56, 0.42, 0.75]); // RIP-IOT-004 Module capteurs T / HR / CO₂ (NDIR) + COV
comp("IOT", [1000.0, 500.0, 2188.0], [60.0, 60.0, 30.0], [0.56, 0.42, 0.75]); // RIP-IOT-005 Détecteur de présence non intrusif (radar mmWave ou IR passi
comp("SEC", [1338.0, 908.0, 790.0], [60.0, 30.0, 60.0], [0.89, 0.14, 0.1]); // RIP-SEC-001 Bouton SOS #1 (bouton à accrochage + tirette si couchage, si
comp("SEC", [72.0, 67.0, 1140.0], [60.0, 30.0, 60.0], [0.89, 0.14, 0.1]); // RIP-SEC-001 Bouton SOS #2 (bouton à accrochage + tirette si couchage, si
comp("SEC", [800.0, 450.0, 2168.0], [100.0, 100.0, 50.0], [0.89, 0.14, 0.1]); // RIP-SEC-002 Détecteur de fumée optique (autonome ou relié au SSI du site
comp("SEC", [62.0, 400.0, 2160.0], [40.0, 200.0, 60.0], [0.89, 0.14, 0.1]); // RIP-SEC-003 Bloc d'éclairage de sécurité / balisage sortie (autonomie ≥ 
comp("SEC", [0.0, 948.0, 2090.0], [10.0, 50.0, 50.0], [0.89, 0.14, 0.1]); // RIP-SEC-004 Signal extérieur d'alerte (flash + buzzer) et voyant d'état,
