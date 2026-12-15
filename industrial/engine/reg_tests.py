"""Protocole de réception RIPOSE : essais en usine (FAT) et sur site (SAT).
La colonne « Résultat » est VOLONTAIREMENT VIDE : aucun essai n'a été réalisé."""
from tables import md


def T(i, ph, dom, obj, meth, instr, cond, crit, owner, fail):
    return dict(id=i, phase=ph, domaine=dom, objectif=obj, methode=meth, instrument=instr, conditions=cond, critere=crit, resultat="", responsable=owner, echec=fail)


NC = "Fiche de non-conformité ; correction ; ré-essai complet"
TESTS = [
    T("FAT-01", "FAT", "Dimensionnel", "Vérifier l'enveloppe et les cotes intérieures", "Mesure L, W, H, intérieur, diagonales du châssis", "Mètre ruban classe II, télémètre laser, équerre",
      "Cabine sur pieds réglés de niveau, 20 ± 5 °C", "Ext. ± 3 mm ; H ± 5 mm ; diagonales écart ≤ 3 mm ; int. ≥ cotes PDF 03 − 3 mm", "Qualité BEC", NC),
    T("FAT-02", "FAT", "Dimensionnel", "Passage utile de porte et seuil", "Mesure vantail ouvert à 90°, hauteur libre, ressaut", "Réglet, jauge de ressaut",
      "Porte réglée", "Passage ONE ≥ 770 mm (critère à confirmer) ; ressaut ≤ 20 mm ; hauteur libre ≥ 2000 mm", "Qualité BEC", "Blocage : reprise huisserie"),
    T("FAT-03", "FAT", "Visuel", "Aspect, arêtes, finitions", "Inspection visuelle sous éclairage ≥ 500 lx, toucher des arêtes", "Lampe, check-list",
      "Cabine nettoyée", "Aucune arête vive ; aucun défaut > 2 mm visible à 1 m ; joints continus", "Qualité BEC", "Retouche"),
    T("FAT-04", "FAT", "Assemblages", "Couple de serrage et intégrité des assemblages", "Contrôle des couples sur échantillon de 20 % ; marquage peinture", "Clé dynamométrique étalonnée",
      "Après assemblage complet", "100 % des couples dans la tolérance du plan ; aucun desserrage", "Qualité BEC", "Resserrage + contrôle 100 %"),
    T("FAT-05", "FAT", "Étanchéité", "Étanchéité à l'eau de l'enveloppe (ext.)", "Arrosage toiture et façades (débit et durée à définir, référence méthode type EN 1027 / arrosage chantier)", "Rampe d'arrosage, chronomètre, papier indicateur",
      "Cabine complète, portes fermées", "Aucune trace d'eau intérieure après 30 min + 1 h d'observation", "Qualité BEC", "Reprise joints ; ré-essai"),
    T("FAT-06", "FAT", "Étanchéité", "Étanchéité à l'air (indicatif)", "Mise en dépression au ventilateur, mesure de fuite", "Ventilateur étalonné type porte soufflante, manomètre",
      "Bouches obturées", "Débit de fuite à 50 Pa à fixer après prototype (valeur cible à définir) ; localisation des fuites", "Thermicien", "Reprise"),
    T("FAT-07", "FAT", "Structure", "Rigidité du plancher", "Charge ponctuelle 3 kN sur 50 × 50 mm + charge répartie (valeur à confirmer)", "Masses étalonnées, comparateur",
      "Plancher fini", "Flèche ≤ L/300 (à confirmer) ; aucune déformation résiduelle", "Ingénieur structure", "Renfort ; recalcul"),
    T("FAT-08", "FAT", "Structure", "Contrôle des soudures (châssis acier)", "Contrôle visuel 100 % + ressuage sur échantillon", "Kit ressuage, jauge",
      "Avant galvanisation", "Classe de qualité selon EN ISO 5817 à définir par l'ingénieur structure", "Soudeur qualifié + contrôle", "Reprise soudure"),
    T("FAT-09", "FAT", "Structure", "Points de manutention", "Épreuve de levage à 1,25 × charge (ou valeur fixée par l'ingénieur)", "Dynamomètre, appareil de levage",
      "Zone balisée", "Aucune déformation permanente ; PV d'épreuve", "Ingénieur structure", "Interdiction de levage"),
    T("FAT-10", "FAT", "Électrique", "Continuité des conducteurs de protection", "Mesure de continuité entre bornes de terre et masses", "Contrôleur d'installation (multifonction)",
      "Hors tension", "Résistance conforme NF C 15-100 (valeur à confirmer par électricien)", "Électricien qualifié", "Blocage mise sous tension"),
    T("FAT-11", "FAT", "Électrique", "Résistance d'isolement", "Mesure 500 V DC sur circuits 230 V", "Mégohmmètre", "Hors tension, équipements sensibles débranchés",
      "≥ 1 MΩ (à confirmer)", "Électricien qualifié", "Recherche défaut"),
    T("FAT-12", "FAT", "Électrique", "Fonctionnement des dispositifs différentiels", "Test de déclenchement (temps et courant)", "Contrôleur d'installation",
      "Sous tension", "Déclenchement ≤ 30 mA et dans les temps normatifs", "Électricien qualifié", "Remplacement"),
    T("FAT-13", "FAT", "Électrique", "Échauffements", "Thermographie coffret après 2 h à P max", "Caméra thermique (hors occupation)", "Charge max simulée",
      "Aucun point > 60 °C (à confirmer) ; ΔT connexions ≤ 10 K", "Électricien", "Resserrage / redimensionnement"),
    T("FAT-14", "FAT", "Électrique", "Bilan de puissance réel", "Mesure P par circuit en modes veille/nominal/max", "Compteur Modbus + pince wattmétrique",
      "Tous modes", "Écart ≤ 15 % vs bilan PDF 06", "Électricien + RIPOSE", "Mise à jour bilan"),
    T("FAT-15", "FAT", "Ventilation", "Débits nominal et relance", "Mesure aux bouches", "Cône débitmétrique / balomètre étalonné", "Filtres neufs",
      "q nominal ≥ 30 m³/h/occupant (± 10 %) ; relance ≥ 2 × nominal", "Spécialiste ventilation", "Réglage / changement ventilateur"),
    T("FAT-16", "FAT", "Ventilation", "Qualité d'air en occupation simulée", "Source CO₂ calibrée (≈ 16 L/h par occupant) pendant 2 h", "Analyseur CO₂ de référence",
      "Porte fermée, q nominal", "CO₂ ≤ 1000 ppm en régime établi (± 50 ppm)", "Spécialiste ventilation", "Augmentation débit"),
    T("FAT-17", "FAT", "Capteurs", "Exactitude des capteurs T/HR/CO₂", "Comparaison avec instrument de référence en 3 points", "Thermo-hygromètre et analyseur CO₂ étalonnés",
      "Stabilisation 30 min", "T ± 0,5 K ; HR ± 5 % ; CO₂ ± (50 ppm + 5 %)", "RIPOSE", "Recalibrage / remplacement"),
    T("FAT-18", "FAT", "Ventilation", "Détection de panne de ventilation", "Blocage ventilateur ; obturation filtre", "Chronomètre, tableau de bord", "Cabine occupée simulée",
      "Alarme ≤ 60 s ; passage « Défaut technique » ; message intérieur", "RIPOSE", NC),
    T("FAT-19", "FAT", "Thermique", "Puissance et stabilisation thermique", "Montée/descente en température en chambre climatique si disponible (sinon essai site)", "Enregistreurs T, chambre climatique",
      "Te scénario PDF 05 (−25 / +45 °C selon modèle)", "Ti atteinte dans le temps calculé × 1,5 ; écart vertical ≤ 3 K", "Thermicien", "Revue dimensionnement"),
    T("FAT-20", "FAT", "Porte / sortie libre", "Sortie libre depuis l'intérieur", "Ouverture intérieure : (a) sous tension, (b) hors tension, (c) réseau coupé, (d) verrouillé de l'extérieur, (e) batterie déconnectée",
      "Dynamomètre de traction, chronomètre", "Personne d'essai à l'intérieur, observateur extérieur", "Ouverture en 1 geste dans 100 % des cas ; effort ≤ 50 N (cible) ; délai ≤ 3 s", "Spécialiste contrôle d'accès", "BLOQUANT — aucune utilisation"),
    T("FAT-21", "FAT", "Porte", "Endurance et réglages", "1 000 cycles ouverture/fermeture (prototype) puis contrôle", "Compteur de cycles, dynamomètre",
      "Ferme-porte réglé", "Pas de dérive du réglage ; effort et sortie libre inchangés ; joint intact", "BEC", "Remplacement quincaillerie"),
    T("FAT-22", "FAT", "SOS", "Chaîne d'alerte SOS", "Appui SOS chaque bouton + tirette ; coupure réseau ; câble SOS coupé", "Chronomètre, tableau de bord",
      "Réseau présent puis absent", "Signal local extérieur ≤ 2 s ; alerte tableau de bord ≤ 10 s ; défaut ligne détecté ; acquittement visible", "RIPOSE", "BLOQUANT"),
    T("FAT-23", "FAT", "Fumée", "Détection de fumée", "Aérosol d'essai homologué selon notice", "Aérosol test, chronomètre", "Cabine fermée",
      "Alarme locale + extérieure + tableau de bord ; déverrouillage extérieur ; cabine « Alerte sécurité »", "Spécialiste incendie", "BLOQUANT"),
    T("FAT-24", "FAT", "Éclairage", "Éclairage de sécurité et niveaux d'éclairement", "Coupure secteur ; mesure lux aux points définis", "Luxmètre classe B", "Nuit simulée",
      "Allumage auto ; autonomie ≥ 1 h (à confirmer) ; niveaux PDF 06 ± 15 %", "Électricien", "Remplacement bloc"),
    T("FAT-25", "FAT", "Modes dégradés", "Comportement réseau coupé / cloud indisponible", "Coupure WAN 4 h : accès QR hors ligne, journal local, SOS local, resynchronisation", "Simulateur réseau",
      "Réservations pré-chargées", "100 % des fonctions locales (PDF 06) opérationnelles ; zéro perte d'événement après resynchronisation", "RIPOSE", NC),
    T("FAT-26", "FAT", "Modes dégradés", "Défaut capteur T", "Débranchement / valeur figée", "—", "—", "Détection ≤ 5 min ; repli sûr (chauffage coupé / ventilation relance)", "RIPOSE", NC),
    T("FAT-27", "FAT", "Thermique", "Limiteur de sécurité indépendant", "Forçage de la régulation en chauffe", "Thermomètre de référence", "Chauffage actif",
      "Coupure matérielle au seuil (à définir) sans intervention logicielle", "Électricien + thermicien", "BLOQUANT"),
    T("FAT-28", "FAT", "Accès", "QR / NFC : validité, usage unique, expiration", "Jeu d'essais : QR valide, expiré, rejoué, falsifié, d'une autre cabine", "Smartphone, lecteur",
      "En ligne et hors ligne", "Seul le QR valide ouvre ; rejet journalisé ; temps de réponse ≤ 1 s", "RIPOSE", NC),
    T("FAT-29", "FAT", "Occupation", "Détection d'occupation et de sortie", "Scénarios : immobile 30 min, sortie, entrée sans réservation", "Chronomètre", "Personne d'essai",
      "Pas de fausse absence pendant 30 min immobile ; sortie détectée ≤ 2 min", "RIPOSE", "Réglage / changement capteur"),
    T("FAT-30", "FAT", "Logiciel", "Logiciel embarqué : version, intégrité, transitions d'états", "Vérification de signature du firmware ; parcours des 9 états (PDF 06)", "Banc + tableau de bord",
      "Version figée et tracée", "Toutes transitions conformes au diagramme ; refus d'un firmware non signé", "RIPOSE", NC),
    T("FAT-31", "FAT", "Logiciel", "Mise hors service automatique", "Injection de chaque défaut critique", "Banc", "—", "Passage « Hors service » ≤ 10 s ; réservation impossible", "RIPOSE", "BLOQUANT"),
    T("FAT-32", "FAT", "Cybersécurité", "Surface d'attaque", "Scan de ports, test d'authentification", "Scanner réseau", "VLAN d'essai", "Aucun service entrant non documenté ; pas d'identifiant par défaut", "RIPOSE (sécurité)", NC),
    T("FAT-33", "FAT", "Mobilier", "Fauteuil / couchette", "Cycles d'inclinaison, retour manuel sans énergie, charge statique", "Masses, compteur", "—",
      "Retour en position assise sans énergie ; aucune interférence avec parois/porte (débattement PDF 03)", "RIPOSE + fournisseur", "Changement modèle"),
    T("FAT-34", "FAT", "Mobilier", "Tablette, patères, casiers", "Charge statique (tablette 15 kg, patère 20 kg SNOW)", "Masses", "—", "Aucune déformation ni arrachement", "BEC", "Renfort fixation"),
    T("FAT-35", "FAT", "Acoustique", "Isolement et bruit des équipements", "Mesure niveau intérieur avec source extérieure (bruit rose) ; bruit des équipements en nominal/relance", "Sonomètre classe 1, source bruit rose",
      "Local d'essai calme (fond ≤ 25 dB(A))", "Isolement D global ≥ valeur cible (≥ 35 dB, à confirmer) ; équipements ≤ 30 dB(A) nominal, ≤ 35 dB(A) relance (tête)", "Acousticien", "Renforts"),
    T("FAT-36", "FAT", "Acoustique", "Réverbération et vibrations", "Mesure T et accélération au fauteuil", "Sonomètre, accéléromètre", "—", "T ≤ 0,4 s ; vibrations non perceptibles (seuil à définir)", "Acousticien", "Traitement"),
    T("FAT-37", "FAT", "Hygiène", "Résistance des surfaces aux produits", "Application produits de la liste PDF 08 (contact 10 min, 50 cycles sur échantillon)", "Chronomètre, check-list",
      "Échantillons", "Aucune altération visible", "RIPOSE", "Changement de produit ou de matériau"),
    T("FAT-38", "FAT", "Nettoyage", "Temps de nettoyage", "3 agents × 5 cycles chronométrés selon checklist PDF 08", "Chronomètre, check-list", "Salissure standardisée",
      "Durée mesurée et dispersion ; 100 % des points checklist ; à comparer aux scénarios 5/10/15 min", "RIPOSE + prestataire", "Revue conception / protocole"),
    T("FAT-39", "FAT", "Maintenance", "Accessibilité des organes", "Remplacement chronométré filtre, ventilateur, contrôleur, batterie", "Chronomètre", "Cabine hors service",
      "Filtre ≤ 5 min sans outil ; module ≤ 30 min ; aucune paroi démontée", "BEC + mainteneur", "Revue conception"),
    T("FAT-40", "FAT", "Documentation", "Dossier de fin de fabrication", "Revue : plans tels que construits, PV, notices, traçabilité numéros de série", "Check-list", "—",
      "Dossier complet ; tous essais renseignés et signés", "Qualité BEC", "Pas d'expédition"),
    # SAT
    T("SAT-01", "SAT", "Réception transport", "État après transport", "Inspection visuelle, chocs, humidité", "Check-list, photos (cabine vide)", "Livraison", "Aucun dommage ; indicateurs de choc intacts", "Exploitant + transporteur", "Réserves transporteur"),
    T("SAT-02", "SAT", "Implantation", "Mise à niveau et ancrage", "Niveau, couple d'ancrage, PV d'ancrage", "Niveau numérique, clé dynamométrique", "Après pose", "Planéité ≤ 2 mm/m ; ancrages conformes à la note de calcul", "Installateur + ingénieur structure", "BLOQUANT (ext.)"),
    T("SAT-03", "SAT", "Raccordement", "Raccordement électrique site", "Vérification protection amont, section, terre", "Contrôleur d'installation", "—", "Conforme NF C 15-100 ; vérification initiale réalisée", "Électricien + organisme", "BLOQUANT"),
    T("SAT-04", "SAT", "Réseau", "Connectivité et VLAN", "Test Ethernet/4G, latence, bascule", "Ordinateur de test", "—", "Bascule 4G ≤ 60 s ; supervision reçue", "RIPOSE", NC),
    T("SAT-05", "SAT", "Étanchéité", "Étanchéité après installation (ext.)", "Inspection traversées + arrosage localisé", "Rampe", "—", "Aucune infiltration", "Installateur", "Reprise"),
    T("SAT-06", "SAT", "Sortie libre", "Reprise de FAT-20 sur site", "Idem FAT-20", "Dynamomètre", "—", "Idem FAT-20", "Spécialiste + exploitant", "BLOQUANT"),
    T("SAT-07", "SAT", "Porte", "Débattement et dégagement extérieur", "Vérifier zone balayée et bande de circulation", "Mètre", "—", "Zone de débattement libre ; circulation ≥ 1800 mm (si pertinent)", "Exploitant", "Réaménagement"),
    T("SAT-08", "SAT", "SOS", "Chaîne SOS jusqu'au personnel du site", "Appui SOS ; mesure délai d'arrivée du personnel", "Chronomètre", "Heures d'ouverture", "Alerte reçue ≤ 10 s ; arrivée ≤ délai contractuel (ex. 5 min)", "Exploitant", "BLOQUANT"),
    T("SAT-09", "SAT", "Incendie", "Interface avec le SSI / alarme du site", "Essai de report alarme site → cabine et cabine → site (si prévu)", "—", "Avec SSIAP du site", "Alarme perçue dans la cabine occupée ; report conforme au cahier des charges du site", "Installateur SSI", "BLOQUANT"),
    T("SAT-10", "SAT", "Intervention", "Ouverture de secours par le personnel", "Exercice chronométré badge + clé", "Chronomètre", "—", "Ouverture ≤ 30 s", "Exploitant", "Formation"),
    T("SAT-11", "SAT", "Thermique", "Performance en conditions réelles", "Enregistrement T/HR 7 jours", "Enregistreurs", "Saison", "Ti dans la plage de consigne ≥ 95 % du temps d'occupation", "Thermicien", "Réglage"),
    T("SAT-12", "SAT", "Ventilation", "Débits et CO₂ sur site", "Reprise FAT-15/16 (prise d'air réelle)", "Balomètre, CO₂", "—", "Idem FAT-15/16", "Spécialiste ventilation", "Réglage"),
    T("SAT-13", "SAT", "Acoustique", "Niveau intérieur in situ", "Mesure LAeq intérieur/extérieur aux heures de pointe", "Sonomètre classe 1", "Exploitation réelle", "Niveau intérieur ≤ objectif du site (à fixer)", "Acousticien", "Traitement / relocalisation"),
    T("SAT-14", "SAT", "Éclairage", "Niveaux d'éclairement in situ", "Luxmètre", "Luxmètre", "Nuit", "Idem FAT-24", "Électricien", "Réglage"),
    T("SAT-15", "SAT", "Logiciel", "Intégration plateforme RIPOSE", "Réservation → QR → ouverture → fin → nettoyage → disponible", "Smartphone", "Environnement de production", "Parcours complet sans erreur ×10", "RIPOSE", NC),
    T("SAT-16", "SAT", "Nettoyage", "Parcours agent sur site", "Reprise FAT-38 avec prestataire", "Chronomètre", "—", "Durée ≤ hypothèse contractuelle", "Prestataire", "Formation / révision SLA"),
    T("SAT-17", "SAT", "Maintenance", "Accès de maintenance sur site", "Vérifier zones de maintenance libres (PDF 03 plan 20)", "Mètre", "—", "Zones libres", "Exploitant", "Réaménagement"),
    T("SAT-18", "SAT", "Accessibilité", "ACCESS : parcours usager", "Essai avec usagers représentatifs (fauteuil roulant)", "—", "—", "Accès, transfert, SOS atteints sans aide", "Spécialiste accessibilité", "Modification"),
    T("SAT-19", "SAT", "Climat ext.", "Neige / glace (SNOW, MOUNTAIN)", "Inspection après épisode neigeux : prises d'air, porte, toiture", "Check-list", "Hiver", "Prises d'air libres ; porte manœuvrable ; pas d'accumulation au-dessus de la porte", "Exploitant", "Déneigement / modification"),
    T("SAT-20", "SAT", "Mise en service", "Revue finale avant ouverture au public", "Revue de la liste « situations interdisant la mise en service » (PDF 07) et des PV", "Check-list", "—", "Toutes les situations NG levées ; avis requis obtenus", "RIPOSE + exploitant", "Pas d'ouverture"),
]


def _rows(ph):
    return [(t["id"], t["domaine"], t["objectif"], t["methode"], t["instrument"], t["conditions"], t["critere"], t["resultat"] or " ", t["responsable"], t["echec"])
            for t in TESTS if t["phase"] == ph]


H = ["Id", "Domaine", "Objectif", "Méthode", "Instrument", "Conditions", "Critère d'acceptation", "Résultat (à renseigner)", "Responsable", "Action en cas d'échec"]


def t_fat():
    return md(H, _rows("FAT"))


def t_sat():
    return md(H, _rows("SAT"))


def t_sheet():
    rows = [("Essai n°", ""), ("Cabine / n° de série", ""), ("Version logicielle", ""), ("Date / heure", ""), ("Lieu", ""), ("Conditions ambiantes (T, HR)", ""),
            ("Instrument(s) et n° d'étalonnage", ""), ("Opérateur", ""), ("Témoin (BEC / RIPOSE / tiers)", ""), ("Valeurs mesurées", ""),
            ("Critère d'acceptation", ""), ("Verdict (Conforme / Non conforme)", ""), ("N° de fiche de non-conformité", ""), ("Signatures", "")]
    return md(["Rubrique", "À renseigner"], rows)


TABLES = {"fat": t_fat, "sat": t_sat, "test_sheet": t_sheet}
