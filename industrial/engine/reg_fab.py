"""Registre fabrication / industrialisation (fork D) : gamme de fabrication, make-or-buy,
bilan photovoltaïque, empreinte carbone indicative. Toutes valeurs = HYPOTHÈSES de préconception."""
from tables import md, M, f0, f1, f2
import calc

# (n°, étape §33, poste, entrées, sorties, compétences, outillages, contrôles, h ONE, h SNOW, opération à risque / procédure)
ROUTING = [
    (1, "Réception des matières premières", "P1", "Profilés, panneaux, HPL, tôles, bons de livraison", "Matières identifiées, étiquetées, stockées", "Magasinier, cariste (CACES)",
     "Chariot élévateur, racks cantilever, pont roulant éventuel", "Conformité BL/commande, certificats matière 3.1, état (chocs, humidité)", 1.0, 1.5,
     "Manutention de panneaux longs et lourds — procédure de levage et EPI"),
    (2, "Contrôle des composants", "P1", "Équipements achetés (CVC, ventilation, IoT, serrures, vitrages)", "Composants libérés ou en quarantaine", "Technicien qualité",
     "Banc de test 24 V, multimètre, pied à coulisse", "Références, numéros de série, essai de mise sous tension des cartes, DoP/fiches", 1.0, 1.5, "—"),
    (3, "Préparation des éléments structurels", "P2", "Barres alu 6060 / acier S235", "Pièces débitées, percées, ébavurées", "Opérateur débit-usinage",
     "Scie CN, perceuse/centre d'usinage, gabarits de perçage", "Longueurs ± 0,5 mm, positions de perçage ± 0,2 mm (contrôle 1re pièce + échantillonnage)", 2.5, 5.0,
     "Machines tournantes — consignes machine, protecteurs"),
    (4, "Fabrication du châssis", "P2", "Pièces débitées, visserie, inserts", "Châssis équerré, repéré, traité", "Soudeur qualifié (acier) / monteur (alu vissé)",
     "Marbre/gabarit d'assemblage, poste de soudage, clés dynamométriques", "Diagonales (écart ≤ 3 mm), planéité ≤ 3 mm, couples de serrage, contrôle visuel des soudures",
     3.0, 7.0, "Soudage : qualification soudeurs et DMOS selon EN 1090-2 à confirmer ; galvanisation sous-traitée après soudage (acier)"),
    (5, "Fabrication des panneaux", "P3", "Panneaux sandwich (achat) ou HPL + ossature + isolant", "Panneaux débités, rainurés, percés (passages câbles, inserts)", "Menuisier/panneautier",
     "Scie à panneaux, défonceuse CN, gabarits", "Dimensions ± 1 mm, équerrage ≤ 1 mm/m, réservations conformes au plan", 6.0, 9.0, "Poussières (fibres, HPL) — aspiration, EPI"),
    (6, "Assemblage mécanique", "P4", "Châssis, panneaux, poteaux, ceinture, toiture", "Caisson fermé hors d'eau", "2 monteurs",
     "Ventouses de manutention, palan, visseuses, serre-joints", "Aplomb, jeux, alignement des baies, couples de serrage", 6.0, 11.0,
     "Travail en hauteur (toiture) — plateforme, pas d'échelle ; levage des panneaux à deux"),
    (7, "Intégration de l'isolation", "P4", "PIR, laine de roche, pare-vapeur, joints", "Isolation continue, pare-vapeur raccordé", "Monteur formé étanchéité à l'air",
     "Adhésifs, mastics, détecteur de fuite (fumigène)", "Continuité pare-vapeur, absence de vide, joints périphériques", 1.0, 3.0, "Produits chimiques (colles) — FDS"),
    (8, "Intégration des équipements", "P5", "Unité de ventilation, filtres, gaines, CVC monobloc, plénum/colonne", "Équipements fixés, gaines raccordées, condensats évacués",
     "Technicien CVC (attestation de capacité fluides si intervention sur circuit — à confirmer, monobloc scellé en usine)",
     "Supports antivibratiles, outillage CVC", "Fixations, pente condensats, étanchéité des traversées, plots antivibratiles", 2.5, 6.0,
     "Manutention CVC (≈ 45 kg) — 2 personnes ou aide à la levée"),
    (9, "Intégration électrique", "P6", "Coffret, câbles, prises, LED, batterie 24 V", "Installation câblée et repérée", "Électricien habilité (B1V/BR selon tâches)",
     "Outillage isolé, sertisseuses, étiqueteuse", "Repérage, séparation puissance/TBTS/communication, serrages", 5.0, 7.0,
     "Risque électrique — consignation, habilitation NF C 18-510"),
    (10, "Installation du mobilier", "P7", "Fauteuil/couchette, tablette, patères, casiers", "Mobilier fixé", "Agenceur",
     "Visseuses, gabarits d'implantation", "Positions ± 10 mm, débattement fauteuil libre, retour manuel vérifié", 2.0, 3.0, "Manutention fauteuil (≈ 40 kg)"),
    (11, "Installation des systèmes intelligents", "P6", "Contrôleur, lecteur, écran, capteurs, passerelle", "Système configuré (identifiant cabine, certificats)",
     "Technicien automatisme/IoT", "PC de configuration, outil de flashage signé", "Version firmware tracée, appairage, communication établie", 3.0, 3.5,
     "Sécurité : clés et certificats gérés par procédure (pas de secret en clair)"),
    (12, "Finitions", "P7", "Joints, plinthes, faux-plafond, étanchéité toiture (ext.)", "Cabine finie", "Finisseur, étancheur (ext.)", "Pistolet mastic, outillage membrane",
     "Aspect (grille de défauts), continuité des joints, étanchéité toiture", 3.5, 7.0, "Travail en toiture (ext.) — plateforme"),
    (13, "Contrôles qualité", "P8", "Cabine finie", "Fiche de contrôle remplie", "Contrôleur qualité", "Mètre, niveau, laser, check-list FAT",
     "Contrôle dimensionnel et visuel (PDF 12, FAT-01 à FAT-05)", 2.0, 3.0, "—"),
    (14, "Essais fonctionnels", "P8", "Cabine contrôlée", "PV d'essais FAT (résultats mesurés, non prérenseignés)", "Technicien d'essais + électricien",
     "Contrôleur d'installation (isolement, continuité, DDR), anémomètre, sonomètre, analyseur CO₂", "Essais électriques, sortie libre, SOS, modes dégradés (PDF 12)", 3.0, 5.0,
     "Essais sous tension — zone balisée, habilitation"),
    (15, "Nettoyage final", "P9", "Cabine essayée", "Cabine propre, protégée", "Agent de nettoyage", "Aspirateur, microfibres, produits pH neutre",
     "Check-list RIPOSE CLEAN (PDF 08)", 1.0, 1.5, "—"),
    (16, "Emballage", "P9", "Cabine propre", "Cabine filmée, calée, protégée", "Emballeur", "Film, cornières, housse respirante, palette/berceau",
     "Protection des angles, porte bloquée en transport (sangle — retirée à l'installation)", 1.5, 2.5, "—"),
    (17, "Expédition", "P9", "Cabine emballée, dossier", "Cabine chargée, BL, dossier de livraison", "Cariste, logisticien",
     "Chariot (fourreaux) ou levage par élingues sur points validés", "Arrimage, documents (notice, PV FAT, DOE partiel)", 1.0, 1.5,
     "Levage : points et accessoires à dimensionner et valider avant utilisation"),
]


def t_routing():
    rows = [(n, e, p, i, o, c, t, q, f1(a), f1(b), r) for n, e, p, i, o, c, t, q, a, b, r in ROUTING]
    return md(["N°", "Étape", "Poste", "Entrées", "Sorties", "Compétences", "Outillages", "Contrôles", "h ONE", "h SNOW", "Risque / procédure"], rows,
              "rllllllllrrl")


def t_routing_times():
    rows = []
    for k, idx in (("ONE", 8), ("SNOW", 9)):
        s = sum(r[idx] for r in ROUTING)
        rows.append((k, f1(s), calc.LAB_H[k], "OK" if abs(s - calc.LAB_H[k]) < 0.05 else "Écart"))
    post = {}
    for r in ROUTING:
        post.setdefault(r[2], [0, 0]); post[r[2]][0] += r[8]; post[r[2]][1] += r[9]
    rows2 = [(p, f1(a), f1(b)) for p, (a, b) in sorted(post.items())]
    return md(["Modèle", "Somme des temps de gamme (h, série ≈ 50e u.)", "Hypothèse calc.LAB_H (h)", "Cohérence"], rows, "lrrl") + "\n\n" + \
        md(["Poste", "h ONE", "h SNOW"], rows2, "lrr")


MOB = [  # famille, standardisable entre gammes, make/buy recommandé, justification
    ("Châssis alu (ONE, ACCESS, RECOVERY)", "Oui — profilés communs", "Make (BEC) ou sous-traitance débit", "Valeur ajoutée d'assemblage ; profilés catalogue"),
    ("Châssis acier galvanisé (SNOW/COOL/MOUNTAIN)", "Oui — commun aux 3", "Sous-traitance mécano-soudure + galvanisation", "Galvanisation à chaud hors atelier ; qualification EN 1090 du sous-traitant à vérifier"),
    ("Panneaux sandwich W-IN / W-OUT", "Oui — 2 compositions pour toute la gamme", "Buy (panneautier) puis usinage BEC", "Process de collage/injection hors cœur de métier"),
    ("Cassettes de toiture extérieures", "Oui", "Make (BEC) + étanchéité sous-traitée si besoin", "Étanchéité : savoir-faire spécifique"),
    ("Bloc-porte (vantail + huisserie + quincaillerie)", "Oui — 2 largeurs (820, 930)", "Buy (menuisier alu) sur cahier des charges RIPOSE", "Endurance, acoustique et sortie libre à garantir par le fabricant"),
    ("Vitrages", "Oui — 2 formats", "Buy", "Transformation verrière"),
    ("Ventilation / CVC", "Partiel — 2 familles (intérieur / extérieur)", "Buy (catalogue)", "Équipements certifiés par leurs fabricants ; sélection sur courbes"),
    ("Coffret électrique", "Oui — 2 variantes", "Sous-traitance tableautier ou make", "Câblage en série reproductible, test en sortie"),
    ("Contrôleur, lecteur, capteurs", "Oui — identique toutes gammes", "Buy + intégration logicielle RIPOSE", "Plateforme commune RIPOSE OS"),
    ("Fauteuils / couchettes", "Partiel", "Buy (fabricant mobilier) + adaptation", "Exigence clé : retour manuel sans énergie"),
    ("Agencement HPL (tablette, casiers)", "Oui", "Make (CN) ou sous-traitance agenceur", "Pièces simples découpées CN"),
    ("Visserie, joints, mastics", "Oui", "Buy (kits par cabine)", "Kitting pour réduire les erreurs"),
]


def t_mob():
    return md(["Famille", "Standardisable", "Make / buy recommandé", "Justification"], MOB)


# --- Photovoltaïque -------------------------------------------------------
PV = dict(usable_ratio=0.80, wc_per_m2=200, pr=0.80)
SITES = [  # site, modèle, scénario hiver/chaud, productible annuel kWh/kWc (hyp.), jour défavorable kWh/kWc/j (hyp.), jour favorable
    ("Station alpine 1800 m (hiver)", "SNOW", "HIV", 1300, 1.2, None),
    ("Station alpine 1800 m (été)", "MOUNTAIN", "ETE", 1300, None, 5.0),
    ("Site très chaud et ensoleillé (+45 °C)", "COOL", "C45", 1700, None, 5.5),
]


def base_load(m):
    pb = calc.power_budget(m)
    return sum(r[3] * r[5] for r in pb["rows"] if not r[0].startswith("RIP-THM") and r[0] != "RIP-PLN-010") / 1000


def t_pv():
    rows = []
    for site, k, sc, ann, dlow, dhigh in SITES:
        m = M[k]
        area = m.L * m.W / 1e6
        kwc = area * PV["usable_ratio"] * PV["wc_per_m2"] / 1000
        d = dlow if dlow is not None else dhigh
        prod = kwc * d * PV["pr"]
        th = calc.thermal(m, sc)
        dem = base_load(m) + th["E_el"]
        rows.append((site, k, f2(area), f2(kwc), f0(kwc * ann * PV["pr"]), f2(prod), f2(base_load(m)), f2(th["E_el"]), f2(dem),
                     f"{prod / dem * 100:.0f} %"))
    return md(["Site (hypothèse)", "Modèle", "Toiture (m²)", "Puissance crête (kWc)", "Production annuelle (kWh)", "Production jour type (kWh)",
               "Charges hors CVC (kWh/j)", "CVC jour type (kWh/j)", "Besoin jour type (kWh)", "Taux de couverture jour type"], rows, "llrrrrrrrr")


# --- Carbone indicatif ----------------------------------------------------
EF = {"STR_alu": 9.0, "STR_acier": 2.3, "PAR": 3.0, "TOI": 3.0, "PLN": 2.0, "POR": 5.0, "VIT": 1.5, "MOB": 4.0, "EQ": 20.0}


def t_carbon():
    rows = []
    for k in ("ONE", "SNOW"):
        m = M[k]
        bc = calc.mass_by_cat(m)
        out = m.env == "extérieur"
        s = bc.get("STR", 0) * (EF["STR_acier"] if out else EF["STR_alu"])
        p = (bc.get("PAR", 0) * EF["PAR"] + bc.get("TOI", 0) * EF["TOI"] + bc.get("PLN", 0) * EF["PLN"] + bc.get("POR", 0) * EF["POR"]
             + bc.get("VIT", 0) * EF["VIT"] + bc.get("MOB", 0) * EF["MOB"])
        e = sum(bc.get(c, 0) for c in ("THM", "VEN", "ELE", "IOT", "SEC")) * EF["EQ"]
        tco = calc.tco(m, 10)
        use = tco["kwh_y"] * 10 * 0.06
        rows.append((k, f0(s), f0(p), f0(e), f0(s + p + e), f0(use), f0(s + p + e + use)))
    return md(["Modèle", "Structure (kgCO₂e)", "Enveloppe + mobilier (kgCO₂e)", "Équipements (kgCO₂e)", "Fabrication (matières)", "Usage 10 ans (0,06 kgCO₂e/kWh)",
               "Total indicatif"], rows, "lrrrrrr")


TABLES = {"routing": t_routing, "routing_times": t_routing_times, "make_or_buy": t_mob, "pv_balance": t_pv, "carbon": t_carbon}
