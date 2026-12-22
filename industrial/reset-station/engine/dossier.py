"""Dossier technique : HTML -> PDF (Chromium) + plans A3 insérés -> out/dossier/RESET-STATION_Dossier-technique.pdf"""
import html, json, os, re, subprocess, sys
from PIL import Image
import pymupdf as fitz
from content import *
from feasibility import R, FOLD
from draw import fr
from plans import TOL
DD = OUT/"dossier"; TMP = OUT/"_draft"/"html"; TMP.mkdir(parents=True, exist_ok=True); DD.mkdir(parents=True, exist_ok=True); RD = OUT/"renders"
AT = "--atelier" in sys.argv                     # version à remettre à un atelier : ni budget, ni coûts, ni taux, ni liste d'ateliers
if AT: TMP = OUT/"_draft"/"html_atelier"; TMP.mkdir(parents=True, exist_ok=True)
e = html.escape; T = R["fold"]; V = R["vol"]; X_, Y_, T_ = (fr(round(FOLD[k])) for k in "XYT")
eur = lambda v, n=2: f"{v:,.{n}f}".replace(",", " ").replace(".", ",")

def img(name, w=1900, reperes=False, cls="", crop=None):
    p = RD/("reperes" if reperes else ".")/f"{name}.{'jpg' if reperes else 'png'}"
    if not p.exists():
        if "--partiel" in sys.argv: return f'<div class="miss">{name}</div>'
        raise SystemExit(f"rendu manquant : {p}")
    o = TMP/f"{'r_' if reperes else ''}{name}_{w}{'c' if crop else ''}.jpg"; im = Image.open(p).convert("RGB")
    if crop: a, b, c, d = crop; im = im.crop((int(a*im.width), int(b*im.height), int(c*im.width), int(d*im.height)))
    im.thumbnail((w, w)); im.save(o, quality=86); return f'<img class="{cls}" src="{o.name}">'
def table(cols, rows, w=None, cls=""):
    g = "".join(f'<col style="width:{x}%">' for x in w) if w else ""
    return f'<table class="{cls}"><colgroup>{g}</colgroup><tr>'+"".join(f"<th>{c}</th>" for c in cols)+"</tr>"+"".join("<tr>"+"".join(f"<td>{c}</td>" for c in r)+"</tr>" for r in rows)+"</table>"
P = []; TOC = []
def page(body, title="", sec=None, cls=""):
    if sec: TOC.append((sec, title))
    m = f'<span class="mk">@@S{sec:02d}@@</span>' if sec else ""
    n = f'<span class="n">{sec}</span>' if sec else ""
    P.append(f'<section class="page {cls}">{m}'+(f"<h1>{n}{title}</h1>" if title else "")+f'<div class="b">{body}</div></section>')
fig = lambda i, c: f"<figure>{i}<figcaption>{c}</figcaption></figure>"
ul = lambda L: "<ul>"+"".join(f"<li>{x}</li>" for x in L)+"</ul>"

# ================================================================== couverture, sommaire
P.append(f'''<section class="page cover">{img("01_exterieur_ferme", 2200)}<div class="ct"><div class="br">RIPOSE EQUIPMENT</div><h1>RESET STATION</h1><p>First Edition</p><p class="tag">Everything in its place. Wherever you go.</p></div>
<div class="cb">Dossier de conception pour prototype textile<br>Révision {REV}, {DATE[8:]}/{DATE[5:7]}/{DATE[:4]}</div></section>''')
P.append("@@TOC@@")

# ================================================================== 1
page(f'''<div class="cols c64"><div>{fig(img("02_station_ouverte"), "Version V01 Dark Navy, station ouverte et garnie.")}</div><div>
<p class="lead">Une station de change pliable, pour nageurs, traileurs et triathlètes. On la déroule au sol, on se change dessus, chaque chose a sa place, puis on replie tout.</p>
{table(["Caractéristique", "Valeur"], [("Ouverte", f"{L} x {W} mm"), ("Pliée, à vide", f"{X_} x {Y_} x {T_} mm (calcul)"), ("Pliée, 2,1 L de vêtements", f"épaisseur {fr(R['t_loaded'])} mm (calcul)"), ("Masse", f"{R['mass']} g (calcul, de {R['mass_min']} à {R['mass_max']} g)"), ("Rangement propre", f"270 x 250 x 50 mm, {fr(V['B_utile'])} L utiles"), ("Sac humide amovible", f"{fr(V['C_utile'])} L utiles"), ("Accessoires", "3 compartiments sous rabat"), ("Pièces", "32 références, 1 seule pièce rigide imprimée")], [44, 56])}
</div></div>''', "Présentation du produit", 1)
page(f'''{fig(img("10_situation_apres_seance", 2200, cls="wide"), "Après la séance : tapis au sec, vêtements propres au centre, affaires mouillées à droite dans le sac amovible, téléphone et clés à gauche. Image de synthèse.")}''', "Après une séance", cls="full")

# ================================================================== 2
gr = {g["grille"]: g for g in R["grids"]}
page(f'''<p class="lead">Le produit est réalisable dans les dimensions pliées demandées, à deux conditions : réduire la pochette propre de 300 à 270 mm, et transporter le sac humide à part quand il est garni.</p>
{table(["Point", "Demande initiale", "Révision A", "Raison"], CORR, [15, 20, 25, 40])}
<div class="cols c55"><div><h2>Encombrement plié, à vide</h2>{table(["mm", "Serré", "Nominal", "Foisonné", "Objectif"], [(n, *[fr(T[k][a]) for k in ("serre", "nominal", "foisonne")], o) for n, a, o in (("Longueur", "X", "300"), ("Largeur", "Y", "200"), ("Épaisseur", "T", "80"))])}
<p class="s">Les trois cas supposent que la pile réelle occupe 1,6, 2,2 ou 3,0 fois l'épaisseur théorique des matières. Seule la maquette P0 donnera la vraie valeur.</p></div>
<div><h2>Grilles de pliage comparées</h2>{table(["Panneaux", "Couches", "Panneau (mm)", "Marge sur 300", "Marge sur 200", "Verdict"], [(g["grille"], g["couches"], g["panneau"], fr(g["marge_300"]), fr(g["marge_200"]), "Possible" if g["ok"] else "Ne passe pas") for g in R["grids"]])}
<p class="s">Marges pour des panneaux égaux, avant épaisseur. La grille 3 x 4 utilise le moins de couches parmi celles qui passent.</p></div></div>''', "Architecture technique : faisabilité", 2)
page(f'''<div class="cols c55"><div>{fig(img("03_vue_aerienne_90", 1800, crop=(.12, 0, .88, 1)), "Implantation des quatre zones, vue de dessus.")}</div><div>
{table(["Zone", "Construction", "Cotes"], [("<b>A. Surface propre</b>", "Microfibre sur semelle enduite, deux bandes d'adhérence face sol. Barrette au bord arrière contre la remontée d'eau.", "800 x 375 utiles"), ("<b>B. Vêtements propres</b>", "Caisson fermé sur six faces, dos séparé de la semelle, zip enduit de 246 mm.", "270 x 250, soufflet 50"), ("<b>C. Affaires mouillées</b>", "Sac soudé à embouchure enroulée, deux mousquetons, retournable.", "240 x 480 à plat"), ("<b>D. Accessoires</b>", "Téléphone, clés sur longe, petits objets. Rabat de 75 mm.", "240 x 200 ; 92 / 62 / 62")], [24, 50, 26])}
<h2>Pliage en six gestes</h2><ol><li>Vider D (téléphone compris) et décrocher le sac garni.</li><li>Rabattre le côté gauche sur le centre.</li><li>Rabattre le côté droit par-dessus.</li><li>Rouler depuis l'avant, trois fois.</li><li>Passer les deux sangles dans les passants, rabattre, presser.</li><li>Porter par la poignée.</li></ol>
<h2>Règle de propreté</h2><p>La pochette B ne touche que le dessus de D, jamais une face qui a touché le sol. Exception connue : le tiers droit du tapis touche l'envers de D. Il faut essuyer la face sol avant de plier.</p></div></div>''', "Architecture technique : zones et pliage")
def fmea(L): return table(["Domaine", "Défaut possible", "Cause", "S", "O", "D", "Crit.", "Correction intégrée", "Reste à surveiller"], [(e(f[0]), f"<b>{e(f[1])}</b>", e(f[2]), f[4], f[5], f[6], f"<b>{f[4]*f[5]*f[6]}</b>", e(f[7]), e(f[8])) for f in L], [8, 20, 17, 3, 3, 3, 4, 22, 20], "sm tight")
page(f'''<p>Analyse menée avant de figer les plans. Cotation de 1 à 5 avant correction : S gravité, O occurrence, D difficulté de détection. À revoir avec l'atelier.</p>{fmea(FMEA)}'''+'''<div class="note"><b>Limites assumées de la révision A.</b> La zone A n'est pas une barrière à l'eau au droit des piqûres. Le sac humide n'est pas submersible et ne contient pas une combinaison néoprène. L'adhérence sur sol mouillé n'est pas démontrée : aucune mention « antiglisse » ne doit figurer sur le produit avant un essai selon EN 16165.</div>''', "Architecture technique : analyse de fabricabilité")

# ================================================================== 3
page(f'''<div class="cols c64"><div>{fig(img("07_vue_eclatee", 1500), "Vue 7. Vue éclatée, repérée en page suivante.")}</div><div>
<p>Toutes les cotes viennent d'un seul fichier de paramètres. La CAO, les patrons, les plans, les rendus et la nomenclature en sont dérivés.</p>
{table(["Fichier", "Contenu"], [("RESET-STATION_ouverte-garnie.step", "Station ouverte, garnie"), ("RESET-STATION_eclatee.step", "Éclaté, 43 solides"), ("RESET-STATION_pliee.step", "Station pliée"), ("RS-32_tirette", "STEP, STL, 3MF"), ("GAB-01, GAB-02", "Gabarits atelier, STEP, STL, 3MF"), ("ENV_RS-16, ENV_RS-23", "Encombrements des pièces achetées, STEP"), ("dxf/, 17 fichiers", "Patrons 1:1 et placements")], [56, 44])}
<h2>Contrôle croisé</h2>{table(["Station pliée (mm)", "CAO", "Calcul"], [("Longueur", "290,4", fr(FOLD["X"])), ("Largeur", "170,8", fr(FOLD["Y"])), ("Épaisseur", "31,0", fr(FOLD["T"]))])}
<p class="s">Les textiles sont modélisés en volumes simplifiés : le STEP sert à vérifier l'encombrement et l'implantation. Pour couper, seuls les DXF et les patrons font foi. Les pièces textiles n'ont pas de STL, ce format n'a d'intérêt que pour les pièces rigides.</p></div></div>''', "Modélisation 3D", 3)

page(fig(img("07_vue_eclatee", 2800, True), "Vue 7. Vue éclatée. Les pièces RS-15, 18, 20, 24, 25, 26, 29 et 31 sont repérées sur les vues de détail ou les plans."), "Modélisation 3D : vue éclatée repérée", cls="full")
# ================================================================== 4
R4 = lambda n: img(n, 2400, True)
page(fig(R4("01_exterieur_ferme"), "Vue 1. Extérieur, station fermée."), "Rendus photoréalistes : station fermée", 4, "full")
page(fig(R4("02_station_ouverte"), "Vue 2. Station entièrement dépliée."), "Rendus : station ouverte", cls="full")
page(fig(R4("03_vue_aerienne_90"), "Vue 3. Vue aérienne à 90°, projection orthogonale."), "Rendus : vue aérienne", cls="full")
page("<div class='three'>"+"".join(fig(R4(n), c) for n, c in (("05_vue_face", "Vue 5. Face."), ("06_vue_arriere", "Vue 6. Arrière."), ("04_vue_profil", "Vue 4. Profil droit.")))+"</div>", "Rendus : face, arrière, profil")
for a, b, c, d, t in (("08A_clean_surface", "Vue 8A. Surface propre.", "08B_clean_storage", "Vue 8B. Rangement propre.", "zones A et B"), ("08C_wet_storage", "Vue 8C. Rangement humide.", "08D_accessory_storage", "Vue 8D. Accessoires, rabat ouvert. Clés d'illustration.", "zones C et D"), ("09A_fixation_sac_humide", "Vue 9A. Attache du sac humide.", "09B_fixation_fermeture", "Vue 9B. Sangle et passant.", "systèmes de fixation")):
    page(f'<div class="two">{fig(R4(a), b)}{fig(R4(c), d)}</div>', "Rendus : "+t)
page(fig(R4("09C_face_sol"), "Vue 9C. Face sol : bandes d'adhérence, passants, sangles, marquage visible une fois plié."), "Rendus : face sol", cls="full")
page(f'''<div class="grid6">{fig(img("01_exterieur_ferme", 1100), "V01 Dark Navy")}{fig(img("11B_black_edition_ferme", 1100), "V02 Black Edition")}{fig(img("11C_light_edition_ferme", 1100), "V03 Light Edition")}{fig(img("02_station_ouverte", 1100), "V01")}{fig(img("11B_black_edition_ouverte", 1100), "V02")}{fig(img("11C_light_edition_ouverte", 1100), "V03")}</div>
<p class="s">Images de synthèse calculées sur le modèle coté. Les plis et le gonflement des contenants sont simulés : l'aspect réel dépendra des matières reçues.</p>''', "Rendus : trois versions")

# ================================================================== 5
SH = ["Ensemble ouvert, vue de dessus et repérage", "Face sol, bandes, passants et marquage", "Élévations : face, arrière, profil", "Station pliée", "Zone B, pochette propre", "Zone C, sac humide", "Zone D, accessoires", "Coupes d'assemblage", "Systèmes de fixation", "Patrons 1/2", "Patrons 2/2", "Placement sur laize", "Tolérances, coutures, épaisseurs", "Ordre de pliage", "Séquence d'assemblage"]
page(f'''<div class="cols c55"><div><p>Quinze planches A3, en millimètres, avec échelle, légende et repères de pièces. Elles sont insérées à leur place dans ce dossier et livrées aussi en PDF séparé.</p>
{table(["Plan", "Titre", "Section"], [(f"RS-PL-{i:02d}", t, 8 if i in (10, 11, 12) else 9 if i > 13 else 5) for i, t in enumerate(SH, 1)], [18, 66, 16])}</div>
<div><h2>Tolérances principales (mm)</h2>{table(TOL[0][:3], [t[:3] for t in TOL[1:]], [44, 32, 24], "sm")}<p class="s">Impression : A3, 100 %, sans ajustement. Si un plan et un patron se contredisent, signaler l'écart avant de couper ; le DXF fait foi.</p></div></div>
@@PLANS5@@''', "Plans industriels cotés", 5)

# ================================================================== 6
dc = lambda row, i: [c for k, c in enumerate(row) if not (AT and k == i)]
mc = lambda L: table(dc(["Usage", "Matière", "Ép. mm", "g/m²", "Résistance", "Abrasion", "Eau", "Nettoyage", "Durée de vie, validation", "€/m²", "Fournisseurs", "Décision"], 9), [dc([f"<b>{e(c)}</b>" if i == 1 else e(c) for i, c in enumerate(m)], 9) for m in L], dc([7, 13, 6, 6, 9, 8, 10, 8, 10, 6, 8, 10], 9), "xs")
page(f'''<p>(R) valeur publiée par un vendeur. (H) hypothèse. « Attendue » et « cible » désignent un objectif : rien n'est mesuré ni certifié. Demander la fiche technique de chaque matière avant achat.</p>{mc(MATCOMP)}''', "Matériaux et colorimétrie", 6)
def sw(k): return f'<i class="sw" style="background:{COLORS[k]}"></i>'
roles = [("Semelle, sac", "M1"), ("Tapis", "M2"), ("Pochette B", "B"), ("Accessoires D", "D"), ("Sac humide C", "C"), ("Bordures, sangles", "trim"), ("Logo extérieur", "logo"), ("Bandes face sol", "M4")]
roles[0] = ("Semelle", "M1")
page(f'''<div class="cols c55"><div><h2>Affectation par version</h2>{table(["Élément"]+[f"{k} {v['name'].title()}" for k, v in VERSIONS.items()], [[r]+[sw(v[k])+COLORS[v[k]] for v in VERSIONS.values()] for r, k in roles])}
<h2>Finitions</h2>{table(["Élément", "Finition"], FINISH, [28, 72])}</div>
<div><h2>Références approchantes</h2>{table(["Couleur", "Hex", "Pantone indicatif"], [(sw(k)+n, COLORS[k], p) for n, k, p in PANTONE], [36, 24, 40])}
<p class="s">Correspondances proposées de mémoire, non vérifiées sur nuancier. Les valider sur un nuancier physique, puis demander un échantillon teint. Pour le textile, l'atelier travaillera plutôt en références TCX.</p>
<h2>Substances</h2><p>Exiger une déclaration d'absence de PFAS ajoutés sur les enductions, le zip et tout traitement déperlant. La loi n° 2025-188 restreint les PFAS dans les textiles d'habillement, les chaussures et leurs imperméabilisants depuis le 1er janvier 2026, et dans tous les textiles au 1er janvier 2030, sauf exceptions. Faire confirmer son application à ce produit.</p>
<div class="note">Les nuances exactes demandées ne sont probablement pas disponibles en stock dans ces tissus enduits. Le prototype P1 utilisera les coloris les plus proches ; les teintes exactes supposent un minimum de fabrication.</div></div></div>''', "Matériaux et colorimétrie : couleurs et finitions")

# ================================================================== 7
def bom(ps):
    o = []
    for p in ps:
        g, c = part_mass_cost(p); d = p[4]; o.append((f"<b>{p[0]}</b>", e(p[1]), e(mat_name(p[3])), "" if not d else (f"{d[0]} x {d[1]}" if d[1] else f"L {d[0]}"), p[5], fr(g), eur(c)))
    return o
h7 = ["Référence", "Composant", "Matériau", "Dimensions (mm)", "Quantité", "Masse (g)", "Coût estimé (€)"]; w7 = [9, 25, 34, 12, 6, 7, 7]
t7 = lambda rows: table(dc(h7, 6), [dc(x, 6) for x in rows], dc(w7, 6), "sm")
page(t7(bom(PARTS[:17])), "Nomenclature complète (1/2)", 7)
net = sum(part_mass_cost(p)[1] for p in PARTS)+THREAD_EUR
page(t7(bom(PARTS[17:])+[("", "Fil polyester tex 75", "", "", 1, fr(THREAD_G), eur(THREAD_EUR)), ("", "<b>Total</b>", "", "", "", f"<b>{R['mass']}</b>", f"<b>{eur(net)}</b>")])+("<p class='s'>Dimensions de coupe, coutures incluses. Masses de M1, M3, du zip et de la boucle : relevées chez un vendeur. Les autres sont des hypothèses.</p>" if AT else f'''<p class="s">Dimensions de coupe, coutures incluses. Coût matière net au prix de détail TTC, sans chute ni façon. Masses et prix de M1, M3, du zip et de la boucle : relevés chez un vendeur. Les autres sont des hypothèses. Détail, origine et formules dans RESET-STATION_Nomenclature.xlsx.</p>'''), "Nomenclature complète (2/2)")

# ================================================================== 8
page(f'''<div class="cols c55"><div><p>Onze références découpées au patron, seize coupées en longueur. Coutures incluses dans les contours.</p>{table(["Marge", "Valeur (mm)", "Où"], [("Pochettes, périphérie", SA, "Dans la bordure RS-28"), ("Zip", SA_ZIP, "RS-07 et RS-08"), ("Soudure du sac", C["weld"], "RS-17, deux côtés"), ("Ourlet du sac", C["hem"], "RS-17, deux bouts"), ("Ourlet accessoires", D["hem"], "RS-11, bord haut"), ("Pourtour", 0, "Bord à cru, couvert par RS-27 sur 12,5")], [36, 20, 44])}
<h2>Calques des DXF</h2>{table(["Calque", "Usage"], [("COUPE", "Contour à couper"), ("COUTURE", "Ligne de piqûre"), ("PLI", "Lignes de pli"), ("POSITION", "Pose des éléments"), ("REPERE", "Crans, 2 mm au plus"), ("DROIT_FIL", "Sens chaîne")])}</div>
<div><h2>Avant la coupe</h2>{ul(["Vérifier l'échelle : le trait témoin de 100 mm des patrons 1:1 doit mesurer 100 mm.", "Mesurer le retrait de M2 et T1 après trois lavages (E-06). Agrandir si le retrait dépasse 1 %.", "Couper les tissus enduits en une seule épaisseur, à la lame rotative ou à chaud.", "Repérer la face TPU : dessus pour RS-01, intérieur pour RS-06, RS-10 et RS-17.", "Aucun trou de pointeau dans RS-06, RS-10 et RS-17."])}
<h2>Fichiers</h2>{ul(["dxf/ : un fichier par pièce, un fichier d'ensemble, quatre placements.", "plans/RESET-STATION_Patrons_echelle-1-1.pdf : patrons à imprimer en taille réelle sur traceur."])}<div class="note">RS-17 est placé grand côté en laize, donc hors droit-fil. À valider par l'atelier sur la matière reçue.</div></div></div>@@PLANS8@@''', "Patron de fabrication", 8)

# ================================================================== 9
page(table(["N°", "Opération", "Pièces", "Machine, outillage", "Couture", "Proto (min)", "Série (min)", "Contrôle"], [(o[0], f"<b>{e(o[1])}</b>", e(o[2]), e(o[3]), o[4], o[5], o[6], e(o[7])) for o in OPS]+[("", "<b>Total</b>", "", "", "", f"<b>{T_PROTO}</b>", f"<b>{T_SERIE}</b>", "")], [4, 18, 17, 20, 6, 6, 6, 23], "sm")+f'''<p class="s">Temps estimés, à chronométrer sur P1 : {fr(T_PROTO/60)} h pour le prototype, environ {fr(round(T_SERIE/60, 1))} h en petite série. Les opérations 1 à 12 suivent le plan RS-PL-15, les coutures S1 à S10 le plan RS-PL-13.</p>''', "Processus d'assemblage", 9)
page(f'''<div class="cols c55"><div><h2>Machines</h2>{table(["Équipement", "Usage", "Nécessité"], MACHINES, [34, 38, 28])}
<h2>Trois règles à ne pas enfreindre</h2>{ul(["Poser les sangles, les passants et la poignée avant toute pochette.", "Étancher la couture S7 après l'avoir piquée, jamais avant.", "Aucune piqûre dans le volume utile du sac humide."])}</div>
<div><h2>Difficultés attendues</h2>{table(["Difficulté", "Parade"], DIFF, [42, 58])}
<h2>Réglage de la soudure</h2><p>Point de départ indiqué par le vendeur pour un fer domestique : position 2 à 3, 10 à 15 s sous pression, sur TPU contre TPU. Chaque matière et chaque presse demandent leurs propres essais : dix éprouvettes de 25 mm, tirées en pelage (E-03), avant de souder RS-17.</p></div></div>@@PLANS9@@''', "Processus d'assemblage : machines et difficultés")

# ================================================================== 10
bl = lambda L: [(e(b[0]), e(b[1]), fr(b[2])+" "+b[3], eur(b[4]), eur(b[2]*b[4]), {"R": "Relevé", "H": "Hyp."}[b[5]], e(b[6])) for b in L]
sm, ss = sum(b[2]*b[4] for b in BUDGET_M), sum(b[2]*b[4] for b in BUDGET_S)
hb = ["Poste", "Détail", "Qté", "PU €", "Total €", "Origine", "Remarque ou repli"]
if not AT: page(table(hb, bl(BUDGET_M)+[("<b>Matières et fournitures</b>", "", "", "", f"<b>{eur(sm)}</b>", "", "")]+bl(BUDGET_S)+[("<b>Façon, port, essais</b>", "", "", "", f"<b>{eur(ss)}</b>", "", ""), ("Aléas", "15 %", "", "", eur(B_BASE*CONTING), "Hyp.", ""), ("<b>Total TTC</b>", "", "", "", f"<b>{eur(B_TOTAL)}</b>", "", "Objectif : 1 000 € au plus")], [18, 23, 8, 8, 8, 8, 27], "xs"), "Budget détaillé du prototype", 10)
NE = ul(["Soudure du sac humide et bande RS-29 : elles font la séparation propre et humide.", "Renfort RS-05 et coutures en X-box.", "Bandes d'adhérence."])
SI = ul(["Un seul coloris de M3, logo et étiquette provisoires.", "Cordelette à la place de la tirette RS-32.", "Soudure au fer si les éprouvettes tiennent 40 N."])
if AT: page(f'''<div class="cols c55"><div><h2>À ne pas simplifier</h2>{NE}<h2>Simplifications acceptables sur P1</h2>{SI}</div><div><h2>Pièces interchangeables</h2><p>Sac humide, mousquetons, tirette et boucle se remplacent sans découdre la station. Un sac étanche du commerce avec deux anneaux peut servir de C provisoire pour tester l'usage.</p></div></div>''', "Choix pour le premier prototype", 10)
s_m = (net*1.2*.7/1.2); s_t = s_m+T_SERIE/60*RATE_SERIE+1200/200+3
if not AT: page(f'''<div class="cols c55"><div><h2>Lecture</h2><p>Le prototype P1 et sa maquette tiennent dans {eur(B_TOTAL, 0)} € TTC, aléas compris, avec un taux d'atelier de {RATE_PROTO} €/h TTC. Ce taux est une hypothèse.</p>
<p>Le budget reste sous 1 000 € jusqu'à {eur(B_RATEMAX, 0)} €/h TTC. Au-delà, faire soi-même la maquette P0 et la coupe : cela retire 2,75 h.</p>
<p>Non compris : essais en laboratoire, second prototype P2, teintes sur mesure, dépôt de modèle, transport du produit fini.</p>
<h2>Où ne pas économiser</h2>{ul(["Soudure du sac humide et bande RS-29 : elles font la séparation propre et humide.", "Renfort RS-05 et coutures en X-box.", "Bandes d'adhérence : une chute coûte plus cher qu'un demi-mètre de matière."])}
<h2>Simplifications acceptables sur P1</h2>{ul(["Un seul coloris de M3, logo et étiquette provisoires.", "Cordelette à la place de la tirette RS-32.", "Soudure au fer si les éprouvettes tiennent 40 N."])}</div>
<div><h2>Pièces interchangeables</h2><p>Sac humide, mousquetons, tirette et boucle se remplacent sans découdre la station. Un sac étanche du commerce avec deux anneaux peut servir de C provisoire pour tester l'usage.</p>
<h2>Coût de revient en petite série, ordre de grandeur</h2>{table(["Poste, par pièce", "€ HT", "Base"], [("Matière", eur(s_m), "Prix de détail, chutes 20 %, remise volume 30 %"), ("Façon", eur(T_SERIE/60*RATE_SERIE), f"{T_SERIE} min à {RATE_SERIE} €/h"), ("Réglages et outillage", "6,00", "1 200 € sur 200 pièces"), ("Emballage, contrôle", "3,00", ""), ("<b>Total indicatif</b>", f"<b>{eur(s_t)}</b>", "Hors essais, transport, marge et TVA")], [30, 16, 54])}
<div class="note">Hypothèses de calcul, pas un devis. La façon pèse plus de la moitié du coût : c'est là que le temps de série réel changera le résultat.</div></div></div>''', "Budget : lecture et arbitrages")

# ================================================================== 11
te = lambda L: table(["N°", "Essai", "Méthode atelier", "Critère interne provisoire", "Référence laboratoire", "Étape"], [(f"<b>{t[0]}</b>", f"<b>{e(t[1])}</b>", *map(e, t[2:])) for t in L], [5, 14, 34, 22, 17, 8], "sm")
page("<p>Aucun essai n'a encore été réalisé. Les critères sont des objectifs internes, à ajuster après P1. Les normes sont citées comme méthodes possibles, pas comme conformité acquise.</p>"+te(TESTS[:8]), "Contrôles qualité (1/2)", 11)
page(te(TESTS[8:])+'''<div class="note"><b>Sécurité.</b> Ne pas tester l'adhérence avec une personne debout sur sol mouillé tant que l'essai au peson n'a pas montré un gain. L'essai décisif se fait en laboratoire.</div>''', "Contrôles qualité (2/2)")
QC = [("Station ouverte", "800 ± 6 x 650 ± 5"), ("Écart de diagonales", "8 au plus"), ("Pochette B", "270 x 250 ± 4"), ("Cloison D1", "92, 0 / + 3"), ("Soudure du sac, 5 points", "12, - 1 / + 3"), ("Bordure", "12,5 ± 1,5"), ("Ouverture des passants", "26 ± 1"), ("Sangles libres", "300 ± 5"), ("Pliée, au gabarit 300 x 200 x 80", "passe"), ("Masse", "800 g au plus")]
QV = ["Face TPU du bon côté : RS-01 dessus, RS-06, RS-10 et RS-17 dedans", "Bande RS-29 pleine sur S3, S4 et S7", "Aucune piqûre dans le volume du sac", "Sac : 1 L d'eau, 15 min par face, aucune goutte", "Zip : 5 ouvertures, curseur libre", "Calibre téléphone 165 x 80 x 12 dans D1", "Mousquetons et boucle fermés, tirés à la main", "Fils coupés, aucun point sauté", "Logo droit à 2 mm près, bords collés", "Étiquette de composition présente"]
page(f'''<div class="cols c55"><div><h2>Cotes (mm)</h2>{table(["Point", "Exigence", "Mesuré", "OK"], [(a, b, "", "") for a, b in QC], [42, 30, 18, 10], "form")}</div><div><h2>Contrôles visuels et fonctionnels</h2>{table(["Point", "OK"], [(q, "") for q in QV], [90, 10], "form")}</div></div>
<p>Pièce n° ________________ &nbsp; Lot matière ________________ &nbsp; Contrôlé par ________________ &nbsp; Date ________________ &nbsp; Décision : ☐ accepté ☐ à reprendre ☐ refusé</p>''', "Fiche de contrôle à remplir")

# ================================================================== 12
page(f'''{table(["Étape", "Objet", "Contenu", "Essais", "Pour passer à la suite"], [(f"<b>{a}</b>", *map(e, r)) for a, *r in [[x.replace(' Budget distinct.', '') if AT else x for x in ph] for ph in PHASES]], [8, 20, 30, 16, 26])}
<div class="cols c55"><div><h2>{'Questions à l’atelier' if AT else 'Questions à poser à l’atelier'}</h2>{ul(["Soudez-vous le TPU, et avec quel procédé ? Sinon, qui ferait RS-17 ?", "La surépaisseur du bord arrière passe-t-elle sur vos machines ?", "Quel temps annoncez-vous pour les opérations 6, 10 et 12 ?", "Travaillez-vous en matière fournie ? Quel minimum en série ?", "Quelles cotes de la révision A modifieriez-vous ?"])}
<h2>Premier geste</h2><p>Coudre la maquette P0 en toile à patron. {'Elle vérifie' if AT else 'Elle coûte moins de 100 € et vérifie en une journée'} les deux hypothèses les plus fragiles : l'épaisseur pliée et le volume utile.</p></div>
<div><h2>Reporté à la version 2</h2>{table(["Idée", "Pourquoi plus tard"], V2, [44, 56])}</div></div>''', "Recommandations pour le premier prototype", 12)
if AT: page(f'<div class="cols c55"><div><h2>Statut du dossier</h2><p>Dossier de conception avant prototype. Rien n’a été cousu, soudé, pesé ni essayé. Chaque valeur est un relevé vendeur, un calcul ou une hypothèse, et elle est signalée comme telle.</p></div><div><h2>Crédits des images</h2><p class="s">{CREDITS}</p></div></div>', "Statut et crédits")
else: page(f'''<h2>À consulter</h2>{table(["Nom", "Lieu", "Intérêt", "À vérifier"], SUPPLIERS, [22, 16, 32, 30], "sm")}<p class="s">Aucun contact pris, aucun accord. Les capacités sont à confirmer auprès de chacun.</p>
<div class="cols c55"><div><h2>Sources</h2>{table(["Source", "Utilisée pour"], SOURCES, [30, 70], "sm")}</div><div><h2>Crédits des images</h2><p class="s">{CREDITS}</p><h2>Statut du dossier</h2><p class="s">Dossier de conception avant prototype. Rien n'a été cousu, soudé, pesé ni essayé. Chaque valeur est un relevé vendeur, un calcul ou une hypothèse, et elle est signalée comme telle.</p></div></div>''', "Fournisseurs, sources et crédits")

CSS = """@page{size:297mm 210mm;margin:0}*{box-sizing:border-box}body{margin:0;font-family:Inter,sans-serif;font-size:9.6pt;line-height:1.42;color:#25282C}
.page{width:297mm;height:210mm;padding:13mm 15mm 14mm;position:relative;overflow:hidden;break-after:page}h1{font-size:19pt;font-weight:600;color:#142A42;margin:0 0 5mm;letter-spacing:-.01em;line-height:1.15}h1 .n{display:inline-block;min-width:11mm;color:#6d8aa6}
h2{font-size:10.8pt;font-weight:600;color:#142A42;margin:4.5mm 0 1.8mm}.b>h2:first-child,.cols>div>h2:first-child{margin-top:0}p{margin:0 0 2.6mm}.lead{font-size:12pt;line-height:1.45;color:#142A42;max-width:235mm}.s{font-size:8.2pt;color:#51585f}.mk{position:absolute;top:1mm;left:1mm;font-size:3pt;color:#fff}
table{border-collapse:collapse;width:100%;margin:0 0 3mm;table-layout:fixed}th{text-align:left;font-weight:600;font-size:8.2pt;color:#142A42;border-bottom:.5mm solid #142A42;padding:1.1mm 1.6mm 1.1mm 0;vertical-align:bottom}td{border-bottom:.2mm solid #cfd7de;padding:1.15mm 1.6mm 1.15mm 0;vertical-align:top;font-size:8.8pt;overflow-wrap:break-word;font-variant-numeric:tabular-nums}
.sm td{font-size:8pt;padding:.95mm 1.6mm .95mm 0}.sm th{font-size:7.7pt}.tight td{padding:.6mm 1.6mm .6mm 0}.xs td{font-size:7.1pt;line-height:1.3;padding:.8mm 1.4mm .8mm 0}.xs th{font-size:7pt}.form td{padding:1.9mm 1.6mm 1.9mm 0}
.cols{display:grid;gap:9mm}.c64{grid-template-columns:1.45fr 1fr}.c55{grid-template-columns:1fr 1fr}ul,ol{margin:0 0 3mm;padding-left:5mm}li{margin-bottom:1mm}.note{background:#DCE8EF;padding:3mm 4mm;font-size:8.8pt;margin:3mm 0}
figure{margin:0}img{width:100%;display:block}figcaption{font-size:8.2pt;color:#51585f;margin-top:1.6mm}.full img{width:auto;max-width:100%;max-height:162mm;margin:0 auto}.full .wide{max-height:160mm}.two{display:grid;grid-template-rows:auto auto;gap:3mm;justify-items:center}.two img{height:78mm;width:auto}.three{display:grid;gap:2.5mm;justify-items:center}.three img{height:45mm;width:auto}.grid6{display:grid;grid-template-columns:repeat(3,1fr);gap:4mm}.sw{display:inline-block;width:5mm;height:3.4mm;margin-right:1.6mm;vertical-align:-.4mm;border:.2mm solid #9aa5ae}
.cover{padding:0;background:#e3e9ed}.cover img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 62%}.ct{position:absolute;left:15mm;top:14mm}.ct .br{font-weight:600;letter-spacing:.12em;font-size:9pt;color:#142A42}.ct h1{font-size:44pt;margin:3mm 0 1mm}.ct p{margin:0;font-size:14pt;color:#142A42}.ct .tag{font-size:10.5pt;margin-top:3mm;color:#25282C}.cb{position:absolute;right:15mm;top:14mm;text-align:right;font-size:9pt}
.toc td{font-size:11pt;padding:1.7mm 0}.toc td:last-child{text-align:right}.miss{height:60mm;background:#eee}"""
def write(pages=None):
    st = [("Fait", "Étude de pliage, volumes et masse calculés, CAO, patrons, plans, rendus, nomenclature, gamme"+("" if AT else ", budget")), ("Vérifié par calcul", "Encombrement recoupé entre calcul et CAO, longueurs de couture appariées, placements sans chevauchement"), ("Pas encore fait", "Maquette, prototype, essais, devis d'atelier, nuancier physique, vérification de conformité"), ("À ne pas annoncer", "Étanche, antiglisse, conforme, certifié : rien de cela n'est démontré")]
    toc = "".join(f'<tr><td style="width:10mm">{s}</td><td>{re.split(r' [(:]', t)[0]}</td><td style="width:14mm">{(pages or {}).get(s, "")}</td></tr>' for s, t in TOC)
    body = "".join(P).replace("@@TOC@@", f'<section class="page"><h1>Sommaire</h1><div class="cols c55"><table class="toc">{toc}</table><div><h2>Où en est le projet</h2>{table(["Statut", "Contenu"], [(f"<b>{a}</b>", b) for a, b in st], [28, 72])}<div class="note">Destinataire : atelier textile. Pour chiffrer, lire d\'abord les sections 5, 7, 8 et 9.</div></div></div></section>')
    body = re.sub(r'(?<![\w/-])((?:E|RS|GAB|RS-PL)-\d\d)(?!\w|\.\w)', r'<span style="white-space:nowrap">\1</span>', body)
    for k in (5, 8, 9): body = body.replace(f"@@PLANS{k}@@", f'<span class="mk" style="top:3mm">@@P{k}@@</span>')
    (TMP/"d.html").write_text(f'<!doctype html><html lang="fr"><meta charset="utf-8"><title>RIPOSE RESET STATION, dossier technique</title><style>{CSS}</style><body>{body}')
    js = f"""const {{chromium}}=require('playwright');(async()=>{{const b=await chromium.launch();const p=await b.newPage();await p.goto('file://{TMP}/d.html');await p.waitForLoadState('networkidle');
const o=await p.evaluate(()=>[...document.querySelectorAll('.page')].map((s,i)=>{{const r=s.getBoundingClientRect();let m=0;s.querySelectorAll('.b *').forEach(x=>m=Math.max(m,x.getBoundingClientRect().bottom-r.top));const w=[...s.querySelectorAll('td,th')].filter(t=>t.scrollWidth>t.clientWidth+1).length;return [i+1,Math.round(m/3.7795),w,s.querySelector('h1')?.innerText]}}).filter(a=>a[1]>199||a[2]));
if(o.length)console.log('DÉBORD',JSON.stringify(o));await p.pdf({{path:'{TMP}/d.pdf',preferCSSPageSize:true,printBackground:true}});await b.close()}})()"""
    (TMP/"p.js").write_text(js); print(subprocess.run(["node", str(TMP/"p.js")], capture_output=True, text=True).stdout.strip())
def merge():
    d = fitz.open(TMP/"d.pdf"); pl = fitz.open(OUT/"plans"/"RESET-STATION_Plans_A3.pdf"); out = fitz.open(); sec = {}
    ins = {5: list(range(0, 9))+[12], 8: [9, 10, 11], 9: [13, 14]}
    for i in range(len(d)):
        t = d[i].get_text(); out.insert_pdf(d, from_page=i, to_page=i)
        for m in re.findall(r"@@S(\d\d)@@", t): sec[int(m)] = len(out)
        for m in re.findall(r"@@P(\d)@@", t):
            for q in ins[int(m)]: out.insert_pdf(pl, from_page=q, to_page=q)
    return out, sec
if __name__ == "__main__":
    write(); _, sec = merge(); write(sec); out, sec2 = merge(); assert sec == sec2 and len(sec) == 12
    for i, p in enumerate(out):
        if i == 0: continue
        a3 = p.rect.width > 1000; y = p.rect.height-(8 if a3 else 18)
        p.insert_text((28 if a3 else 42, y), "RIPOSE RESET STATION, dossier technique, révision "+REV, fontsize=7, color=(.4, .44, .48)); p.insert_text((p.rect.width-(60 if a3 else 60), y), f"{i+1} / {len(out)}", fontsize=7, color=(.4, .44, .48))
    names = dict(TOC); out.set_toc([[1, f"{s}. {re.split(r' [(:]', names[s])[0]}", n] for s, n in sorted(sec.items())]); out.set_metadata({"title": "RIPOSE RESET STATION, dossier technique", "author": "RIPOSE EQUIPMENT"})
    f = (TMP if AT else DD)/"RESET-STATION_Dossier-technique.pdf"; out.save(f, garbage=4, deflate=True); print("OK", f, len(out), "pages", f.stat().st_size//1024, "Ko")
