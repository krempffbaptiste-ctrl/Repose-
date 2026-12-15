// RIPOSE x BEC — maquette d'encombrement — RIPOSE RECOVERY (salle collective — 6 fauteuils) — Rév. A — 2026-12-15
// DOCUMENT CONFIDENTIEL — RIPOSE — DOSSIER DE PRÉCONCEPTION DESTINÉ À BEC — NON LIBÉRÉ POUR FABRICATION
// Unités : mm. Référentiel : O = coin ext. avant-droit au sol ; +X avant→arrière ; +Y droite→gauche ; +Z haut.
// Paramètres principaux
L = 6000; W = 3000; H = 2700; wall = 62; roof = 62; ff = 50;
show_cat = ["STR","PAR","PLN","TOI","POR","VIT","THM","VEN","ELE","IOT","SEC","MOB"];
module comp(cat, p, s, col) { if (search([cat], show_cat)[0] != []) color(col) translate(p) cube(s); }

comp("STR", [0.0, 0.0, 0.0], [120.0, 120.0, 20.0], [0.48, 0.53, 0.58]); // RIP-STR-001 Pied réglable vérin #1
comp("STR", [5880.0, 0.0, 0.0], [120.0, 120.0, 20.0], [0.48, 0.53, 0.58]); // RIP-STR-001 Pied réglable vérin #2
comp("STR", [0.0, 2880.0, 0.0], [120.0, 120.0, 20.0], [0.48, 0.53, 0.58]); // RIP-STR-001 Pied réglable vérin #3
comp("STR", [5880.0, 2880.0, 0.0], [120.0, 120.0, 20.0], [0.48, 0.53, 0.58]); // RIP-STR-001 Pied réglable vérin #4
comp("STR", [1940.0, 0.0, 0.0], [120.0, 120.0, 20.0], [0.48, 0.53, 0.58]); // RIP-STR-001 Pied réglable vérin #5
comp("STR", [3940.0, 0.0, 0.0], [120.0, 120.0, 20.0], [0.48, 0.53, 0.58]); // RIP-STR-001 Pied réglable vérin #6
comp("STR", [1940.0, 2880.0, 0.0], [120.0, 120.0, 20.0], [0.48, 0.53, 0.58]); // RIP-STR-001 Pied réglable vérin #7
comp("STR", [3940.0, 2880.0, 0.0], [120.0, 120.0, 20.0], [0.48, 0.53, 0.58]); // RIP-STR-001 Pied réglable vérin #8
comp("STR", [0.0, 0.0, 20.0], [62.0, 3000.0, 30.0], [0.48, 0.53, 0.58]); // RIP-STR-013 Lisse basse périphérique avant (pied de paroi, sans châssis 
comp("STR", [5938.0, 0.0, 20.0], [62.0, 3000.0, 30.0], [0.48, 0.53, 0.58]); // RIP-STR-013 Lisse basse périphérique arrière (pied de paroi, sans châssi
comp("STR", [62.0, 0.0, 20.0], [5876.0, 62.0, 30.0], [0.48, 0.53, 0.58]); // RIP-STR-013 Lisse basse périphérique droite (pied de paroi, sans châssis
comp("STR", [62.0, 2938.0, 20.0], [5876.0, 62.0, 30.0], [0.48, 0.53, 0.58]); // RIP-STR-013 Lisse basse périphérique gauche (pied de paroi, sans châssis
comp("PLN", [62.0, 62.0, 20.0], [5876.0, 2876.0, 27.0], [0.73, 0.66, 0.56]); // RIP-PLN-001 Cassette de plancher
comp("PLN", [62.0, 62.0, 47.0], [5876.0, 2876.0, 3.0], [0.73, 0.66, 0.56]); // RIP-PLN-002 Revêtement de sol PVC/caoutchouc antidérapant R10/R11
comp("STR", [0.0, 0.0, 50.0], [100.0, 100.0, 2588.0], [0.48, 0.53, 0.58]); // RIP-STR-020 Poteau d'angle #1
comp("STR", [5900.0, 0.0, 50.0], [100.0, 100.0, 2588.0], [0.48, 0.53, 0.58]); // RIP-STR-020 Poteau d'angle #2
comp("STR", [0.0, 2900.0, 50.0], [100.0, 100.0, 2588.0], [0.48, 0.53, 0.58]); // RIP-STR-020 Poteau d'angle #3
comp("STR", [5900.0, 2900.0, 50.0], [100.0, 100.0, 2588.0], [0.48, 0.53, 0.58]); // RIP-STR-020 Poteau d'angle #4
comp("PAR", [100.0, 0.0, 50.0], [5800.0, 62.0, 2588.0], [0.85, 0.83, 0.78]); // RIP-PAR-003 Paroi latérale droite
comp("PAR", [100.0, 2938.0, 50.0], [5800.0, 62.0, 2588.0], [0.85, 0.83, 0.78]); // RIP-PAR-004 Paroi latérale gauche
comp("PAR", [0.0, 100.0, 50.0], [62.0, 900.0, 2588.0], [0.85, 0.83, 0.78]); // RIP-PAR-001 Paroi avant — trumeau droit
comp("PAR", [0.0, 2000.0, 50.0], [62.0, 900.0, 2588.0], [0.85, 0.83, 0.78]); // RIP-PAR-001 Paroi avant — trumeau gauche
comp("PAR", [0.0, 1000.0, 2150.0], [62.0, 1000.0, 488.0], [0.85, 0.83, 0.78]); // RIP-PAR-001 Paroi avant — imposte
comp("TOI", [0.0, 0.0, 2638.0], [6000.0, 3000.0, 62.0], [0.79, 0.81, 0.84]); // RIP-TOI-001 Cassette de toiture
comp("TOI", [62.0, 62.0, 2618.0], [5876.0, 2876.0, 20.0], [0.79, 0.81, 0.84]); // RIP-TOI-002 Faux-plafond acoustique démontable (absorbant revêtu lavable
comp("POR", [0.0, 1000.0, 50.0], [62.0, 1000.0, 2100.0], [0.18, 0.44, 0.56]); // RIP-POR-002 Huisserie aluminium
comp("POR", [0.0, 1035.0, 55.0], [45.0, 930.0, 2080.0], [0.18, 0.44, 0.56]); // RIP-POR-001 Vantail de porte acoustique
comp("POR", [62.0, 1060.0, 1050.0], [60.0, 150.0, 60.0], [0.18, 0.44, 0.56]); // RIP-POR-003 Poignée intérieure de sortie libre (béquille ou barre, mécan
comp("POR", [0.0, 975.0, 950.0], [62.0, 25.0, 250.0], [0.18, 0.44, 0.56]); // RIP-POR-004 Verrouillage électromécanique côté extérieur (gâche à ruptur
comp("POR", [62.0, 1000.0, 2070.0], [40.0, 300.0, 60.0], [0.18, 0.44, 0.56]); // RIP-POR-005 Ferme-porte à glissière côté intérieur (effort ≤ 50 N) + arr
comp("VIT", [0.0, 1375.0, 1150.0], [45.0, 250.0, 600.0], [0.62, 0.83, 0.9]); // RIP-VIT-001 Oculus de porte — verre feuilleté de sécurité 44.2 + film de
comp("PAR", [5938.0, 100.0, 0.0], [62.0, 900.0, 2638.0], [0.85, 0.83, 0.78]); // RIP-PAR-002 Paroi arrière — trumeau droit
comp("PAR", [5938.0, 2000.0, 0.0], [62.0, 900.0, 2638.0], [0.85, 0.83, 0.78]); // RIP-PAR-002 Paroi arrière — trumeau gauche
comp("PAR", [5938.0, 1000.0, 2150.0], [62.0, 1000.0, 488.0], [0.85, 0.83, 0.78]); // RIP-PAR-002 Paroi arrière — imposte
comp("POR", [5955.0, 1035.0, 55.0], [45.0, 930.0, 2080.0], [0.18, 0.44, 0.56]); // RIP-POR-010 Porte d'issue arrière (barre anti-panique, sortie libre)
comp("STR", [62.0, 1000.0, 2318.0], [5876.0, 1000.0, 300.0], [0.48, 0.53, 0.58]); // RIP-STR-040 Plénum technique central (au-dessus de l'allée), trappes d'a
comp("MOB", [960.7, 122.0, 50.0], [960.0, 720.0, 1050.0], [0.36, 0.62, 0.36]); // RIP-MOB-001 Fauteuil inclinable « zéro gravité » à mécanisme manuel (ret
comp("MOB", [1940.7, 82.0, 50.0], [40.0, 800.0, 1400.0], [0.36, 0.62, 0.36]); // RIP-MOB-031 Écran séparatif acoustique h 1400 (poste D1/D2)
comp("IOT", [1320.7, 62.0, 750.0], [120.0, 30.0, 80.0], [0.56, 0.42, 0.75]); // RIP-IOT-008 Commande individuelle (lumière/réveil/SOS) poste D1
comp("MOB", [2919.3, 122.0, 50.0], [960.0, 720.0, 1050.0], [0.36, 0.62, 0.36]); // RIP-MOB-001 Fauteuil inclinable « zéro gravité » à mécanisme manuel (ret
comp("MOB", [3899.3, 82.0, 50.0], [40.0, 800.0, 1400.0], [0.36, 0.62, 0.36]); // RIP-MOB-031 Écran séparatif acoustique h 1400 (poste D2/D3)
comp("IOT", [3279.3, 62.0, 750.0], [120.0, 30.0, 80.0], [0.56, 0.42, 0.75]); // RIP-IOT-008 Commande individuelle (lumière/réveil/SOS) poste D2
comp("MOB", [4878.0, 122.0, 50.0], [960.0, 720.0, 1050.0], [0.36, 0.62, 0.36]); // RIP-MOB-001 Fauteuil inclinable « zéro gravité » à mécanisme manuel (ret
comp("IOT", [5238.0, 62.0, 750.0], [120.0, 30.0, 80.0], [0.56, 0.42, 0.75]); // RIP-IOT-008 Commande individuelle (lumière/réveil/SOS) poste D3
comp("MOB", [960.7, 2158.0, 50.0], [960.0, 720.0, 1050.0], [0.36, 0.62, 0.36]); // RIP-MOB-001 Fauteuil inclinable « zéro gravité » à mécanisme manuel (ret
comp("MOB", [1940.7, 2158.0, 50.0], [40.0, 800.0, 1400.0], [0.36, 0.62, 0.36]); // RIP-MOB-031 Écran séparatif acoustique h 1400 (poste G1/G2)
comp("IOT", [1320.7, 2908.0, 750.0], [120.0, 30.0, 80.0], [0.56, 0.42, 0.75]); // RIP-IOT-008 Commande individuelle (lumière/réveil/SOS) poste G1
comp("MOB", [2919.3, 2158.0, 50.0], [960.0, 720.0, 1050.0], [0.36, 0.62, 0.36]); // RIP-MOB-001 Fauteuil inclinable « zéro gravité » à mécanisme manuel (ret
comp("MOB", [3899.3, 2158.0, 50.0], [40.0, 800.0, 1400.0], [0.36, 0.62, 0.36]); // RIP-MOB-031 Écran séparatif acoustique h 1400 (poste G2/G3)
comp("IOT", [3279.3, 2908.0, 750.0], [120.0, 30.0, 80.0], [0.56, 0.42, 0.75]); // RIP-IOT-008 Commande individuelle (lumière/réveil/SOS) poste G2
comp("MOB", [4878.0, 2158.0, 50.0], [960.0, 720.0, 1050.0], [0.36, 0.62, 0.36]); // RIP-MOB-001 Fauteuil inclinable « zéro gravité » à mécanisme manuel (ret
comp("IOT", [5238.0, 2908.0, 750.0], [120.0, 30.0, 80.0], [0.56, 0.42, 0.75]); // RIP-IOT-008 Commande individuelle (lumière/réveil/SOS) poste G3
comp("VEN", [82.0, 1020.0, 2328.0], [600.0, 400.0, 160.0], [0.36, 0.75, 0.87]); // RIP-VEN-001 Unité de ventilation double flux simple (insufflation + extr
comp("VEN", [362.0, 1400.0, 2308.0], [600.0, 200.0, 10.0], [0.36, 0.75, 0.87]); // RIP-VEN-003 Diffuseur d'insufflation basse vitesse (fente linéaire)
comp("VEN", [5338.0, 1400.0, 2308.0], [300.0, 200.0, 10.0], [0.36, 0.75, 0.87]); // RIP-VEN-004 Bouche d'extraction (démontable sans outil)
comp("ELE", [62.0, 2798.0, 2528.0], [5876.0, 140.0, 90.0], [0.94, 0.68, 0.31]); // RIP-ELE-010 Corniche technique (gaine plate d'air + chemin de câbles + L
comp("ELE", [5678.0, 1020.0, 2328.0], [240.0, 160.0, 150.0], [0.94, 0.68, 0.31]); // RIP-ELE-001 Coffret électrique (disjoncteur différentiel 30 mA, protecti
comp("ELE", [5418.0, 1830.0, 2328.0], [220.0, 150.0, 120.0], [0.94, 0.68, 0.31]); // RIP-ELE-002 Batterie/ASI 24 V des fonctions de sécurité (≥ 1 h, à dimens
comp("ELE", [3000.0, 62.0, 1350.0], [60.0, 60.0, 60.0], [0.94, 0.68, 0.31]); // RIP-ELE-021 Liseuse LED orientable
comp("ELE", [3100.0, 62.0, 750.0], [80.0, 40.0, 80.0], [0.94, 0.68, 0.31]); // RIP-ELE-030 Prise 230 V 2P+T (sous protection 30 mA)
comp("ELE", [3200.0, 62.0, 750.0], [80.0, 40.0, 80.0], [0.94, 0.68, 0.31]); // RIP-ELE-031 Chargeur USB-C PD (≥ 45 W)
comp("IOT", [82.0, 1820.0, 2328.0], [200.0, 150.0, 60.0], [0.56, 0.42, 0.75]); // RIP-IOT-001 Contrôleur local RIPOSE EDGE (automate/SBC industriel, watch
comp("IOT", [0.0, 2030.0, 1100.0], [25.0, 100.0, 160.0], [0.56, 0.42, 0.75]); // RIP-IOT-002 Lecteur extérieur QR + NFC + clavier encastré (IP65 si ext.)
comp("IOT", [3000.0, 62.0, 950.0], [180.0, 30.0, 120.0], [0.56, 0.42, 0.75]); // RIP-IOT-003 Écran de commande intérieur 7" tactile (lumière, ventilation
comp("IOT", [5338.0, 1420.0, 2268.0], [80.0, 80.0, 30.0], [0.56, 0.42, 0.75]); // RIP-IOT-004 Module capteurs T / HR / CO₂ (NDIR) + COV
comp("IOT", [3000.0, 1500.0, 2588.0], [60.0, 60.0, 30.0], [0.56, 0.42, 0.75]); // RIP-IOT-005 Détecteur de présence non intrusif (radar mmWave ou IR passi
comp("SEC", [72.0, 2050.0, 1050.0], [60.0, 60.0, 60.0], [0.89, 0.14, 0.1]); // RIP-SEC-001 Bouton SOS #1 (bouton à accrochage + tirette si couchage, si
comp("SEC", [5908.0, 2050.0, 1050.0], [60.0, 60.0, 60.0], [0.89, 0.14, 0.1]); // RIP-SEC-001 Bouton SOS #2 (bouton à accrochage + tirette si couchage, si
comp("SEC", [2800.0, 1450.0, 2568.0], [100.0, 100.0, 50.0], [0.89, 0.14, 0.1]); // RIP-SEC-002 Détecteur de fumée optique (autonome ou relié au SSI du site
comp("SEC", [62.0, 1400.0, 2170.0], [40.0, 200.0, 60.0], [0.89, 0.14, 0.1]); // RIP-SEC-003 Bloc d'éclairage de sécurité / balisage sortie (autonomie ≥ 
comp("SEC", [0.0, 940.0, 2100.0], [10.0, 50.0, 50.0], [0.89, 0.14, 0.1]); // RIP-SEC-004 Signal extérieur d'alerte (flash + buzzer) et voyant d'état,
comp("THM", [1462.0, 1150.0, 2343.0], [900.0, 700.0, 250.0], [0.85, 0.33, 0.31]); // RIP-THM-001 PAC split réversible gainable extra-plate ≈ 3,5 kW froid (un
