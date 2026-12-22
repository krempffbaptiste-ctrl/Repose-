"""Classeur de nomenclature et de budget : out/nomenclature/RESET-STATION_Nomenclature.xlsx + CSV."""
import csv
from openpyxl import Workbook, load_workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter as CL
from content import *
from feasibility import R
from patterns import nest, LAIZE

D_ = OUT/"nomenclature"; D_.mkdir(parents=True, exist_ok=True)
H = PatternFill("solid", fgColor="142A42"); ICE = PatternFill("solid", fgColor="DCE8EF"); thin = Side(style="thin", color="C5CCD2"); BD = Border(thin, thin, thin, thin)
SRC = {"R": "Relevé", "H": "Hypothèse", "C": "Calcul"}
wb = Workbook()
def sheet(name, widths, title, note=None):
    ws = wb.create_sheet(name); ws["A1"] = title; ws["A1"].font = Font(name="Arial", size=14, bold=True, color="142A42")
    if note: ws["A2"] = note; ws["A2"].font = Font(name="Arial", size=9, italic=True, color="555555")
    for i, w in enumerate(widths, 1): ws.column_dimensions[CL(i)].width = w
    ws.sheet_view.showGridLines = False; ws.page_setup.orientation = "landscape"; ws.page_setup.paperSize = 9; ws.page_setup.fitToWidth = 1; ws.page_setup.fitToHeight = 0; ws.sheet_properties.pageSetUpPr.fitToPage = True
    return ws
def head(ws, r, cols):
    for i, c in enumerate(cols, 1): x = ws.cell(r, i, c); x.font = Font(name="Arial", size=10, bold=True, color="FFFFFF"); x.fill = H; x.alignment = Alignment(wrap_text=True, vertical="center"); x.border = BD
def row(ws, r, vals, fmt={}, inp=(), bold=False):
    for i, v in enumerate(vals, 1):
        x = ws.cell(r, i, v); x.font = Font(name="Arial", size=10, bold=bold, color="0000FF" if i in inp else "000000"); x.alignment = Alignment(wrap_text=True, vertical="top"); x.border = BD
        if i in fmt: x.number_format = fmt[i]
        if bold: x.fill = ICE
wb.remove(wb.active)

ws = sheet("Lisez-moi", [110], "RIPOSE RESET STATION, First Edition : nomenclature et coûts, révision "+REV)
for i, t in enumerate(["Classeur généré depuis engine/params.py et engine/content.py, comme les plans, la CAO et les rendus. Mêmes repères RS-01 à RS-32 partout.",
  "Chiffres en bleu : données saisies, modifiables. Chiffres en noir : formules.",
  "Colonne Origine : « Relevé » = prix ou masse publié par un vendeur ; « Hypothèse » = à confirmer par devis ou mesure ; « Calcul » = déduit des plans.",
  "Aucun prix n'est un devis. Aucune pièce n'a encore été fabriquée ni essayée.",
  "Le coût matière de la nomenclature est net, sans chute. La feuille Coût série ajoute les chutes et le temps.",
  "Les prix relevés sont des prix de détail TTC. Un achat au rouleau devrait coûter moins cher : à chiffrer."], 3): ws.cell(i, 1, t).font = Font(name="Arial", size=10); ws.cell(i, 1).alignment = Alignment(wrap_text=True)

# --- matériaux
wm = sheet("Matériaux", [8, 58, 10, 14, 14, 12, 12, 62], "Matières, masses et prix unitaires", "g et € par m² (M), par mètre (T, Z) ou par unité (P, X)")
head(wm, 4, ["Code", "Désignation", "Unité", "Masse unitaire (g)", "Prix unitaire (€)", "Ép. (mm)", "Origine", "Référence"]); r = 5; MR = {}
for k, m in MAT.items(): row(wm, r, [k, m["n"], "m²", m["gsm"], round(m["eur_m2"], 2), m["th"], SRC[m["src"]], m["ref"]], {5: "0.00", 6: "0.00"}, (4, 5)); MR[k] = r; r += 1
for k, m in LIN.items(): row(wm, r, [k, m["n"], "m", m["gm"], m["eur"], m["th"], SRC[m["src"]], ""], {5: "0.00", 6: "0.00"}, (4, 5)); MR[k] = r; r += 1
row(wm, r, ["T34", mat_name("T34"), "m", f'=(0.06*D{MR["T3"]}+0.215*D{MR["T4"]})/0.275', f'=(0.06*E{MR["T3"]}+0.215*E{MR["T4"]})/0.275', "", "Calcul", "Moyenne de T3 et T4 selon les longueurs de RS-24"], {4: "0.0", 5: "0.00"}); MR["T34"] = r; r += 1
for k, u in UNIT.items(): row(wm, r, [k, u[0], "u", u[1], u[2], "", SRC[u[3]], ""], {5: "0.00"}, (4, 5)); MR[k] = r; r += 1
row(wm, r, ["CUR", "Curseur réversible n° 5", "u", SLIDER_G, SLIDER_EUR, "", "Relevé", "Masse : hypothèse"], {5: "0.00"}, (4, 5)); MR["CUR"] = r; r += 1
row(wm, r, ["FIL", "Fil polyester tex 75, par station", "u", THREAD_G, THREAD_EUR, "", "Hypothèse", ""], {5: "0.00"}, (4, 5)); MR["FIL"] = r; wm.freeze_panes = "A5"

# --- nomenclature
wn = sheet("Nomenclature", [9, 34, 8, 8, 44, 10, 10, 6, 11, 12, 11, 13, 12, 44], "Nomenclature d'une station (32 références)", "Dimensions de coupe en mm, coutures incluses. Coût matière net, sans chute.")
head(wn, 4, ["Référence", "Composant", "Zone", "Mat.", "Matériau", "Dim. 1", "Dim. 2", "Qté", "Déduction (mm²)", "Quantité nette", "Unité", "Masse (g)", "Coût estimé (€)", "Remarque"]); r = 5
for p in PARTS:
    ref, n, z, m, d, q, note = p; mr = MR[m]; ded = round(d[0]*d[1]-part_area_m2(p)*1e6) if d and m in MAT else None
    qn = f"=(F{r}*G{r}-I{r})*H{r}/1000000" if m in MAT else (f"=F{r}*H{r}/1000" if (m in LIN or m == "T34") else f"=H{r}")
    ex = [f"+Matériaux!{c}{MR['CUR']}" if ref == "RS-09" else "" for c in "DE"]
    row(wn, r, [ref, n, z, m, f"=Matériaux!B{mr}", d[0] if d else None, d[1] if d else None, q, ded, qn, f"=Matériaux!C{mr}", f"=J{r}*Matériaux!D{mr}{ex[0]}", f"=J{r}*Matériaux!E{mr}{ex[1]}", note], {10: "0.000", 12: "0.0", 13: "0.00"}, (6, 7, 8)); r += 1
row(wn, r, ["", "Fil", "", "FIL", f"=Matériaux!B{MR['FIL']}", "", "", 1, "", f"=H{r}", "u", f"=J{r}*Matériaux!D{MR['FIL']}", f"=J{r}*Matériaux!E{MR['FIL']}", ""], {12: "0.0", 13: "0.00"}); r += 1
row(wn, r, ["", "TOTAL", "", "", "", "", "", "", "", "", "", f"=SUM(L5:L{r-1})", f"=SUM(M5:M{r-1})", "Objectif : 800 g au plus. Pesée réelle à faire au P1."], {12: "0", 13: "0.00"}, bold=True); NT = r; wn.freeze_panes = "C5"

# --- budget prototype
wp = sheet("Budget prototype", [34, 44, 9, 8, 12, 12, 13, 50], "Budget du premier prototype, objectif 1 000 € TTC", "Quantités minimales d'achat au détail, supérieures au besoin réel d'une station.")
head(wp, 4, ["Poste", "Détail", "Qté", "Unité", "PU (€ TTC)", "Total (€)", "Origine", "Remarque ou repli"]); r = 5
def blk(title, L, r):
    row(wp, r, [title]+[""]*7, bold=True); r += 1; a = r
    for b in L: row(wp, r, [b[0], b[1], b[2], b[3], b[4], f"=C{r}*E{r}", SRC[b[5]], b[6]], {5: "0.00", 6: "0.00", 3: "0.0#"}, (3, 5)); r += 1
    row(wp, r, ["Sous-total"]+[""]*4+[f"=SUM(F{a}:F{r-1})", "", ""], {6: "0.00"}, bold=True); return r+1, r
r, s1 = blk("Matières et fournitures", BUDGET_M, r); r, s2 = blk("Façon, port, essais", BUDGET_S, r)
row(wp, r, ["Aléas", "", CONTING, "", "", f"=C{r}*(F{s1}+F{s2})", "Hypothèse", ""], {3: "0%", 6: "0.00"}, (3,)); al = r; r += 1
row(wp, r, ["TOTAL", "", "", "", "", f"=F{s1}+F{s2}+F{al}", "", f'=IF(F{r}<=1000,"Sous l\'objectif de 1 000 €","Dépasse 1 000 €")'], {6: "0.00"}, bold=True); BT = r; r += 1
hP0 = s2-3; hP1 = s2-2
row(wp, r, ["Taux horaire à ne pas dépasser", "pour rester sous 1 000 €", "", "€/h", "", f"=(1000/(1+C{al})-(F{s1}+F{s2}-F{hP0}-F{hP1}))/(C{hP0}+C{hP1})", "Calcul", "Au-delà, faire la coupe et la maquette P0 soi-même"], {6: "0.00"}); r += 1
row(wp, r, ["Non compris", "Essais en laboratoire, second prototype P2, teintes sur mesure, dépôt de modèle, livraison client", "", "", "", "", "", ""])

# --- gamme
wg = sheet("Gamme", [6, 34, 30, 36, 12, 13, 13, 48], "Gamme d'assemblage", "Numéros identiques au plan RS-PL-15. Temps : hypothèses, à chronométrer au P1.")
head(wg, 4, ["N°", "Opération", "Pièces", "Machine, outillage", "Couture", "Prototype (min)", "Série (min)", "Contrôle"]); r = 5
for o in OPS: row(wg, r, list(o), {}, (6, 7)); r += 1
row(wg, r, ["", "TOTAL", "", "", "", f"=SUM(F5:F{r-1})", f"=SUM(G5:G{r-1})", ""], bold=True); GT = r

# --- coût série
wc = sheet("Coût série", [46, 14, 12, 70], "Coût de revient indicatif en petite série (200 pièces)", "Ordre de grandeur, à remplacer par un devis atelier. Ce n'est pas un prix de vente.")
head(wc, 4, ["Poste", "Valeur", "Unité", "Base"]); L = [
 ("Matière nette au prix de détail TTC", f"=Nomenclature!M{NT}", "€", "Feuille Nomenclature"), ("Chutes et rebuts", .20, "%", "Hypothèse en imbrication multiple"), ("Remise d'achat en volume", .30, "%", "Hypothèse, à chiffrer au rouleau"), ("TVA à retirer", .20, "%", "Prix relevés TTC"),
 ("Matière par pièce, HT", "=B5*(1+B6)*(1-B7)/(1+B8)", "€", "Calcul"), ("Temps de façon", f"=Gamme!G{GT}", "min", "Feuille Gamme"), ("Taux atelier HT", RATE_SERIE, "€/h", "Hypothèse"), ("Façon par pièce", "=B10/60*B11", "€", "Calcul"),
 ("Gabarits, réglages, soudure", 1200, "€", "Hypothèse, forfait"), ("Série", 200, "pièces", "Hypothèse"), ("Emballage et contrôle final", 3, "€", "Hypothèse"), ("Coût de revient indicatif HT", "=B9+B12+B13/B14+B15", "€", "Hors conception, essais en laboratoire, transport, marge et TVA")]
for i, l in enumerate(L, 5): row(wc, i, list(l), {2: "0%" if l[2] == "%" else ("0.00" if l[2] == "€" else "0")}, (2,) if not str(l[1]).startswith("=") else (), bold=i == 16)

# --- essais, risques, matériaux comparés, fournisseurs, sources
we = sheet("Essais", [8, 28, 62, 44, 40, 22, 16, 30], "Plan d'essais", "Critères internes provisoires. Aucun essai n'a encore été réalisé.")
head(we, 4, ["N°", "Essai", "Méthode atelier", "Critère interne", "Référence laboratoire", "Étape", "Résultat", "Observations"])
for i, t in enumerate(TESTS, 5): row(we, i, list(t)+["À faire", ""])
wr = sheet("Risques", [14, 36, 32, 32, 6, 6, 6, 9, 46, 44], "AMDEC du produit", "S gravité, O occurrence, D détection, de 1 à 5, évaluées avant correction. Cotation de conception, à revoir avec l'atelier.")
head(wr, 4, ["Domaine", "Défaut", "Cause", "Effet", "S", "O", "D", "Criticité", "Correction intégrée en rév. A", "Risque restant, suite"])
for i, f in enumerate(FMEA, 5): row(wr, i, [*f[:7], f"=E{i}*F{i}*G{i}", *f[7:]], {}, (5, 6, 7))
wk = sheet("Comparatif matières", [16, 40, 12, 12, 26, 20, 24, 22, 28, 14, 30, 38], "Matières comparées", "(R) relevé vendeur, (H) hypothèse. « Attendue » et « cible » : ni mesuré ni certifié.")
head(wk, 4, ["Usage", "Matière", "Ép. (mm)", "Masse (g/m²)", "Résistance", "Abrasion", "Eau", "Nettoyage", "Durée de vie, validation", "Prix (€/m²)", "Fournisseurs", "Décision"])
for i, m in enumerate(MATCOMP, 5): row(wk, i, list(m))
wf = sheet("Fournisseurs", [34, 26, 60, 52], "Fournisseurs et ateliers à consulter", "Aucun accord ni partenariat. Capacités à confirmer auprès de chacun.")
head(wf, 4, ["Nom", "Lieu", "Intérêt", "À vérifier"])
for i, f in enumerate(SUPPLIERS, 5): row(wf, i, list(f))
wa = sheet("Achat matière", [8, 58, 12, 16, 16, 14], "Longueurs de laize pour une station", "Résultat du placement (dossier dxf, fichiers PLACEMENT).")
head(wa, 4, ["Mat.", "Désignation", "Laize (mm)", "Longueur (mm)", "Avec 10 % (mm)", "Rendement"])
for i, m in enumerate(MAT, 5): _, ln, ef = nest(m, LAIZE[m]); row(wa, i, [m, MAT[m]["n"], LAIZE[m], round(ln), f"=D{i}*1.1", round(ef, 3)], {5: "0", 6: "0%"})
f = D_/"RESET-STATION_Nomenclature.xlsx"; wb.save(f)

with open(D_/"RESET-STATION_Nomenclature.csv", "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";"); w.writerow(["Référence", "Composant", "Matériau", "Dimensions (mm)", "Quantité", "Masse (g)", "Coût estimé (€)", "Origine", "Remarque"]); de = lambda v, n: f"{v:.{n}f}".replace(".", ",")
    for p in PARTS:
        g, e = part_mass_cost(p); d = p[4]; s = (MAT.get(p[3]) or LIN.get(p[3]) or {}).get("src") or (UNIT[p[3]][3] if p[3] in UNIT else "H")
        w.writerow([p[0], p[1], mat_name(p[3]), "" if not d else (f"{d[0]} x {d[1]}" if d[1] else f"L {d[0]}"), p[5], de(g, 1), de(e, 2), SRC[s], p[6]])
print("OK", f)
import shutil, subprocess, tempfile
if shutil.which("soffice"):          # enregistre les valeurs calculées, pour les visionneuses sans moteur de calcul
    t = tempfile.mkdtemp(); subprocess.run(["soffice", "--headless", "--convert-to", "xlsx", "--outdir", t, str(f)], capture_output=True, timeout=120); shutil.copy(f"{t}/{f.name}", f)
