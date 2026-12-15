"""Maintenance préventive / corrective et nettoyage RIPOSE CLEAN. Temps = hypothèses à mesurer (FAT-38, FAT-39)."""
from tables import md

FREQ_ORDER = ["Entre deux usagers", "Quotidienne", "Hebdomadaire", "Mensuelle", "Trimestrielle", "Semestrielle", "Annuelle"]


def O(i, freq, eq, op, qual, tmin, cons, meth, crit, trace):
    return dict(id=i, freq=freq, eq=eq, op=op, qual=qual, tmin=tmin, cons=cons, meth=meth, crit=crit, trace=trace)


MAINT = [
    O("M-D01", "Quotidienne", "Porte / sortie libre", "Manœuvre de la béquille intérieure et de la fermeture", "Agent d'exploitation formé", 1, "—", "Essai manuel", "Ouverture en 1 geste, fermeture complète", "Check-list numérique"),
    O("M-D02", "Quotidienne", "Tableau de bord", "Revue des alarmes et défauts ouverts", "Exploitant", 5, "—", "Consultation", "Aucun défaut critique non traité", "Journal"),
    O("M-D03", "Quotidienne", "Signal extérieur / voyant", "Contrôle visuel de l'état", "Agent", 1, "—", "Visuel", "Voyant conforme à l'état", "Check-list"),
    O("M-D04", "Quotidienne", "SNOW / MOUNTAIN : abords", "Déneigement du seuil, de la marche, des prises d'air", "Agent", 10, "Sel/abrasif compatible", "Visuel", "Accès et grilles dégagés", "Check-list"),
    O("M-W01", "Hebdomadaire", "Bouches d'air", "Dépoussiérage des grilles d'insufflation et d'extraction", "Agent de nettoyage", 5, "Microfibre", "Visuel", "Aucune obstruction", "Check-list"),
    O("M-W02", "Hebdomadaire", "Sol / bac chaussures", "Vidage et nettoyage du bac, rigole (SNOW)", "Agent de nettoyage", 5, "—", "Visuel", "Écoulement libre", "Check-list"),
    O("M-W03", "Hebdomadaire", "Mobilier", "Contrôle de l'état des garnitures, fixations, mécanisme du fauteuil", "Agent formé", 5, "—", "Visuel + manœuvre", "Pas de déchirure ; retour manuel fonctionnel", "Check-list ; remplacement si défaut"),
    O("M-M01", "Mensuelle", "Détecteur de fumée", "Test fonctionnel (bouton test / aérosol)", "Technicien", 5, "Aérosol test", "Essai", "Alarme locale + remontée", "Registre de sécurité"),
    O("M-M02", "Mensuelle", "Bouton(s) SOS / tirette", "Test de la chaîne complète", "Technicien", 5, "—", "Essai", "Alerte reçue ≤ 10 s", "Registre"),
    O("M-M03", "Mensuelle", "Éclairage de sécurité", "Essai de basculement (ou autotest consulté)", "Technicien", 5, "—", "Essai", "Allumage sur coupure", "Registre"),
    O("M-M04", "Mensuelle", "Filtres", "Relevé Δp filtre / état ; remplacement si seuil", "Technicien", 5, "Filtre ePM1 (selon seuil)", "Lecture Δp", "Δp < seuil de colmatage (à fixer)", "GMAO"),
    O("M-M05", "Mensuelle", "Porte", "Contrôle ferme-porte, joints, paumelles, effort d'ouverture", "Technicien", 10, "Lubrifiant", "Dynamomètre", "Effort ≤ 50 N ; joint continu", "GMAO"),
    O("M-T01", "Trimestrielle", "Ventilation", "Remplacement des filtres (préfiltre + ePM1)", "Technicien", 10, "Préfiltre + filtre ePM1", "Remplacement sans outil", "Débit nominal retrouvé", "GMAO"),
    O("M-T02", "Trimestrielle", "CVC (ext.)", "Nettoyage échangeurs, contrôle évacuation condensats, cordon chauffant", "Frigoriste / technicien CVC", 30, "Produit nettoyant échangeur", "Visuel + essai", "Écoulement libre ; pas de givre persistant", "GMAO"),
    O("M-T03", "Trimestrielle", "Batterie 24 V / ASI", "Test d'autonomie partiel", "Technicien", 15, "—", "Coupure secteur contrôlée", "Autonomie ≥ consigne", "GMAO"),
    O("M-T04", "Trimestrielle", "Logiciel", "Application des mises à jour signées validées", "RIPOSE (à distance)", 10, "—", "Contrôle version", "Version cible ; tests de non-régression OK", "Journal de configuration"),
    O("M-S01", "Semestrielle", "Capteurs T/HR/CO₂", "Vérification par instrument de référence", "Technicien", 20, "—", "Comparaison", "Écarts ≤ FAT-17", "GMAO"),
    O("M-S02", "Semestrielle", "Toiture / enveloppe (ext.)", "Inspection étanchéité, joints, traversées, arrêts de neige", "Technicien (moyens d'accès adaptés)", 30, "Mastic", "Visuel", "Aucun défaut d'étanchéité", "GMAO + photos (cabine vide)"),
    O("M-S03", "Semestrielle", "Ventilateurs", "Contrôle vibrations, bruit, consommation", "Technicien", 15, "—", "Mesure", "Écart ≤ 20 % vs FAT", "GMAO"),
    O("M-A01", "Annuelle", "Installation électrique", "Vérification périodique (isolement, DDR, serrages, thermographie)", "Électricien habilité / organisme", 60, "—", "Mesures", "Conforme ; PV", "Rapport de vérification"),
    O("M-A02", "Annuelle", "Structure / ancrages", "Inspection corrosion, soudures, ancrages, pieds", "Technicien + ingénieur si anomalie", 45, "Retouche galva", "Visuel + couple", "Aucune corrosion structurelle", "GMAO"),
    O("M-A03", "Annuelle", "CVC (ext.)", "Entretien constructeur (étanchéité circuit si requis par la réglementation fluides)", "Frigoriste avec attestation de capacité", 60, "Selon constructeur", "Selon constructeur", "Selon constructeur", "Registre fluides"),
    O("M-A04", "Annuelle", "Batterie", "Test de capacité complet ; remplacement selon état (≈ 4–6 ans, hyp.)", "Technicien", 30, "Batterie", "Décharge contrôlée", "Capacité ≥ 80 % nominale", "GMAO"),
    O("M-A05", "Annuelle", "Mobilier", "Révision complète du fauteuil ; remplacement garnitures selon usure", "Technicien", 45, "Garnitures", "Visuel + manœuvre", "Aucun défaut", "GMAO"),
    O("M-A06", "Annuelle", "Acoustique / thermique", "Contrôle des joints de porte, isolement (mesure si plainte)", "Technicien", 20, "Joints", "Visuel", "Joints continus", "GMAO"),
]

# Checklist nettoyage entre deux usagers : (étape, tâche, scénario minimal où elle est faite : 5 / 10 / 15 min, durée estimée en secondes)
CLEAN = [
    ("C01", "Vérifier sur le tableau de bord la sortie confirmée ; frapper, annoncer, ouvrir (badge agent)", 5, 20),
    ("C02", "Aérer : ventilation en relance automatique dès le statut « Nettoyage en cours »", 5, 0),
    ("C03", "Inspection visuelle : objets oubliés, dégradations, fluides, odeur", 5, 30),
    ("C04", "Retirer les déchets ; remplacer le sac", 5, 20),
    ("C05", "Désinfecter les surfaces de contact : poignée int./ext., écran, SOS, liseuse, prise, USB, accoudoirs, tablette, patère (microfibre pré-imprégnée, pas de pulvérisation)", 5, 90),
    ("C06", "Nettoyer l'assise, le dossier et la têtière du fauteuil (housse non poreuse) ; changer la housse de têtière", 5, 60),
    ("C07", "Sol : aspiration / balai humide du fond vers la porte", 5, 60),
    ("C08", "Contrôle final et validation numérique (checklist + photo de la cabine vide, facultative)", 5, 20),
    ("C09", "Parois et faux-plafond : traces à hauteur de main", 10, 60),
    ("C10", "Vitrage / oculus : face intérieure", 10, 30),
    ("C11", "Casier à sac / bac sous assise ; plinthes", 10, 45),
    ("C12", "SNOW/MOUNTAIN : bac à chaussures, caillebotis, casier casque/gants", 10, 90),
    ("C13", "Contrôle de fonctionnement : lumière, écran, charge USB (test rapide)", 10, 30),
    ("C14", "Nettoyage complet du fauteuil (mécanisme, dessous), joints de porte", 15, 120),
    ("C15", "Grilles de ventilation (extérieur des bouches)", 15, 40),
    ("C16", "Seuil, face extérieure de la porte, lecteur QR", 15, 40),
    ("C17", "Contrôle d'humidité (HR affichée) ; séchage si sol humide", 15, 60),
]


def t_maint():
    rows = [(o["id"], o["freq"], o["eq"], o["op"], o["qual"], o["tmin"], o["cons"], o["meth"], o["crit"], o["trace"])
            for o in sorted(MAINT, key=lambda o: FREQ_ORDER.index(o["freq"]))]
    return md(["Id", "Fréquence indicative", "Équipement", "Opération", "Qualification", "Temps (min, est.)", "Consommables", "Méthode de contrôle",
               "Critère d'acceptation", "Traçabilité"], rows, "lllllrllll")


def t_clean():
    return md(["Étape", "Tâche", "Incluse dès le scénario (min)", "Durée estimée (s)"], [(c[0], c[1], c[2], c[3]) for c in CLEAN], "llrr")


def t_scen():
    rows = []
    for s in (5, 10, 15):
        steps = [c for c in CLEAN if c[2] <= s]
        tot = sum(c[3] for c in steps)
        rows.append((f"{s} min", len(steps), f"{tot/60:.1f}".replace(".", ","), f"{s*60 - tot:+.0f} s".replace("+", "+ "),
                     {5: "Rotation rapide (usage court, faible salissure) — contrôle approfondi toutes les 4 rotations (à valider)",
                      10: "Standard proposé pour ONE / ACCESS",
                      15: "SNOW / MOUNTAIN (équipements humides) et nettoyage approfondi quotidien"}[s]))
    return md(["Scénario", "Nb d'étapes", "Somme des durées estimées (min)", "Marge", "Usage proposé"], rows, "lrrrl")


SPARES = [
    ("Filtres ePM1 + préfiltres", "RIP-VEN-002", "Consommable", "Standard (formats du commerce à privilégier)", "Stock site : 2 jeux/cabine", "Tiroir sans outil"),
    ("Ventilateur EC", "RIP-VEN-001", "Module", "Catalogue fabricant ; second source à qualifier", "Stock régional : 1 / 20 cabines", "Platine sur plots, connecteur débrochable, ≤ 30 min"),
    ("Contrôleur EDGE", "RIP-IOT-001", "Module", "Disponibilité long terme à exiger (≥ 7 ans)", "1 / 20 cabines, préconfiguré", "Rail DIN, connecteurs embrochables, ≤ 20 min"),
    ("Lecteur QR/NFC", "RIP-IOT-002", "Module", "Protocole ouvert (OSDP) pour éviter la dépendance", "1 / 20 cabines", "Encastré, vis inviolables, ≤ 15 min"),
    ("Écran intérieur", "RIP-IOT-003", "Module", "Format standard 7\"", "1 / 20", "≤ 15 min"),
    ("Capteurs T/HR/CO₂, radar", "RIP-IOT-004/005", "Module", "Bus Modbus/TOR standard", "1 / 10", "≤ 10 min"),
    ("Batterie 24 V", "RIP-ELE-002", "Consommable long", "Standard", "À la demande", "≤ 15 min"),
    ("Bouton SOS, détecteur fumée, BAES", "RIP-SEC-001/002/003", "Module", "Standards du marché", "1 / 10", "≤ 10 min"),
    ("Quincaillerie de porte (béquille, serrure, ferme-porte, joints)", "RIP-POR-003/004/005", "Pièce d'usure", "Standards quincaillerie", "1 jeu / 10", "≤ 30 min, sans dépose du vantail"),
    ("Vantail complet", "RIP-POR-001", "Module", "Fabrication BEC (gabarit)", "Sur commande (délai à définir)", "Dépose sur paumelles, ≤ 45 min"),
    ("Fauteuil / garnitures", "RIP-MOB-001", "Module / usure", "Fournisseur à engager sur 5 ans", "Housses : 2 / cabine", "4 × M8 sur inserts, ≤ 20 min"),
    ("PAC / climatiseur monobloc", "RIP-THM-001", "Module", "Constructeur (SAV France à exiger)", "Échange standard", "Colonne technique accès extérieur, ≤ 2 h"),
    ("Panneau de paroi", "RIP-PAR-00x", "Module", "Fabrication BEC", "Sur commande", "Remplacement sans destruction : fixation mécanique + joint (à concevoir)"),
    ("Revêtement de sol", "RIP-PLN-002", "Usure", "Standard", "Rouleau de réserve par lot", "Atelier (cabine hors service 1 j)"),
]


def t_spares():
    return md(["Pièce / module", "Réf.", "Nature", "Disponibilité (hypothèse)", "Stock recommandé", "Remplacement individuel"], SPARES)


TABLES = {"maint": t_maint, "clean_checklist": t_clean, "clean_scenarios": t_scen, "spares": t_spares}
