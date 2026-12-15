"""Registre des exigences techniques RIPOSE x BEC (source unique : PDF 01, PDF 14, Excel).
Chaque exigence est reliée à un plan, un composant, un calcul et un essai (matrice de traçabilité).
Statuts : Définie / Hypothèse / Calcul préliminaire / À valider par BEC / À valider par un spécialiste / À tester / Non résolue."""
from tables import md, M

D, H, C, B, S, TT, N = ("Définie", "Hypothèse", "Calcul préliminaire", "À valider par BEC", "À valider par un spécialiste", "À tester", "Non résolue")
ALL = "Tous"
OUT = ["SNOW", "COOL", "MOUNTAIN", "HUB"]
IN = ["ONE", "ACCESS", "RECOVERY"]

# (id, thème, exigence, modèles, source, vérification, plan, composant, calcul, essai, statut)
_R = [
    # --- Dimensions / architecture
    ("EX-DIM-001", "Dimensions", "L'emprise extérieure au sol de la ONE de référence est ≤ 2,00 m² (2000 × 1000 mm), équipements extérieurs encastrés compris.", ["ONE"], "§3, §4", "Inspection", "PLN-03-ONE-05", "RIP-PAR-001..004", "PDF03 §Chaînes de cotes", "FAT-01", D),
    ("EX-DIM-002", "Dimensions", "Les chaînes de cotes X, Y et Z de chaque modèle bouclent sur l'enveloppe nominale avec un écart nul au modèle ; tout dépassement (toiture extérieure) est listé et arbitré.", ALL, "§5, §XXIII", "Analyse", "PLN-03-*-07/08", "—", "PDF03 §Encombrement hors tout", "FAT-01", C),
    ("EX-DIM-003", "Dimensions", "Hauteur libre ≥ 2000 mm sur tout le cheminement porte ↔ poste de repos.", ALL, "§4", "Inspection", "PLN-03-*-07", "RIP-TOI-002", "PDF03 §Vérifications", "FAT-01", C),
    ("EX-DIM-004", "Dimensions", "Zone debout devant le fauteuil redressé de la ONE ≥ 700 mm (modèle : 836 mm).", ["ONE"], "§4, §15", "Inspection", "PLN-03-ONE-15", "RIP-MOB-001", "PDF03 §Chaînes de cotes", "FAT-01", C),
    ("EX-DIM-005", "Dimensions", "Longueur de couchage ≥ 1950 mm pour toute variante proposant un couchage à plat (P95 homme + 70 mm, à confirmer par données anthropométriques).", ["ONE-C", "ONE-XL", "SNOW", "COOL", "MOUNTAIN", "ACCESS"], "§4", "Inspection", "PLN-03-*-15", "RIP-MOB-002", "PDF03 §Conflits", "FAT-01", N),
    ("EX-DIM-006", "Dimensions", "Allée d'évacuation ≥ 600 mm de large sur toute sa longueur, dégagée de 0 à 2000 mm de hauteur (cabines individuelles extérieures).", ["SNOW", "COOL", "MOUNTAIN"], "§4, §16", "Inspection", "PLN-03-SNOW-15", "RIP-MOB-020/022", "PDF03 §Clash", "FAT-01", C),
    ("EX-DIM-007", "Dimensions", "Allée centrale RECOVERY ≥ 900 mm (modèle : 1316 mm) entre fauteuils redressés.", ["RECOVERY"], "§4", "Inspection", "PLN-03-RECOVERY-15", "RIP-MOB-001", "PDF03 §Vérifications", "FAT-01", S),
    ("EX-DIM-008", "Dimensions", "Tolérance d'enveloppe L, W ± 3 mm ; diagonales du châssis : écart ≤ 3 mm ; baie de porte + 2 / 0 mm.", ALL, "§5", "Inspection", "PLN-03-*-11", "RIP-STR-010..012", "PDF03 §Tolérances", "FAT-01", B),
    # --- Structure
    ("EX-STR-001", "Structure", "Le châssis reprend la masse propre de la cabine plus la charge d'exploitation du plancher (hyp. 3,0 kN/m² + 3 kN ponctuel) sans flèche > L/300 entre appuis.", ALL, "§6, §8", "Calcul", "PLN-03-*-11", "RIP-STR-010..012", "PDF02 §Châssis", "FAT-03", S),
    ("EX-STR-002", "Structure", "Chaque cabine extérieure est ancrée au sol ; l'ancrage reprend le renversement, le glissement et le soulèvement dus au vent de site (q_p de site) avec les coefficients réglementaires.", OUT, "§9, §37", "Calcul", "PLN-03-SNOW-06", "RIP-STR-001", "PDF02 §Toiture-vent", "SAT-03", S),
    ("EX-STR-003", "Structure", "La toiture des modèles extérieurs reprend la charge de neige de calcul du site (NF EN 1991-1-3 + AN, altitude réelle) ; aucune toiture n'est déclarée valable pour toutes altitudes.", OUT, "§9", "Calcul", "PLN-03-SNOW-14", "RIP-TOI-001", "PDF02 §Neige", "SAT-03", S),
    ("EX-STR-004", "Structure", "Les points de manutention (fourreaux de fourches, anneaux) sont dimensionnés, marqués (charge maxi) et éprouvés avant tout levage.", ALL, "§6, §36", "Essai", "PLN-03-*-06", "RIP-STR-015", "PDF02 §Manutention", "FAT-03", S),
    ("EX-STR-005", "Structure", "Protection anticorrosion : acier galvanisé à chaud (EN ISO 1461) en extérieur ; visserie inox A4 ; isolement galvanique acier/alu.", OUT, "§6", "Inspection", "PLN-03-SNOW-11", "RIP-STR-010, RIP-FIX-001", "PDF02 §Châssis", "FAT-02", H),
    ("EX-STR-006", "Structure", "Pieds réglables : course ≥ ± 20 mm, réglage accessible sans démontage des parois.", ALL, "§6", "Inspection", "PLN-03-*-06", "RIP-STR-001", "—", "FAT-03", H),
    ("EX-STR-007", "Structure", "Démontabilité : parois, toiture et porte assemblées par fixations mécaniques réversibles ; aucun collage structural non démontable entre modules.", ALL, "§35", "Revue", "PLN-03-*-10", "RIP-FIX-001", "PDF02 §Interfaces", "FAT-04", H),
    # --- Parois / plancher / toiture
    ("EX-PAR-001", "Parois", "U de projet paroi extérieure ≤ 0,30 W/m²K (modèle W-OUT : 0,25) ; paroi intérieure ≤ 1,0 W/m²K.", ["SNOW", "COOL", "MOUNTAIN", "ONE"], "§7", "Calcul", "PLN-03-*-13", "RIP-PAR-001..004", "PDF05 §Coefficients U", "FAT-12", C),
    ("EX-PAR-002", "Parois", "Pare-vapeur continu côté chaud (sd ≥ 18 m, hyp.) ; absence de condensation interstitielle vérifiée (Glaser/dynamique) à −25 °C / 20 °C / 40 % HR.", ["SNOW", "MOUNTAIN"], "§7, §11", "Calcul", "PLN-03-SNOW-13", "RIP-PAR-*", "PDF05 §Condensation", "FAT-12", S),
    ("EX-PAR-003", "Parois", "Parements intérieurs non poreux, résistants aux détergents pH 4–10 et aux désinfectants usuels (fiches à fournir).", ALL, "§7, §27", "Essai", "PLN-03-*-13", "RIP-PAR-*", "—", "FAT-38", H),
    ("EX-PAR-004", "Parois", "Réaction au feu des matériaux conforme au classement requis par le contrôleur technique selon l'implantation ; aucun composite à âme PE.", ALL, "§7, §21", "Revue", "—", "RIP-PAR-*", "PDF07 §Incendie", "FAT-09", S),
    ("EX-PAR-005", "Parois", "Bas de paroi protégé contre les chocs (chaussures de ski, bagages) sur 400 mm.", ["SNOW", "MOUNTAIN"], "§16", "Inspection", "—", "RIP-PAR-010", "—", "FAT-02", H),
    ("EX-PLN-001", "Plancher", "Revêtement de sol antidérapant R10 minimum (R11 en zone d'entrée des modèles montagne), selon méthode d'essai à confirmer.", ALL, "§8", "Essai", "PLN-03-*-12", "RIP-PLN-002", "—", "FAT-06", TT),
    ("EX-PLN-002", "Plancher", "Planéité ≤ 2 mm sous la règle de 2 m ; seuil de porte ≤ 20 mm de ressaut.", ALL, "§8", "Inspection", "PLN-03-*-12", "RIP-PLN-001", "PDF03 §Tolérances", "FAT-01", D),
    ("EX-PLN-003", "Plancher", "Plancher résistant aux chocs ponctuels de chaussures de ski (essai de poinçonnement 3 kN sur 50 × 50 mm, sans désordre).", ["SNOW", "MOUNTAIN"], "§8, §16", "Essai", "PLN-03-SNOW-12", "RIP-PLN-001", "—", "FAT-06", TT),
    ("EX-PLN-004", "Plancher", "Zone chaussures humides avec bac inox affleurant et évacuation/évaporation ; aucune eau stagnante sur le cheminement.", ["SNOW", "MOUNTAIN"], "§8, §16", "Essai", "PLN-03-SNOW-12", "RIP-MOB-021", "—", "FAT-06", H),
    ("EX-PLN-005", "Plancher", "Revêtement remonté en plinthe à gorge (100 mm) et joints soudés : aucune infiltration sous plancher lors d'un nettoyage humide.", ALL, "§8, §27", "Essai", "PLN-03-*-12", "RIP-PLN-002", "—", "FAT-38", H),
    ("EX-TOI-001", "Toiture", "Étanchéité à l'eau de la toiture et des traversées : aucune infiltration après essai d'arrosage (méthode à définir).", OUT, "§9", "Essai", "PLN-03-SNOW-14", "RIP-TOI-001", "—", "FAT-05", TT),
    ("EX-TOI-002", "Toiture", "Pente ≥ 2 % et évacuation des eaux hors du cheminement d'entrée ; arrêts de neige et bavette au-dessus de la porte.", ["SNOW", "MOUNTAIN"], "§9", "Inspection", "PLN-03-SNOW-14", "RIP-TOI-010", "—", "FAT-05", H),
    ("EX-TOI-003", "Toiture", "Ombrière ventilée COOL : réduction des apports solaires de toiture d'au moins 70 % (hyp. de calcul : facteur 0,25).", ["COOL"], "§9, §10", "Calcul", "PLN-03-COOL-14", "RIP-TOI-011", "PDF05 §Apports solaires", "SAT-08", C),
    ("EX-TOI-004", "Toiture", "Toute intégration photovoltaïque est facultative et ne conditionne aucune fonction de sécurité ; aucune autonomie énergétique n'est revendiquée sans bilan démontré.", OUT, "§9, §41", "Revue", "—", "—", "PDF10 §Écoconception", "—", D),
    # --- Thermique / CVC
    ("EX-THM-001", "Thermique", "SNOW/MOUNTAIN : maintien de 19–22 °C intérieur par −25 °C extérieur à 2000 m, cabine occupée, ventilation nominale.", ["SNOW", "MOUNTAIN"], "§10, §11", "Calcul", "PLN-03-SNOW-17", "RIP-THM-001", "PDF05 §Thermique", "SAT-08", C),
    ("EX-THM-002", "Thermique", "COOL : maintien de 24–27 °C intérieur par +45 °C extérieur ; variante renforcée à +50 °C étudiée avec équipement de classe climatique T3 (ISO 5151).", ["COOL"], "§10, §12", "Calcul", "PLN-03-COOL-17", "RIP-THM-001", "PDF05 §Thermique", "SAT-08", C),
    ("EX-THM-003", "Thermique", "Rafraîchissement de confort uniquement : consigne mini 22 °C ; aucun soufflage < 16 °C dans la zone d'occupation.", ["COOL", "MOUNTAIN"], "§12", "Essai", "—", "RIP-THM-001", "—", "FAT-12", D),
    ("EX-THM-004", "Thermique", "ONE intérieure : écart intérieur – hall ≤ 3 K en occupation (nécessite débit renforcé ou rafraîchissement — décision ouverte).", ["ONE"], "§11", "Calcul", "PLN-03-ONE-19", "RIP-THM-010", "PDF05 §Équilibre ONE", "FAT-12", N),
    ("EX-THM-005", "Thermique", "Limiteur de température de sécurité indépendant du contrôleur sur tout chauffage (coupure matérielle).", ALL, "§19", "Essai", "—", "RIP-SEC-005", "—", "FAT-24", S),
    ("EX-THM-006", "Thermique", "Condensats évacués hors gel (cordon chauffant en extérieur), sans ruissellement sur le cheminement.", OUT, "§12", "Essai", "PLN-03-SNOW-17", "RIP-THM-002", "—", "FAT-12", H),
    ("EX-THM-007", "Thermique", "Temps de remise en température après coupure ≤ 2 h à −25 °C (hyp. puissance 2,2 kW disponible).", ["SNOW", "MOUNTAIN"], "§11", "Calcul", "—", "RIP-THM-001", "PDF05 §Stabilisation", "SAT-08", C),
    ("EX-THM-008", "Thermique", "Exclusions : aucune cryothérapie, bain glacé ni équipement médical dans le prototype.", ALL, "§12", "Revue", "—", "—", "—", "—", D),
    # --- Ventilation
    ("EX-VEN-001", "Ventilation", "Débit d'air neuf nominal ≥ 30 m³/h par occupant, indépendant du chauffage/refroidissement ; relance ≥ 2 × nominal.", ALL, "§13", "Essai", "PLN-03-*-19", "RIP-VEN-001", "PDF05 §Ventilation", "FAT-15", C),
    ("EX-VEN-002", "Ventilation", "Concentration CO₂ ≤ 1000 ppm en régime établi (modèle : ≈ 960 ppm) ; alarme et relance automatique à 1400 ppm.", ALL, "§13", "Essai", "PLN-03-*-19", "RIP-IOT-004", "PDF05 §Ventilation", "FAT-15", C),
    ("EX-VEN-003", "Ventilation", "Filtration air neuf ePM1 ≥ 50 % (ISO 16890) ; remplacement du filtre sans outil en ≤ 5 min par l'extérieur ou par trappe de service.", ALL, "§13", "Essai", "PLN-03-*-20", "RIP-VEN-002", "—", "FAT-16", H),
    ("EX-VEN-004", "Ventilation", "Détection de défaut ventilateur (tachymétrie) et de filtre colmaté (Δp ou temps) avec alarme exploitant en ≤ 60 s.", ALL, "§13, §19", "Essai", "—", "RIP-VEN-001, RIP-IOT-001", "—", "FAT-25", H),
    ("EX-VEN-005", "Ventilation", "Vitesse d'air ≤ 0,15 m/s en zone de tête en mode sommeil.", ALL, "§13", "Essai", "PLN-03-*-19", "RIP-VEN-003", "—", "FAT-15", TT),
    ("EX-VEN-006", "Ventilation", "En cas de ventilation insuffisante non rétablie : mise hors réservation, alerte occupant et exploitant ; la porte reste librement ouvrable.", ALL, "§13, §19", "Essai", "—", "RIP-IOT-001", "—", "FAT-25", D),
    ("EX-VEN-007", "Ventilation", "Récupération de chaleur (échangeur) d'efficacité sensible ≥ 70 % (hyp.) sur les modèles extérieurs, avec protection antigel.", ["SNOW", "MOUNTAIN"], "§13", "Calcul", "PLN-03-SNOW-19", "RIP-VEN-001", "PDF05 §Ventilation", "FAT-15", H),
    # --- Acoustique
    ("EX-ACO-001", "Acoustique", "Isolement global intérieur/extérieur D_nT,A ≥ 35 dB visé (estimation actuelle ≈ 36 dB composite, à mesurer).", ALL, "§14", "Essai", "PLN-03-*-13", "RIP-PAR-*, RIP-POR-001", "PDF05 §Acoustique", "FAT-35", TT),
    ("EX-ACO-002", "Acoustique", "Bruit des équipements LAeq ≤ 30 dB(A) à la tête en mode sommeil, ≤ 35 dB(A) en relance.", ALL, "§14", "Essai", "PLN-03-*-17", "RIP-VEN-001, RIP-THM-001", "PDF05 §Acoustique", "FAT-35", TT),
    ("EX-ACO-003", "Acoustique", "Durée de réverbération ≤ 0,4 s (bandes 500–1000 Hz).", ALL, "§14", "Essai", "—", "RIP-TOI-002", "PDF05 §Acoustique", "FAT-35", C),
    ("EX-ACO-004", "Acoustique", "Porte : Rw ≥ 30 dB (objectif 35) avec joint périphérique continu et seuil automatique.", ALL, "§14, §17", "Essai", "PLN-03-*-16", "RIP-POR-001", "—", "FAT-35", TT),
    ("EX-ACO-005", "Acoustique", "Désolidarisation vibratoire des ventilateurs et compresseurs (plots élastomère) ; vibrations non perceptibles au poste de repos.", ALL, "§14", "Essai", "—", "RIP-VEN-001", "—", "FAT-35", H),
    # --- Mobilier
    ("EX-MOB-001", "Mobilier", "Fauteuil inclinable à mécanisme manuel : retour en position assise sans énergie, effort ≤ 150 N (à tester).", ["ONE", "RECOVERY"], "§15", "Essai", "PLN-03-ONE-15", "RIP-MOB-001", "—", "FAT-28", TT),
    ("EX-MOB-002", "Mobilier", "Aucune interférence entre le débattement du fauteuil et les parois, la porte ou le plénum (jeu ≥ 50 mm).", ["ONE", "RECOVERY"], "§15", "Analyse", "PLN-03-ONE-15", "RIP-MOB-001", "PDF03 §Clash", "FAT-28", C),
    ("EX-MOB-003", "Mobilier", "Tablette rabattable : charge 15 kg sans désordre ; bords arrondis R ≥ 3 mm.", ALL, "§15", "Essai", "PLN-03-*-15", "RIP-MOB-010", "—", "FAT-28", H),
    ("EX-MOB-004", "Mobilier", "Housses et garnitures déhoussables ou enduites lavables ; remplacement d'une garniture ≤ 10 min.", ALL, "§15, §27", "Essai", "—", "RIP-MOB-001/013", "—", "FAT-38", H),
    ("EX-MOB-005", "Mobilier", "Bouton SOS atteignable depuis la position de repos (assise et allongée) et depuis le sol.", ALL, "§15, §19", "Inspection", "PLN-03-*-15", "RIP-SEC-001", "—", "FAT-22", D),
    ("EX-MOB-006", "Mobilier", "Prise 230 V, chargeur USB-C ≥ 45 W, liseuse orientable atteignables en position de repos.", ALL, "§15", "Inspection", "PLN-03-*-15", "RIP-ELE-030/031/021", "—", "FAT-28", H),
    ("EX-MOB-007", "Mobilier", "Fixation du mobilier par inserts normalisés interchangeables ; démontage d'un fauteuil ≤ 20 min par 1 personne + aide à la manutention.", ALL, "§15, §35", "Essai", "—", "RIP-MOB-001", "—", "FAT-04", H),
    ("EX-SKI-001", "Équipement ski", "Rangement casque et gants ventilé, porte-manteau renforcé 20 kg, situés hors du cheminement d'évacuation.", ["SNOW", "MOUNTAIN"], "§16", "Inspection", "PLN-03-SNOW-15", "RIP-MOB-020/022", "PDF03 §Clash", "FAT-28", C),
    ("EX-SKI-002", "Équipement ski", "Consigne à skis extérieure (option) ancrée indépendamment, hors zone de maintenance et hors passage d'évacuation.", ["SNOW", "MOUNTAIN"], "§16", "Inspection", "PLN-03-SNOW-05", "RIP-MOB-023", "PDF03 §Clash", "SAT-02", C),
    # --- Porte / accès
    ("EX-POR-001", "Porte", "Sortie libre depuis l'intérieur à tout instant par une seule manœuvre mécanique (béquille ou barre), sans clé, code, énergie, réseau ni application.", ALL, "§17, §18", "Essai", "PLN-03-*-16", "RIP-POR-003", "PDF07 §RIPOSE SAFE", "FAT-20", D),
    ("EX-POR-002", "Porte", "Effort d'ouverture ≤ 50 N (porte fermée, joints neufs et à −25 °C pour les modèles extérieurs).", ALL, "§17", "Essai", "PLN-03-*-16", "RIP-POR-005", "—", "FAT-20", TT),
    ("EX-POR-003", "Porte", "Passage utile ≥ 770 mm (ONE, local < 30 m²) / ≥ 830 mm (ACCESS, RECOVERY) — critères à confirmer.", ALL, "§17", "Inspection", "PLN-03-*-16", "RIP-POR-001/002", "PDF03 §Conflits", "FAT-01", S),
    ("EX-POR-004", "Porte", "Ouverture vers l'extérieur ; le vantail ouvert ne réduit pas un dégagement du bâtiment hôte en dessous du minimum réglementaire (étude d'implantation).", ALL, "§17", "Revue", "PLN-03-ONE-21", "RIP-POR-001", "—", "SAT-02", S),
    ("EX-POR-005", "Porte", "Protection anti-pincement côté paumelles (profil de protection) ; ferme-porte à vitesse de fermeture réglée.", ALL, "§17", "Essai", "PLN-03-*-16", "RIP-POR-001/005", "—", "FAT-20", H),
    ("EX-POR-006", "Porte", "Endurance de la porte et de la serrure ≥ 200 000 cycles (objectif, à confirmer par essai ou déclaration fournisseur).", ALL, "§17", "Essai", "—", "RIP-POR-001/004", "—", "FAT-21", TT),
    ("EX-POR-007", "Porte", "Vitrage de porte feuilleté de sécurité ; dispositif de confidentialité opaque en absence d'alimentation.", ALL, "§17", "Inspection", "PLN-03-*-16", "RIP-VIT-001", "—", "FAT-20", H),
    ("EX-POR-008", "Porte", "En cas de panne électrique, la porte reste ouvrable de l'intérieur ; l'accès extérieur reste possible au personnel par clé mécanique de secours.", ALL, "§17, §18", "Essai", "—", "RIP-POR-004", "—", "FAT-25", D),
    ("EX-ACC-001", "Contrôle d'accès", "QR code temporaire signé (HMAC), nonce ≥ 128 bits, TTL court, usage unique vérifié côté serveur ou contrôleur.", ALL, "§18", "Essai", "—", "RIP-IOT-002, RIP-LOG-001", "PDF06 §Accès", "FAT-30", D),
    ("EX-ACC-002", "Contrôle d'accès", "Mode dégradé hors réseau : le contrôleur valide localement les codes déjà synchronisés pendant ≥ 24 h ; journal mis en file et resynchronisé.", ALL, "§18, §24", "Essai", "—", "RIP-IOT-001", "PDF06 §Modes dégradés", "FAT-25", H),
    ("EX-ACC-003", "Contrôle d'accès", "Détection de fermeture (contact porte + pêne) et d'occupation (capteur non intrusif sans image) journalisées.", ALL, "§18", "Essai", "—", "RIP-POR-006, RIP-IOT-005", "—", "FAT-23", H),
    ("EX-ACC-004", "Contrôle d'accès", "Droits du personnel (nettoyage, maintenance, sécurité) par rôle, révocables, journalisés ; accès d'urgence tracé.", ALL, "§18", "Essai", "—", "RIP-LOG-001", "PDF06 §Cybersécurité", "FAT-30", H),
    # --- Sécurité / incendie
    ("EX-SEC-001", "RIPOSE SAFE", "Bouton SOS : alarme exploitant en ≤ 10 s, acquittement lumineux visible par l'occupant, signal local extérieur même sans réseau.", ALL, "§19", "Essai", "PLN-03-*-15", "RIP-SEC-001/004", "—", "FAT-22", D),
    ("EX-SEC-002", "RIPOSE SAFE", "Détection de fumée dans chaque volume occupé ; raccordement au SSI du site ou détecteur autonome selon décision du contrôleur technique.", ALL, "§19, §21", "Essai", "—", "RIP-SEC-002", "PDF07 §Incendie", "SAT-05", S),
    ("EX-SEC-003", "RIPOSE SAFE", "Éclairage de sécurité et balisage de sortie avec autonomie ≥ 1 h (à confirmer).", ALL, "§19, §23", "Essai", "PLN-03-*-16", "RIP-SEC-003", "—", "FAT-24", S),
    ("EX-SEC-004", "RIPOSE SAFE", "Surveillance continue T, HR, CO₂ ; seuils d'alerte paramétrables ; mise hors service automatique en défaut critique (température > 35 °C intérieur, CO₂ > 2000 ppm, fumée, défaut d'isolement).", ALL, "§19", "Essai", "—", "RIP-IOT-004", "PDF07 §RIPOSE SAFE", "FAT-25", H),
    ("EX-SEC-005", "RIPOSE SAFE", "Les fonctions de sécurité (SOS local, sortie, éclairage de sécurité, coupure chauffage) ne dépendent ni du cloud ni d'Internet.", ALL, "§19, §25", "Essai", "—", "RIP-IOT-001, RIP-ELE-002", "PDF06 §Architecture", "FAT-25", D),
    ("EX-SEC-006", "RIPOSE SAFE", "Alimentation secourue 24 V des fonctions de sécurité ≥ 1 h (modèle : ≈ 34 Wh) ; supervision de la batterie.", ALL, "§22", "Calcul", "PLN-03-*-17", "RIP-ELE-002", "PDF06 §Bilan de puissance", "FAT-24", C),
    ("EX-SEC-007", "RIPOSE SAFE", "Aucune caméra à l'intérieur d'une cabine ; capteurs non intrusifs uniquement.", ALL, "§26", "Inspection", "—", "RIP-IOT-005", "—", "FAT-02", D),
    ("EX-SEC-008", "RIPOSE SAFE", "Procédure d'intervention humaine : accès personnel de secours à une cabine occupée en ≤ 2 min (clé mécanique / badge), tracé.", ALL, "§19", "Essai", "—", "RIP-POR-004", "PDF07 §Intervention", "SAT-06", H),
    ("EX-INC-001", "Incendie", "Matrice réglementaire (ERP/code du travail/hors ERP, intérieur/extérieur, sommeil) validée par un contrôleur technique avant toute mise en service.", ALL, "§21", "Revue", "—", "—", "PDF07 §Matrice", "SAT-05", S),
    ("EX-INC-002", "Incendie", "Charge calorifique limitée : mousses et textiles avec comportement au feu justifié selon exigences retenues ; pas de stockage de matières inflammables.", ALL, "§21", "Revue", "—", "RIP-MOB-*", "PDF07 §Incendie", "FAT-09", S),
    ("EX-INC-003", "Incendie", "Aucune marque de conformité (CE, ERP) n'est revendiquée tant que les évaluations correspondantes ne sont pas réalisées.", ALL, "§21", "Revue", "—", "—", "—", "—", D),
    # --- Électricité / éclairage
    ("EX-ELE-001", "Électricité", "Installation conforme aux règles de l'art (NF C 15-100, à confirmer pour un équipement modulaire), protection différentielle 30 mA sur tous les circuits accessibles.", ALL, "§22", "Essai", "PLN-03-*-18", "RIP-ELE-001", "PDF06 §Architecture", "FAT-10", S),
    ("EX-ELE-002", "Électricité", "Séparation physique des circuits puissance 230 V, TBTS 24 V et communication dans les cheminements.", ALL, "§22", "Inspection", "PLN-03-*-18", "RIP-ELE-010", "—", "FAT-10", D),
    ("EX-ELE-003", "Électricité", "Continuité des masses et équipotentialité de la structure métallique vérifiées (valeurs à fixer par l'électricien).", ALL, "§22", "Essai", "—", "RIP-STR-*", "—", "FAT-10", S),
    ("EX-ELE-004", "Électricité", "Bilan de puissance : ONE ≤ 300 W hors option, SNOW/MOUNTAIN ≤ 2,6 kW, alimentation dédiée par cabine ; comptage énergie par cabine.", ALL, "§22", "Calcul", "—", "RIP-IOT-007", "PDF06 §Bilan de puissance", "FAT-11", C),
    ("EX-ELE-005", "Électricité", "Coffret électrique accessible au seul personnel habilité, sans entrer dans l'espace occupé (trappe extérieure ou colonne technique).", ALL, "§22, §30", "Inspection", "PLN-03-*-20", "RIP-ELE-001", "—", "FAT-02", D),
    ("EX-ELE-006", "Électricité", "Prise usager limitée (puissance et usage) ; interdiction d'appareils de chauffage personnels affichée.", ALL, "§22", "Revue", "—", "RIP-ELE-030", "—", "FAT-11", H),
    ("EX-ECL-001", "Éclairage", "Éclairement général réglable 0–200 lx au plan de travail ; mode veille ≤ 5 lx ; température de couleur 2700–4000 K.", ALL, "§23", "Essai", "PLN-03-*-17", "RIP-ELE-020", "PDF06 §Éclairage", "FAT-13", H),
    ("EX-ECL-002", "Éclairage", "Liseuse : ≥ 300 lx sur la zone de lecture, sans éblouissement de la position allongée.", ALL, "§23", "Essai", "—", "RIP-ELE-021", "PDF06 §Éclairage", "FAT-13", H),
    ("EX-ECL-003", "Éclairage", "Balisage de circulation ≥ 1 lx au sol en mode nuit ; éclairage de sécurité selon référentiel retenu.", ALL, "§23", "Essai", "—", "RIP-ELE-022, RIP-SEC-003", "PDF06 §Éclairage", "FAT-24", S),
    ("EX-ECL-004", "Éclairage", "Allumage automatique de l'éclairage à l'ouverture de la porte et en cas d'alarme.", ALL, "§23", "Essai", "—", "RIP-IOT-001", "—", "FAT-13", H),
    # --- Logiciel / cybersécurité
    ("EX-LOG-001", "Logiciel", "RIPOSE OS gère les 9 états (Disponible … Alerte de sécurité) avec transitions définies ; aucune transition vers « Disponible » sans validation de nettoyage.", ALL, "§24, §25", "Essai", "—", "RIP-LOG-001", "PDF06 §États", "FAT-30", H),
    ("EX-LOG-002", "Logiciel", "Fonctions locales sans Internet : ouverture par code synchronisé, SOS local, régulation CVC/ventilation, éclairage, journal local ≥ 30 jours.", ALL, "§24", "Essai", "—", "RIP-IOT-001", "PDF06 §Local/cloud", "FAT-25", H),
    ("EX-LOG-003", "Logiciel", "Le logiciel de supervision est intégré à la plateforme RIPOSE existante (adaptateur IoT) ; tant qu'aucun matériel n'est raccordé, il reste en mode simulation signalé.", ALL, "§24", "Revue", "—", "RIP-LOG-001", "PDF06 §RIPOSE OS", "FAT-30", D),
    ("EX-CYB-001", "Cybersécurité", "Mises à jour signées et vérifiées avant installation ; retour arrière possible ; aucune mise à jour pendant une occupation.", ALL, "§26", "Essai", "—", "RIP-IOT-001", "PDF06 §Cybersécurité", "FAT-31", H),
    ("EX-CYB-002", "Cybersécurité", "Chiffrement TLS des communications contrôleur ↔ cloud ; authentification mutuelle par certificat d'équipement.", ALL, "§26", "Essai", "—", "RIP-IOT-006", "PDF06 §Cybersécurité", "FAT-31", H),
    ("EX-CYB-003", "Cybersécurité", "Réseau des cabines cloisonné (VLAN dédié), aucun service d'administration exposé ; comptes par défaut supprimés.", ALL, "§26", "Essai", "—", "RIP-IOT-006", "PDF06 §Cybersécurité", "SAT-10", H),
    ("EX-CYB-004", "Cybersécurité", "Minimisation des données : pas de donnée de santé, pas d'image, durée de conservation des journaux définie (hyp. 12 mois) ; analyse d'impact RGPD réalisée.", ALL, "§26", "Revue", "—", "RIP-LOG-001", "PDF06 §Confidentialité", "—", S),
    ("EX-CYB-005", "Cybersécurité", "Procédure de gestion d'incident cyber (détection, isolement, notification) testée avant exploitation.", ALL, "§26", "Essai", "—", "—", "PDF06 §Cybersécurité", "SAT-10", H),
    # --- Nettoyage / maintenance
    ("EX-CLN-001", "Nettoyage", "Remise en service entre deux utilisateurs en 10 min (objectif ; 5 et 15 min étudiées), à confirmer par essais chronométrés.", ALL, "§27, §28", "Essai", "—", "RIP-CLN-001", "PDF08 §Protocole", "FAT-38", TT),
    ("EX-CLN-002", "Nettoyage", "Aucune zone de rétention inaccessible : rayons intérieurs ≥ 10 mm aux angles bas, joints accessibles, mobilier démontable.", ALL, "§27", "Inspection", "PLN-03-*-15", "RIP-MOB-015", "—", "FAT-38", H),
    ("EX-CLN-003", "Nettoyage", "Validation numérique du nettoyage par badge agent ; preuve photographique éventuelle uniquement cabine vide, conservation limitée.", ALL, "§28", "Essai", "—", "RIP-CLN-002", "PDF08 §Parcours", "FAT-30", H),
    ("EX-CLN-004", "Nettoyage", "Pas d'ozone, d'UV-C exposés aux usagers ni de pulvérisation automatique dans le prototype.", ALL, "§28", "Revue", "—", "—", "—", "—", D),
    ("EX-MNT-001", "Maintenance", "Tout module remplaçable (VEN, THM, ELE, IOT, porte, mobilier) est déposable sans démonter une paroi ni la toiture.", ALL, "§30, §35", "Essai", "PLN-03-*-20", "RIP-STR-040", "PDF08 §Maintenance", "FAT-39", H),
    ("EX-MNT-002", "Maintenance", "Accès techniques réservés au personnel autorisé (clé/badge), cabine mise hors service pendant l'intervention.", ALL, "§30", "Essai", "PLN-03-*-20", "RIP-STR-040", "—", "FAT-39", D),
    ("EX-MNT-003", "Maintenance", "Disponibilité des pièces détachées ≥ 10 ans pour les modules critiques (objectif contractuel fournisseurs).", ALL, "§30", "Revue", "—", "—", "PDF04 §Fournisseurs", "—", H),
    ("EX-MNT-004", "Maintenance", "Traçabilité de chaque intervention (date, intervenant, opération, pièces) dans RIPOSE OS.", ALL, "§30", "Essai", "—", "RIP-LOG-001", "—", "FAT-30", H),
    # --- Fabrication / qualité
    ("EX-FAB-001", "Fabrication", "Gamme de fabrication documentée par poste avec contrôles et enregistrements ; aucune cabine expédiée sans FAT complète signée.", ALL, "§33, §38", "Revue", "—", "—", "PDF09", "FAT-40", D),
    ("EX-FAB-002", "Fabrication", "Nombre de références industrielles distinctes réduit par plateforme commune : ≥ 60 % des références communes à au moins deux modèles.", ALL, "§3", "Analyse", "—", "—", "PDF02 §Plateforme", "—", C),
    ("EX-FAB-003", "Fabrication", "Coût de fabrication ONE (série) ≤ 13 000 € HT (modèle : ≈ 14 400 € standard, écart à résorber).", ["ONE"], "§39", "Calcul", "—", "—", "PDF10 §Chiffrage", "—", N),
    ("EX-FAB-004", "Fabrication", "Budget du prototype ONE : 15 000 € HT pour la fabrication (modèle : ≈ 19 000 € hors études et essais).", ["ONE"], "§39", "Calcul", "—", "—", "PDF10 §Prototype", "—", N),
    ("EX-FAB-005", "Fabrication", "Opérations à risque (soudage, levage, électricité) réalisées selon procédures validées et par personnel qualifié/habilité.", ALL, "§33", "Revue", "—", "—", "PDF09", "—", B),
    # --- Transport / installation
    ("EX-TRA-001", "Transport", "Cabine ONE transportable assemblée dans un fourgon/porteur standard et franchissant une porte de 1,10 m × 2,40 m (hors emballage).", ["ONE"], "§36", "Inspection", "PLN-03-ONE-01", "—", "PDF09 §Logistique", "SAT-01", C),
    ("EX-TRA-002", "Transport", "Modèles 2600 × 1800 transportables sur plateau standard sans convoi exceptionnel ; levage par grue sur points éprouvés uniquement.", OUT, "§36", "Revue", "—", "RIP-STR-015", "PDF09 §Logistique", "SAT-01", S),
    ("EX-TRA-003", "Transport", "Masse et centre de gravité marqués sur la cabine ; masse ONE ≈ 630 kg, extérieurs ≈ 1300 kg (estimations).", ALL, "§36", "Calcul", "—", "—", "PDF02 §Masses", "FAT-03", C),
    ("EX-INS-001", "Installation", "Étude d'implantation par site : charge au sol admissible, dégagements, alimentation, réseau, évacuation, accessibilité ; validation exploitant.", ALL, "§36, §37", "Revue", "PLN-03-ONE-21", "—", "PDF11", "SAT-02", S),
    ("EX-INS-002", "Installation", "Sites extérieurs : étude spécifique (neige, vent, sol, risques naturels, autorisations) ; exclusion des zones à risque naturel incompatible.", OUT, "§37", "Revue", "—", "—", "PDF11 §Implantation", "SAT-03", S),
    ("EX-INS-003", "Installation", "Raccordement électrique par professionnel qualifié et vérification initiale avant mise en service.", ALL, "§22, §38", "Essai", "—", "RIP-ELE-001", "—", "SAT-04", S),
    # --- Accessibilité
    ("EX-PMR-001", "Accessibilité", "ACCESS : aire de rotation Ø 1500 mm, passage ≥ 900 mm de part et d'autre du lit (référentiel à confirmer).", ["ACCESS"], "§3", "Inspection", "PLN-03-ACCESS-15", "RIP-MOB-002", "PDF03 §ACCESS", "FAT-01", S),
    ("EX-PMR-002", "Accessibilité", "ACCESS : ressaut d'accès ≤ 20 mm ou rampe ≤ 10 % ; commandes entre 0,90 et 1,30 m ; SOS atteignable depuis le sol.", ["ACCESS"], "§3", "Inspection", "PLN-03-ACCESS-16", "RIP-PLN-012, RIP-SEC-010", "PDF03 §ACCESS", "FAT-01", S),
    ("EX-PMR-003", "Accessibilité", "Information de l'usager accessible (contrastes, pictogrammes, retour sonore et visuel du lecteur).", ALL, "§3, §18", "Inspection", "—", "RIP-IOT-002/003", "—", "FAT-30", H),
    ("EX-PMR-004", "Accessibilité", "Modèles extérieurs : ressaut de 235 mm traité par plateforme/rampe sur site si accessibilité requise.", OUT, "§3", "Revue", "PLN-03-SNOW-01", "RIP-PLN-011", "PDF03 §Conflits", "SAT-02", N),
    # --- Environnement
    ("EX-ENV-001", "Environnement", "Démontabilité et tri en fin de vie : ≥ 85 % de la masse séparable par matériau (objectif, à démontrer).", ALL, "§41", "Analyse", "PLN-03-*-10", "—", "PDF10 §Écoconception", "—", H),
    ("EX-ENV-002", "Environnement", "Consommation électrique ONE ≤ 1,5 kWh/jour hors rafraîchissement (modèle : ≈ 1,0 kWh/j).", ["ONE"], "§41", "Calcul", "—", "—", "PDF06 §Bilan", "SAT-09", C),
    ("EX-ENV-003", "Environnement", "Fluides frigorigènes : privilégier un fluide à faible PRG ; charge et étanchéité conformes à la réglementation F-Gas (à confirmer).", ["SNOW", "COOL", "MOUNTAIN"], "§41", "Revue", "—", "RIP-THM-001", "—", "—", S),
    ("EX-ENV-004", "Environnement", "Approvisionnement local privilégié (critère de sélection fournisseurs) et réduction des chutes (calepinage panneaux).", ALL, "§41", "Revue", "—", "—", "PDF04 §Fournisseurs", "—", H),
]

REQS = [dict(id=r[0], theme=r[1], text=r[2], models=r[3] if isinstance(r[3], str) else ", ".join(r[3]), source=r[4], verif=r[5],
             plan=r[6], comp=r[7], calc=r[8], test=r[9], status=r[10]) for r in _R]
STATUSES = [D, H, C, B, S, TT, N]


def t_req_all():
    return md(["ID", "Thème", "Exigence", "Modèles", "Source", "Vérif.", "Statut"],
              [(r["id"], r["theme"], r["text"], r["models"], r["source"], r["verif"], r["status"]) for r in REQS], "lllllll")


def t_by_theme():
    themes = []
    for r in REQS:
        if r["theme"] not in themes:
            themes.append(r["theme"])
    rows = []
    for th in themes:
        rr = [r for r in REQS if r["theme"] == th]
        rows.append((th, len(rr), *(sum(1 for r in rr if r["status"] == s) for s in STATUSES)))
    rows.append(("**Total**", f"**{len(REQS)}**", *(f"**{sum(1 for r in REQS if r['status'] == s)}**" for s in STATUSES)))
    return md(["Thème", "Nb", *STATUSES], rows, "lr" + "r" * len(STATUSES))


def t_trace():
    return md(["ID", "Exigence (résumé)", "Plan", "Composant", "Calcul", "Essai", "Statut"],
              [(r["id"], r["text"][:90] + ("…" if len(r["text"]) > 90 else ""), r["plan"], r["comp"], r["calc"], r["test"], r["status"]) for r in REQS])


TABLES = {"req_all": t_req_all, "req_by_theme": t_by_theme, "trace_matrix": t_trace}

if __name__ == "__main__":
    print(len(REQS)); print(t_by_theme())
