"""Registre des risques RIPOSE : fonctions RIPOSE SAFE, AMDEC produit, situations interdisant la mise en
service, matrice réglementaire incendie (France). STATUT : préconception — cotations à revoir en groupe de
travail BEC / RIPOSE / bureau de contrôle. Aucune conformité n'est revendiquée."""
from tables import md

# ---------------------------------------------------------------------------
# Méthode de cotation
# ---------------------------------------------------------------------------
SCALE_G = [(10, "Décès possible sans signe avant-coureur / incendie avec occupant endormi"), (9, "Blessure grave ou irréversible ; occupant bloqué"),
           (7, "Blessure avec arrêt ; exposition prolongée à une ambiance dangereuse"), (5, "Blessure légère ; inconfort fort ; cabine hors service"),
           (3, "Gêne, dégradation esthétique, perte de service courte"), (1, "Sans effet perceptible")]
SCALE_O = [(10, "Quasi certaine (≥ 1 fois/semaine par cabine)"), (8, "Fréquente (≈ 1 fois/mois)"), (6, "Occasionnelle (≈ 1 fois/an)"),
           (4, "Rare (≈ 1 fois sur la vie d'une cabine)"), (2, "Très rare (≈ 1 fois sur le parc de 100 cabines × 10 ans)"), (1, "Pratiquement impossible")]
SCALE_D = [(10, "Indétectable avant l'effet"), (8, "Détectable seulement par inspection non planifiée"), (6, "Détectée par contrôle périodique"),
           (4, "Détectée par surveillance automatique avec délai"), (2, "Détectée immédiatement par surveillance automatique redondante"), (1, "Défaillance impossible à ignorer (barrière physique)")]
ACCEPT = [("RPN ≤ 60 et G ≤ 6", "Acceptable — surveillance"), ("60 < RPN ≤ 120 ou G = 7–8", "Tolérable — actions planifiées avant série"),
          ("RPN > 120", "Inacceptable — actions avant prototype ouvert au public"), ("G ≥ 9 (quel que soit le RPN)", "Traitement obligatoire par barrière physique / indépendante du logiciel ; revue spécialiste")]

# ---------------------------------------------------------------------------
# RIPOSE SAFE (§19)
# ---------------------------------------------------------------------------
SAFE = [
    ("SAFE-01", "Sortie libre depuis l'intérieur", "Enfermement (panne, coupure, verrou, malveillance)",
     "Ouverture de l'intérieur en un seul geste, sans clé, sans énergie, sans réseau, sans application ; effort ≤ 50 N (cible)",
     "Serrure mécanique à fouillot + béquille/barre (RIP-POR-003) ; verrouillage électromécanique uniquement côté extérieur (RIP-POR-004, à rupture de courant ou mécaniquement débrayable)",
     "Pêne grippé, béquille cassée, verrouillage mal câblé (à émission)", "Ouverture toujours possible ; tout verrou intérieur est un verrou de confort neutralisable de l'extérieur par le personnel",
     "FAT-20/FAT-21 (essai hors tension, sous tension, réseau coupé, 1 000 cycles)", "Spécialiste contrôle d'accès + bureau de contrôle"),
    ("SAFE-02", "Bouton SOS identifiable", "Malaise, panique, agression extérieure",
     "Appel à portée de main en position assise, couchée et au sol ; acquittement lumineux ; transmission locale ET distante",
     "RIP-SEC-001 ×2 (+ tirette ACCESS) ; buzzer/flash extérieur RIP-SEC-004 ; relais local indépendant du cloud",
     "Bouton HS, câble coupé, réseau coupé", "Entrée supervisée (fin de ligne) : défaut = alarme technique ; signal extérieur local même sans réseau",
     "FAT-22, SAT-08 (délai d'alerte ≤ 10 s, chaîne complète)", "RIPOSE + exploitant (procédure d'intervention)"),
    ("SAFE-03", "Détection de fumée adaptée", "Incendie (literie, équipement électrique, objet de l'usager)",
     "Détection précoce dans le volume ; alarme locale sonore + extérieure ; report SSI si exigé par le site",
     "RIP-SEC-002 (type et raccordement à déterminer avec le site : autonome ou adressable)", "Encrassement, pile, défaut de liaison",
     "Défaut détecteur = cabine hors service ; alarme feu = déverrouillage extérieur + alerte", "FAT-23, SAT-09, test fonctionnel mensuel", "Bureau de contrôle / SSIAP du site"),
    ("SAFE-04", "Surveillance de la température", "Hyperthermie (COOL, ONE), hypothermie (SNOW), surchauffe d'équipement",
     "Mesure intérieure continue ; seuils d'alerte (ex. > 30 °C ou < 14 °C, à valider) ; limiteur matériel indépendant sur chauffage",
     "RIP-IOT-004 + RIP-SEC-005 (thermostat de sécurité à réarmement manuel)", "Capteur dérivant, régulation bloquée en chauffe",
     "Coupure matérielle du chauffage ; alerte ; mise hors service si seuil critique", "FAT-26, FAT-27", "Thermicien + électricien"),
    ("SAFE-05", "Surveillance de la qualité de l'air", "Confinement, CO₂ élevé, COV",
     "CO₂ ≤ 1000 ppm visé, alarme à 1400 ppm ; débit mini garanti", "RIP-IOT-004 (CO₂ NDIR)", "Capteur dérivé (auto-calibration), capteur HS",
     "Capteur HS = ventilation forcée au débit de relance + alerte maintenance", "FAT-16, FAT-17 (étalonnage, injection CO₂)", "Spécialiste ventilation"),
    ("SAFE-06", "Détection de panne de ventilation", "Confinement, surchauffe",
     "Contrôle de rotation (tachymètre) + débit/pression ; défaut ≤ 60 s", "RIP-VEN-001 (sortie tachy) + pressostat différentiel (à ajouter)",
     "Ventilateur bloqué, filtre colmaté, gaine obstruée", "Alerte occupant + exploitant ; cabine bloquée à la réservation ; occupant invité à sortir si défaut > 10 min (à valider)",
     "FAT-18", "Spécialiste ventilation"),
    ("SAFE-07", "Détection de défaut électrique", "Électrisation, incendie",
     "Protection différentielle 30 mA, magnétothermique, surveillance d'isolement côté TBTS ; mesure d'énergie", "RIP-ELE-001, RIP-IOT-007",
     "Déclenchement, défaut d'isolement, échauffement de connexion", "Coupure ; sécurité secourue maintenue (batterie) ; alerte", "FAT-10 à FAT-13 + vérification initiale par organisme", "Électricien qualifié / organisme"),
    ("SAFE-08", "Éclairage de sécurité", "Obscurité lors d'une coupure : chute, désorientation",
     "Balisage de sortie et éclairage d'ambiance minimal ≥ 1 h (durée à confirmer)", "RIP-SEC-003 + balisage sol RIP-ELE-022", "Batterie en fin de vie",
     "Allumage automatique à la coupure ; autotest", "FAT-24 (coupure secteur), test périodique", "Électricien + bureau de contrôle"),
    ("SAFE-09", "Signalement des anomalies", "Défaut non vu par l'exploitant",
     "Remontée de tout défaut au tableau de bord + journal horodaté ; voyant d'état extérieur", "RIP-IOT-001, RIP-SEC-004", "Réseau coupé",
     "Journal local stocké puis resynchronisé ; voyant local", "FAT-25, FAT-30", "RIPOSE (logiciel)"),
    ("SAFE-10", "Assistance humaine", "Occupant en détresse sans réponse",
     "Personne joignable 100 % du temps d'ouverture ; délai d'arrivée sur place défini par site (ex. ≤ 5 min, à contractualiser)",
     "Procédure exploitant + interphonie (option) ; aucune caméra intérieure", "Personnel absent", "Pas d'ouverture de cabine sans personnel d'astreinte joignable", "SAT-08, audit d'exploitation", "Exploitant du site"),
    ("SAFE-11", "Procédure d'intervention", "Intervention tardive ou dangereuse",
     "Ouverture de secours par l'extérieur (clé/badge personnel) ; procédure écrite : frapper, annoncer, ouvrir", "Cylindre de secours sur RIP-POR-004",
     "Clé indisponible", "Double moyen d'ouverture extérieur (badge + clé mécanique)", "SAT-10 (exercice chronométré)", "Exploitant + RIPOSE"),
    ("SAFE-12", "Mise hors service automatique", "Utilisation d'une cabine en défaut critique",
     "Tout défaut critique (fumée, ventilation, électricité, SOS non acquitté, capteur critique HS) passe la cabine « Hors service » : plus de réservation ni d'ouverture extérieure par QR",
     "RIP-IOT-001 (logique locale)", "Bug logiciel", "Logique locale testée ; fonction de sécurité redondée par voyants et barrières physiques", "FAT-25, FAT-31", "RIPOSE + spécialiste sûreté de fonctionnement"),
]

# ---------------------------------------------------------------------------
# AMDEC produit
# ---------------------------------------------------------------------------
def R(i, el, hz, cause, eff, G, O, D, act, G2, O2, D2, owner, blocking=False, status="Hypothèse"):
    return dict(id=f"R-{i:03d}", element=el, hazard=hz, cause=cause, effect=eff, G=G, O=O, D=D, RPN=G * O * D, actions=act,
                G2=G2, O2=O2, D2=D2, RPN2=G2 * O2 * D2, owner=owner, blocking=blocking, status=status)


RISKS = [
    R(1, "Cabine (tous)", "Incendie", "Court-circuit, connexion desserrée, chargeur d'usager", "Fumées toxiques, occupant endormi", 10, 4, 6,
      "Détecteur de fumée (SAFE-03) ; protections ; matériaux à réaction au feu déclarée ; serrage contrôlé FAT-12 ; sortie libre", 10, 2, 2, "Bureau de contrôle", True, "À valider par un spécialiste"),
    R(2, "Revêtements / isolants", "Incendie — propagation", "PIR, mousse du fauteuil, textiles combustibles", "Développement rapide du feu", 10, 3, 8,
      "Réaction au feu déclarée (NF EN 13501-1) exigée pour chaque matériau ; PIR protégé par parement ; composite alu à âme PE interdit", 10, 2, 4, "RIPOSE + BEC + bureau de contrôle", True, "À valider par un spécialiste"),
    R(3, "Matériel électrique", "Surchauffe", "Sous-dimensionnement câble, coffret confiné, ventilation du coffret", "Départ de feu, coupure", 9, 4, 6,
      "Bilan de puissance (PDF 06) ; thermographie FAT-13 ; coffret ventilé ; sondes de température coffret", 9, 2, 3, "Électricien qualifié", True, "À valider par un spécialiste"),
    R(4, "Ventilation", "Défaillance de ventilation", "Ventilateur HS, filtre colmaté, prise d'air obstruée (neige)", "CO₂ > 1400 ppm, chaleur", 7, 6, 4,
      "Tachy + pressostat (SAFE-06) ; alarme CO₂ ; débit relance ; grille anti-neige SNOW ; filtre suivi en Δp", 7, 3, 2, "Spécialiste ventilation", True, "À tester"),
    R(5, "Alimentation", "Coupure électrique", "Panne réseau site", "Noir, arrêt ventilation, porte ?", 7, 6, 2,
      "Éclairage de sécurité ; sortie mécanique indépendante ; batterie 24 V des fonctions de sécurité ; consigne : occupant invité à sortir si coupure > 10 min (à valider)", 5, 6, 1, "Électricien + RIPOSE", False, "À tester"),
    R(6, "Porte", "Porte bloquée (occupant enfermé)", "Serrure grippée, gel, déformation, verrou électrique à émission mal câblé", "Enfermement, panique", 10, 3, 6,
      "Sortie mécanique prioritaire (SAFE-01) ; verrou électrique côté extérieur seul ; essai 1 000 cycles ; seuil chauffant/joint silicone en SNOW ; contrôle quotidien", 10, 1, 2, "Spécialiste contrôle d'accès", True, "À tester"),
    R(7, "Porte", "Porte bloquée par l'extérieur", "Objet / bagage / personne devant une porte ouvrant vers l'extérieur ; neige accumulée", "Sortie empêchée", 9, 4, 5,
      "Bande de circulation dégagée ≥ 1800 mm (marquage au sol) ; auvent / déneigement SNOW ; consigne exploitant ; option porte coulissante à étudier", 9, 2, 4, "Exploitant + RIPOSE", True, "Non résolue"),
    R(8, "Logiciel / réseau", "Panne informatique", "Crash cloud, perte réseau, bug", "Accès impossible, alertes perdues", 5, 6, 3,
      "Fonctionnement local autonome du contrôleur (PDF 06) ; QR signés vérifiables hors ligne ; journal local ; fonctions de sécurité hors logiciel", 3, 6, 2, "RIPOSE (logiciel)", False, "Hypothèse"),
    R(9, "Contrôle d'accès", "Intrusion pendant occupation", "QR copié / partagé, porte mal refermée", "Agression, vol", 8, 4, 5,
      "QR à usage unique signé HMAC + TTL court ; verrouillage auto ; contact de pêne ; verrou de confort intérieur neutralisable par le personnel", 8, 2, 3, "RIPOSE", True, "À tester"),
    R(10, "Cabine", "Vandalisme", "Dégradation volontaire, graffitis, arrachage de commandes", "Hors service, blessure (arêtes)", 5, 6, 4,
      "Commandes anti-vandales encastrées ; HPL compact ; visserie inviolable ; inspection à chaque nettoyage", 5, 4, 2, "RIPOSE + BEC", False, "Hypothèse"),
    R(11, "Sol / seuil", "Chute / trébuchement", "Seuil, marche extérieure (FF 235 mm), obscurité", "Blessure", 7, 6, 5,
      "Seuil ≤ 20 mm ; nez de marche contrasté ; main courante extérieure ; balisage", 7, 3, 3, "BEC + accessibilité", False, "À tester"),
    R(12, "Sol", "Glissade", "Neige fondue, eau, produit de nettoyage", "Blessure", 7, 8, 4,
      "Revêtement R10/R11 ; bac chaussures + grille gratte-pieds ; nettoyage par voie humide légère + séchage ; essai de glissance", 7, 3, 3, "BEC", False, "À tester"),
    R(13, "Porte", "Pincement des doigts", "Fermeture du vantail, côté paumelles", "Blessure main (enfant)", 6, 5, 4,
      "Ferme-porte à vitesse réglée ; protège-doigts côté paumelles ; effort ≤ 50 N", 6, 2, 3, "BEC", False, "À tester"),
    R(14, "Fauteuil", "Pincement / écrasement mécanisme", "Mécanisme de repose-pieds/dossier", "Blessure", 6, 4, 4,
      "Modèle conforme aux normes mobilier applicables (à identifier) ; carters ; pas de motorisation sans sécurité anti-écrasement", 6, 2, 3, "Fournisseur fauteuil + RIPOSE", False, "À tester"),
    R(15, "Enveloppe", "Infiltration d'eau", "Joint toiture, traversées, condensat", "Moisissures, défaut électrique", 6, 5, 6,
      "Toiture pente ≥ 2 %, manchettes étanches ; essai d'arrosage FAT-05 ; contrôles annuels", 6, 2, 3, "BEC + étancheur", False, "À tester"),
    R(16, "Parois", "Condensation interne", "Pare-vapeur discontinu (W-OUT), ponts thermiques", "Dégradation isolant, moisissures", 6, 5, 8,
      "Pare-vapeur continu ; étude Glaser/WUFI ; rupteurs ; contrôle thermographique", 6, 2, 4, "Thermicien", False, "À valider par un spécialiste"),
    R(17, "Condensats CVC", "Gel des condensats", "Évacuation exposée à −25 °C", "Débordement, glace, arrêt PAC", 5, 6, 4,
      "Cordon chauffant + siphon hors gel ; bac de secours avec détecteur de fuite", 5, 2, 3, "Spécialiste CVC", False, "À tester"),
    R(18, "Structure", "Défaut structurel", "Sous-dimensionnement, soudure, corrosion, charge de neige", "Effondrement toiture, déformation", 10, 2, 6,
      "Note de calcul par ingénieur structure (charges site NF EN 1991) ; contrôles soudures ; galvanisation ext. ; inspection annuelle", 10, 1, 3, "Ingénieur structure", True, "À valider par un spécialiste"),
    R(19, "Ancrage (ext.)", "Renversement / glissement au vent", "Absence d'ancrage, sol meuble", "Cabine renversée", 10, 3, 5,
      "Ancrage obligatoire dimensionné par site ; pas d'ouverture au public sans PV d'ancrage", 10, 1, 2, "Ingénieur structure", True, "À valider par un spécialiste"),
    R(20, "Capteurs", "Défaillance d'un capteur", "Dérive CO₂, T, présence", "Fausse sécurité", 6, 6, 6,
      "Capteurs supervisés (plausibilité, valeurs figées) ; étalonnage annuel ; capteur HS = mode dégradé sûr", 6, 3, 3, "RIPOSE", False, "À tester"),
    R(21, "Détection présence", "Fausse absence", "Occupant immobile non détecté par le radar", "Cabine déclarée libre, nouvel usager / nettoyage alors qu'occupée", 7, 5, 6,
      "Libération seulement après sortie confirmée (porte ouverte puis fermée + absence > N min) ; frapper/annoncer avant ouverture par le personnel", 7, 2, 4, "RIPOSE", False, "À tester"),
    R(22, "Usage", "Mauvaise utilisation", "Plusieurs personnes, enfant seul, animal, cuisson, cigarette", "Confinement, incendie", 8, 5, 5,
      "CGU ; détection de fumée ; capacité affichée ; capteur CO₂ (indicateur de sur-occupation) ; présence de personnel", 8, 3, 4, "Exploitant", False, "Hypothèse"),
    R(23, "Usage", "Occupant en malaise non signalé", "Personne inconsciente, ivresse", "Dégradation de l'état de santé", 9, 3, 7,
      "SOS ; durée maxi de session + alarme fin de session non acquittée → visite du personnel ; aucune surveillance vidéo intérieure", 9, 3, 4, "Exploitant", True, "Non résolue"),
    R(24, "Nettoyage", "Risque chimique pour l'agent", "Mélange de produits, aérosol en volume clos", "Irritation", 5, 4, 4,
      "Produits validés (FDS) ; pas de pulvérisation : pré-imprégnation microfibre ; ventilation en relance pendant nettoyage", 5, 2, 3, "Prestataire nettoyage", False, "Hypothèse"),
    R(25, "Nettoyage", "Risque électrique / TMS agent", "Eau sur prises ; postures en espace exigu", "Électrisation, TMS", 7, 3, 4,
      "Prises IP adapté hors zone de projection ; nettoyage humide (pas de jet) ; manches télescopiques", 7, 2, 3, "Prestataire + RIPOSE", False, "Hypothèse"),
    R(26, "Maintenance", "Électrisation du technicien", "Intervention sous tension sur coffret", "Blessure grave", 9, 3, 4,
      "Consignation (sectionneur cadenassable par cabine) ; habilitations électriques ; TBTS 24 V majoritaire", 9, 1, 2, "Exploitant / mainteneur", True, "À valider par un spécialiste"),
    R(27, "Maintenance", "Chute de hauteur (toiture)", "Accès toiture SNOW/MOUNTAIN (2,5 m), neige/glace", "Blessure", 8, 3, 4,
      "Équipements techniques accessibles du sol (colonne arrière) ; pas d'accès toiture sans moyen adapté (PIRL) ; déneigement depuis le sol", 8, 1, 3, "Exploitant", False, "À valider par BEC"),
    R(28, "Toiture (ext.)", "Chute de neige / glace", "Glissement de la couche de neige sur l'accès", "Blessure usager", 8, 5, 5,
      "Arrêts de neige ; bavette au-dessus de la porte ; déneigement ; porte sur pignon protégé", 8, 2, 4, "BEC + exploitant", True, "À valider par un spécialiste"),
    R(29, "COOL", "Coup de chaleur", "Panne de climatisation à +45 °C", "Hyperthermie de l'occupant", 9, 4, 3,
      "Alarme T intérieure ; ventilation maintenue ; mise hors service + invitation à sortir ; groupe T3 surveillé ; ombrière", 9, 2, 2, "Spécialiste CVC", True, "À tester"),
    R(30, "COOL", "Choc thermique / froid excessif", "Consigne trop basse, soufflage direct", "Inconfort, malaise", 5, 4, 3,
      "Consigne bornée 24–27 °C (confort, pas d'exposition au froid) ; diffuseur hors zone tête", 5, 2, 2, "RIPOSE", False, "Définie"),
    R(31, "SNOW / MOUNTAIN", "Hypothermie", "Panne chauffage à −25 °C", "Refroidissement de l'occupant", 8, 4, 3,
      "Alarme T < 14 °C ; appoint résistif indépendant ; mise hors service ; couverture de secours", 8, 2, 2, "Spécialiste CVC", True, "À tester"),
    R(32, "SNOW / MOUNTAIN", "Obstruction de l'évacuation par les équipements de ski", "Skis, bottes dans l'allée", "Sortie ralentie", 6, 6, 3,
      "Consigne à skis extérieure ; casier dans vestibule hors cheminement (vérifié plan) ; affichage", 6, 3, 2, "RIPOSE", False, "Calcul préliminaire"),
    R(33, "SNOW / MOUNTAIN", "Prise d'air / rejet obstrués par la neige", "Accumulation, givre", "Ventilation insuffisante", 7, 6, 4,
      "Prises en partie haute protégées ; grille chauffée (option) ; détection Δp", 7, 3, 2, "Spécialiste ventilation", True, "À tester"),
    R(34, "MOUNTAIN", "Foudre / surtension", "Orage en altitude", "Destruction électronique, incendie", 7, 4, 6,
      "Parafoudre type 2 ; liaison équipotentielle ; étude ARF selon site", 7, 2, 4, "Électricien", False, "À valider par un spécialiste"),
    R(35, "Implantation ext.", "Risques naturels", "Avalanche, chute de blocs, crue", "Destruction, victimes", 10, 2, 8,
      "Exclusion des zones à risque (PPRN, cartes avalanche) — étude de site obligatoire", 10, 1, 2, "RIPOSE + collectivité", True, "Non résolue"),
    R(36, "ACCESS", "Usager à mobilité réduite ne pouvant atteindre le SOS", "Chute au sol", "Absence d'alerte", 8, 4, 5,
      "Tirette au sol + SOS bas (300 mm) + SOS chevet ; essai par usagers représentatifs", 8, 2, 3, "Spécialiste accessibilité", True, "À tester"),
    R(37, "ACCESS", "Porte trop lourde / rampe glissante", "Effort > 50 N, rampe 10 %", "Accès impossible / chute", 6, 5, 4,
      "Ferme-porte réglé ; option ouvre-porte motorisé avec ouverture manuelle ; rampe antidérapante + chasse-roues", 6, 2, 3, "BEC", False, "À tester"),
    R(38, "RECOVERY", "Évacuation collective ralentie", "6 occupants endormis, fauteuils inclinés", "Retard d'évacuation", 8, 3, 5,
      "Deux issues opposées ; allée 1316 mm ; alarme sonore audible au sommeil (niveau à définir) ; éclairage de sécurité", 8, 2, 3, "Bureau de contrôle", True, "À valider par un spécialiste"),
    R(39, "RECOVERY", "Atteinte à l'intimité / conflit entre usagers", "Espace partagé", "Incident, plainte", 5, 5, 6,
      "Écrans séparatifs ; présence personnel ; pas de caméra dans l'espace de repos (à revoir avec DPO pour l'espace collectif)", 5, 3, 4, "Exploitant", False, "Hypothèse"),
    R(40, "Hygiène", "Contamination croisée", "Nettoyage incomplet, textiles", "Plaintes, infection", 6, 5, 5,
      "Surfaces non poreuses ; housses lavables ; checklist + validation numérique ; audits", 6, 3, 3, "Prestataire nettoyage", False, "À tester"),
    R(41, "Hygiène", "Moisissures / odeurs", "Humidité (bottes, vêtements mouillés)", "Insalubrité", 5, 6, 5,
      "Ventilation continue ; bac à chaussures drainé ; seuil HR alerte 70 % ; séchage casier", 5, 3, 3, "RIPOSE", False, "À tester"),
    R(42, "Vie privée", "Atteinte à la vie privée", "Capteur image, photo de nettoyage mal cadrée, journal nominatif", "Atteinte RGPD", 7, 3, 5,
      "Aucune caméra intérieure ; radar sans image ; photo uniquement cabine vide après sortie confirmée ; minimisation, conservation limitée ; AIPD", 7, 1, 3, "RIPOSE + DPO", True, "À valider par un spécialiste"),
    R(43, "Cybersécurité", "Prise de contrôle à distance", "Firmware non signé, port ouvert", "Ouverture illégitime, déni de service", 8, 3, 6,
      "Mises à jour signées ; VLAN dédié ; pas de service entrant ; tests d'intrusion avant pilote", 8, 2, 3, "RIPOSE (sécurité)", False, "À tester"),
    R(44, "Transport / manutention", "Chute de charge", "Points de levage non dimensionnés", "Blessure, casse", 9, 3, 4,
      "Points de manutention calculés et éprouvés ; plan de levage ; pas de levage par la toiture", 9, 1, 2, "Ingénieur structure + transporteur", True, "À valider par un spécialiste"),
    R(45, "Acoustique", "Bruit excessif (sommeil impossible)", "Isolement insuffisant (≈ 36 dB), ventilateurs", "Insatisfaction (pas de risque sécurité)", 3, 8, 4,
      "Renfort porte/parois, silencieux, sélection des sites ; mesures FAT-35", 3, 4, 3, "Acousticien", False, "Non résolue"),
    R(46, "Alarme", "Alarme incendie du site non perçue dans la cabine", "Isolement acoustique de la cabine", "Évacuation tardive", 9, 4, 5,
      "Report de l'alarme du site dans la cabine (relais SSI → sirène/flash intérieur) — interface à définir avec chaque site", 9, 2, 3, "Bureau de contrôle + site", True, "Non résolue"),
    R(47, "Éclairage", "Éblouissement / obscurité lors du réveil", "Commande défaillante", "Chute", 4, 4, 3, "Balisage permanent basse luminance ; commande locale câblée", 4, 2, 2, "RIPOSE", False, "Hypothèse"),
    R(48, "Électricité ext.", "Défaut d'isolement en milieu humide", "Condensation coffret, eau de fonte", "Électrisation", 9, 3, 4,
      "IP adapté, presse-étoupes, DDR 30 mA, coffret dans colonne technique chauffée ; contrôle d'isolement annuel", 9, 1, 3, "Électricien", True, "À valider par un spécialiste"),
]


def _rpn_class(r, g):
    if g >= 9:
        return "G ≥ 9 : barrière obligatoire"
    return "Inacceptable" if r > 120 else "Tolérable" if r > 60 or g >= 7 else "Acceptable"


def t_scales():
    rows = []
    for (g, gd), (o, od), (d, dd) in zip(SCALE_G, SCALE_O, SCALE_D):
        rows.append((g, gd, o, od, d, dd))
    return md(["G", "Gravité", "O", "Occurrence", "D", "Détectabilité"], rows, "rlrlrl") + "\n\n" + md(["Critère", "Décision"], ACCEPT)


def t_safe():
    return md(["Id", "Fonction", "Risque traité", "Exigence fonctionnelle", "Équipement envisagé", "Mode de défaillance", "Comportement attendu",
               "Vérification", "Responsable de validation"], SAFE)


def t_amdec():
    rows = [(r["id"], r["element"], r["hazard"], r["cause"], r["effect"], r["G"], r["O"], r["D"], r["RPN"], r["actions"], r["G2"], r["O2"], r["D2"], r["RPN2"],
             _rpn_class(r["RPN2"], r["G2"]), "OUI" if r["blocking"] else "non", r["owner"], r["status"]) for r in RISKS]
    return md(["Id", "Élément", "Danger", "Cause", "Effet", "G", "O", "D", "RPN", "Actions correctives", "G'", "O'", "D'", "RPN'", "Classe résiduelle",
               "Bloquant", "Responsable", "Statut"], rows, "lllllrrrrlrrrrllll")


def t_matrix():
    out = []
    for lab, gk, ok in (("Avant actions", "G", "O"), ("Après actions (cible)", "G2", "O2")):
        grid = {}
        for r in RISKS:
            grid.setdefault((r[gk], r[ok]), []).append(r["id"][2:])
        gs = sorted({r[gk] for r in RISKS}, reverse=True)
        os_ = [1, 2, 3, 4, 5, 6, 8, 10]
        rows = [(f"G = {g}",) + tuple(", ".join(grid.get((g, o), [])) or "·" for o in os_) for g in gs]
        out.append(f"**{lab}** (numéros R-xxx)\n\n" + md(["Gravité \\ Occurrence"] + [f"O = {o}" for o in os_], rows))
    return "\n\n".join(out)


NO_GO = [
    ("NG-01", "Sortie libre non démontrée hors tension, sous tension et réseau coupé (FAT-20/21, SAT-06)", "R-006", "Spécialiste contrôle d'accès"),
    ("NG-02", "Absence de détection de fumée opérationnelle ou de report de l'alarme du site (si exigé)", "R-001, R-046", "Bureau de contrôle"),
    ("NG-03", "Réaction au feu d'un matériau non justifiée par document (DoP / PV)", "R-002", "Bureau de contrôle"),
    ("NG-04", "Installation électrique sans vérification initiale par personne/organisme compétent", "R-003, R-048", "Organisme de vérification"),
    ("NG-05", "Ventilation sans contrôle de fonctionnement (tachy/Δp) ou CO₂ > 1400 ppm en essai", "R-004", "Spécialiste ventilation"),
    ("NG-06", "Structure / toiture sans note de calcul pour les charges du site (neige, vent)", "R-018", "Ingénieur structure"),
    ("NG-07", "Cabine extérieure non ancrée ou ancrage non justifié", "R-019", "Ingénieur structure"),
    ("NG-08", "Implantation en zone soumise à un risque naturel incompatible (avalanche, crue, chute de blocs)", "R-035", "RIPOSE + autorité locale"),
    ("NG-09", "Chaîne SOS non testée de bout en bout ou absence de personnel d'intervention joignable", "R-023, SAFE-10", "Exploitant"),
    ("NG-10", "Avis favorable / accord de l'exploitant de l'établissement hôte et, le cas échéant, de la commission de sécurité non obtenu", "§ incendie", "Exploitant du site"),
    ("NG-11", "Présence d'une caméra ou d'un capteur d'image dans l'espace occupé", "R-042", "RIPOSE + DPO"),
    ("NG-12", "COOL / SNOW : alarme de température intérieure inopérante", "R-029, R-031", "Spécialiste CVC"),
    ("NG-13", "Points de levage utilisés sans justification ni épreuve", "R-044", "Ingénieur structure"),
    ("NG-14", "Chute de neige/glace possible au droit de la porte sans protection", "R-028", "BEC + exploitant"),
]


def t_nogo():
    return md(["Id", "Situation interdisant toute mise en service", "Risques liés", "Levée par"], NO_GO)


FIRE = [
    ("Implantation", "Cabine intérieure dans un bâtiment existant (aéroport, gare, centre commercial)",
     "La cabine est un aménagement intérieur de l'ERP hôte ; elle relève des règles de l'établissement (type, catégorie) : GA (gares), M (magasins/centres commerciaux), aéroports souvent classés GA/L/M selon zones ; les cabines à sommeil peuvent introduire une activité de type O (hébergement) — classement à déterminer",
     "Règlement de sécurité ERP (arrêté du 25 juin 1980 modifié, dispositions générales + particulières du type), CCH", "Exploitant + préventionniste + commission de sécurité"),
    ("Implantation", "Cabine intérieure dans un hôtel", "Type O ; locaux à sommeil : exigences renforcées (détection, matériaux, isolement) probables",
     "Règlement ERP type O ; CCH", "Bureau de contrôle + commission de sécurité"),
    ("Implantation", "Cabine en entreprise (non ouverte au public)", "Lieu de travail : code du travail (art. R. 4216-x et R. 4227-x, aménagement et incendie) ; règlement ERP si accueil de public",
     "Code du travail ; éventuellement IGH si immeuble de grande hauteur", "Employeur + préventionniste"),
    ("Implantation", "Cabine extérieure isolée (station, aire d'autoroute)", "Construction autonome ; ERP propre possible (petit établissement, 5e catégorie à confirmer) ; autorisation d'urbanisme",
     "CCH, code de l'urbanisme, règlement ERP (PE) ; règles de l'exploitant de domaine skiable", "Mairie / commission de sécurité / bureau de contrôle"),
    ("Usage", "Repos ou sommeil", "Le sommeil diminue la capacité de réaction : détection automatique et alarme audible/visible indispensables ; durée de séjour à encadrer",
     "Dispositions locaux à sommeil (à confirmer selon type)", "Bureau de contrôle"),
    ("Effectif", "Nombre de cabines / occupants (ONE = 1 ; RECOVERY = 6 ; HUB = 6 + circulation)", "L'effectif cumulé détermine catégorie, dégagements (UP) et moyens de secours",
     "Règlement ERP (calcul de l'effectif, dégagements CO)", "Préventionniste"),
    ("Matériaux", "Réaction au feu", "Classement selon NF EN 13501-1 (Euroclasses) ou PV de classement français M ; exigences variables par type et par élément (parois, plafonds, sols, mobilier, garnissage)",
     "Arrêté du 21 novembre 2002 (réaction au feu) ; règlement ERP AM", "Bureau de contrôle"),
    ("Matériaux", "Mobilier rembourré (fauteuil, matelas)", "Exigences d'allumabilité possibles pour sièges/literie selon type", "Règlement ERP AM / normes EN 1021, EN 597 (à confirmer)", "Fournisseur + bureau de contrôle"),
    ("Électricité", "Installation de la cabine et raccordement", "Conception et réalisation selon NF C 15-100 ; vérifications initiales et périodiques (ERP / lieux de travail)",
     "NF C 15-100 ; règlement ERP EL ; code du travail R. 4226-x", "Organisme de vérification agréé"),
    ("Produit", "Marquage CE", "Pas de marquage CE « cabine » générique : uniquement si une directive/un règlement s'applique (Basse tension, CEM, Machines si mécanismes motorisés, RED si radio) — analyse à mener ; les composants doivent porter leur propre marquage",
     "Directives 2014/35/UE, 2014/30/UE, 2006/42/CE ou règlement (UE) 2023/1230, 2014/53/UE — applicabilité à confirmer", "RIPOSE + organisme notifié si nécessaire"),
    ("Évacuation", "Sortie de la cabine", "Sortie libre sans clé ; porte ouvrant dans le sens de la sortie ; débattement ne réduisant pas les dégagements du site",
     "Règlement ERP CO ; arrêté du 20 avril 2017 (accessibilité) pour les largeurs", "Bureau de contrôle + accessibilité"),
    ("Évacuation", "Alarme de l'établissement hôte", "Audibilité dans une cabine isolée acoustiquement : report de l'alarme générale dans la cabine à prévoir",
     "Règlement ERP MS (SSI) ; NF S 61-xxx (SSI) à confirmer", "Installateur SSI du site"),
    ("Extérieur", "Distance aux bâtiments, accès des secours", "Implantation hors des voies engins / issues ; distance d'isolement à définir", "Règlement ERP / PLU", "SDIS / commission de sécurité"),
]


def t_fire():
    return md(["Critère", "Situation", "Conséquence probable (à confirmer)", "Textes potentiellement applicables (à confirmer par organisme compétent)", "Interlocuteur"], FIRE)


TABLES = {"safe": t_safe, "amdec": t_amdec, "risk_matrix": t_matrix, "no_go": t_nogo, "fire_matrix": t_fire, "risk_scales": t_scales}
