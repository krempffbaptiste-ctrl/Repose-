"""Fichiers Excel du dossier RIPOSE x BEC (nomenclature, chiffrage paramétrable, exigences, risques,
planning, décisions, essais/maintenance). Totaux et calculs dépendants en FORMULES Excel."""
import os, importlib, math
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter
from openpyxl.formatting.rule import CellIsRule, ColorScaleRule
import calc
from tables import M, MODELS_DOC
from calc import bom, scenarios, site_costs, cost_summary, production, power_budget, thermal, SCEN_FOR, SUPPLIER, RATE, LAB_H

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "out", "excel")
CONF = "DOCUMENT CONFIDENTIEL — RIPOSE — DOSSIER DE PRÉCONCEPTION DESTINÉ À BEC — NON LIBÉRÉ POUR FABRICATION"
HFILL = PatternFill("solid", fgColor="0F2A3D"); HFONT = Font(color="FFFFFF", bold=True)
INFILL = PatternFill("solid", fgColor="FFF4E5")
thin = Side(style="thin", color="D5DDE5"); BORDER = Border(bottom=thin)


def head(ws, title, sub=""):
    ws["A1"] = "RIPOSE"; ws["A1"].font = Font(bold=True, size=16, color="0F2A3D")
    ws["B1"] = title; ws["B1"].font = Font(bold=True, size=13)
    ws["A2"] = CONF; ws["A2"].font = Font(bold=True, color="C0392B", size=9)
    ws["A3"] = (sub or "Rév. A · 2026-12-15 · Statut : préconception — valeurs indicatives (hypothèses), non contractuelles, pas un devis BEC.")
    ws["A3"].font = Font(italic=True, size=9)
    return 5


def table(ws, r0, headers, rows, widths=None):
    for j, h in enumerate(headers, 1):
        c = ws.cell(row=r0, column=j, value=h); c.fill = HFILL; c.font = HFONT; c.alignment = Alignment(wrap_text=True, vertical="bottom")
    for i, row in enumerate(rows, 1):
        for j, v in enumerate(row, 1):
            c = ws.cell(row=r0 + i, column=j, value=v); c.alignment = Alignment(wrap_text=True, vertical="top"); c.border = BORDER
    if widths:
        for j, w in enumerate(widths, 1):
            ws.column_dimensions[get_column_letter(j)].width = w
    ws.freeze_panes = ws.cell(row=r0 + 1, column=1)
    ws.auto_filter.ref = f"A{r0}:{get_column_letter(len(headers))}{r0 + len(rows)}"
    return r0 + len(rows) + 1


def wb_bom():
    wb = Workbook(); ws = wb.active; ws.title = "Lisez-moi"
    r = head(ws, "Nomenclature industrielle (BOM)")
    lines = ["Une feuille par modèle, générée depuis le modèle paramétrique industrial/engine/geom.py (mêmes références que les plans PDF 03).",
             "Coût total = Qté × Coût unitaire (formule). Coûts unitaires = hypothèses de prix fourniture petite série (10–50 u.), à remplacer par les consultations.",
             "Les fournisseurs sont des FAMILLES de fournisseurs à consulter : aucune référence commerciale n'est revendiquée.",
             "Codification : RIP-STR structure · PAR parois · PLN plancher · TOI toiture · POR porte · VIT vitrage · THM thermique · VEN ventilation · ELE électricité · "
             "IOT électronique · SEC sécurité · MOB mobilier · CLN nettoyage · FIX fixations · LOG logiciel."]
    for i, l in enumerate(lines):
        ws.cell(row=r + i, column=1, value=l)
    ws.column_dimensions["A"].width = 150
    cod = wb.create_sheet("Codification")
    r = head(cod, "Codification industrielle")
    table(cod, r, ["Préfixe", "Famille", "Fournisseurs potentiels (familles)"],
          [("RIP-" + k, v, SUPPLIER.get(k, "")) for k, v in {"STR": "Structure", "PAR": "Parois", "PLN": "Plancher", "TOI": "Toiture", "POR": "Porte",
                                                              "VIT": "Vitrage", "THM": "Thermique", "VEN": "Ventilation", "ELE": "Électricité",
                                                              "IOT": "Électronique", "SEC": "Sécurité", "MOB": "Mobilier", "CLN": "Nettoyage",
                                                              "FIX": "Fixations", "LOG": "Logiciel"}.items()], [14, 20, 90])
    for k in MODELS_DOC:
        ws = wb.create_sheet(f"BOM {k}")
        r = head(ws, f"Nomenclature — {M[k].name}")
        rows = []
        b = bom(M[k])
        for i, x in enumerate(b):
            rr = r + 1 + i
            rows.append((x["code"], x["name"] + (" (option)" if x["option"] else ""), x["qty"], x["mat"], x["dims"], x["mass"], x["proc"], x["uc"],
                         f"=C{rr}*H{rr}", SUPPLIER.get(x["cat"], ""), "à consulter", x["status"], "Oui" if x["option"] else "Non"))
        end = table(ws, r, ["Référence interne", "Désignation", "Quantité", "Matériau", "Dimensions (mm)", "Masse u. (kg)", "Procédé", "Coût unitaire (€ HT)",
                            "Coût total (€ HT)", "Fournisseur potentiel", "Délai", "Validation", "Option"], rows, [14, 60, 8, 30, 18, 10, 18, 12, 12, 40, 10, 22, 8])
        ws.cell(row=end + 1, column=2, value="Total hors options").font = Font(bold=True)
        ws.cell(row=end + 1, column=9, value=f'=SUMIF(M{r+1}:M{end-1},"Non",I{r+1}:I{end-1})').font = Font(bold=True)
        ws.cell(row=end + 2, column=2, value="Masse totale (kg)").font = Font(bold=True)
        ws.cell(row=end + 2, column=6, value=f"=SUMPRODUCT(C{r+1}:C{end-1},F{r+1}:F{end-1})").font = Font(bold=True)
    for k in ["ONE", "SNOW", "ACCESS", "RECOVERY"]:
        ws = wb.create_sheet(f"Coord {k}")
        r = head(ws, f"Tableau des coordonnées — {M[k].name}", "Référentiel : O = coin ext. avant-droit au sol ; +X avant→arrière ; +Y droite→gauche ; +Z haut. mm.")
        rows = [(c.code, c.name, c.x, c.y, c.z, c.dx, c.dy, c.dz, str(c.maint or ""), str(c.motion or ""), c.iface) for c in M[k].comps if c.drawn and c.dx > 0]
        table(ws, r, ["Réf.", "Désignation", "X", "Y", "Z", "ΔX", "ΔY", "ΔZ", "Zone maintenance (x,y,z,dx,dy,dz)", "Zone mouvement", "Interfaces"], rows,
              [14, 60, 8, 8, 8, 8, 8, 8, 30, 30, 50])
    wb.save(os.path.join(OUT, "RIPOSE_BEC_Nomenclature.xlsx"))


def wb_cost():
    wb = Workbook(); hs = wb.active; hs.title = "Hypothèses"
    r = head(hs, "Chiffrage — hypothèses paramétrables (cellules orange)")
    hyp = [("Taux horaire atelier chargé (€/h)", RATE), ("Prix électricité (€/kWh)", 0.20), ("Nettoyages par jour", 6), ("Durée d'un nettoyage (min)", 10),
           ("Taux horaire nettoyage (€/h)", 32), ("Taux d'utilisation annuel", 1.0), ("Connectivité (€/mois)", 15), ("Assurance (% valeur/an)", 0.01),
           ("Maintenance préventive (€/an, intérieur)", 2 * 2.5 * 70 + 4 * 25 + 120), ("Coefficient maintenance extérieur", 1.5), ("Pièces détachées (% équipements/an)", 0.03)]
    for i, (a, v) in enumerate(hyp):
        hs.cell(row=r + i, column=1, value=a); c = hs.cell(row=r + i, column=2, value=v); c.fill = INFILL
    hs.column_dimensions["A"].width = 48; hs.column_dimensions["B"].width = 14
    H = {name: f"Hypothèses!$B${r + i}" for i, (name, _) in enumerate(hyp)}
    sm = wb.create_sheet("Synthèse")
    r0 = head(sm, "Synthèse des coûts de revient (€ HT, série ≈ 50 u.)")
    srows = []
    for k in MODELS_DOC:
        ws = wb.create_sheet(f"Coût {k}")
        r = head(ws, f"Chiffrage — {M[k].name}", "Montants = objectifs / hypothèses à tester, pas des devis BEC.")
        sc = scenarios(M[k]); cs = cost_summary(M[k])
        keys = list(sc["Standard"].keys())
        rows = []
        for i, kk in enumerate(keys):
            rr = r + 1 + i
            if kk == "Main-d'œuvre fabrication":
                rows.append((kk, f"={cs['lab_h']}*0.9*{H['Taux horaire atelier chargé (€/h)']}", f"={cs['lab_h']}*{H['Taux horaire atelier chargé (€/h)']}",
                             f"={cs['lab_h']}*1.2*{H['Taux horaire atelier chargé (€/h)']}"))
            elif kk.startswith("Garantie"):
                rows.append((kk, f"=0.03*SUM(B{r+1}:B{rr-1})", f"=0.03*SUM(C{r+1}:C{rr-1})", f"=0.03*SUM(D{r+1}:D{rr-1})"))
            else:
                rows.append((kk, round(sc["Économique"][kk]), round(sc["Standard"][kk]), round(sc["Premium"][kk])))
        n = len(rows)
        rows.append(("Coût de revient usine", f"=SUM(B{r+1}:B{r+n})", f"=SUM(C{r+1}:C{r+n})", f"=SUM(D{r+1}:D{r+n})"))
        tot_row = r + n + 1
        sic = site_costs(M[k])
        for a, b in sic.items():
            rows.append((a, b, b, b))
        rows.append(("Total livré installé", f"=SUM(B{tot_row}:B{tot_row+len(sic)})", f"=SUM(C{tot_row}:C{tot_row+len(sic)})", f"=SUM(D{tot_row}:D{tot_row+len(sic)})"))
        table(ws, r, ["Poste", "Économique", "Standard", "Premium"], rows, [60, 16, 16, 16])
        for rr in (tot_row, tot_row + len(sic) + 1):
            for cc in range(1, 5):
                ws.cell(row=rr, column=cc).font = Font(bold=True)
        if k == "ONE":
            ws.cell(row=tot_row + len(sic) + 3, column=1, value="Objectif coût de fabrication ONE (€ HT)"); ws.cell(row=tot_row + len(sic) + 3, column=3, value=13000).fill = INFILL
            ws.cell(row=tot_row + len(sic) + 4, column=1, value="Écart standard − objectif"); ws.cell(row=tot_row + len(sic) + 4, column=3, value=f"=C{tot_row}-C{tot_row+len(sic)+3}")
        srows.append((k, f"='Coût {k}'!B{tot_row}", f"='Coût {k}'!C{tot_row}", f"='Coût {k}'!D{tot_row}", f"='Coût {k}'!C{tot_row+len(sic)+1}"))
    table(sm, r0, ["Modèle", "Économique", "Standard", "Premium", "Standard livré installé"], srows, [14, 16, 16, 16, 22])
    # Prototype
    from tables import proto_budget
    ws = wb.create_sheet("Prototype ONE")
    r = head(ws, "Budget prototype ONE (hypothèses)")
    lines, base, extra, h1 = proto_budget()
    rows = [(a, round(b)) for a, b in lines]
    rows[1] = (lines[1][0], f"={h1:.1f}*{H['Taux horaire atelier chargé (€/h)']}")
    rows.append(("Sous-total fabrication", f"=SUM(B{r+1}:B{r+len(lines)})"))
    rows.append(("Objectif budget prototype", 15000))
    rows.append(("Écart", f"=B{r+len(lines)+1}-B{r+len(lines)+2}"))
    rows += [(a, round(b)) for a, b in extra[:-1]]
    rows.append(("Aléas 15 % de la fabrication", f"=0.15*B{r+len(lines)+1}"))
    rows.append(("Total programme prototype", f"=B{r+len(lines)+1}+SUM(B{r+len(lines)+4}:B{r+len(lines)+3+len(extra)})"))
    table(ws, r, ["Poste", "€ HT"], rows, [80, 16])
    # Production
    ws = wb.create_sheet("Production")
    r = head(ws, "Organisation de la production (courbe d'apprentissage 85 %, heures série = LAB_H)")
    rows = []
    for k in ["ONE", "SNOW", "ACCESS", "RECOVERY"]:
        for p in production(M[k]):
            rows.append((k, p["v"], p["months"], round(p["h_unit"], 1), round(p["h_tot"]), round(p["fte"], 1), round(p["rate"], 1), round(p["surface"]), p["stock"]))
    table(ws, r, ["Modèle", "Volume", "Durée (mois)", "h/unité", "Heures totales", "ETP", "Cadence (u./mois)", "Surface (m²)", "Stock tampon"], rows,
          [12, 10, 12, 10, 14, 8, 16, 12, 12])
    # TCO paramétrable
    ws = wb.create_sheet("TCO")
    r = head(ws, "Coût total de possession 5 / 10 ans — formules liées à la feuille Hypothèses")
    rows = []
    hn, hd, hr, hu = H["Nettoyages par jour"], H["Durée d'un nettoyage (min)"], H["Taux horaire nettoyage (€/h)"], H["Taux d'utilisation annuel"]
    for k in ["ONE", "SNOW", "COOL", "MOUNTAIN", "ACCESS", "RECOVERY"]:
        t5 = calc.tco(M[k], 5)
        kwh = round(t5["kwh_y"])
        capex = round(t5["lines"]["Investissement initial (coût de revient + transport + installation)"])
        cs = cost_summary(M[k])
        equip = round(sum(cs["by"].get(c, 0) for c in ("IOT", "ELE", "VEN", "THM", "POR")))
        ext = 1 if M[k].env == "extérieur" else 0
        for Y in (5, 10):
            rr = r + 1 + len(rows)
            rows.append((k, Y, capex, kwh, f"=D{rr}*{H['Prix électricité (€/kWh)']}*B{rr}",
                         f"={hn}*{hd}/60*{hr}*365*{hu}*B{rr}",
                         f"={H['Maintenance préventive (€/an, intérieur)']}*IF({ext}=1,{H['Coefficient maintenance extérieur']},1)*B{rr}",
                         f"={equip}*{H['Pièces détachées (% équipements/an)']}*B{rr}", f"={H['Connectivité (€/mois)']}*12*B{rr}",
                         f"={H['Assurance (% valeur/an)']}*C{rr}*B{rr}",
                         round(t5["lines"]["Remplacements (garnitures 3 ans, fauteuil/literie 5 ans, électronique 7 ans, CVC 10 ans)"]) if Y == 5 else round(calc.tco(M[k], 10)["lines"]["Remplacements (garnitures 3 ans, fauteuil/literie 5 ans, électronique 7 ans, CVC 10 ans)"]),
                         0 if Y == 5 else 300, f"=C{rr}+SUM(E{rr}:L{rr})"))
    table(ws, r, ["Modèle", "Années", "Investissement", "kWh/an", "Électricité", "Nettoyage", "Maintenance", "Pièces", "Connectivité", "Assurance", "Remplacements",
                  "Fin de vie", "TCO total"], rows, [12, 8, 14, 10, 12, 12, 12, 10, 12, 10, 14, 10, 14])
    wb.save(os.path.join(OUT, "RIPOSE_BEC_Chiffrage.xlsx"))


def try_mod(name):
    try:
        return importlib.import_module(name)
    except Exception as e:
        print("  (module absent ou en erreur :", name, e, ")")
        return None


def rows_from(lst, keys):
    return [tuple((d.get(k, "") if isinstance(d, dict) else d[i]) for i, k in enumerate(keys)) for d in lst]


def wb_registers():
    req = try_mod("reg_requirements")
    if req:
        wb = Workbook(); ws = wb.active; ws.title = "Exigences"
        r = head(ws, "Tableau des exigences techniques et matrice de traçabilité")
        keys = ["id", "theme", "text", "models", "source", "verif", "plan", "comp", "calc", "test", "status"]
        rows = [tuple(", ".join(v) if isinstance(v, (list, tuple)) else v for v in row) for row in rows_from(req.REQS, keys)]
        table(ws, r, ["N°", "Thème", "Exigence", "Modèles", "Source (§ brief)", "Vérification", "Plan", "Composant", "Calcul", "Essai", "Statut"], rows,
              [12, 16, 70, 16, 10, 12, 18, 16, 18, 12, 22])
        ws.conditional_formatting.add(f"K{r+1}:K{r+len(rows)}", CellIsRule(operator="equal", formula=['"Non résolue"'], fill=PatternFill("solid", fgColor="F8D7DA")))
        wb.save(os.path.join(OUT, "RIPOSE_BEC_Exigences_et_tracabilite.xlsx"))
    rk = try_mod("reg_risks")
    if rk:
        wb = Workbook(); ws = wb.active; ws.title = "AMDEC"
        r = head(ws, "Registre des risques — AMDEC produit (RPN = G × O × D, formules)")
        rows = []
        for i, d in enumerate(rk.RISKS):
            rr = r + 1 + i
            rows.append((d.get("id"), d.get("element"), d.get("hazard"), d.get("cause"), d.get("effect"), d.get("G"), d.get("O"), d.get("D"), f"=F{rr}*G{rr}*H{rr}",
                         d.get("actions"), d.get("G2"), d.get("O2"), d.get("D2"), f"=K{rr}*L{rr}*M{rr}", d.get("owner"), "OUI" if d.get("blocking") else "non", d.get("status")))
        table(ws, r, ["N°", "Élément", "Danger / mode de défaillance", "Cause", "Effet", "G", "O", "D", "RPN", "Actions", "G'", "O'", "D'", "RPN'", "Responsable",
                      "Bloquant mise en service", "Statut"], rows, [8, 18, 30, 30, 30, 5, 5, 5, 7, 50, 5, 5, 5, 7, 18, 12, 18])
        for col in ("I", "N"):
            ws.conditional_formatting.add(f"{col}{r+1}:{col}{r+len(rows)}", ColorScaleRule(start_type="num", start_value=1, start_color="D4EDDA",
                                                                                         mid_type="num", mid_value=100, mid_color="FFF3CD", end_type="num", end_value=400, end_color="F8D7DA"))
        if hasattr(rk, "SAFE"):
            ws2 = wb.create_sheet("RIPOSE SAFE")
            r = head(ws2, "Fonctions RIPOSE SAFE")
            s0 = rk.SAFE[0]
            ks = list(s0.keys()) if isinstance(s0, dict) else None
            table(ws2, r, ks or ["Fonction", "Risque", "Exigence", "Équipement", "Défaillance", "Comportement", "Vérification", "Validation"],
                  [tuple(d.values()) if isinstance(d, dict) else tuple(d) for d in rk.SAFE], [24] * (len(ks) if ks else 8))
        wb.save(os.path.join(OUT, "RIPOSE_BEC_Registre_des_risques.xlsx"))
    ts = try_mod("reg_tests"); mt = try_mod("reg_maint")
    if ts or mt:
        wb = Workbook(); ws = wb.active; ws.title = "Lisez-moi"; head(ws, "Essais FAT/SAT et maintenance", "Les colonnes « Résultat » sont volontairement vides : aucun essai n'a été réalisé.")
        if ts:
            ws = wb.create_sheet("FAT-SAT"); r = head(ws, "Protocole FAT / SAT")
            ks = list(ts.TESTS[0].keys())
            table(ws, r, ks, [tuple(d.get(k, "") for k in ks) for d in ts.TESTS], [10, 8, 16, 40, 50, 25, 25, 40, 14, 18, 30][:len(ks)] + [20] * max(0, len(ks) - 11))
        if mt:
            ws = wb.create_sheet("Maintenance"); r = head(ws, "Plan de maintenance préventive")
            ks = list(mt.MAINT[0].keys())
            table(ws, r, ks, [tuple(d.get(k, "") for k in ks) for d in mt.MAINT], [20] * len(ks))
            if hasattr(mt, "CLEAN"):
                ws = wb.create_sheet("Checklist nettoyage"); r = head(ws, "Checklist professionnelle de nettoyage")
                c0 = mt.CLEAN[0]; ks = list(c0.keys()) if isinstance(c0, dict) else None
                table(ws, r, ks or [f"Col{i}" for i in range(len(c0))], [tuple(d.values()) if isinstance(d, dict) else tuple(d) for d in mt.CLEAN], [24] * (len(ks) if ks else len(c0)))
        wb.save(os.path.join(OUT, "RIPOSE_BEC_Essais_et_maintenance.xlsx"))
    import reg_decisions as rd
    wb = Workbook(); ws = wb.active; ws.title = "Décisions BEC"
    r = head(ws, "Liste des décisions à prendre avec BEC")
    table(ws, r, ["N°", "Sujet", "Options", "Recommandation", "Critère / impact", "Échéance", "Décideur", "Statut"], rd.DECISIONS, [7, 28, 60, 60, 40, 12, 26, 22])
    ws = wb.create_sheet("Données manquantes"); r = head(ws, "Données techniques encore manquantes")
    table(ws, r, ["N°", "Donnée", "Utilité", "Source attendue", "Impact si absente", "Échéance"], rd.MISSING, [8, 60, 36, 30, 40, 12])
    wb.save(os.path.join(OUT, "RIPOSE_BEC_Decisions_et_donnees_manquantes.xlsx"))
    # Planning Gantt
    wb = Workbook(); ws = wb.active; ws.title = "Planning"
    r = head(ws, "Planning industriel (M0 = janvier 2027) — jalons 2030 / 2032 conditionnels")
    hdr = ["N°", "Tâche", "Début (mois)", "Durée (mois)", "Responsable", "Livrable"] + [f"M{i}" for i in range(0, 37)]
    rows = [(i, t, s, d, rp, l) for i, t, s, d, rp, l in rd.PLANNING]
    table(ws, r, hdr, rows, [6, 60, 10, 10, 24, 26] + [3.2] * 37)
    bar = PatternFill("solid", fgColor="2F6F8F"); jal = PatternFill("solid", fgColor="C0392B")
    for i, (_, t, s, d, _, _) in enumerate(rd.PLANNING):
        for m in range(37):
            if (d and s <= m < s + d) or (not d and int(s) == m):
                ws.cell(row=r + 1 + i, column=7 + m).fill = bar if d else jal
    wb.save(os.path.join(OUT, "RIPOSE_BEC_Planning_industriel.xlsx"))


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    wb_bom(); wb_cost(); wb_registers()
    print(sorted(os.listdir(OUT)))
