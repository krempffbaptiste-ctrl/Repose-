// RIPOSE x BEC — maquette d'encombrement — RIPOSE SNOW (stations de ski, froid) — Rév. A — 2026-12-15
// DOCUMENT CONFIDENTIEL — RIPOSE — DOSSIER DE PRÉCONCEPTION DESTINÉ À BEC — NON LIBÉRÉ POUR FABRICATION
// Unités : mm. Référentiel : O = coin ext. avant-droit au sol ; +X avant→arrière ; +Y droite→gauche ; +Z haut.
// Paramètres principaux
L = 2600; W = 1800; H = 2500; wall = 165; roof = 200; ff = 235;
show_cat = ["STR","PAR","PLN","TOI","POR","VIT","THM","VEN","ELE","IOT","SEC","MOB"];
module comp(cat, p, s, col) { if (search([cat], show_cat)[0] != []) color(col) translate(p) cube(s); }

comp("STR", [0.0, 0.0, 0.0], [120.0, 120.0, 50.0], [0.48, 0.53, 0.58]); // RIP-STR-001 Pied réglable à platine d’ancrage #1
comp("STR", [2480.0, 0.0, 0.0], [120.0, 120.0, 50.0], [0.48, 0.53, 0.58]); // RIP-STR-001 Pied réglable à platine d’ancrage #2
comp("STR", [0.0, 1680.0, 0.0], [120.0, 120.0, 50.0], [0.48, 0.53, 0.58]); // RIP-STR-001 Pied réglable à platine d’ancrage #3
comp("STR", [2480.0, 1680.0, 0.0], [120.0, 120.0, 50.0], [0.48, 0.53, 0.58]); // RIP-STR-001 Pied réglable à platine d’ancrage #4
comp("STR", [1240.0, 0.0, 0.0], [120.0, 120.0, 50.0], [0.48, 0.53, 0.58]); // RIP-STR-001 Pied réglable à platine d’ancrage #5
comp("STR", [1240.0, 1680.0, 0.0], [120.0, 120.0, 50.0], [0.48, 0.53, 0.58]); // RIP-STR-001 Pied réglable à platine d’ancrage #6
comp("STR", [0.0, 0.0, 50.0], [2600.0, 100.0, 160.0], [0.48, 0.53, 0.58]); // RIP-STR-010 Longeron châssis droit
comp("STR", [0.0, 1700.0, 50.0], [2600.0, 100.0, 160.0], [0.48, 0.53, 0.58]); // RIP-STR-011 Longeron châssis gauche
comp("STR", [0.0, 100.0, 50.0], [100.0, 1600.0, 160.0], [0.48, 0.53, 0.58]); // RIP-STR-012 Traverse châssis #1
comp("STR", [625.0, 100.0, 50.0], [100.0, 1600.0, 160.0], [0.48, 0.53, 0.58]); // RIP-STR-012 Traverse châssis #2
comp("STR", [1250.0, 100.0, 50.0], [100.0, 1600.0, 160.0], [0.48, 0.53, 0.58]); // RIP-STR-012 Traverse châssis #3
comp("STR", [1875.0, 100.0, 50.0], [100.0, 1600.0, 160.0], [0.48, 0.53, 0.58]); // RIP-STR-012 Traverse châssis #4
comp("STR", [2500.0, 100.0, 50.0], [100.0, 1600.0, 160.0], [0.48, 0.53, 0.58]); // RIP-STR-012 Traverse châssis #5
comp("PLN", [165.0, 165.0, 70.0], [2270.0, 1470.0, 162.0], [0.73, 0.66, 0.56]); // RIP-PLN-001 Cassette de plancher isolée
comp("PLN", [165.0, 165.0, 232.0], [2270.0, 1470.0, 3.0], [0.73, 0.66, 0.56]); // RIP-PLN-002 Revêtement de sol PVC/caoutchouc antidérapant R10/R11
comp("STR", [0.0, 0.0, 210.0], [165.0, 165.0, 2090.0], [0.48, 0.53, 0.58]); // RIP-STR-020 Poteau d'angle #1
comp("STR", [2435.0, 0.0, 210.0], [165.0, 165.0, 2090.0], [0.48, 0.53, 0.58]); // RIP-STR-020 Poteau d'angle #2
comp("STR", [0.0, 1635.0, 210.0], [165.0, 165.0, 2090.0], [0.48, 0.53, 0.58]); // RIP-STR-020 Poteau d'angle #3
comp("STR", [2435.0, 1635.0, 210.0], [165.0, 165.0, 2090.0], [0.48, 0.53, 0.58]); // RIP-STR-020 Poteau d'angle #4
comp("PAR", [2435.0, 165.0, 210.0], [165.0, 1470.0, 2090.0], [0.85, 0.83, 0.78]); // RIP-PAR-002 Paroi arrière
comp("PAR", [165.0, 0.0, 210.0], [2270.0, 165.0, 2090.0], [0.85, 0.83, 0.78]); // RIP-PAR-003 Paroi latérale droite
comp("PAR", [165.0, 1635.0, 210.0], [2270.0, 165.0, 2090.0], [0.85, 0.83, 0.78]); // RIP-PAR-004 Paroi latérale gauche
comp("PAR", [0.0, 165.0, 210.0], [165.0, 590.0, 2090.0], [0.85, 0.83, 0.78]); // RIP-PAR-001 Paroi avant — trumeau droit
comp("PAR", [0.0, 755.0, 2235.0], [165.0, 880.0, 65.0], [0.85, 0.83, 0.78]); // RIP-PAR-001 Paroi avant — imposte
comp("TOI", [0.0, 0.0, 2300.0], [2600.0, 1800.0, 200.0], [0.79, 0.81, 0.84]); // RIP-TOI-001 Cassette de toiture isolée, pente 2 % mini
comp("TOI", [165.0, 165.0, 2280.0], [2270.0, 1470.0, 20.0], [0.79, 0.81, 0.84]); // RIP-TOI-002 Faux-plafond acoustique démontable (absorbant revêtu lavable
comp("POR", [0.0, 755.0, 235.0], [165.0, 880.0, 2000.0], [0.18, 0.44, 0.56]); // RIP-POR-002 Huisserie (bâti) aluminium à rupture de pont thermique
comp("POR", [0.0, 780.0, 240.0], [45.0, 830.0, 1980.0], [0.18, 0.44, 0.56]); // RIP-POR-001 Vantail de porte isolé
comp("POR", [165.0, 815.0, 1235.0], [60.0, 150.0, 60.0], [0.18, 0.44, 0.56]); // RIP-POR-003 Poignée intérieure de sortie libre (béquille ou barre, mécan
comp("POR", [0.0, 730.0, 1135.0], [165.0, 25.0, 250.0], [0.18, 0.44, 0.56]); // RIP-POR-004 Verrouillage électromécanique côté extérieur (gâche à ruptur
comp("POR", [165.0, 755.0, 2155.0], [40.0, 300.0, 60.0], [0.18, 0.44, 0.56]); // RIP-POR-005 Ferme-porte à glissière côté intérieur (effort ≤ 50 N) + arr
comp("VIT", [0.0, 1070.0, 1335.0], [45.0, 250.0, 600.0], [0.62, 0.83, 0.9]); // RIP-VIT-001 Oculus de porte — verre feuilleté de sécurité 44.2 + film de
comp("VIT", [900.0, 0.0, 1135.0], [700.0, 165.0, 500.0], [0.62, 0.83, 0.9]); // RIP-VIT-002 Fenêtre fixe vitrage feuilleté #1
comp("STR", [1985.0, 1015.0, 235.0], [450.0, 620.0, 2045.0], [0.48, 0.53, 0.58]); // RIP-STR-040 Colonne technique arrière-gauche (cloison isolée + porte de 
comp("MOB", [535.0, 165.0, 235.0], [1900.0, 800.0, 450.0], [0.36, 0.62, 0.36]); // RIP-MOB-002 Couchette compacte (sommier lattes + matelas mousse HR houss
comp("MOB", [1735.0, 165.0, 1035.0], [400.0, 30.0, 280.0], [0.36, 0.62, 0.36]); // RIP-MOB-010 Tablette rabattable (charge 15 kg, bords arrondis)
comp("MOB", [185.0, 205.0, 1885.0], [120.0, 60.0, 120.0], [0.36, 0.62, 0.36]); // RIP-MOB-011 Patère double renforcée
comp("MOB", [735.0, 185.0, 285.0], [600.0, 760.0, 300.0], [0.36, 0.62, 0.36]); // RIP-MOB-012 Rangement sac (casier ouvert, ≥ 30 L)
comp("MOB", [165.0, 345.0, 1135.0], [300.0, 400.0, 550.0], [0.36, 0.62, 0.36]); // RIP-MOB-020 Rangement casque + gants (casier ventilé, égouttoir) dans le
comp("MOB", [175.0, 1185.0, 195.0], [350.0, 440.0, 40.0], [0.36, 0.62, 0.36]); // RIP-MOB-021 Zone chaussures humides : bac inox encastré affleurant + cai
comp("MOB", [165.0, 345.0, 1785.0], [60.0, 400.0, 150.0], [0.36, 0.62, 0.36]); // RIP-MOB-022 Porte-manteau renforcé (charge 20 kg) au-dessus du casier, s
comp("MOB", [1650.0, -450.0, 0.0], [900.0, 400.0, 1900.0], [0.36, 0.62, 0.36]); // RIP-MOB-023 Consigne à skis extérieure facultative (4 paires, cadenassab
comp("TOI", [0.0, 0.0, 2500.0], [2600.0, 1800.0, 40.0], [0.79, 0.81, 0.84]); // RIP-TOI-010 Arrêts de neige + bavette anti-chute de glace au-dessus de l
comp("PLN", [-600.0, 755.0, 0.0], [600.0, 880.0, 30.0], [0.73, 0.66, 0.56]); // RIP-PLN-010 Grille gratte-pieds (option seuil chauffant)
comp("PLN", [-600.0, 695.0, 0.0], [600.0, 1000.0, 215.0], [0.73, 0.66, 0.56]); // RIP-PLN-011 Marche/palier extérieur amovible (2 marches) — rampe si acce
comp("VEN", [2005.0, 1035.0, 245.0], [410.0, 400.0, 300.0], [0.36, 0.75, 0.87]); // RIP-VEN-001 Unité de ventilation double flux à récupération (échangeur e
comp("VEN", [215.0, 1495.0, 2190.0], [400.0, 140.0, 20.0], [0.36, 0.75, 0.87]); // RIP-VEN-003 Diffuseur d'insufflation basse vitesse (fente linéaire)
comp("VEN", [1765.0, 1235.0, 2270.0], [200.0, 200.0, 10.0], [0.36, 0.75, 0.87]); // RIP-VEN-004 Bouche d'extraction (démontable sans outil)
comp("ELE", [165.0, 1495.0, 2190.0], [2270.0, 140.0, 90.0], [0.94, 0.68, 0.31]); // RIP-ELE-010 Corniche technique (gaine plate d'air + chemin de câbles + L
comp("ELE", [2175.0, 1035.0, 575.0], [240.0, 160.0, 300.0], [0.94, 0.68, 0.31]); // RIP-ELE-001 Coffret électrique (disjoncteur différentiel 30 mA, protecti
comp("ELE", [2005.0, 1035.0, 895.0], [220.0, 150.0, 120.0], [0.94, 0.68, 0.31]); // RIP-ELE-002 Batterie/ASI 24 V des fonctions de sécurité (≥ 1 h, à dimens
comp("ELE", [935.0, 165.0, 1535.0], [60.0, 60.0, 60.0], [0.94, 0.68, 0.31]); // RIP-ELE-021 Liseuse LED orientable
comp("ELE", [1035.0, 165.0, 935.0], [80.0, 40.0, 80.0], [0.94, 0.68, 0.31]); // RIP-ELE-030 Prise 230 V 2P+T (sous protection 30 mA)
comp("ELE", [1135.0, 165.0, 935.0], [80.0, 40.0, 80.0], [0.94, 0.68, 0.31]); // RIP-ELE-031 Chargeur USB-C PD (≥ 45 W)
comp("IOT", [2005.0, 1455.0, 1035.0], [200.0, 150.0, 60.0], [0.56, 0.42, 0.75]); // RIP-IOT-001 Contrôleur local RIPOSE EDGE (automate/SBC industriel, watch
comp("IOT", [0.0, 615.0, 1285.0], [25.0, 100.0, 160.0], [0.56, 0.42, 0.75]); // RIP-IOT-002 Lecteur extérieur QR + NFC + clavier encastré (IP65 si ext.)
comp("IOT", [935.0, 165.0, 1135.0], [180.0, 30.0, 120.0], [0.56, 0.42, 0.75]); // RIP-IOT-003 Écran de commande intérieur 7" tactile (lumière, ventilation
comp("IOT", [1765.0, 1255.0, 2230.0], [80.0, 80.0, 30.0], [0.56, 0.42, 0.75]); // RIP-IOT-004 Module capteurs T / HR / CO₂ (NDIR) + COV
comp("IOT", [1300.0, 900.0, 2250.0], [60.0, 60.0, 30.0], [0.56, 0.42, 0.75]); // RIP-IOT-005 Détecteur de présence non intrusif (radar mmWave ou IR passi
comp("SEC", [1935.0, 165.0, 835.0], [60.0, 60.0, 60.0], [0.89, 0.14, 0.1]); // RIP-SEC-001 Bouton SOS #1 (bouton à accrochage + tirette si couchage, si
comp("SEC", [365.0, 1605.0, 1235.0], [60.0, 60.0, 60.0], [0.89, 0.14, 0.1]); // RIP-SEC-001 Bouton SOS #2 (bouton à accrochage + tirette si couchage, si
comp("SEC", [1100.0, 850.0, 2230.0], [100.0, 100.0, 50.0], [0.89, 0.14, 0.1]); // RIP-SEC-002 Détecteur de fumée optique (autonome ou relié au SSI du site
comp("SEC", [165.0, 1095.0, 2255.0], [40.0, 200.0, 60.0], [0.89, 0.14, 0.1]); // RIP-SEC-003 Bloc d'éclairage de sécurité / balisage sortie (autonomie ≥ 
comp("SEC", [0.0, 695.0, 2185.0], [10.0, 50.0, 50.0], [0.89, 0.14, 0.1]); // RIP-SEC-004 Signal extérieur d'alerte (flash + buzzer) et voyant d'état,
comp("THM", [1995.0, 1025.0, 1335.0], [430.0, 600.0, 900.0], [0.85, 0.33, 0.31]); // RIP-THM-001 PAC air/air monobloc réversible (sans unité extérieure) ≈ 2,
