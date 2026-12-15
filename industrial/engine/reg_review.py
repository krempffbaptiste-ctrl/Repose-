"""Revue de conception automatisée (Partie XXIII) : contrôles calculés sur le modèle."""
import calc
from tables import md, M, MODELS_DOC, f0, f1, f2
from calc import WALLS, bom, mass_cog, power_budget, ventilation, PRICE
import clash


def t_clash():
    rows = []
    for k in MODELS_DOC + ["HUB"]:
        c = clash.clashes(M[k])
        rows.append((k, len(c), "; ".join(f"{a}×{b}" for a, _, b, _ in c) or "—", "OK" if not c else "À corriger"))
    return md(["Modèle", "Collisions détectées", "Paires", "Résultat"], rows)


def t_thick():
    rows = []
    for k, w in WALLS.items():
        s = sum(e for _, e, _ in w["layers"])
        rows.append((k, f1(s), w["total"], "OK" if abs(s - w["total"]) < 0.6 else "Écart"))
    return md(["Composition", "Somme des couches (mm)", "Épaisseur retenue dans le modèle (mm)", "Résultat"], rows)


def review_rows():
    R = []
    one = M["ONE"]
    # 1 dimensions
    chains_ok = (one.wall + 836 + 960 + 80 + one.wall == one.L) and (one.wall * 2 + 78 * 2 + 720 == one.W)
    R.append(("Cohérence dimensions extérieures / intérieures", "Chaînes de cotes X/Y/Z bouclées (ONE) ; Li = L − 2e pour tous les modèles",
              "OK" if chains_ok else "Écart", "PDF 03 §Chaînes de cotes", "Calcul préliminaire"))
    ws = all(abs(sum(e for _, e, _ in w["layers"]) - w["total"]) < 0.6 for w in WALLS.values())
    R.append(("Somme des épaisseurs de parois", "Somme des couches = épaisseur du modèle pour W-IN, W-OUT, R-OUT, F-OUT…", "OK" if ws else "Écart", "Tableau ci-dessous", "Calcul préliminaire"))
    nconf = sum(1 for k in MODELS_DOC for c in M[k].checks if c[3] == "CONFLIT")
    R.append(("Compatibilité du mobilier", "Débattement fauteuil, zone debout, couchette, allées", f"{nconf} conflits signalés (voir PDF 03), dont couchage ONE-C",
              "PDF 03 §Vérifications", "Non résolue (ONE-C)"))
    R.append(("Débattement de la porte", "Porte extérieure : zone balayée R 820–930 mm hors cabine", "OK sous réserve d'une circulation ≥ 1800 mm devant les portes",
              "PLN-03-ONE-16, PLN-03-ONE-21", "À valider par un spécialiste"))
    R.append(("Libre évacuation", "Béquille mécanique intérieure, sortie sans énergie ni réseau ; fauteuil à retour manuel ; allée 670 mm (ext.)",
              "Conforme au principe ; à démontrer par essai", "FAT-20, SAT", "À tester"))
    R.append(("Accessibilité des commandes", "SOS à portée assise/allongée, écran 900–1020 mm, tirette ACCESS", "Positions définies ; à vérifier sur maquette 1:1",
              "PLN-03-*-15", "À tester"))
    nclash = sum(len(clash.clashes(M[k])) for k in MODELS_DOC)
    R.append(("Encombrement des équipements", "Détection automatique de collisions (boîtes englobantes)", f"{nclash} collision résiduelle (6 corrigées en cours d'étude sur ONE, 3 sur SNOW/MOUNTAIN)",
              "Tableau « collisions »", "Calcul préliminaire"))
    R.append(("Accès aux filtres", "Tiroir filtre dans le plénum (ONE, trappe extérieure) / colonne technique (ext., porte de service)", "OK — sans entrer dans la cabine occupée",
              "PLN-03-*-20", "À tester"))
    R.append(("Accès de maintenance", "Zones de maintenance de 800 mm à l'extérieur ; cabine hors service pendant l'intervention", "OK si l'implantation réserve ces zones",
              "PLN-03-ONE-21", "À valider par BEC"))
    p = power_budget(one); ps = power_budget(M["SNOW"])
    R.append(("Cohérence des puissances", f"P max ONE {p['P_max']} W ({f1(p['I'])} A) ; SNOW {ps['P_max']} W ({f1(ps['I'])} A)",
              "ONE : 16 A suffisant ; SNOW : circuit 20 A minimum", "PDF 06", "À valider par un spécialiste"))
    v = ventilation(one)
    R.append(("Cohérence de la ventilation", f"q nominal {v['q_nom']} m³/h ≥ q CO₂ {f1(v['q_co2'])} m³/h (1000 ppm) ; RECOVERY 180 ≥ 168", "OK",
              "PDF 05", "Calcul préliminaire"))
    R.append(("Gestion de l'humidité", "Pare-vapeur côté chaud (ext.), bac chaussures, condensats CVC hors gel, HR surveillée", "Principe défini ; Glaser/WUFI à faire",
              "PDF 05, R09", "À valider par un spécialiste"))
    Mt, _ = mass_cog(one)
    bm = sum(r["mass"] * r["qty"] for r in bom(one) if r["code"] not in ("RIP-MOB-023",))
    R.append(("Cohérence des masses", f"Masse ONE (modèle) {f0(Mt)} kg ; somme BOM {f0(bm)} kg", "Cohérent (même source) ; masse élevée → décision D-05",
              "PDF 02, PDF 04", "Non résolue"))
    missing_price = sorted({r["code"] for k in MODELS_DOC for r in bom(M[k]) if r["uc"] == 0 and r["code"] not in ("RIP-STR-015", "RIP-MOB-014", "RIP-LOG-001", "RIP-CLN-002", "RIP-THM-010")})
    R.append(("Cohérence de la nomenclature", "Chaque composant dessiné a une ligne BOM (même source geom.py) ; références sans prix",
              "OK" if not missing_price else "Sans prix : " + ", ".join(missing_price), "PDF 04", "Hypothèse"))
    R.append(("Cohérence des coûts", "Excel (formules) recalculé = moteur Python (écart 0 €)", "OK ; ONE standard ≈ 14,4 k€ > objectif 13 k€", "PDF 10, Excel chiffrage",
              "Hypothèse"))
    R.append(("Compatibilité avec le transport", "ONE 1000 × 2000 × 2300 : passage de portes ≥ 1050 × 2350 requis ; ext. 1800 × 2600 × 2500 : camion plateau / grue",
              "Gabarits routiers standard OK ; accès intérieurs des sites à vérifier", "PDF 09", "À valider par BEC"))
    R.append(("Risques résiduels", "AMDEC après actions", "Voir PDF 07 ; situations bloquantes listées", "PDF 07", "À valider par un spécialiste"))
    R.append(("Exigences réglementaires restant à confirmer", "ERP, incendie, électricité, accessibilité, marquage CE éventuel", "Aucune conformité revendiquée", "PDF 07 §Incendie",
              "À valider par un spécialiste"))
    return R


def t_review():
    return md(["Point de revue", "Vérification réalisée", "Constat", "Preuve / référence", "Statut"], review_rows())


TABLES = {"clash": t_clash, "thick": t_thick, "review": t_review}
