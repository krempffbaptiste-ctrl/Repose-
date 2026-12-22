"""Génère le cadre de réponse fournisseur et la grille d'analyse interne du kiosque."""
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import FormulaRule

NIGHT, LIGHT, INPUT = "101D30", "DCEBF7", "FFFF00"
S = Side(style="thin", color="B8C4D0")
BOX = Border(left=S, right=S, top=S, bottom=S)
EUR, WRAP = '#,##0.00 "€";-#,##0.00 "€";"-"', Alignment(wrap_text=True, vertical="center")


def F(**k): return Font(name="Arial", size=k.pop("size", 10), **k)


def sheet(wb, name, title, note, widths, landscape=True):
    ws = wb.create_sheet(name)
    ws.sheet_view.showGridLines = False
    for i, w in enumerate(widths): ws.column_dimensions["ABCDEFGHIJKLMN"[i]].width = w
    ws["A1"], ws["A2"] = title, note
    ws["A1"].font, ws["A2"].font = F(size=14, bold=True, color=NIGHT), F(italic=True)
    ws.merge_cells(start_row=2, start_column=1, end_row=2, end_column=len(widths))
    ws["A2"].alignment = WRAP
    ws.row_dimensions[2].height = 44
    ws.page_setup.orientation = "landscape" if landscape else "portrait"
    ws.page_setup.paperSize, ws.page_setup.fitToHeight = 9, 0
    ws.sheet_properties.pageSetUpPr.fitToPage = True
    return ws


def row(ws, r, vals, kind="", inputs=(), fmt=None):
    for c, v in enumerate(vals, 1):
        x = ws.cell(r, c, v)
        x.border, x.alignment, x.font = BOX, WRAP, F()
        if kind == "head": x.font, x.fill = F(bold=True, color="FFFFFF"), PatternFill("solid", fgColor=NIGHT)
        if kind == "total": x.font, x.fill = F(bold=True), PatternFill("solid", fgColor=LIGHT)
        if c in inputs: x.fill, x.font = PatternFill("solid", fgColor=INPUT), F(color="0000FF")
        if fmt and c in fmt: x.number_format = fmt[c]


def choice(ws, rng, items):
    d = DataValidation(type="list", formula1=f'"{items}"', allow_blank=True)
    ws.add_data_validation(d); d.add(rng)


POSTES = [
 ("Études et conception", ["Étude de faisabilité technique", "Plans architecturaux cotés", "Modélisation 3D réaliste", "Plans électriques et d'éclairage", "Conception du comptoir d'accueil"]),
 ("Mobilier et menuiserie", ["Comptoir d'accueil", "Mobilier commercial sur mesure", "Rayonnages et présentoirs", "Rangements sécurisés"]),
 ("Matériaux et finitions", ["Habillages", "Finitions"]),
 ("Électricité et éclairage", ["Installation électrique", "Éclairage LED"]),
 ("Informatique et caisse", ["Équipement informatique", "Équipement de caisse"]),
 ("Signalétique", ["Enseigne", "Signalétique"]),
 ("Transport", ["Transport et livraison"]),
 ("Installation", ["Installation sur site"]),
 ("Essais et réception", ["Essais et mise en service", "Réception"]),
 ("Maintenance et garanties", ["Maintenance", "Garanties"]),
]
CRIT = [("Prix et transparence du devis", .30), ("Qualité des références", .20), ("Conformité technique", .20),
        ("Délais et capacité d'intervention", .15), ("Garanties et maintenance", .10), ("Engagement environnemental", .05)]


def reponse():
    wb = Workbook(); wb.remove(wb.active)
    ws = sheet(wb, "Devis", "RIPOSE Kiosk — Cadre de réponse : devis",
        "Remplir uniquement les cellules jaunes. Type : Obligatoire, Option ou Exclu. Prix en euros HT. "
        "Une prestation non chiffrée doit être marquée Exclu et expliquée. Les totaux se calculent seuls.",
        [7, 38, 14, 10, 10, 15, 16, 10, 16, 40])
    row(ws, 4, ["N°", "Prestation", "Type", "Unité", "Quantité", "PU HT", "Total HT", "TVA", "Total TTC", "Précisions, matériaux, hypothèses"], "head")
    ex = ["Ex.", "EXEMPLE (non compté) : présentoir mural", "Obligatoire", "u", 2, 100, "=E5*F5", .2, "=G5*(1+H5)", "Valeurs fictives, format attendu"]
    f = {5: "0.##", 6: EUR, 7: EUR, 8: "0.0%", 9: EUR}
    row(ws, 5, ex, fmt=f)
    for c in range(1, 11): ws.cell(5, c).font = F(italic=True, color="7F7F7F")
    r, spans = 6, []
    for n, (p, lines) in enumerate(POSTES, 1):
        row(ws, r, [n, p] + [None] * 8, "total"); r += 1
        a = r
        for i, l in enumerate(lines + ["Autre : à préciser"], 1):
            row(ws, r, [f"{n}.{i}", l, None, None, None, None, f"=E{r}*F{r}", None, f"=G{r}*(1+H{r})", None], inputs=(3, 4, 5, 6, 8, 10), fmt=f)
            if l.startswith("Autre"): ws.cell(r, 2).fill = PatternFill("solid", fgColor=INPUT)
            r += 1
        spans.append((n, p, a, r - 1))
    last = r - 1
    choice(ws, f"C6:C{last}", "Obligatoire,Option,Exclu")
    # Ligne chiffrée sans type ou sans TVA : absente des totaux, ou TTC faux.
    ws.conditional_formatting.add(f"C6:C{last}", FormulaRule(formula=['AND($G6<>0,$C6="")'], fill=PatternFill(bgColor="F4B6B6")))
    ws.conditional_formatting.add(f"H6:H{last}", FormulaRule(formula=['AND($G6<>0,$H6="")'], fill=PatternFill(bgColor="F4B6B6")))
    ws.freeze_panes, ws.print_title_rows = "C5", "4:4"

    t = sheet(wb, "Synthèse", "Synthèse du devis", "Calcul automatique à partir de l'onglet Devis. Ne rien saisir ici.", [7, 34, 20, 20, 20, 20])
    row(t, 4, ["N°", "Poste", "Obligatoire HT", "Obligatoire TTC", "Options HT", "Options TTC"], "head")
    fm = {c: EUR for c in range(3, 7)}
    for n, p, a, b in spans:
        g = lambda col, ty: f'=SUMIFS(Devis!{col}{a}:{col}{b},Devis!C{a}:C{b},"{ty}")'
        row(t, 4 + n, [n, p, g("G", "Obligatoire"), g("I", "Obligatoire"), g("G", "Option"), g("I", "Option")], fmt=fm)
    row(t, 15, [None, "TOTAL"] + [f"=SUM({c}5:{c}14)" for c in "CDEF"], "total", fmt=fm)
    t["B17"], t["C17"] = "Contrôle", (f'=IF(SUMPRODUCT((Devis!G6:G{last}<>0)*((Devis!C6:C{last}="")+(Devis!H6:H{last}="")))>0,'
        '"À corriger : une ligne chiffrée n\'a pas de type ou de TVA","Aucune ligne chiffrée incomplète")')
    t["B17"].font, t["C17"].font = F(bold=True), F()

    q = sheet(wb, "Conditions", "Conditions commerciales et hypothèses", "Répondre dans les cellules jaunes.", [48, 80])
    row(q, 4, ["Point demandé", "Réponse du candidat"], "head")
    pts = ["Raison sociale", "Contact (nom, e-mail, téléphone)", "Validité du devis", "Conditions de paiement", "Délais d'approvisionnement",
      "Délais de fabrication", "Délais de livraison et d'installation", "Conditions d'installation en environnement aéroportuaire", "Garanties",
      "Conditions de maintenance", "Responsabilités respectives", "Conditions de modification du projet", "Exclusions", "Engagement environnemental",
      "Hypothèse : zone publique ou réservée, accès du personnel", "Hypothèse : dimensions, hauteur, charge au sol", "Hypothèse : puissance, réseau, raccordements",
      "Hypothèse : sécurité incendie, classement au feu", "Hypothèse : horaires de livraison et de travaux", "Hypothèse : fixation au sol, eau, évacuation"]
    for i, p in enumerate(pts, 5): row(q, i, [p, None], inputs=(2,)); q.row_dimensions[i].height = 32

    d = sheet(wb, "Pièces", "Pièces à joindre", "Indiquer si la pièce est jointe et le nom du fichier.", [7, 52, 16, 50])
    row(d, 4, ["N°", "Pièce", "Jointe", "Nom du fichier ou commentaire"], "head")
    for i, p in enumerate(["Présentation de l'entreprise", "Références de projets commerciaux", "Références éventuelles en aéroport", "Attestations d'assurance",
      "Capacités de fabrication", "Planning prévisionnel", "Plans et rendus 3D", "Devis détaillé HT et TTC", "Délais de livraison et d'installation",
      "Garanties et conditions de maintenance", "Liste des exclusions et options"], 1): row(d, 4 + i, [i, p, None, None], inputs=(3, 4))
    choice(d, "C5:C15", "Oui,Non,Sans objet")
    wb.save("RIPOSE_Kiosk_Cadre_de_reponse_fournisseur.xlsx")


def analyse():
    wb = Workbook(); wb.remove(wb.active)
    ws = sheet(wb, "Notation", "RIPOSE Kiosk — Grille d'analyse des offres (INTERNE, ne pas transmettre)",
        "Remplir les cellules jaunes : nom, notes de 0 à 5 (0 = absent, 3 = conforme, 5 = excellent). "
        "Le classement apparaît quand les six notes d'un candidat sont saisies. Pondérations : dossier de consultation, section 6.",
        [40, 14] + [18] * 5)
    row(ws, 4, ["Critère", "Pondération"] + [f"Candidat {x}" for x in "ABCDE"], "head", inputs=range(3, 8))
    for i, (c, w) in enumerate(CRIT, 5): row(ws, i, [c, w] + [None] * 5, inputs=range(3, 8), fmt={2: "0%"})
    cs = "CDEFG"
    row(ws, 11, ["Note pondérée sur 100", "=SUM(B5:B10)"] + [f'=IF(COUNT({c}5:{c}10)=6,SUMPRODUCT($B$5:$B$10,{c}5:{c}10)/5*100,"")' for c in cs], "total", fmt={2: "0%", **{k: "0.0" for k in range(3, 8)}})
    row(ws, 12, ["Rang", None] + [f'=IF({c}11="","",RANK({c}11,$C$11:$G$11))' for c in cs], "total")
    d = DataValidation(type="decimal", operator="between", formula1="0", formula2="5", showErrorMessage=True, error="Note entre 0 et 5"); ws.add_data_validation(d); d.add("C5:G10")
    row(ws, 15, ["Données de l'offre", "Unité"] + [f"={c}4" for c in cs], "head")
    for i, (l, u) in enumerate([("Total obligatoire HT", "€ HT"), ("Total options HT", "€ HT"), ("Délai total jusqu'à réception", "semaines"), ("Durée de garantie", "mois")], 16):
        row(ws, i, [l, u] + [None] * 5, inputs=range(3, 8), fmt={k: EUR if i < 18 else "0" for k in range(3, 8)})
    row(ws, 20, ["Écart au moins-disant (obligatoire)", "%"] + [f'=IF({c}16>0,{c}16/MIN($C$16:$G$16)-1,"")' for c in cs], "total", fmt={k: "0.0%" for k in range(3, 8)})

    b = sheet(wb, "Budget", "Budget global du projet (INTERNE)",
        "Plafond fixé par le dossier : 200 000 € HT, tout compris. Saisir les montants prévus. La répartition n'est pas encore décidée.", [52, 20, 50], False)
    row(b, 4, ["Poste", "Montant HT", "Commentaire"], "head")
    for i, p in enumerate(["Kiosque : études, fabrication, installation", "Stock de démarrage", "Trésorerie de démarrage", "Autres postes : à préciser"], 5): row(b, i, [p, None, None], inputs=(2, 3), fmt={2: EUR})
    row(b, 9, ["Total prévu", "=SUM(B5:B8)", None], "total", fmt={2: EUR})
    row(b, 10, ["Budget global cible", 200000, "Source : dossier de consultation"], inputs=(2,), fmt={2: EUR})
    row(b, 11, ["Reste disponible", "=B10-B9", None], "total", fmt={2: '#,##0.00 "€";[Red]-#,##0.00 "€";0 "€"'})
    wb.save("RIPOSE_Kiosk_Grille_analyse_INTERNE.xlsx")


reponse(); analyse()
