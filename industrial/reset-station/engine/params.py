"""RIPOSE RESET STATION - source unique de vérité (mm, g, EUR).

Tous les livrables (CAO, patrons, plans, rendus, nomenclature, dossier) lisent ce fichier.
Repère : origine = coin avant gauche de la station ouverte, X vers la droite,
Y vers l'arrière, Z vers le haut.  Station vue de dessus, utilisateur devant (Y<0).
"""
import math
from pathlib import Path

REV = "A"
DATE = "2026-12-22"
OUT = Path(__file__).resolve().parent.parent / "out"

# ---------------------------------------------------------------- station
L, W = 800, 650                 # ouverte
R_CORNER = 25                   # rayon des 4 coins (passage du border)
FX = (258, 542)                 # lignes de pli X -> panneaux 258 / 284 / 258
FY = (152, 310, 475)            # lignes de pli Y -> panneaux 152 / 158 / 165 / 175
SA = 12                         # rabat / marge périphérique des pochettes
SA_ZIP = 10
TAPE = 25                       # gros-grain, plié 12,5 / 12,5
BIND = TAPE / 2

# ---------------------------------------------------------------- zone A
A_CUT_Y = 385                   # microfibre 0 -> 385
BAR_Y = (375, 400)              # barrette anti-capillarité
GRIP = [(20, 60, 760, 60), (20, 215, 760, 60)]      # x, y, l, h  (face sol)

# ---------------------------------------------------------------- zone B (pochette propre)
B = dict(x=265, y=400, w=270, h=250, depth=50, zip_c=620, zip_vis=16)
B["iw"] = B["w"] - 2 * SA                                   # 246
B["y0"] = B["y"] + SA                                       # 412
B["y1"] = B["zip_c"] - B["zip_vis"] // 2                     # 612
B["y2"] = B["zip_c"] + B["zip_vis"] // 2                     # 628
B["y3"] = W - BIND                                          # 637,5
B["face_h"] = B["y1"] - B["y0"]                             # 200
B["cut_w"] = B["iw"] + 2 * B["depth"] + 2 * SA              # 370
B["cut_h"] = SA + B["depth"] + B["face_h"] + SA_ZIP         # 272
B["notch"] = B["depth"]
B["pleat"] = B["depth"]                                     # 2 plis de 50 (profondeur 25)

# ---------------------------------------------------------------- zone D (accessoires)
D = dict(x=12, y=450, w=240, h=200, open_y=630, comps=(92, 62, 62), pleat=15,
         flap_y=575, hem=20, velcro_y=(590, 610))
D["iw"] = D["w"] - 2 * SA                                   # 216
D["ih"] = D["open_y"] - D["y"] - SA                         # 168
D["cut_w"] = D["iw"] + 3 * D["pleat"] + 2 * SA              # 285
D["cut_h"] = D["open_y"] - D["y"] + D["hem"]                # 200
D["depth"] = 14                                             # épaisseur garnie nominale (téléphone 12)
PHONE = (165, 80, 12)                                       # enveloppe téléphone avec coque

# ---------------------------------------------------------------- zone C (sac humide amovible)
C = dict(w=240, weld=12, hem=20, body_cut_h=1000, gusset=110, roll=75, xc=671,
         fw=184.3, fh=90, fr=40, y_base=255, neck=90, loop_h=270)
C["cut_w"] = C["w"] + 2 * C["weld"]                         # 264
C["flat_h"] = (C["body_cut_h"] - 2 * C["hem"]) / 2          # 480
C["h"] = C["flat_h"] - C["gusset"] / 2                      # 425 fond boxé
C["use_h"] = C["h"] - C["roll"]                             # 350
C["loop_y"] = C["y_base"] + C["loop_h"]                     # 525
TAB_X = (571, 771)
TAB_FREE = 80                                               # longueur libre patte

# ---------------------------------------------------------------- fermeture / portage
STRAP_X = (310, 490)
STRAP_L = 340                                               # coupe ; 40 cousus sous la semelle, 300 libres
STRAP_ANCH = 40
PASS_Y = 440                                                # axe des passants, face sol
PASS_L = 60
HANDLE_X = (345, 455)
HANDLE_L = 320
REINF = (258, 610, 284, 40)                                 # x, y, l, h

LOGO_EXT = (400, 392, 110)                                  # centre x, y, largeur (face sol du panneau P3)
LOGO_POCKET = (400, 500, 70)

# ---------------------------------------------------------------- matériaux
# th = épaisseur retenue pour le calcul de pliage (mm). src : R = relevé fournisseur, H = hypothèse à mesurer.
MAT = {
 "M1": dict(n="Nylon 210D taffetas enduit TPU 1 face, thermosoudable", gsm=275, th=0.28, eur_m2=18.90/1.50,
            src="R", ref="extremtextil art. 71100 : 275 g/m², laize 1500 mm, 18,90 €/m TTC"),
 "M2": dict(n="Microfibre suédée 80 % PES / 20 % PA", gsm=200, th=0.70, eur_m2=15.0, src="H",
            ref="Prix et épaisseur : hypothèse (repère relevé : 21,90 €/m en microfibre 200 g/m² imprimable)"),
 "M3": dict(n="Nylon 70D taffetas enduit TPU 1 face, thermosoudable", gsm=170, th=0.17, eur_m2=12.90/1.47,
            src="R", ref="extremtextil : 170 g/m², laize 1470 mm, 12,90 €/m TTC"),
 "M4": dict(n="Toile polyester à picots PVC ou silicone (antiglisse)", gsm=300, th=0.90, eur_m2=22.0, src="H",
            ref="Grammage, épaisseur et prix : hypothèse (repère relevé : env. 10 £/m en laize 48 cm)"),
}
LIN = {  # g/m, €/m, épaisseur
 "T1": dict(n="Gros-grain polyester 25 mm", gm=9, eur=0.90, th=0.5, src="H"),
 "T2": dict(n="Sangle polyester 20 mm", gm=14, eur=0.95, th=1.2, src="H"),
 "T3": dict(n="Auto-agrippant à coudre 20 mm, crochets", gm=7, eur=1.40, th=1.2, src="H"),
 "T4": dict(n="Auto-agrippant à coudre 20 mm, boucles", gm=6, eur=1.40, th=1.4, src="H"),
 "T5": dict(n="Bande d'étanchéité TPU thermocollante 20 mm", gm=4, eur=1.80, th=0.15, src="H"),
 "Z1": dict(n="Fermeture spirale n°5 enduite PU, déperlante (type YKK AquaGuard 5C)", gm=26, eur=10.90, th=1.5, src="R"),
}

COLORS = {
 "navy": "#142A42", "ice": "#DCE8EF", "white": "#FFFFFF", "anthracite": "#25282C",
 "black": "#0E0F11", "darkgrey": "#3A3E43", "midgrey": "#6B7177", "lightgrey": "#C9CED2",
}
# rôle -> couleur, pour chaque version
VERSIONS = {
 "V01": dict(name="DARK NAVY", M1="navy", M2="anthracite", B="ice", D="anthracite", C="navy", trim="anthracite", logo="white", logo_in="navy", M4="anthracite"),
 "V02": dict(name="BLACK EDITION", M1="black", M2="darkgrey", B="midgrey", D="black", C="black", trim="darkgrey", logo="midgrey", logo_in="black", M4="black"),
 "V03": dict(name="LIGHT EDITION", M1="lightgrey", M2="ice", B="white", D="navy", C="navy", trim="navy", logo="navy", logo_in="navy", M4="midgrey"),
}

# ---------------------------------------------------------------- nomenclature
def _perim():
    return 2 * (L + W) - 8 * R_CORNER + 2 * math.pi * R_CORNER

BIND_L = math.ceil((_perim() + 40) / 10) * 10
BIND_P = (2 * B["h"] + B["w"] + 20) + (2 * D["h"] + D["w"] + 20) + (2 * (W - D["flap_y"]) + D["w"] + 20)
SEAM_L = (2 * B["h"] + B["w"]) + (2 * D["h"] + D["w"]) + 2 * REINF[2] + 100

# ref, désignation, zone, matériau, (dim1, dim2) de coupe, qté, note
PARTS = [
 ("RS-01", "Semelle extérieure", "Base", "M1", (L, W), 1, "4 coins R25 ; face TPU vers le haut"),
 ("RS-02", "Surface de change", "A", "M2", (L, A_CUT_Y), 1, "2 coins avant R25"),
 ("RS-03", "Bande d'adhérence", "A", "M4", (GRIP[0][2], GRIP[0][3]), 2, "face sol, bords coupés à chaud"),
 ("RS-04", "Barrette anti-capillarité", "A", "T1", (L, None), 1, "recouvre le bord de RS-02"),
 ("RS-05", "Renfort arrière", "Base", "M1", (REINF[2], REINF[3]), 1, "sous sangles et poignée"),
 ("RS-06", "Dos de pochette propre", "B", "M3", (B["w"], B["h"]), 1, "face TPU vers l'intérieur"),
 ("RS-07", "Face de pochette propre", "B", "M3", (B["cut_w"], B["cut_h"]), 1, "2 angles évidés 50 x 50, 2 plis"),
 ("RS-08", "Bandeau haut de pochette", "B", "M3", (B["w"], int(W - B["y2"] + SA_ZIP)), 1, "au-dessus du zip"),
 ("RS-09", "Fermeture à glissière + curseur", "B", "Z1", (B["w"], None), 1, "chaîne coupée à 270"),
 ("RS-10", "Dos du rangement accessoires", "D", "M3", (D["w"], D["h"]), 1, "face TPU vers l'intérieur"),
 ("RS-11", "Face du rangement accessoires", "D", "M3", (D["cut_w"], D["cut_h"]), 1, "3 plis de 15"),
 ("RS-12", "Rabat de protection", "D", "M3", (D["w"], W - D["flap_y"]), 1, "charnière dans le bord arrière"),
 ("RS-13", "Auto-agrippant crochets, rabat", "D", "T3", (200, None), 1, "sous le rabat"),
 ("RS-14", "Auto-agrippant boucles, face", "D", "T4", (160, None), 1, "à débiter : 70 + 45 + 45"),
 ("RS-15", "Longe porte-clés", "D", "T1", (120, None), 1, "pliée en deux, compartiment D2"),
 ("RS-16", "Mousqueton plastique 20 mm", "C/D", "P2", None, 3, "2 pour le sac humide, 1 pour les clés"),
 ("RS-17", "Corps du sac humide", "C", "M3", (C["cut_w"], C["body_cut_h"]), 1, "plié au fond, soudé, fond boxé 110"),
 ("RS-18", "Sangle d'embouchure", "C", "T2", (340, None), 1, "dépasse de 50 à chaque bout, porte RS-23"),
 ("RS-19", "Raidisseur d'embouchure", "C", "T2", (C["w"], None), 1, "dans l'ourlet opposé"),
 ("RS-20", "Passant latéral du sac", "C", "T1", (70, None), 2, "pris dans la marge soudée, hors volume"),
 ("RS-21", "Patte d'attache du sac humide", "C", "T2", (TAB_FREE + 2 * 30, None), 2, "retient RS-16"),
 ("RS-22", "Sangle de fermeture", "Base", "T2", (STRAP_L, None), 2, "300 libres ; serrage de 30 à 105 mm d'épaisseur"),
 ("RS-23", "Boucle dégrafable 20 mm", "C", "P1", None, 1, "ferme l'embouchure enroulée"),
 ("RS-24", "Garniture auto-agrippante de sangle", "Base", "T34", (275, None), 2, "60 crochets en bout + 215 boucles"),
 ("RS-25", "Passant de sangle", "Base", "T2", (PASS_L, None), 2, "face sol, ouverture utile 26"),
 ("RS-26", "Poignée", "Base", "T2", (HANDLE_L, None), 1, "entraxe 110"),
 ("RS-27", "Bordure périphérique", "Base", "T1", (BIND_L, None), 1, "pliée 12,5 / 12,5"),
 ("RS-28", "Bordure des pochettes", "B/D", "T1", (BIND_P, None), 1, "pochette 790, accessoires 660, rabat 410"),
 ("RS-29", "Bande d'étanchéité de couture", "Base", "T5", (SEAM_L, None), 1, "face sol, au droit des pochettes"),
 ("RS-30", "Transfert logo RIPOSE", "Base/B", "X1", None, 2, "110 mm extérieur, 70 mm pochette"),
 ("RS-31", "Étiquette composition et entretien", "Base", "X2", None, 1, "tissée, cousue dans la bordure"),
 ("RS-32", "Tirette de curseur", "B", "X3", (42, 12), 1, "TPU imprimé 3D, épaisseur 3"),
]
UNIT = {  # g, € , source
 "P1": ("Boucle dégrafable polyamide 20 mm", 4.7, 0.80, "R"),
 "P2": ("Mousqueton acétal 20 mm", 4.0, 1.00, "H"),
 "X1": ("Transfert polyuréthane", 0.5, 4.00, "H"),
 "X2": ("Ruban satin polyester", 0.5, 0.50, "H"),
 "X3": ("TPU 95A", 1.2, 0.50, "H"),
}
SLIDER_G, SLIDER_EUR = 4.0, 2.20
THREAD_G, THREAD_EUR = 8.0, 1.50

def part_area_m2(p):
    m, d = p[3], p[4]
    a = d[0] * d[1]
    if p[0] == "RS-07":
        a -= 2 * B["notch"] ** 2
    if p[0] == "RS-01":
        a -= (4 - math.pi) * R_CORNER ** 2
    if p[0] == "RS-02":
        a -= (4 - math.pi) * R_CORNER ** 2 / 2
    return a / 1e6

def part_mass_cost(p):
    """(masse g, coût matière net €) pour la quantité totale, sans chute."""
    ref, _, _, m, d, q, _ = p
    if m in MAT:
        a = part_area_m2(p) * q
        return a * MAT[m]["gsm"], a * MAT[m]["eur_m2"]
    if m == "T34":
        return q * (.06 * LIN["T3"]["gm"] + .215 * LIN["T4"]["gm"]), q * .275 * 1.40
    if m in LIN:
        l = d[0] / 1000 * q
        g, e = l * LIN[m]["gm"], l * LIN[m]["eur"]
        return (g + SLIDER_G, e + SLIDER_EUR) if m == "Z1" else (g, e)
    return UNIT[m][1] * q, UNIT[m][2] * q

def mat_name(m):
    if m in MAT: return MAT[m]["n"]
    if m in LIN: return LIN[m]["n"]
    if m == "T34": return "Auto-agrippant à coudre 20 mm, crochets + boucles"
    return UNIT[m][0]

def mass_total():
    return sum(part_mass_cost(p)[0] for p in PARTS) + THREAD_G
