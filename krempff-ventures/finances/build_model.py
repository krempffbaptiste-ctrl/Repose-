"""Génère le modèle financier (formules actives). Usage : python3 build_model.py puis recalcul LibreOffice/Excel."""
from openpyxl import Workbook
from openpyxl.chart import LineChart, Reference
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter as L
wb = Workbook(); F = "Arial"
NIGHT = PatternFill("solid", fgColor="0B1B33"); TINT = PatternFill("solid", fgColor="F2F4F7"); YEL = PatternFill("solid", fgColor="FFF9D6")
EUR = '#,##0 "€";(#,##0 "€");"-"'; N1 = '#,##0.0;(#,##0.0);"-"'; N0 = '#,##0;(#,##0);"-"'; PCT = '0.0%'
def put(ws, ref, v, fmt=None, bold=False, color="000000", fill=None, wrap=False, size=10):
    c = ws[ref]; c.value = v; c.font = Font(name=F, size=size, bold=bold, color=color)
    if fmt: c.number_format = fmt
    if fill: c.fill = fill
    if wrap: c.alignment = Alignment(wrap_text=True, vertical="top")
    return c
def head(ws, title, sub, n):
    put(ws, "A1", title, bold=True, size=15); put(ws, "A2", sub, color="56637A"); ws.sheet_view.showGridLines = False
def bar(ws, r, vals):
    for i, v in enumerate(vals): put(ws, f"{L(i+1)}{r}", v, bold=True, color="FFFFFF", fill=NIGHT)

lire = wb.active; lire.title = "Lire d'abord"; lire.column_dimensions["A"].width = 110; lire.sheet_view.showGridLines = False
for i, t in enumerate(["KREMPFF VENTURES : modèle financier sur 36 mois", "",
 "Toutes les hypothèses sont des estimations de travail. Aucune ne provient d'une activité réelle, car l'agence n'a pas encore de client.",
 "À remplacer par des chiffres constatés dès la fin de la phase pilote (mois 4 à 6).", "",
 "Comment l'utiliser", "1. Modifiez uniquement les cellules jaunes à texte bleu, dans « Hypothèses », « Part variable » et « Budget lancement ».",
 "2. Les onglets Prudent, Central et Ambitieux se recalculent seuls. Ne modifiez pas leurs formules.", "3. Lisez le résultat dans « Synthèse ».", "",
 "Exemple de saisie : pour tester un diagnostic converti une fois sur cinq, écrivez 20% dans la ligne « Conversion START vers GROW ».", "",
 "Limites du modèle", "Montants hors taxes. La TVA, sa trésorerie et la situation personnelle du fondateur ne sont pas modélisées.",
 "L'impôt sur les sociétés est estimé à 15 % jusqu'à 42 500 € puis 25 % : à confirmer avec l'expert-comptable.",
 "La rémunération du fondateur est nulle la première année dans les trois scénarios : il lui faut une autre source de revenu."]):
    put(lire, f"A{i+1}", t, bold=i in (0, 5, 12), size=15 if i == 0 else 10, wrap=True)

h = wb.create_sheet("Hypothèses"); head(h, "Hypothèses", "Cellules jaunes modifiables. Trois scénarios, trois années.", 11)
bar(h, 4, ["Hypothèse", "Unité", "Prudent", "Central", "Ambitieux", "Justification"])
A = [ # clé, libellé, unité, P, C, A, format, note
 ("s1","Diagnostics START par mois, année 1","nb",4,6,8,N1,"Prospection directe du fondateur, sans publicité"),
 ("s2","Diagnostics START par mois, année 2","nb",7,12,18,N1,"Recommandations et contenus"),
 ("s3","Diagnostics START par mois, année 3","nb",10,18,30,N1,"Avec un ou deux intervenants supplémentaires"),
 ("conv","Conversion START vers GROW","%",.15,.25,.30,PCT,"Hypothèse à vérifier en priorité"),
 ("churn","Départs mensuels GROW","%",.10,.08,.06,PCT,"Sans engagement : durée moyenne de 10 à 17 mois"),
 ("plus","Part des clients GROW en formule Plus","%",.15,.25,.30,PCT,"Le reste en Essentiel"),
 ("pe","Prix GROW Essentiel","€ HT/mois",149,149,149,EUR,"Identique au site (page /admin/offres)"),
 ("pp","Prix GROW Plus","€ HT/mois",349,349,349,EUR,"Identique au site"),
 ("ps","Part fixe SCALE","€ HT/mois",900,900,900,EUR,"Identique au site"),
 ("c1","Nouveaux clients SCALE, année 1","nb/an",0,0,1,N1,"Exige 12 mois de comptes chez le client"),
 ("c2","Nouveaux clients SCALE, année 2","nb/an",1,4,6,N1,""),
 ("c3","Nouveaux clients SCALE, année 3","nb/an",3,8,12,N1,""),
 ("sur","Marge supplémentaire annuelle par client SCALE","€",10000,30000,50000,EUR,"Hypothèse, jamais une promesse au client"),
 ("att","Part attribuable","%",.5,.6,.6,PCT,"Fixée par contrat, cas par cas"),
 ("rate","Taux de la part variable","%",.10,.10,.10,PCT,"Identique au site"),
 ("cap","Plafond annuel de part variable par client","€",15000,15000,15000,EUR,"Inscrit dans la convention"),
 ("np","Entrepreneurs pilotes","nb",3,3,3,N0,"Accompagnement offert pendant la phase pilote"),
 ("cp","Pilotes poursuivant en GROW","nb",1,2,2,N0,"À partir du mois 5"),
 ("hs","Heures par diagnostic START","h",2.5,2.5,2.5,N1,"Entretien 0,75 h, préparation et synthèse 1,75 h"),
 ("hp","Heures par pilote et par mois","h",6,6,6,N1,"Mois 2 à 4"),
 ("he","Heures par client Essentiel et par mois","h",2.5,2.5,2.5,N1,"Séance, préparation, suivi écrit"),
 ("hpl","Heures par client Plus et par mois","h",6,6,6,N1,"Deux séances et une demi-journée allégée"),
 ("hc","Heures par client SCALE et par mois","h",12,12,12,N1,""),
 ("capf","Heures productives du fondateur par mois","h",90,90,90,N0,"Le reste : vente, gestion, contenus"),
 ("st","Coût horaire des intervenants indépendants","€ HT",45,45,45,EUR,"À négocier"),
 ("r1","Rémunération du fondateur, année 1","€/mois coût total",0,0,0,EUR,"Autre source de revenu nécessaire"),
 ("r2","Rémunération du fondateur, année 2","€/mois coût total",0,1000,2500,EUR,"Charges comprises"),
 ("r3","Rémunération du fondateur, année 3","€/mois coût total",1000,3500,5500,EUR,"Charges comprises"),
 ("m1","Communication, année 1","€/mois",100,150,250,EUR,""),
 ("m2","Communication, année 2","€/mois",150,300,600,EUR,""),
 ("m3","Communication, année 3","€/mois",200,500,1000,EUR,""),
 ("fix","Charges fixes mensuelles","€/mois",410,410,410,EUR,"Comptabilité 150, logiciels 120, assurance 70, hébergement 40, banque 30"),
 ("imp","Impayés et frais d'encaissement","% du CA",.04,.03,.03,PCT,""),
 ("kap","Apport initial du fondateur","€",10000,10000,10000,EUR,"Capital et compte courant d'associé"),
]
R = {}
for i, (k, lab, u, p, c, a, fmt, note) in enumerate(A):
    r = 5 + i; R[k] = r; put(h, f"A{r}", lab); put(h, f"B{r}", u, color="56637A")
    for col, v in zip("CDE", (p, c, a)): put(h, f"{col}{r}", v, fmt, color="0000FF", fill=YEL)
    put(h, f"F{r}", note, color="56637A")
for c, w in zip("ABCDEF", (48, 18, 13, 13, 13, 66)): h.column_dimensions[c].width = w
h.freeze_panes = "C5"

b = wb.create_sheet("Budget lancement"); head(b, "Budget de lancement", "Dépenses uniques du premier mois. Estimations à confirmer par devis.", 3)
bar(b, 4, ["Poste", "Montant HT", "Source ou commentaire"])
B = [("Formalités de création, annonce légale, greffe", 400, "Ordre de grandeur, tarifs réglementés à vérifier"), ("Relecture des contrats et statuts par un avocat", 2500, "Devis à demander"),
 ("Dépôt de marque INPI, 3 classes", 270, "190 € pour une classe + 40 € par classe supplémentaire (INPI)"), ("Recherche d'antériorité de marque", 400, "Devis à demander"), ("Nom de domaine et messagerie, première année", 150, ""), ("Matériel et divers", 500, "")]
for i, (l, v, n) in enumerate(B): put(b, f"A{5+i}", l); put(b, f"B{5+i}", v, EUR, color="0000FF", fill=YEL); put(b, f"C{5+i}", n, color="56637A")
e = 5 + len(B); put(b, f"A{e}", "Total", bold=True); put(b, f"B{e}", f"=SUM(B5:B{e-1})", EUR, bold=True); BUD = f"'Budget lancement'!$B${e}"
for c, w in zip("ABC", (52, 14, 66)): b.column_dimensions[c].width = w

rows = ["Mois","Année","Diagnostics START","Pilotes accompagnés","Nouveaux clients GROW","Passages en SCALE","Clients GROW actifs","Clients SCALE actifs","Entrepreneurs accompagnés, cumul",
 "Abonnements GROW","Part fixe SCALE","Part variable SCALE","Chiffre d'affaires","Heures de travail","Heures confiées à des indépendants","Coût des indépendants","Charges fixes","Communication","Impayés et frais","Rémunération du fondateur","Budget de lancement","Total des charges","Résultat avant impôt","Impôt estimé","Trésorerie de fin de mois"]
I = {n: 4 + i for i, n in enumerate(rows)}; FIRST, LAST = 3, 38
def model(name, col):
    ws = wb.create_sheet(name); head(ws, f"Scénario {name.lower()}", "Montants en euros hors taxes. Onglet entièrement calculé.", 38)
    H = lambda k: f"Hypothèses!${col}${R[k]}"
    for n, r in I.items(): put(ws, f"A{r}", n, bold=n in ("Chiffre d'affaires", "Total des charges", "Résultat avant impôt", "Trésorerie de fin de mois"))
    for j in range(FIRST, LAST + 1):
        c, p = L(j), L(j - 1); m = j - 2; g = lambda n, cc=c: f"{cc}{I[n]}"; y = g("Année"); first = j == FIRST
        yr = lambda a: f"CHOOSE({y},{H(a+'1')},{H(a+'2')},{H(a+'3')})"
        s1 = L(j - 12) if m > 12 else None; lag = L(j - 3) if m > 3 else None
        base = f"SUM({L(j-11)}{I['Résultat avant impôt']}:{c}{I['Résultat avant impôt']})" if m >= 12 else ""
        tax = f"MAX(0,MIN({base},SUM($C{I['Résultat avant impôt']}:{c}{I['Résultat avant impôt']})))" if m % 12 == 0 else ""
        fx = {
         "Mois": m, "Année": f"=INT(({g('Mois')}-1)/12)+1", "Diagnostics START": f"={yr('s')}",
         "Pilotes accompagnés": f"=IF(AND({g('Mois')}>=2,{g('Mois')}<=4),{H('np')},0)",
         "Nouveaux clients GROW": ("=0" if first else f"={p}{I['Diagnostics START']}*{H('conv')}") + f"+IF({g('Mois')}=5,{H('cp')},0)",
         "Passages en SCALE": f"={yr('c')}/12",
         "Clients GROW actifs": f"=MAX(0,{'0' if first else p+str(I['Clients GROW actifs'])}*(1-{H('churn')})+{g('Nouveaux clients GROW')}-{g('Passages en SCALE')})",
         "Clients SCALE actifs": f"={'0' if first else p+str(I['Clients SCALE actifs'])}+{g('Passages en SCALE')}" + (f"-{s1}{I['Passages en SCALE']}" if s1 else ""),
         "Entrepreneurs accompagnés, cumul": f"=IF({g('Mois')}>=2,{H('np')},0)+SUM($C{I['Nouveaux clients GROW']}:{c}{I['Nouveaux clients GROW']})-IF({g('Mois')}>=5,{H('cp')},0)",
         "Abonnements GROW": f"={g('Clients GROW actifs')}*((1-{H('plus')})*{H('pe')}+{H('plus')}*{H('pp')})",
         "Part fixe SCALE": f"={g('Clients SCALE actifs')}*{H('ps')}",
         "Part variable SCALE": f"={lag}{I['Clients SCALE actifs']}*MIN({H('sur')}*{H('att')}*{H('rate')},{H('cap')})/12" if lag else "=0",
         "Chiffre d'affaires": f"=SUM({g('Abonnements GROW')}:{g('Part variable SCALE')})",
         "Heures de travail": f"={g('Diagnostics START')}*{H('hs')}+{g('Pilotes accompagnés')}*{H('hp')}+{g('Clients GROW actifs')}*((1-{H('plus')})*{H('he')}+{H('plus')}*{H('hpl')})+{g('Clients SCALE actifs')}*{H('hc')}",
         "Heures confiées à des indépendants": f"=MAX(0,{g('Heures de travail')}-{H('capf')})", "Coût des indépendants": f"={g('Heures confiées à des indépendants')}*{H('st')}",
         "Charges fixes": f"={H('fix')}", "Communication": f"={yr('m')}", "Impayés et frais": f"={g(chr(67)+'hiffre d'+chr(39)+'affaires')}*{H('imp')}", "Rémunération du fondateur": f"={yr('r')}",
         "Budget de lancement": f"=IF({g('Mois')}=1,{BUD},0)", "Total des charges": f"=SUM({g('Coût des indépendants')}:{g('Budget de lancement')})",
         "Résultat avant impôt": f"={c}{I[rows[12]]}-{g('Total des charges')}",
         "Impôt estimé": f"={tax}*0.15-MIN(0,42500-{tax})*0.1" if tax else "=0",
         "Trésorerie de fin de mois": f"={H('kap') if first else p+str(I['Trésorerie de fin de mois'])}+{g('Résultat avant impôt')}-{g('Impôt estimé')}"}
        for n, f in fx.items():
            fmt = N0 if n in ("Mois", "Année") else N1 if I[n] <= I["Entrepreneurs accompagnés, cumul"] or "Heures" in n else EUR
            put(ws, g(n), f, fmt, bold=ws[f"A{I[n]}"].font.bold, fill=TINT if ws[f"A{I[n]}"].font.bold else None)
        put(ws, f"{c}4", m, N0, bold=True, color="FFFFFF", fill=NIGHT); ws.column_dimensions[c].width = 11
    put(ws, "A4", "Mois", bold=True, color="FFFFFF", fill=NIGHT); ws["B4"].fill = NIGHT
    ws.column_dimensions["A"].width = 38; ws.column_dimensions["B"].width = 2; ws.freeze_panes = "C5"
    ch = LineChart(); ch.title = "Trésorerie de fin de mois (€)"; ch.height, ch.width = 7.5, 22; ch.roundedCorners = False; ch.legend = None; ch.title.overlay = False
    r = I["Trésorerie de fin de mois"]; ch.add_data(Reference(ws, min_col=3, max_col=38, min_row=r), from_rows=True); ch.set_categories(Reference(ws, min_col=3, max_col=38, min_row=4))
    ch.x_axis.delete = ch.y_axis.delete = False; ch.series[0].graphicalProperties.line.solidFill = "0B1B33"; ch.series[0].smooth = False; ws.add_chart(ch, f"C{r+3}")
S = [("Prudent", "C"), ("Central", "D"), ("Ambitieux", "E")]
for n, c in S: model(n, c)

s = wb.create_sheet("Synthèse", 1); head(s, "Synthèse des trois scénarios", "Résultats calculés à partir des hypothèses. Ce ne sont pas des prévisions certaines.", 4)
bar(s, 4, ["Indicateur", "Prudent", "Central", "Ambitieux"]); r = 5
def line(lab, f, fmt, bold=False):
    global r
    put(s, f"A{r}", lab, bold=bold)
    for (n, _), c in zip(S, "BCD"): put(s, f"{c}{r}", f(n), fmt, bold=bold)
    r += 1
Y = [("C", "N"), ("O", "Z"), ("AA", "AL")]; CA = I[rows[12]]
for i, (x, z) in enumerate(Y): line(f"Chiffre d'affaires, année {i+1}", lambda n: f"=SUM({n}!{x}{CA}:{z}{CA})", EUR, True)
for i, (x, z) in enumerate(Y): line(f"Résultat avant impôt, année {i+1}", lambda n: f"=SUM({n}!{x}{I['Résultat avant impôt']}:{z}{I['Résultat avant impôt']})", EUR)
T = I["Trésorerie de fin de mois"]
line("Trésorerie la plus basse", lambda n: f"=MIN({n}!C{T}:AL{T})", EUR, True); line("Mois du point bas", lambda n: f"=MATCH(MIN({n}!C{T}:AL{T}),{n}!C{T}:AL{T},0)", N0)
line("Trésorerie au mois 36", lambda n: f"={n}!AL{T}", EUR)
line("Rémunération du fondateur, total 36 mois", lambda n: f"=SUM({n}!C{I['Rémunération du fondateur']}:AL{I['Rémunération du fondateur']})", EUR)
K = I["Entrepreneurs accompagnés, cumul"]
for t in (3, 10, 50, 100): line(f"Mois d'atteinte : {t} entrepreneurs", lambda n: f'=IF(MAX({n}!C{K}:AL{K})>={t},COUNTIF({n}!C{K}:AL{K},"<"&{t})+1,"après 36 mois")', N0)
line("Entrepreneurs accompagnés à 36 mois", lambda n: f"={n}!AL{K}", N0)
line("Heures à déléguer au mois 36", lambda n: f"={n}!AL{I['Heures confiées à des indépendants']}", N0)
for c, w in zip("ABCD", (46, 17, 17, 17)): s.column_dimensions[c].width = w
for row in s["B5:D22"]:
    for c in row: c.alignment = Alignment(horizontal="right")

v = wb.create_sheet("Part variable"); head(v, "Calcul de la part variable SCALE", "Même formule que la convention et que le simulateur du site. Valeurs fictives à remplacer.", 6)
put(v, "A4", "Part attribuable"); put(v, "B4", .6, PCT, color="0000FF", fill=YEL); put(v, "A5", "Taux"); put(v, "B5", .1, PCT, color="0000FF", fill=YEL); put(v, "A6", "Plafond annuel"); put(v, "B6", 15000, EUR, color="0000FF", fill=YEL)
bar(v, 8, ["Marge brute cumulée", "Trimestre 1", "Trimestre 2", "Trimestre 3", "Trimestre 4"])
for lab, rr, vals in (("Référence cumulée", 9, (25000, 50000, 75000, 100000)), ("Mesurée cumulée", 10, (32000, 68000, 98000, 140000))):
    put(v, f"A{rr}", lab)
    for c, x in zip("BCDE", vals): put(v, f"{c}{rr}", x, EUR, color="0000FF", fill=YEL)
put(v, "A11", "Surcroît constaté"); put(v, "A12", "Part variable cumulée"); put(v, "A13", "À facturer (négatif : avoir)", bold=True)
for i, c in enumerate("BCDE"):
    put(v, f"{c}11", f"=MAX(0,{c}10-{c}9)", EUR); put(v, f"{c}12", f"=MIN({c}11*$B$4*$B$5,$B$6)", EUR); put(v, f"{c}13", f"={c}12" + (f"-{'BCDE'[i-1]}12" if i else ""), EUR, bold=True)
v.column_dimensions["A"].width = 34
for c in "BCDE": v.column_dimensions[c].width = 15
for ws in wb: ws.page_setup.orientation = "landscape"; ws.page_setup.fitToWidth = 1; ws.page_setup.fitToHeight = 0; ws.sheet_properties.pageSetUpPr.fitToPage = True
wb.save("modele-financier-krempff-ventures.xlsx")
