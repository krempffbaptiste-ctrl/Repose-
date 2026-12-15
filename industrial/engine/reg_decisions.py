"""Registres : décisions à prendre avec BEC, données techniques manquantes, planning industriel."""
from tables import md

DECISIONS = [
    # id, sujet, options, recommandation RIPOSE, critère / impact, échéance, décideur, statut
    ("D-01", "Enveloppe ONE", "A) ONE 2000×1000 fauteuil (2,00 m²) · B) ONE-XL 2200×1100 (2,42 m²) · C) ONE-C couchage 1850 mm",
     "A comme référence prototype ; B comme alternative commerciale si l'emprise le permet ; C abandonnée tant que la longueur de couchage est insuffisante",
     "Respect 2 m², confort, passage de porte (10 mm de marge en A)", "Revue de lancement (M1)", "RIPOSE + BEC", "Hypothèse"),
    ("D-02", "Rafraîchissement ONE en hall", "A) Ventilation seule 30 m³/h · B) Débit renforcé 90–120 m³/h (acoustique !) · C) Module froid compact 400–600 W · D) ONE-T air traité mutualisé",
     "C pour sites à hall > 22 °C ; B en option ; D pour implantations ≥ 4 cabines", "Température d'équilibre (PDF 05) : +4,6 K à 30 m³/h", "M1", "RIPOSE + BEC + thermicien", "Non résolue"),
    ("D-03", "Matériau du châssis ONE", "Alu 6060-T6 · acier galvanisé · hybride", "Alu (masse, corrosion intérieure) sous réserve de calcul",
     "Masse, coût, moyens de soudage BEC", "M2", "BEC + ingénieur structure", "À valider par BEC"),
    ("D-04", "Panneaux de paroi", "Fabrication BEC (ossature + remplissage) · achat de panneaux sandwich sur mesure", "Consultation des deux voies ; décision sur coût/délai/classement feu",
     "Classement de réaction au feu, tolérances, délai", "M2", "BEC", "À valider par BEC"),
    ("D-05", "Masse de la ONE (≈ 630 kg estimés)", "Conserver HPL 8 + 6 mm · parement extérieur allégé (HPL 4 mm ou composite alu) · ossature optimisée",
     "Étudier l'allègement (objectif < 450 kg) sans dégrader acoustique ni feu", "Manutention, pression au sol, transport", "M2", "BEC + acousticien", "Non résolue"),
    ("D-06", "Type de porte", "Battante ouvrant vers l'extérieur · coulissante en applique", "Battante extérieure (seule compatible avec 1000 mm de façade et sortie immédiate)",
     "Passage utile, sortie libre, débattement extérieur", "M1", "RIPOSE + BEC + bureau de contrôle", "Hypothèse"),
    ("D-07", "Verrouillage", "Gâche électrique à rupture · serrure motorisée à sortie mécanique prioritaire · ventouse",
     "Serrure à sortie mécanique prioritaire (béquille intérieure toujours active), verrouillage côté extérieur seulement",
     "Sortie sans énergie ni réseau ; comportement en coupure", "M2", "Spécialiste contrôle d'accès + bureau de contrôle", "À valider par un spécialiste"),
    ("D-08", "Hauteur hors tout des versions extérieures", "Accepter 2540 (arrêts de neige) / 2560 mm (ombrière) · réduire la toiture",
     "Accepter le dépassement (accessoires démontables pour le transport)", "Gabarit transport, cohérence plans", "M2", "BEC", "À valider par BEC"),
    ("D-09", "Accès aux versions extérieures (sol fini +235 mm)", "Marche amovible · plateforme avec rampe · encastrement partiel dans le sol",
     "Plateforme avec rampe pour sites recevant du public PMR ; marche ailleurs", "Accessibilité, neige, coût", "M3", "RIPOSE + accessibilité", "Non résolue"),
    ("D-10", "Système CVC extérieur", "Monobloc sans unité extérieure · split · centralisé (HUB)", "Monobloc pour unités isolées ; centralisé à étudier pour HUB ≥ 6 cabines",
     "Acoustique, maintenance, plage de fonctionnement −25 / +50 °C", "M3", "Thermicien + BEC", "À valider par un spécialiste"),
    ("D-11", "Fauteuil", "Fauteuil catalogue adapté · développement spécifique", "Catalogue adapté (retour manuel sans énergie, revêtement lavable) pour le prototype",
     "Débattement réel, endurance, nettoyabilité", "M2", "RIPOSE", "À tester"),
    ("D-12", "Contrôleur EDGE", "Automate industriel · SBC durci · contrôleur d'accès du marché", "Automate/contrôleur durci + logique de sécurité câblée indépendante",
     "Robustesse, mises à jour signées, pérennité", "M3", "RIPOSE + intégrateur", "Hypothèse"),
    ("D-13", "Alimentation des versions extérieures", "230 V mono 20/32 A · 400 V tri", "230 V 20 A par cabine isolée ; tri pour HUB", "P max ≈ 2,5 kW (SNOW/MOUNTAIN)", "M3",
     "Électricien qualifié", "À valider par un spécialiste"),
    ("D-14", "Périmètre du prototype P0", "Prototype complet (≈ 19 k€ fabrication) · P0 réduit (≈ 15 k€)", "Voir PDF 10 : P0 sans options ; aucune réduction sur les fonctions de sécurité",
     "Budget 15 k€ HT", "M1", "RIPOSE + BEC", "Non résolue"),
    ("D-15", "Tolérances et moyens", "Tolérances PDF 03 · ajustées aux moyens BEC", "Ajuster après visite d'atelier", "Coût, qualité", "M1", "BEC", "À valider par BEC"),
    ("D-16", "Sous-traitance", "Panneaux, bloc-porte, mobilier, câblage coffret", "Acheter le standard, garder chez BEC l'assemblage et l'intégration", "Coût, délai, savoir-faire", "M2", "BEC", "À valider par BEC"),
    ("D-17", "Organisme de contrôle", "Bureau de contrôle agréé à mandater (incendie, électricité, accessibilité)", "Mandater dès les études de détail", "Conformité ERP", "M2", "RIPOSE", "Non résolue"),
    ("D-18", "Site pilote", "Hall intérieur à identifier (aucun site confirmé)", "Site intérieur tempéré, accès maintenance, réseau", "SAT et retour d'expérience", "M6", "RIPOSE", "Non résolue"),
    ("D-19", "Points de levage", "Fourreaux de fourches · anneaux en tête · élingage sous châssis", "Fourreaux + anneaux, dimensionnés et testés", "Sécurité manutention", "M3", "Ingénieur structure", "À valider par un spécialiste"),
    ("D-20", "Isolation acoustique cible", "R composite ≈ 36 dB (estimé) · renfort porte et parois (objectif ≥ 40 dB) · masquage sonore", "Renfort porte (Rw ≥ 35) + mesure prototype avant décision",
     "Niveau intérieur ≤ 35 dB(A) en hall bruyant", "M4", "Acousticien", "À tester"),
    ("D-21", "Rejet de chaleur de la PAC RECOVERY", "Unité extérieure hors bâtiment (liaisons ≤ 15 m) · condensation sur boucle d'eau du site · raccordement au CVC du bâtiment",
     "Unité extérieure hors bâtiment ; boucle d'eau si le site en dispose", "Ne jamais rejeter ≈ 3 kW dans le hall ; liaisons, acoustique, autorisation du site", "M3",
     "BEC + exploitant du site + frigoriste", "À valider par BEC"),
]

MISSING = [
    # id, donnée manquante, pourquoi, qui la fournit, impact si absente, échéance
    ("DM-01", "Visuels et PDF RIPOSE existants (non reçus pour ce dossier)", "Alignement du design industriel et de l'identité", "RIPOSE", "Design extérieur non figé", "M0"),
    ("DM-02", "Conditions des sites cibles : température, hygrométrie et bruit des halls", "Dimensionnement CVC et acoustique", "Exploitants des sites", "Choix rafraîchissement ONE non tranché", "M2"),
    ("DM-03", "Puissance électrique et réseau disponibles par site", "Alimentation, secours, connectivité", "Exploitants des sites", "Raccordement non dimensionné", "M3"),
    ("DM-04", "Classement ERP du bâtiment d'accueil (type, catégorie) et règles du propriétaire", "Matrice incendie, matériaux", "Exploitant + bureau de contrôle", "Exigences de réaction au feu incertaines", "M2"),
    ("DM-05", "Données anthropométriques cibles (population, centiles)", "Couchage, hauteur de porte, atteinte", "RIPOSE (référentiel à choisir)", "ONE-C non tranchée", "M1"),
    ("DM-06", "Fiche technique du fauteuil retenu (débattement, efforts, endurance, revêtement)", "Implantation ONE et RECOVERY", "Fournisseur de fauteuil", "Débattement hypothétique", "M2"),
    ("DM-07", "Moyens de BEC : machines, surfaces, taux horaire, capacité de soudage/pliage/peinture", "Gamme de fabrication, coûts", "BEC", "Coûts de main-d'œuvre hypothétiques (55 €/h)", "M1"),
    ("DM-08", "Déclarations de performance des panneaux (λ, réaction au feu, acoustique)", "U, feu, acoustique", "Fournisseurs de panneaux", "Valeurs génériques utilisées", "M2"),
    ("DM-09", "Courbes de puissance des PAC/clims candidats à −25, +35, +46, +50 °C", "Sélection CVC", "Fabricants CVC", "Puissances non garanties", "M3"),
    ("DM-10", "Charges de neige et de vent des stations cibles (altitude, exposition, région)", "Structure, ancrages, toiture", "Exploitants + ingénieur structure", "Toiture non validée", "Par site"),
    ("DM-11", "Données de sol et contraintes d'ancrage des stations", "Fondations", "Exploitants / géotechnicien", "Ancrages non dimensionnés", "Par site"),
    ("DM-12", "Fréquence de rotation et durée de réservation attendues", "Nettoyage, TCO, maintenance", "RIPOSE (modèle d'exploitation)", "TCO très sensible (±40 %)", "M2"),
    ("DM-13", "Tarifs d'électricité, de nettoyage et d'assurance des exploitants", "TCO", "Exploitants", "TCO indicatif", "M3"),
    ("DM-14", "Choix du matériel de contrôle d'accès et du contrôleur", "Câblage, logiciel, cybersécurité", "RIPOSE + intégrateur", "Interfaces non figées", "M3"),
    ("DM-15", "Contraintes d'accès des sites (portes, ascenseurs, monte-charges, routes de montagne)", "Transport, démontabilité", "Exploitants", "Gabarit de transport non vérifié", "Par site"),
    ("DM-16", "Possibilité d'évacuation des eaux (condensats, neige fondue) sur site", "Plancher SNOW/MOUNTAIN, CVC", "Exploitants", "Bac d'évaporation par défaut", "Par site"),
    ("DM-17", "Exigences de l'assureur (incendie, sommeil en ERP)", "Matériaux, détection", "Assureur", "Exigences inconnues", "M4"),
    ("DM-18", "Avis préalable de la commission de sécurité / préventionniste sur le concept", "Faisabilité réglementaire", "Exploitant + bureau de contrôle", "Risque de refus", "M4"),
    ("DM-19", "Facteurs d'émission (bilan carbone) des matériaux retenus", "Écoconception", "Fournisseurs (FDES/EPD)", "Bilan carbone indicatif seulement", "M4"),
    ("DM-20", "Retours d'essais du prototype (acoustique, thermique, nettoyage, endurance)", "Validation de toutes les hypothèses « À tester »", "Essais FAT/SAT", "Aucun résultat d'essai à ce jour", "M7"),
]

# Planning : (id, tâche, début (mois depuis M0 = janvier 2027), durée (mois), responsable, jalon/livrable)
PLANNING = [
    ("J0", "Remise du dossier de préconception à BEC", 0, 0, "RIPOSE", "Jalon"),
    ("T01", "Revue BEC du dossier, visite d'atelier, décisions D-01…D-21", 0, 1, "BEC + RIPOSE", "Liste de décisions validée"),
    ("T02", "Études de détail ONE (structure, électricité, CVC, acoustique, incendie)", 1, 3, "Spécialistes + BEC", "Rév. B des plans"),
    ("T03", "Consultation préalable bureau de contrôle / préventionniste", 1, 3, "RIPOSE", "Avis préalable"),
    ("T04", "Devis industriel BEC (prototype + pilotes)", 2, 1, "BEC", "Devis"),
    ("J1", "Revue de conception détaillée (CDR) — libération pour fabrication du prototype", 4, 0, "RIPOSE + BEC + spécialistes", "Jalon"),
    ("T05", "Achats longs délais (bloc-porte, fauteuil, ventilation, contrôleur)", 4, 2, "BEC", "Composants reçus"),
    ("T06", "Développement logiciel EDGE v0 + intégration à la plateforme (simulation → matériel)", 3, 4, "RIPOSE", "Logiciel v0"),
    ("T07", "Fabrication du prototype ONE", 6, 1.5, "BEC", "Prototype"),
    ("T08", "FAT prototype + essais (acoustique, ventilation, porte, nettoyage)", 7.5, 1, "BEC + RIPOSE + laboratoires", "PV FAT"),
    ("T09", "Corrections et rév. C", 8.5, 1, "BEC + RIPOSE", "Rév. C"),
    ("T10", "SAT + exploitation test sur site pilote intérieur (3 mois)", 9.5, 3, "RIPOSE + exploitant", "Retour d'expérience"),
    ("T11", "Études SNOW / MOUNTAIN (structure neige/vent, CVC −25 °C)", 6, 4, "Spécialistes + BEC", "Dossier extérieur rév. B"),
    ("T12", "Prototype MOUNTAIN + essais d'hiver (saison 2027-2028)", 10, 5, "BEC + RIPOSE", "PV essais hiver"),
    ("T13", "5 cabines pilotes ONE", 12, 3, "BEC", "Pilotes"),
    ("T14", "Études et prototype COOL + essais d'été (été 2028)", 12, 8, "BEC + RIPOSE", "PV essais chaleur"),
    ("J2", "Décision d'industrialisation série (10–50 u.)", 16, 0, "RIPOSE + BEC", "Jalon"),
    ("T15", "Industrialisation (outillages, gabarits, qualification fournisseurs)", 16, 4, "BEC", "Ligne série"),
    ("T16", "Série 10–50 cabines", 20, 12, "BEC", "Livraisons"),
    ("J3", "Feuille de route Alpes françaises 2030 (conditionnelle)", 36, 0, "RIPOSE", "Jalon conditionnel"),
    ("J4", "Feuille de route Brisbane 2032 (conditionnelle)", 60, 0, "RIPOSE", "Jalon conditionnel"),
]


def t_decisions():
    return md(["N°", "Sujet", "Options", "Recommandation", "Critère / impact", "Échéance", "Décideur", "Statut"], DECISIONS)


def t_missing():
    return md(["N°", "Donnée manquante", "Utilité", "Source attendue", "Impact si absente", "Échéance"], MISSING)


def t_planning():
    rows = []
    for i, t, s, d, r, l in PLANNING:
        bar = "".join("█" if s <= k < s + max(d, 0.5) else "·" for k in range(0, 33))
        rows.append((i, t, f"M{s:g}", f"{d:g}" if d else "jalon", r, l, bar))
    return md(["N°", "Tâche", "Début", "Durée (mois)", "Responsable", "Livrable", "M0 → M32"], rows)


TABLES = {"decisions": t_decisions, "missing": t_missing, "planning": t_planning}
