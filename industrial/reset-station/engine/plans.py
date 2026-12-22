"""Jeu de plans industriels A3 cotés : out/plans/RESET-STATION_Plans_A3.pdf"""
import math
from reportlab.pdfgen import canvas
from draw import *
from feasibility import R, FOLD, wet_section
from patterns import pieces, nest, LAIZE, rrect

LG = [("cut", "Contour / coupe"), ("sew", "Couture"), ("fold", "Pli"), ("pos", "Position de pose"), ("hid", "Partie cachée"), ("dim", "Cote"), ("axis", "Axe"), ("seal", "Soudure / étanchéité")]
OUTP = OUT / "plans"
n_ = lambda r: r.replace("RS-", "")
Fx, Fy, Ft = (fr(round(FOLD[k])) for k in "XYT")

def top_geometry(v, full=True):
    s = v.s
    for i, x in enumerate(STRAP_X): v.rect("tape", x-10, W, 20, STRAP_L-STRAP_ANCH, FILL["T"])
    h0, h1 = HANDLE_X; a = [(h0-10+0, W), (h0-10, W+30)]
    arc = lambda r: [((h0+h1)/2-r*math.cos(t), W+20+r*.95*math.sin(t)) for t in [math.pi*i/24 for i in range(25)]]
    v.poly("tape", [(h0-10, W)]+arc(65)+[(h1+10, W), (h1-10, W)]+arc(45)[::-1]+[(h0+10, W)], FILL["T"])
    v.poly("cut", rrect(0, 0, L, W, (R_CORNER,)*4), FILL["M1"])
    v.poly("thin", rrect(BIND, BIND, L-2*BIND, W-2*BIND, (R_CORNER-BIND,)*4), "#DDE4EB")
    v.poly("thin", rrect(BIND, BIND, L-2*BIND, BAR_Y[0]-BIND, (R_CORNER-BIND, R_CORNER-BIND, 0, 0)), FILL["M2"])
    v.rect("thin", BIND, BAR_Y[0], L-2*BIND, 25, FILL["T"])
    v.rect("cut", B["x"], B["y"], B["w"], W-BIND-B["y"], FILL["M3"]); v.rect("thin", B["x"]+BIND, B["y"]+BIND, B["w"]-2*BIND, W-2*BIND-B["y"], "#F4F8FA")
    v.rect("cut", B["x"]+SA, B["y1"], B["iw"], 16, "#B7BFC6"); v.line("axis", (B["x"]+SA, B["zip_c"]), (B["x"]+B["w"]-SA, B["zip_c"]))
    v.rect("cut", D["x"], D["y"], D["w"], W-BIND-D["y"], "#C5CACF"); x = D["x"]+SA
    for c in D["comps"][:2]: x += c; v.line("sew", (x, D["y"]+BIND), (x, D["flap_y"]))
    v.rect("cut", D["x"], D["flap_y"], D["w"], W-BIND-D["flap_y"], "#AEB6BD")
    for yy in FY: v.line("fold", (0, yy), (L, yy))
    for xx in FX: v.line("fold", (xx, 0), (xx, W))
    # sac garni
    yb = C["y_base"]; n = C["use_h"]; pts = []
    for sg in (1, -1):
        r = [(C["xc"]+sg*(wet_section(t)[0]*(.8+.2*min(t/40, 1)) if t < n-90 else C["fw"]+(96-C["fw"])*(t-n+90)/90)/2, yb+t) for t in range(0, n and int(n)+1, 10)]
        pts += r if sg > 0 else r[::-1]
    for i, x in enumerate(TAB_X): v.rect("tape", x-10, W-BIND-TAB_FREE+10, 20, TAB_FREE-10, FILL["T"]); v.rect("cut", x-8, C["loop_y"]-4, 16, 40, "#FFFFFF")
    v.poly("cut", pts, "#B9C9D8"); v.rect("cut", C["xc"]-48, yb+n, 96, 25, "#9FB2C4")

def p01(c):
    s = Sheet(c, 1, "Ensemble ouvert, vue de dessus et repérage", "1:5", LG); v = View(s, 48, 66, .2); top_geometry(v)
    v.dim((0, 0), (L, 0), -12); v.dim((0, 0), (FX[0], 0), -5); v.dim((FX[0], 0), (FX[1], 0), -5); v.dim((FX[1], 0), (L, 0), -5)
    v.dim((0, 0), (0, W), -23); y = 0
    for yy in FY+(W,): v.dim((0, y), (0, yy), -6); y = yy
    v.dim((0, 0), (0, BAR_Y[0]), -14.5); v.dim((0, B["y"]), (0, W), -14.5)
    v.dim((STRAP_X[1]+10, W), (STRAP_X[1]+10, W+300), 6); v.dim((STRAP_X[0], W+300), (STRAP_X[1], W+300), 5)
    for ref, x, y, dx, dy in (("02", 400, 230, 0, 9), ("01", 262, 420, -3, -34), ("04", 150, 387, 0, -13), ("27", 796, 120, 15, 0), ("07", 330, 520, -8, -8), ("09", 420, 620, 0, -13), ("08", 300, 634, -13, 14),
                             ("12", 60, 612, -8, 20), ("11", 60, 520, 8, -5), ("17", 671, 380, 0, -8), ("23", 671, 618, 14, 17), ("21", 571, 600, 9, 24), ("16", 771, 540, 22, 10), ("22", 300, 800, -10, 4), ("26", 400, 727, 0, 12), ("20", 763, 520, 24, -6)):
        v.ball(x, y, ref, dx, dy)
    s.t(48+160+4, 62, "AVANT (utilisateur)", 2.6, col=GREY); v.txt(20, 20, "ZONE A", 3.4, b=1, col=NAVY); v.txt(275, 440, "ZONE B", 3.4, b=1, col=NAVY); v.txt(612, 300, "ZONE C", 3.4, b=1, col=NAVY); v.txt(24, 465, "ZONE D", 3.4, b=1, col=NAVY)
    rows = [("Repère", "Désignation", "Mat.", "Coupe", "Qté")]
    for p in PARTS:
        d = p[4]; rows.append((p[0], p[1], p[3], "" if not d else (f"{d[0]} x {d[1]}" if d[1] else f"L {d[0]}"), p[5]))
    s.table(262, 283, [16, 66, 11, 26, 11], rows, 2.5, 5.3)
    s.t(262, 104, "Les repères des bulles omettent le préfixe RS-.", 2.5); s.note(262, 98, ["*Rappel", "Sac humide représenté garni, clipsé. Coutures et pièces de la face sol : RS-PL-02."], 2.6, w=125)
    s.end()

def p02(c):
    s = Sheet(c, 2, "Face sol, bandes d'adhérence, passants et marquage", "1:5", LG); v = View(s, 60, 66, .2); m = lambda x: L-x
    for x in STRAP_X: v.rect("tape", m(x)-10, W-40, 20, 340, FILL["T"])
    v.poly("cut", rrect(0, 0, L, W, (R_CORNER,)*4), FILL["M1"]); v.poly("thin", rrect(BIND, BIND, L-2*BIND, W-2*BIND, (R_CORNER-BIND,)*4), "#DDE4EB")
    for g in GRIP: v.rect("cut", L-g[0]-g[2], g[1], g[2], g[3], FILL["M4"]); v.rect("sew", L-g[0]-g[2]+4, g[1]+4, g[2]-8, g[3]-8)
    for x in FX: v.line("fold", (x, 0), (x, W))
    for y in FY: v.line("fold", (0, y), (L, y))
    v.rect("hid", m(B["x"]+B["w"]), B["y"], B["w"], B["h"]); v.rect("hid", m(D["x"]+D["w"]), D["y"], D["w"], D["h"])
    for q in ((B["x"]+5, B["y"], 0, 1), (B["x"]+B["w"]-5, B["y"], 0, 1), (D["x"]+5, D["y"], 0, 1), (D["x"]+D["w"]-5, D["y"], 0, 1)): v.line("seal", (m(q[0]), q[1]+5), (m(q[0]), W-BIND))
    v.line("seal", (m(B["x"]), B["y"]+10), (m(B["x"]+B["w"]), B["y"]+10)); v.line("seal", (m(D["x"]), D["y"]+10), (m(D["x"]+D["w"]), D["y"]+10))
    for x in STRAP_X:
        v.rect("cut", m(x)-10, W-40, 20, 40, FILL["T"]); v.rect("cut", m(x)-30, PASS_Y-10, 60, 20, FILL["T"])
        for k in (-21, 21): v.rect("sew", m(x)+k-6, PASS_Y-7, 12, 14)
    for x in HANDLE_X: v.rect("cut", m(x)-10, W-40, 20, 40, FILL["T"])
    for x in STRAP_X+HANDLE_X: v.rect("sew", m(x)-7, W-34, 14, 28); v.line("sew", (m(x)-7, W-34), (m(x)+7, W-6)); v.line("sew", (m(x)+7, W-34), (m(x)-7, W-6))
    lx, ly, lw = LOGO_EXT; v.rect("thin", m(lx)-lw/2, ly-12, lw, 24, "#FFFFFF"); s.t(*v.p(m(lx), ly-6), "RIPOSE", 3.2, b=1, col=NAVY, al="c", rot=0)
    v.dim((0, 0), (L, 0), -12); v.dim((0, 0), (20, 0), -5); v.dim((20, 0), (780, 0), -5)
    for a, b in ((0, 60), (60, 120), (120, 215), (215, 275)): v.dim((0, a), (0, b), -6)
    v.dim((0, 0), (0, ly), -14); v.dim((0, 0), (0, PASS_Y), -21); v.dim((0, 0), (0, W), -29)
    v.dim((L, W-40), (L, W), 7); v.dim((m(STRAP_X[1]), W+300), (m(STRAP_X[0]), W+300), 5); v.dim((m(HANDLE_X[1]), W), (m(HANDLE_X[0]), W), 8); v.dim((m(STRAP_X[0]), W), (L, W), 8)
    for r, x, y, dx, dy in (("03", 640, 245, 14, 8), ("25", m(STRAP_X[0])+20, 440, 22, 6), ("22", m(STRAP_X[0]), 630, 22, 22), ("26", m(345), 630, 8, 26), ("30", m(400)+30, 385, 10, -10), ("29", m(B["x"]+B["w"]-5), 560, -22, 3), ("01", 90, 330, -4, 9), ("27", 797, 60, 14, 0)): v.ball(x, y, r, dx, dy)
    s.note(268, 280, ["*Consignes de pose, face sol", "Vue retournée : la gauche et la droite sont inversées par rapport à RS-PL-01.", "",
      "1. Coudre RS-22, RS-25 et RS-26 avant toute pochette, avec le renfort RS-05 pris en sandwich côté TPU.", "2. Points d'arrêt RS-25 : 2 blocs de 12 x 14 mm, zigzag serré. Ouverture utile du passant : 26 mm.",
      "3. Coutures en X-box 14 x 28 mm sur RS-22 et RS-26.", "4. RS-29 (bande TPU 20 mm) recouvre toutes les perforations situées sous les zones B et D, y compris RS-22, RS-25 et RS-26. Sous les rabats, la poser après la couture S7.",
      "5. RS-03 : 2 rangs de piqûre à 4 mm du bord. Ces piqûres traversent RS-02 et la tiennent en place. Elles ne sont pas étanchées : la zone A n'est donc pas une barrière à l'eau au droit des coutures.", "",
      "*Marquage", "Transfert 110 x 24 mm, centré sur le panneau P3, donc visible station pliée. Il touche le sol à l'usage : l'abrasion doit être vérifiée (essai E-10)."], 2.9, w=125); s.end()

def elev(s, v, kind):
    d = 50; e = D["depth"]+3
    if kind in ("av", "ar"):
        f = (lambda x: x) if kind == "av" else (lambda x: L-x); R_ = lambda x, z, w, h, fill: v.rect("cut", min(f(x), f(x+w)), z, w, h, fill)
        def bag():
            w = C["fw"]; x0 = f(C["xc"])-w/2; v.poly("cut", rrect(x0, 1, w, 90, (40, 40, 40, 40)), "#B9C9D8")
            if kind == "ar":
                r = C["w"]/(1.6*math.pi); cx = f(C["xc"]); a = [math.radians(-90-144+288*i/40) for i in range(41)]; v.poly("cut", [(cx+(r+7)*math.cos(t), r+9+(r+7)*math.sin(t)) for t in a]+[(cx+(r-7)*math.cos(t), r+9+(r-7)*math.sin(t)) for t in a[::-1]], "#9FB2C4"); v.rect("cut", cx-23, 2*r+5, 46, 10, FILL["T"])
            else:
                r = C["w"]/(1.6*math.pi); cx = f(C["xc"]); a = [math.radians(-90-144+288*i/40) for i in range(41)]; P = [(cx+(r+7)*math.cos(t), r+9+(r+7)*math.sin(t)) for t in a]; v.line("hid", *[q for q in P if q[1] < 88]); v.rect("cut", cx-23, 2*r+5, 46, 10, FILL["T"])
                v.line("cut", *[q for q in P if q[1] > 88 and q[0] > cx]); v.line("cut", *[q for q in P if q[1] > 88 and q[0] < cx])
        def pk(): v.poly("cut", rrect(min(f(B["x"]+SA), f(B["x"]+SA+B["iw"])), 1, B["iw"], d, (0, 0, 22, 22)), FILL["M3"])
        def ac():
            x = D["x"]+SA
            for c in D["comps"]: v.poly("cut", rrect(min(f(x), f(x+c)), 1, c, e, (0, 0, 7, 7)), "#C5CACF"); x += c
        pk(); ac(); bag(); R_(0, -1, L, 2, FILL["M1"])
        if kind == "ar":
            for x in STRAP_X: R_(x-10, -1, 20, 4, FILL["T"])
            h0, h1 = sorted(map(f, HANDLE_X)); v.poly("cut", [(h0-10, 2)]+[((h0+h1)/2-58*math.cos(t), 2+24*math.sin(t)) for t in [math.pi*i/20 for i in range(21)]]+[(h1+10, 2)], "#C9CED2")

def p03(c):
    s = Sheet(c, 3, "Élévations : face, arrière, profil", "1:4", LG); 
    v = View(s, 50, 232, .25, "Vue de face (depuis Y-)", 0, 34); elev(s, v, "av"); v.dim((0, 0), (L, 0), -8); v.dim((L, 0), (L, 110.5), 10, "110 env."); v.dim((B["x"]+SA, 51), (B["x"]+SA+B["iw"], 51), 5); v.dim((B["x"]+SA+B["iw"], 0), (B["x"]+SA+B["iw"], 50), 5); v.dim((D["x"]+SA, 17), (D["x"]+SA+D["iw"], 17), 5); v.dim((0, 0), (0, 17), -6); v.dim((C["xc"]-92, 0), (C["xc"]+92, 0), -14, "184")
    v = View(s, 50, 158, .25, "Vue arrière (depuis Y+)", 0, 34); elev(s, v, "ar"); v.dim((0, 0), (L, 0), -8); v.dim((L-STRAP_X[1], 0), (L-STRAP_X[0], 0), -14); v.dim((L-HANDLE_X[1], 28), (L-HANDLE_X[0], 28), 13)
    v = View(s, 50, 82, .25, "Vue de profil (depuis X+)", 0, 34)
    pts = [(C["y_base"]+t, 1+45+wet_section(t)[1]/2*(1 if t < 260 else 1)) for t in range(0, 261, 10)]; lo = [(C["y_base"]+t, 1+45-wet_section(t)[1]/2) for t in range(0, 261, 10)]
    v.poly("cut", pts+[(C["y_base"]+350, 60), (C["y_base"]+350, 9)]+lo[::-1], "#B9C9D8"); v.rect("cut", C["y_base"]+346, 1, 25, 102, "#9FB2C4"); v.rect("cut", C["y_base"]+348, 100, 20, 10, FILL["T"])
    v.poly("hid", [(B["y0"], 1), (B["y0"], 38), (B["y0"]+15, 51), (B["y1"], 51), (B["y3"], 2)]); v.rect("cut", 0, -1, W, 2, FILL["M1"]); v.rect("cut", W, -1, 300, 2, FILL["T"]); v.poly("cut", [(W, 0), (W+30, 5), (W+72, 26), (W+72, 22), (W+30, 1)], FILL["T"])
    v.dim((0, 0), (W, 0), -8); v.dim((W, 0), (W+300, 0), -8); v.dim((0, 0), (C["y_base"], 0), -14); v.dim((C["y_base"], 0), (C["y_base"]+350, 0), -14); v.dim((W+300, 0), (W+300, 110.5), 6, "110 env.")
    s.note(300, 250, ["*Hauteurs", "Pochette B garnie : 50 mm (cote de patron).", "Rangement D garni : 17 mm.", "Sac C garni couché : 90 mm au corps, 110 mm env. à la boucle.", "", "*Lecture", "Les hauteurs dépendent du remplissage. Seules les cotes de patron (RS-PL-10 et 11) sont contrôlables en réception.", "", "Station posée à vide : épaisseur 1 à 4 mm."], 2.9, w=92); s.end()

def p04(c):
    s = Sheet(c, 4, "Station pliée, à vide", "1:2", LG); X, Y, T = FOLD["X"], FOLD["Y"], FOLD["T"]; k = .5; x0 = (X-284)/2; fx = lambda x: x-FX[0]+x0
    v = View(s, 40, 160, k, "Vue de dessus", 0, 104); v.poly("cut", rrect(0, 0, X, Y, (3,)*4), FILL["M1"])
    for x in STRAP_X: v.rect("cut", fx(x)-10, -2, 20, PASS_Y-FY[1]-2, FILL["T"]); v.rect("cut", fx(x)-30, PASS_Y-FY[1]-14, 60, 20, "#A9B0B7")
    h0, h1 = map(fx, HANDLE_X); cx = (h0+h1)/2; v.poly("cut", [(cx-65, 0)]+[(cx-65*math.cos(t), -12-58*math.sin(t)) for t in [math.pi*i/20 for i in range(21)]]+[(cx+65, 0), (cx+45, 0)]+[(cx+45*math.cos(t), -12-40*math.sin(t)) for t in [math.pi*i/20 for i in range(21)]]+[(cx-45, 0)], FILL["T"])
    s.t(*v.p(fx(LOGO_EXT[0]), LOGO_EXT[1]-FY[1]-6), "RIPOSE", 7, b=1, col=NAVY, al="c"); v.dim((0, Y), (X, Y), 6, Fx); v.dim((X, 0), (X, Y), 8, Fy); v.dim((fx(STRAP_X[0]), Y), (fx(STRAP_X[1]), Y), 0.01+12)
    v.ball(fx(STRAP_X[0]), 60, "22", -28, 6); v.ball(fx(STRAP_X[0])+25, PASS_Y-FY[1]-4, "25", 18, 6); v.ball(cx, -62, "26", 14, -6); v.ball(fx(400), 95, "30", 10, 11)
    v = View(s, 40, 74, k, "Vue de face (côté ouverture)", 0, 24); p1, p2, p3, p4 = FOLD["t3"]; z = 0
    for t in (p4, p2, p1, p3): v.poly("cut", rrect(0, z, X, t, (min(3, t/2-.1),)*4, 4), FILL["M1"]); [v.line("thin", (2, z+t*j/3), (X-2, z+t*j/3)) for j in (1, 2)]; z += t
    for x in STRAP_X: v.rect("cut", fx(x)-10, -1.5, 20, T+3, FILL["T"])
    v.dim((0, 0), (X, 0), -8, Fx); v.dim((X, 0), (X, T), 8, Ft)
    v = View(s, 245, 200, 1.0*.85, "Coupe Y-Z : ordre des panneaux (échelle 0,85:1)", 0, 38)
    f1, f2, f3, f4 = FOLD["flat"]; z4, z2, z1 = 0, p4, p4+p2; z3 = z1+p1; ys = f4-f3; ye = ys+f2; mid = lambda z, t: z+t/2
    def arc(y, a, b, sg): r = (b-a)/2; e = min(r, 13); return [(y+sg*e*math.sin(t), (a+b)/2-r*math.cos(t)) for t in [math.pi*i/16 for i in range(17)]]
    path = [(0, mid(z4, p4))]+arc(f4, mid(z4, p4), mid(z3, p3), 1)+arc(ys, mid(z2, p2), mid(z3, p3), -1)[::-1]+arc(ye, mid(z2, p2), mid(z1, p1), 1)+[(ye-f1, mid(z1, p1))]
    v.s.style("cut"); v.s.c.setLineWidth(1.2); 
    pa = c.beginPath(); q = [v.p(*a) for a in path]; pa.moveTo(*q[0]); [pa.lineTo(*a) for a in q[1:]]; c.setStrokeColor(HexColor(NAVY)); c.drawPath(pa)
    for nme, y, zz in (("P4", 95, mid(z4, p4)), ("P2", 95, mid(z2, p2)), ("P1", 95, mid(z1, p1)), ("P3", 95, mid(z3, p3))): c.setFillColor(HexColor("#FFFFFF")); X_, Y_ = v.p(y, zz); c.rect(X_-4, Y_-1.6, 8, 3.2, fill=1, stroke=0); s.t(X_, Y_-1, nme, 2.8, b=1, al="c", col=NAVY)
    v.lead(0, 3, "bord arrière (y = 650)", -2, -10); v.lead(f4+10, T/2, "dos (pli y = 475)", -8, 16); v.lead(ys-8, T*.6, "pli y = 310", -3, 12)
    s.table(245, 172, [58, 32, 32, 32], [("Encombrement plié à vide (mm)", "Serré (x1,6)", "Nominal (x2,2)", "Foisonné (x3,0)")]+[(n, *[fr(R["fold"][k][a]) for k in ("serre", "nominal", "foisonne")]) for n, a in (("Longueur X", "X"), ("Largeur Y", "Y"), ("Épaisseur T", "T"))]+[("Objectif cahier des charges", "300 x 200 x 80", "", "")], 2.7, 6)
    s.note(245, 130, ["Coefficient de foisonnement : rapport entre l'épaisseur réelle de la pile et la somme des épaisseurs de matière. Hypothèse à mesurer sur la maquette.", "",
      f"Garnie de 2,1 L de vêtements dans la pochette B, sac C vide : épaisseur calculée {fr(R['t_loaded'])} mm, donc inférieure à 80 mm.", "", "Un sac humide garni se transporte à part, par son anneau d'embouchure. Il ne se plie pas dans la station.", "", "Serrage des sangles : épaisseur de 30 à 105 mm."], 2.8, w=150); s.end()

def p05(c):
    s = Sheet(c, 5, "Zone B, pochette propre : face, coupe et cotes", "1:2", LG); k = .5; b = B; v = View(s, 45, 120, k, "Vue de dessus", 0, 149); o = b["y"]; Y = lambda y: y-o
    v.rect("cut", 0, 0, b["w"], b["h"], FILL["T"]); v.rect("cut", BIND, BIND, b["w"]-2*BIND, b["h"]-2*BIND, FILL["M3"]); v.rect("cut", SA, Y(b["y1"]), b["iw"], 16, "#B7BFC6"); v.line("axis", (SA, Y(620)), (b["w"]-SA, Y(620)))
    v.rect("sew", 10, 10, b["w"]-20, b["h"]-12)
    for g in (-1, 1): q = b["w"]/2+g*58; v.poly("thin", [(q-12, Y(b["y1"])), (q+12, Y(b["y1"])), (q, Y(b["y1"])-70)])
    v.line("fold", (0, Y(475)), (b["w"], Y(475))); s.t(*v.p(b["w"]/2, 100), "RIPOSE", 5, b=1, col=NAVY, al="c")
    v.dim((0, 0), (b["w"], 0), -12); v.dim((SA, 0), (b["w"]-SA, 0), -5, f'{b["iw"]} (intérieur)'); v.dim((0, 0), (0, b["h"]), -14); v.dim((0, SA), (0, Y(b["y1"])), -6); v.dim((b["w"], Y(612)), (b["w"], Y(628)), 6); v.dim((b["w"], Y(620)), (b["w"], b["h"]), 13); v.dim((b["w"], 0), (b["w"], 75), 6, "75 (pli)")
    for r, x, y, dx, dy in (("07", 190, 150, 6, 6), ("08", 60, 233, -10, 14), ("09", 200, 220, 10, 24), ("28", 264, 100, 24, 0), ("32", 70, 220, -2, 24)): v.ball(x, y, r, dx, dy)
    w = View(s, 235, 214, k*1.0, "Coupe longitudinale Y-Z, pochette garnie", 0, 48); d = b["depth"]
    w.rect("cut", -30, -6, b["h"]+30, 3, FILL["M1"]); w.rect("cut", 0, -2.5, b["h"], 2, FILL["M3"]); w.line("cut", (SA, 0), (SA, d), (Y(612), d), (Y(b["y3"]), 2)); w.line("tape", (Y(612), d), (Y(628), d*(b["y3"]-628)/(b["y3"]-612)))
    w.dim((SA, 0), (SA, d), -20); w.dim((SA, d), (Y(612), d), 6); w.dim((0, -6), (b["h"], -6), -8); w.ball(100, -5, "01", 0, -15); w.ball(140, -1.5, "06", 12, -14); w.ball(100, d, "07", 0, 14); w.ball(Y(620), 36, "09", 14, 10); w.ball(Y(634), 10, "08", 16, 2)
    vol = R["vol"]; s.table(235, 178, [70, 34, 40], [("Grandeur", "Valeur", "Origine"), ("Emprise extérieure", "270 x 250", "plan"), ("Intérieur utile", "246 x 200 x 50", "patron"), ("Volume géométrique", f'{fr(vol["B_geo"])} L', "calcul"), ("Volume utile estimé (x 0,8)", f'{fr(vol["B_utile"])} L', "à mesurer (E-02)"), ("Longueur d'ouverture du zip", "246", "plan"), ("Rappel : version 300 x 250", f'{fr(vol["B_ref300"])} L géométriques', "variante")], 2.7, 5.6)
    s.note(235, 132, ["*Pourquoi 270 et non 300 mm", "Le panneau central plié mesure 284 mm. Une pochette de 300 mm croiserait deux plis et porterait la station pliée à 320 mm env. Le soufflet de 50 mm rend une grande partie du volume perdu.", "", "*Séparation propre / humide", "La pochette est un caisson complet : son dos RS-06 est distinct de la semelle. Toutes les piqûres de fixation passent dans le rabat de 12 mm, hors du volume."], 2.8, w=150); s.end()

def p06(c):
    s = Sheet(c, 6, "Zone C, sac humide amovible", "1:4", LG); k = .25; q = C; v = View(s, 40, 130, k, "À plat, vide", 0, 137)
    v.rect("cut", 0, 0, q["w"], q["flat_h"], "#B9C9D8"); [v.line("seal", (x, 0), (x, q["flat_h"])) for x in (0, q["w"])]; v.line("fold", (0, 55), (q["w"], 55))
    for i in (1, 2, 3): v.line("fold", (0, q["flat_h"]-25*i), (q["w"], q["flat_h"]-25*i))
    v.rect("cut", -50, q["flat_h"]-20, q["w"]+100, 20, FILL["T"]); yl = 55+q["loop_h"]
    for x in (-15, q["w"]): v.rect("cut", x, yl-12.5, 15, 25, FILL["T"])
    v.dim((0, 0), (q["w"], 0), -7); v.dim((-50, q["flat_h"]), (q["w"]+50, q["flat_h"]), 5); v.dim((0, 0), (0, q["flat_h"]), -22); v.dim((0, 0), (0, 55), -8); v.dim((q["w"], q["flat_h"]-75), (q["w"], q["flat_h"]), 19); v.dim((0, 55), (0, yl), -8)
    v.ball(120, 250, "17", 6, 6); v.ball(-40, q["flat_h"]-10, "18", -4, 14); v.ball(200, q["flat_h"]-10, "19", 6, 12); v.ball(q["w"]+8, yl, "20", 14, -8)
    v = View(s, 175, 130, k, "Garni, couché", 0, 126); P = []
    for sg in (1, -1): r = [(120+sg*(wet_section(t)[0] if t < 260 else q["fw"]+(110-q["fw"])*(t-260)/90)/2, t) for t in range(0, 351, 10)]; P += r if sg > 0 else r[::-1]
    v.poly("cut", P, "#B9C9D8"); v.rect("cut", 65, 350, 110, 25, "#9FB2C4"); [v.rect("cut", 120+g*92-(15 if g < 0 else 0), q["loop_h"]-12, 15, 25, FILL["T"]) for g in (-1, 1)]
    v.dim((120-92, 0), (120+92, 0), -7, "184"); v.dim((212, 0), (212, 350), 12); v.dim((28, 0), (28, q["loop_h"]), -10); v.dim((212, 350), (212, 375), 12)
    v = View(s, 262, 222, .5, "Section du corps garni (1:2)", 0, 52); v.poly("cut", rrect(0, 0, q["fw"], q["fh"], (q["fr"],)*4), "#DCE6EE"); v.dim((0, 0), (q["fw"], 0), -6); v.dim((q["fw"], 0), (q["fw"], q["fh"]), 6); v.lead(8, 78, "R40", -8, 6); s.t(262+46, 243, "périmètre 480", 2.6, al="c")
    vol = R["vol"]; s.table(262, 200, [72, 36, 32], [("Grandeur", "Valeur", "Origine"), ("À plat, soudé", "240 x 480", "patron"), ("Fond boxé", "110", "patron"), ("Enroulement", "3 tours x 25 = 75", "patron"), ("Hauteur utile", fr(q["use_h"]), "calcul"), ("Volume géométrique (corps lofté)", f'{fr(vol["C_geo"])} L', "calcul"), ("Volume utile estimé (x 0,85)", f'{fr(vol["C_utile"])} L', "à mesurer (E-02)")], 2.7, 5.4)
    s.note(262, 154, ["*Contenu visé", "Serviette microfibre, maillot, tenue de course mouillée. Une combinaison néoprène ne rentre pas : grand module reporté à la version 2.", "", "*Étanchéité", "Marges soudées 12 mm TPU contre TPU, sans piqûre dans le volume. L'enroulement n'est pas une fermeture submersible.", "", "*Retournement", "Le sac se retourne entièrement pour le rinçage et le séchage."], 2.8, w=132)
    # détail enroulement
    v = View(s, 60, 62, 1, "Fermeture de l'embouchure (schéma)", 0, 48)
    for i in range(4):
        x = i*48; 
        if i == 0: v.line("cut", (x, 0), (x, 38)); v.line("cut", (x+3, 0), (x+3, 38)); v.rect("cut", x-1, 32, 5, 6, FILL["T"]); s.t(60+x-6, 55, "1. chasser l'air", 2.6)
        if i == 1:
            for r in (2, 3.6, 5.2): c.setLineWidth(.35); s.style("cut"); c.circle(60+x+4, 62+24, r)
            v.line("cut", (x, 0), (x, 22)); v.line("cut", (x+3, 0), (x+3, 18)); s.t(60+x-6, 55, "2. rouler 3 tours", 2.6)
        if i == 2: a = [math.radians(-90+t) for t in range(-144, 145, 8)]; v.line("tape", *[(x+8+14*math.cos(t), 20+14*math.sin(t)) for t in a]); s.t(60+x-6, 55, "3. cintrer", 2.6)
        if i == 3: a = [math.radians(-90+t) for t in range(-170, 171, 8)]; v.line("tape", *[(x+8+14*math.cos(t), 20+14*math.sin(t)) for t in a]); v.rect("cut", x+3, 32, 10, 4, FILL["T"]); s.t(60+x-6, 55, "4. clipser RS-23", 2.6)
    s.end()

def p07(c):
    s = Sheet(c, 7, "Zone D, rangement des accessoires", "1:2", LG); d = D; v = View(s, 45, 140, .5, "Vue de dessus, rabat fermé (contour) et transparence", 0, 122); o = d["y"]; Y = lambda y: y-o
    v.rect("cut", 0, 0, d["w"], d["h"], FILL["T"]); v.rect("cut", BIND, BIND, d["w"]-2*BIND, d["h"]-2*BIND, "#DDE2E6"); x = SA
    for i, w in enumerate(d["comps"]): s.t(*v.p(x+w/2, 55), f"D{i+1}", 4.5, b=1, col=NAVY, al="c"); x += w; (v.line("sew", (x, 0), (x, Y(d["open_y"]))) if i < 2 else 0)
    v.line("cut", (SA, Y(630)), (d["w"]-SA, Y(630))); v.rect("hid", 0, Y(575), d["w"], 75); x = SA
    for w, l_ in zip(d["comps"], (70, 45, 45)): v.rect("pos", x+w/2-l_/2, Y(590), l_, 20); x += w
    v.rect("hid", SA+4, SA+2, 80, 165); v.dim((0, 0), (d["w"], 0), -14); x = SA
    for w in d["comps"]: v.dim((x, 0), (x+w, 0), -6); x += w
    v.dim((0, 0), (0, d["h"]), -14); v.dim((0, SA), (0, Y(630)), -6); v.dim((d["w"], Y(575)), (d["w"], d["h"]), 7); v.dim((d["w"], Y(590)), (d["w"], Y(610)), 15)
    for r, x, y, dx, dy in (("11", 60, 100, -30, 8), ("12", 200, 190, 8, 16), ("14", 60, Y(600), -4, 34), ("13", 120, Y(604), 2, 32), ("28", 236, 40, 22, -4), ("15", 150, 170, 6, 26)): v.ball(x, y, r, dx, dy)
    v = View(s, 230, 215, 1*.6, "Coupe Y-Z au droit de D1 (téléphone en place), 1:1,67", 0, 32); v.rect("cut", -10, -3, 220, 2, FILL["M1"]); v.rect("cut", 0, -.8, 200, .8, FILL["M3"]); v.line("cut", (SA, 0), (SA+5, 14), (Y(630), 14)); v.rect("thin", SA+2, 1, 165, 11, "#E6E9EB"); v.line("tape", (200, 0), (190, 10), (Y(622), 18), (Y(575), 18)); v.rect("cut", Y(590), 14.3, 20, 3, "#A9B0B7")
    v.dim((SA, 14), (Y(630), 14), 12); v.dim((Y(575), 18), (Y(630), 18), 5, "55 recouvrement"); v.dim((Y(575), 0), (200, 0), -6)
    s.table(230, 190, [26, 30, 34, 60], [("Compart.", "Intérieur (l x h)", "Pli d'aisance", "Contenu"), ("D1", "92 x 168", "15", "Téléphone jusqu'à 165 x 80 x 12, coque comprise"), ("D2", "62 x 168", "15", "Clés, sur longe et mousqueton"), ("D3", "62 x 168", "15", "Gels, montre, carte, bouchons d'oreille")], 2.7, 6)
    s.note(230, 158, ["*Vérification du téléphone", f"Demi-périmètre : 80 + 12 = 92 mm. Largeur développée disponible : 92 + 15/2 = 99,5 mm. Aisance : {fr(R['phone_ease'])} mm. Hauteur : 168 - 165 = 3 mm, sous un rabat de 55 mm.", "",
      "*Protection", "Tissu enduit et rabat : protection contre les projections. Ce rangement n'est ni étanche ni flottant. Ne pas y mettre un téléphone lors d'une immersion.", "", "*Pliage", "Le pli y = 475 traverse D1. Retirer le téléphone avant de plier la station."], 2.8, w=155); s.end()

def p08(c):
    s = Sheet(c, 8, "Coupes d'assemblage", "Hors échelle", LG); W1 = 122
    def cell(i, title):
        x = 20+(i % 3)*130; y = 208-(i//3)*88; s.t(x, y+68, title, 3.2, b=1, col=NAVY); s.style("axis"); c.rect(x-3, y-9, W1+3, 84); return View(s, x, y, 1)
    m1, m2, m3, tp = "#8EA4BA", "#8F9398", "#BFD3E0", "#5E666E"
    v = cell(0, "A. Bord périphérique"); v.rect("cut", 20, 20, 90, 4, m1); v.rect("cut", 20, 24.4, 90, 8, m2); v.line("tape", (52, 34.5), (17, 34.5), (14, 27), (17, 18), (52, 18)); v.line("sew", (45, 12), (45, 40)); v.dim((14.5, 18), (52, 18), -8, "12,5"); v.dim((45, 40), (52, 40), 4, "2"); v.lead(90, 30, "RS-02", 6, 12); v.lead(90, 22, "RS-01, TPU dessus", 2, -12); v.lead(20, 34.5, "RS-27", 2, 12)
    v = cell(1, "B. Rabat de pochette sur semelle (zones B et D)"); v.rect("cut", 5, 14, 112, 4, m1); v.rect("cut", 30, 18.6, 85, 2.4, m3); v.line("cut", (30, 23), (62, 23), (66, 27), (66, 58)); v.line("cut", (30, 25), (60, 25), (64, 29), (64, 58)); v.line("tape", (64, 27.5), (28, 27.5), (25.5, 22), (28, 17.6)); v.line("sew", (54, 8), (54, 36)); v.rect("cut", 34, 11.5, 40, 1.6, "#5E8FB5"); v.dim((26, 14), (62, 14), -8, "12"); v.lead(100, 20, "RS-06 ou RS-10", -4, 14); v.lead(66, 50, "RS-07 ou RS-11", 6, 4); v.lead(40, 27.5, "RS-28", -8, 14); v.lead(70, 12, "RS-29, face sol", 10, -5)
    v = cell(2, "C. Fermeture à glissière"); v.line("cut", (8, 22), (52, 22), (52, 17), (20, 17)); v.line("cut", (112, 22), (72, 22), (72, 17), (104, 17)); v.rect("cut", 32, 12, 26, 2.4, tp); v.rect("cut", 66, 12, 26, 2.4, tp); v.rect("cut", 57, 10, 10, 6, "#30353A"); v.line("sew", (47, 6), (47, 28)); v.line("sew", (77, 6), (77, 28)); v.dim((52, 22), (72, 22), 6, "16 visible"); v.dim((47, 28), (52, 28), 5, "2"); v.lead(20, 22, "RS-07", 4, 14); v.lead(104, 22, "RS-08", -4, 14); v.lead(40, 13, "RS-09, côté enduit vers l'extérieur", 4, -10)
    v = cell(3, "D. Barrette anti-capillarité"); v.rect("cut", 5, 18, 112, 4, m1); v.rect("cut", 5, 22.5, 55, 9, m2); v.poly("cut", [(30, 32), (60, 32), (66, 24), (100, 24), (100, 26.5), (68, 26.5), (62, 34.5), (30, 34.5)], tp); v.line("sew", (38, 12), (38, 42)); v.line("sew", (92, 12), (92, 42)); v.dim((30, 40), (100, 40), 6, "25"); v.lead(15, 28, "RS-02 (absorbe)", 1, 24); v.lead(80, 25, "RS-04", 14, 10); v.lead(112, 22, "TPU à nu", -6, -10)
    v = cell(4, "E. Soudure du sac humide"); v.line("cut", (10, 40), (70, 26), (104, 26)); v.line("cut", (10, 10), (70, 24), (104, 24)); v.rect("cut", 74, 23.4, 30, 3.2, "#5E8FB5"); v.rect("cut", 84, 28, 30, 2, tp); v.rect("cut", 84, 20, 30, 2, tp); v.line("tape", (114, 29), (119, 25), (114, 21)); v.dim((74, 34), (104, 34), 5, "12 soudé"); v.lead(30, 35, "RS-17, faces TPU en regard", 2, 14); v.lead(95, 21, "RS-20, à 6 mm mini du volume", -22, -14)
    v = cell(5, "F. Sangle et poignée sur le bord arrière"); v.rect("cut", 5, 26, 90, 4, m1); v.rect("cut", 40, 30.5, 55, 4, m1); v.rect("cut", 45, 21, 75, 4.4, tp); v.line("tape", (78, 36.5), (96, 36.5), (99, 30), (96, 19), (78, 19)); [v.line("sew", (x, 14), (x, 42)) for x in (50, 72, 87)]; v.dim((45, 21), (97, 21), -7, "40"); v.lead(60, 33, "RS-05", -2, 16); v.lead(15, 28, "RS-01", 0, 16); v.lead(116, 23, "RS-22 / RS-26", -8, -14); v.lead(97, 32, "RS-27", 2, 14)
    s.end()

def p09(c):
    s = Sheet(c, 9, "Systèmes de fixation", "1:1 et 1:2", LG)
    v = View(s, 40, 170, 1, "1. Patte + mousqueton + passant du sac (1:1)", 0, 104); v.rect("cut", 0, 80, 60, 12.5, FILL["T"]); s.t(62+40, 254, "bord arrière RS-27", 2.6); v.rect("cut", 20, 12, 20, 74, "#A9B0B7"); v.rect("sew", 22, 81.5, 16, 9); v.poly("cut", rrect(17, 2, 26, 12, (2,)*4, 4), "#FFFFFF"); v.poly("cut", rrect(22, -30, 16, 32, (8,)*4), "#FFFFFF"); v.poly("cut", rrect(25.5, -26, 9, 24, (4.5,)*4), "#E8ECEF"); v.rect("cut", 18, -27, 24, 9, FILL["T"]); v.rect("cut", 0, -44, 60, 17, "#B9C9D8")
    v.dim((20, 60), (40, 60), 8); v.dim((60, 12), (60, 80), 8, "80 libre"); v.ball(30, 45, "21", -22, 6); v.ball(24, -8, "16", -18, 4); v.ball(40, -23, "20", 18, 4); v.ball(50, -38, "17", 14, -3)
    v = View(s, 175, 176, 1, "2. Passant de sangle, face sol (1:1)", 0, 98); v.rect("cut", 0, 60, 60, 20, FILL["T"]); [v.rect("sew", x, 63, 12, 14) for x in (3, 45)]; v.rect("cut", 20, 5, 20, 90, "#A9B0B7"); v.rect("cut", 0+17, 60, 26, 20, FILL["T"]); v.dim((0, 60), (60, 60), -7); v.dim((17, 80), (43, 80), 7, "26 utile"); v.dim((60, 60), (60, 80), 7); v.ball(8, 70, "25", -10, 14); v.ball(30, 20, "22", 18, -4)
    v = View(s, 290, 252, .33, "3. Sangle RS-22 et garnitures RS-24 (1:3)", 0, 18); v.rect("cut", 0, 0, 340, 20, FILL["T"]); v.rect("cut", 60, 2, 215, 16, "#D7DBDF"); v.rect("cut", 280, 2, 60, 16, "#6B7177"); v.rect("sew", 6, 3, 28, 14); v.dim((0, 0), (340, 0), -13); v.dim((0, 0), (40, 0), -5); v.dim((60, 0), (275, 0), -5, "215 boucles"); v.dim((280, 0), (340, 0), -5, "60 croch.")
    s.note(290, 224, ["Les deux garnitures sont du même côté (extérieur). La sangle passe dans RS-25 puis se rabat sur elle-même.", "Recouvrement minimal crochets sur boucles : 50 mm.", "Plage de serrage : 30 à 105 mm d'épaisseur.", "", "*Pourquoi pas de boucle plastique ici", "Une contre-boucle rigide se trouverait sous le tapis, au contact du sol et du pied. Le passant plat fait 1,2 mm."], 2.8, w=108)
    v = View(s, 40, 62, .5, "4. Poignée RS-26 (1:2)", 0, 50); cx = 90; v.poly("cut", [(cx-65, 0)]+[(cx-65*math.cos(t), 20+60*math.sin(t)) for t in [math.pi*i/24 for i in range(25)]]+[(cx+65, 0), (cx+45, 0)]+[(cx+45*math.cos(t), 20+42*math.sin(t)) for t in [math.pi*i/24 for i in range(25)]]+[(cx-45, 0)], FILL["T"]); v.rect("cut", 0, -6, 180, 12, "#8E969E"); v.dim((cx-55, -6), (cx+55, -6), -6); v.lead(cx+58, 45, "20 x 1,2, coupe 320", 12, 6); s.t(40, 50, "Passage de main à vérifier avec des gants (E-12)", 2.5)
    v = View(s, 175, 62, 1, "5. Boucle RS-23 et mousqueton RS-16, encombrements (1:1)", 0, 50); v.poly("cut", rrect(0, 0, 27, 26, (3,)*4), "#E1E5E8"); v.poly("cut", rrect(1.5, 26, 24, 21, (3,)*4), "#D2D8DD"); v.rect("thin", 3, 4, 21, 4); v.rect("thin", 3, 39, 21, 4); v.dim((0, 0), (27, 0), -5); v.dim((27, 0), (27, 47), 6); v.poly("cut", rrect(60, 0, 16, 30, (8,)*4), "#E1E5E8"); v.poly("cut", rrect(63.5, 4, 9, 22, (4.5,)*4), "#FFFFFF"); v.rect("cut", 55, 28, 26, 12, "#D2D8DD"); v.rect("thin", 57.5, 32, 21, 4, "#FFFFFF"); v.dim((55, 40), (81, 40), 4); v.dim((81, 0), (81, 40), 6)
    s.note(290, 130, ["*Pièces du commerce", "RS-16 et RS-23 sont achetées. Les formes tracées sont des enveloppes d'encombrement : adapter à la référence reçue, largeur de sangle 20 mm.", "", "*RS-32, tirette", "Seule pièce rigide imprimée du produit : 42 x 12 x 3 mm, TPU 95A. Fichiers STEP, STL et 3MF fournis."], 2.8, w=108); s.end()

def piece_view(s, p, x, y, k, dims=True, note=True):
    v = View(s, x, y, k); w = max(a for a, _ in p["outline"]); h = max(b for _, b in p["outline"]); v.poly("cut", p["outline"], FILL.get(p["mat"], "#EEEEEE"))
    m = {"COUTURE": "sew", "PLI": "fold", "REPERE": "thin", "POSITION": "pos"}
    for l, a, b, t in p["lines"]: v.line(m[l], a, b)
    v.dim((0, 0), (w, 0), -6); v.dim((w, 0), (w, h), 6)
    s.t(x, y+h*k+2.4, f'{p["ref"]}  {p["name"]}'+(f'  x{p["qty"]}' if p["qty"] else ""), 3, b=1, col=NAVY)
    if h*k > 13: g = min(w*k*.25, 16); X, Y = v.p(w/2, h*.38); s.style("dim"); c = s.c; c.line(X-g, Y, X+g, Y); v._arrow(X+g, Y, 0); v._arrow(X-g, Y, math.pi); s.t(X, Y+1, f'{p["mat"]}  droit-fil', 2.3, al="c")
    return v

def p10(c):
    s = Sheet(c, 10, "Patrons 1/2 : semelle, surface de change, sac humide", "1:5", LG); P = {p["ref"]: p for p in pieces()}
    v = piece_view(s, P["RS-01"], 28, 128, .2); [v.dim((a, W), (b, W), 9) for a, b in ((0, 258), (258, 542), (542, 800))]; y = 0
    for yy in FY+(W,): v.dim((0, y), (0, yy), -5); y = yy
    v.lead(L-7, 7, "R25 (x4)", 5, -9)
    piece_view(s, P["RS-02"], 214, 183, .2);
    q = dict(P["RS-17"]); q["outline"] = [(b, a) for a, b in q["outline"]]; q["lines"] = [(l, a[::-1], b[::-1], t) for l, a, b, t in q["lines"]]
    v = piece_view(s, q, 28, 52, .2); v.dim((0, 264), (20, 264), 10); v.dim((20, 264), (95, 264), 10, "3 x 25"); v.dim((445, 264), (555, 264), 10, "110"); v.dim((0, 0), (0, 12), -5)
    v = piece_view(s, P["RS-03"], 214, 155, .2); piece_view(s, P["RS-05"], 214, 132, .2)
    s.note(258, 116, ["*Règles de coupe", "Cotes sans mention : coutures incluses.", "Tissus enduits : coupe à chaud ou lame rotative, une épaisseur à la fois.", "Traçage au stylo effaçable testé sur chute. Aucun trou de pointeau dans RS-06, RS-10 et RS-17.", "Fichiers DXF 1:1 : dossier dxf/, calques COUPE, COUTURE, PLI, REPERE, POSITION, DROIT_FIL.", "RS-17 est dessiné tourné de 90° (fond au centre)."], 2.8, w=140); s.end()

def p11(c):
    s = Sheet(c, 11, "Patrons de découpe 2/2 : pochettes et rangement", "1:3", LG); P = {p["ref"]: p for p in pieces()}; k = 1/3
    v = piece_view(s, P["RS-07"], 32, 182, k); v.dim((0, 0), (0, 50), -7); v.dim((0, 50), (0, 272), -7); v.lead(127, 268, "2 plis de tête de 50", 45, -14)
    piece_view(s, P["RS-08"], 32, 156, k); v = piece_view(s, P["RS-12"], 32, 116, k); piece_view(s, P["RS-06"], 185, 188, k)
    v = piece_view(s, P["RS-10"], 300, 200, k); v = piece_view(s, P["RS-11"], 185, 100, k); x = SA
    for w in D["comps"]: v.dim((x, 0), (x+w+15, 0), -12, f"{w}+15"); x += w+15
    s.note(300, 175, ["*Contrôle de montabilité (calculé)", f"RS-07, tête : 370 - 24 - 2 x 50 = {B['iw']} = largeur intérieure.", f"RS-07, hauteur : 272 - 12 - 50 - 10 = {B['face_h']}.", f"RS-11, pied : 285 - 24 - 3 x 15 = {D['iw']}.", "Marges : 12 en périphérie (dans la bordure), 10 au zip.", "", "*Repères", "Traits fins en rive : crans de pli de 2 mm maximum.", "Rectangles verts : pose de l'auto-agrippant."], 2.8, w=95)
    s.table(32, 103, [46, 24, 11, 68], [("Pièces en longueur", "Coupe (mm)", "Qté", "Matériau")]+[(f"{p[0]}  {p[1]}", p[4][0], p[5], mat_name(p[3])) for p in PARTS if p[4] and p[4][1] is None], 2.3, 3.8); s.end()

def p12(c):
    s = Sheet(c, 12, "Placement sur laize, une station", "1:10", LG); y = 262
    pos = {"M1": (22, 188), "M3": (22, 112), "M2": (205, 205), "M4": (205, 160)}
    for m, (x, yy) in pos.items():
        o, ln, ef = nest(m, LAIZE[m]); v = View(s, x, yy, .1); v.rect("thin", 0, 0, LAIZE[m], ln, "#F6F8F9")
        for p, q in o: v.poly("cut", q, FILL[m]); a = [(min(t)+max(t))/2 for t in zip(*q)]; s.t(*v.p(a[0], a[1]-9), p["ref"], 2.6, al="c")
        s.t(x, yy+ln*.1+2.5, f"{m}  {MAT[m]['n']}", 2.8, b=1, col=NAVY); v.dim((0, 0), (LAIZE[m], 0), -5, f"laize {LAIZE[m]}"); v.dim((LAIZE[m], 0), (LAIZE[m], ln), 5, f"{math.ceil(ln/10)*10}"); s.t(x+LAIZE[m]*.1/2, yy-9.5, f"rendement {ef:.0%}".replace("%", " %"), 2.6, al="c")
    s.note(205, 140, ["Longueurs calculées pour une seule station. Prévoir 10 % en plus pour les essais de réglage.", "En série, imbriquer plusieurs stations : le rendement de M1 et M4 augmente fortement.", "RS-17 est posé grand côté en laize ; les autres pièces ont leur largeur en laize.", "Laize M2 et M4 : hypothèse 1400 mm, à confirmer au bon de livraison."], 2.8, w=160); s.end()

TOL = [("Grandeur", "Nominal", "Tolérance", "Contrôle"),
 ("Station ouverte, longueur", "800", "± 6", "à plat, sans tension, règle"), ("Station ouverte, largeur", "650", "± 5", "idem"), ("Équerrage (écart de diagonales)", "0", "≤ 8", "ruban"),
 ("Lignes de pli", "152 / 310 / 475 ; 258 / 542", "± 3", "gabarit"), ("Pochettes, emprise", "270 x 250 ; 240 x 200", "± 4", "règle"), ("Cloisons de D1, D2, D3", "92 / 62 / 62", "± 2 ; D1 : 0 / +3", "calibre téléphone"),
 ("Largeur soudée du sac C", "12", "- 1 / + 3", "réglet, 5 points"), ("Largeur de bordure", "12,5", "± 1,5", "réglet"), ("Marge des rabats", "12", "± 1,5", "réglet"), ("Position des pattes, sangles, passants", "plan", "± 3", "gabarit"),
 ("Longueur des sangles", "300 libres", "± 5", "règle"), ("Découpe des tissus", "patron", "± 1,5", "gabarit"), ("Pièce imprimée RS-32", "42 x 12 x 3", "± 0,3", "pied à coulisse"), ("Station pliée à vide", f"{Fx} x {Fy} x {Ft}", "≤ 300 x 200 x 80", "gabarit intérieur"), ("Masse", f"{R['mass']} g", "≤ 800 g", "balance 1 g")]
SEAMS = [("Repère", "Assemblage", "Couture", "Points", "Fil / aiguille"),
 ("S1", "RS-03 + RS-02 + RS-01", "Piqûre 301, double rang", "3,5 mm", "PES 40 tex 75 / 90"), ("S2", "RS-04 sur RS-02 + RS-01", "Piqûre 301, 2 rangs à 3 mm des bords", "3 mm", "idem"), ("S3", "RS-22, RS-26 + RS-05", "X-box 14 x 28 et arrêt zigzag 304", "2,5 mm", "tex 75 / 100"),
 ("S4", "RS-25", "2 blocs zigzag serrés 12 x 14", "≤ 1 mm", "tex 75 / 100"), ("S5", "RS-09 + RS-07 + RS-08", "Rabattue surpiquée à 2 mm", "3 mm", "tex 75 / 80"), ("S6", "RS-07, angles", "Piqûre 301, marge 12, puis RS-29", "3 mm", "tex 75 / 80"),
 ("S7", "Rabats B et D sur RS-01", "Bordure RS-28 et piqûre 301 à 10 mm", "3,5 mm", "tex 75 / 90"), ("S8", "RS-17, côtés et fond", "Thermosoudure 12 mm, sans piqûre", "s. o.", "réglage par essais"), ("S9", "RS-18, RS-19 dans l'ourlet", "Piqûre 301, au-dessus de l'enroulement", "3 mm", "tex 75 / 90"), ("S10", "RS-27 sur le pourtour", "Border au guide, 2 mm du bord", "3,5 mm", "tex 75 / 100")]
def p13(c):
    s = Sheet(c, 13, "Tolérances textiles, coutures et épaisseurs", "Sans", LG); s.t(20, 279, "Tolérances (produit souple, mesuré à plat après 24 h à température ambiante)", 3.2, b=1, col=NAVY); s.table(20, 276, [66, 44, 36, 40], TOL, 2.6, 5.4)
    s.t(218, 279, "Coutures et assemblages (types de points ISO 4915)", 3.2, b=1, col=NAVY); s.table(218, 276, [13, 48, 60, 16, 45], SEAMS, 2.5, 5.4)
    s.t(218, 208, "Épaisseurs retenues au calcul (mm)", 3.2, b=1, col=NAVY); rows = [("Mat.", "Désignation", "Ép.", "g/m² ou g/m", "Origine")]+[(k, m["n"], fr(m["th"]) if m["th"] != .28 and m["th"] != .17 else str(m["th"]).replace(".", ","), m["gsm"], "Masse relevée, épaisseur supposée" if m["src"] == "R" else "Hypothèse") for k, m in MAT.items()]+[(k, m["n"], str(m["th"]).replace(".", ","), m["gm"], "Masse relevée, épaisseur supposée" if m["src"] == "R" else "Hypothèse") for k, m in LIN.items()]
    s.table(218, 205, [12, 92, 12, 22, 44], rows, 2.5, 5.4)
    s.note(20, 182, ["*Principe", "Un textile cousu se déforme. Les tolérances serrées sont réservées aux cotes qui conditionnent une fonction : largeur de soudure (étanchéité), compartiment D1 (entrée du téléphone), lignes de pli et position des attaches.", "Toutes les autres cotes acceptent plusieurs millimètres.", "", "Compenser le retrait au lavage : mesurer M2 et T1 après 3 cycles avant de lancer la coupe (essai E-06)."], 2.9, w=180); s.end()

def p14(c):
    s = Sheet(c, 14, "Ordre de pliage et règle de propreté", "1:10", LG); k = .1
    def cell(i): x = 24+(i % 4)*98; y = 190-(i//4)*96; return x, y
    tt = ["1. Vider D, décrocher le sac garni", "2. Gauche (D) sur centre (B)", "3. Droite (C) par-dessus", "4. Rouler : P1 sur P2", "5. Rouler sur P3", "6. Rouler sur P4", "7. Sangles dans les passants", "8. Transport"]
    ds = ["Secouer, essuyer la face sol. Sac C vide et rincé, ou transporté à part.", "Face sur face : D contre B, propre contre propre.", "Le sac humide touche la face sol de D, jamais B.", "Rabattre 152 mm depuis l'avant.", "Encore 158 mm : le bord avant est enfermé.", "Encore 165 mm : le logo arrive dessus.", "Passer, rabattre, presser 50 mm au moins.", f"{Fx} x {Fy} x {Ft} mm à vide."]
    for i in range(8):
        x, y = cell(i); s.t(x, y+72, tt[i], 3, b=1, col=NAVY); v = View(s, x, y, k)
        def panels(xs, ys, fill=FILL["M1"]): v.rect("cut", xs[0], ys[0], xs[1]-xs[0], ys[1]-ys[0], fill)
        def arrow(a, b): s.style("cut"); X0, Y0 = v.p(*a); X1, Y1 = v.p(*b); mx, my = (X0+X1)/2, (Y0+Y1)/2; dx, dy = X1-X0, Y1-Y0; p = c.beginPath(); p.moveTo(X0, Y0); p.curveTo(X0-dy*.35, Y0+dx*.35, X1-dy*.35, Y1+dx*.35, X1, Y1); c.setStrokeColor(HexColor(RED)); c.drawPath(p); v._arrow(X1, Y1, math.atan2(-dx*.6, dy*.6))
        if i == 0:
            v.rect("cut", 0, 0, 800, 650, FILL["M1"]); v.rect("thin", 0, 0, 800, 375, FILL["M2"]); v.rect("cut", 265, 400, 270, 250, FILL["M3"]); v.rect("cut", 12, 450, 240, 200, "#B9BEC3"); v.rect("cut", 551, 170, 240, 480, "#B9C9D8"); [v.line("fold", (q, 0), (q, 650)) for q in FX]; [v.line("fold", (0, q), (800, q)) for q in FY]; [v.txt(a, b, t, 2.6, b=1) for a, b, t in ((380, 510, "B"), (115, 530, "D"), (655, 400, "C"))]
        if i == 1: v.rect("cut", 258, 0, 542, 650, FILL["M1"]); v.rect("cut", 551, 170, 240, 480, "#B9C9D8"); v.rect("cut", 258, 0, 258, 650, "#8FA3B7"); v.rect("hid", 0, 0, 258, 650); arrow((130, 420), (380, 420)); v.txt(290, 200, "D (envers)", 2.6)
        if i == 2: v.rect("cut", 258, 0, 284, 650, "#8FA3B7"); v.rect("cut", 284, 0, 258, 650, "#7F95AB"); v.rect("hid", 542, 0, 258, 650); arrow((680, 420), (420, 420)); v.txt(320, 200, "C (envers)", 2.6)
        if i in (3, 4, 5):
            y0 = (152, 310, 475)[i-3]; hh = (152, 158, 165)[i-3]; v.rect("cut", 258, y0, 284, 650-y0, "#7F95AB"); v.rect("cut", 258, y0, 284, hh, "#5F7A94"); v.rect("hid", 258, y0-hh, 284, hh); arrow((250, y0-hh*.7), (250, y0+hh*.8)); [v.line("fold", (258, q), (542, q)) for q in FY if q > y0]; v.dim((542, y0), (542, 650), 6)
        if i in (6, 7):
            v = View(s, x, y+8, .2); v.rect("cut", 0, 0, 290, 171, "#5F7A94"); [v.rect("cut", q, -2, 20, 132, FILL["T"]) for q in (45, 225)]; [v.rect("cut", q-20, 116, 60, 20, "#A9B0B7") for q in (45, 225)]; s.t(*v.p(145, 70), "RIPOSE", 4.5, b=1, col="#FFFFFF", al="c"); v.poly("cut", [(80, 0)]+[(145-65*math.cos(t), -5-50*math.sin(t)) for t in [math.pi*j/16 for j in range(17)]]+[(210, 0), (193, 0)]+[(145+48*math.cos(t), -5-36*math.sin(t)) for t in [math.pi*j/16 for j in range(17)]]+[(97, 0)], FILL["T"])
            if i == 7: v.dim((0, 171), (290, 171), 4, Fx); v.dim((290, 0), (290, 171), 5, Fy)
        s.note(x, y-6, [ds[i]], 2.6, w=86)
    s.end()

def p15(c):
    s = Sheet(c, 15, "Séquence d'assemblage atelier", "Hors échelle", LG); k = .075
    steps = [("Préparer la semelle", "Couper RS-01. Tracer plis et positions sur les deux faces avec les gabarits."), ("Sangles, passants, poignée", "Face sol : RS-22, RS-25, RS-26, avec RS-05 côté TPU. Coutures S3, S4."), ("Surface de change", "Poser RS-02, puis RS-03 face sol. Couture S1, une seule opération."), ("Barrette", "RS-04 à cheval sur le bord de RS-02. Couture S2."),
      ("Étancher", "RS-29 sur les piqûres S3 et S4 (sangles, poignée, passants). Fer ou air chaud, réglage sur chute."), ("Pochette B à plat", "RS-09 entre RS-07 et RS-08 (S5), plis de tête, angles (S6), transfert RS-30."), ("Caisson B", "RS-06 dessous, TPU vers l'intérieur. Border 3 côtés avec RS-28."), ("Rangement D", "Ourlet et RS-14 sur RS-11, cloisons sur RS-10, longe RS-15, border."),
      ("Rabat D", "RS-13 sur RS-12, border 3 côtés."), ("Poser B, D, rabat, pattes", "Rabats sur RS-01 (S7), puis RS-29 face sol sur S7. RS-12 et RS-21 bâtis au bord arrière."), ("Border le pourtour", "RS-27 au guide, étiquette RS-31 prise dedans. Couture S10."), ("Sac humide, hors station", "Ourlets + RS-18, RS-19, puis soudure S8, fond boxé, RS-20, RS-23.")]
    for i, (t, d) in enumerate(steps):
        x = 24+(i % 4)*98; y = 218-(i//4)*68; s.t(x, y+53, f"{i+1}. {t}", 3, b=1, col=NAVY); v = View(s, x, y, k)
        hi = "#F0B429"
        if i < 11:
            v.poly("cut", rrect(0, 0, L, W, (R_CORNER,)*4), FILL["M1"])
            if i == 0: [v.line("fold", (q, 0), (q, W)) for q in FX]; [v.line("fold", (0, q), (L, q)) for q in FY]
            if i in (1, 4): [v.rect("cut", q-10, 610, 20, 80, hi if i == 1 else FILL["T"]) for q in STRAP_X+HANDLE_X]; [v.rect("cut", q-30, 430, 60, 20, hi if i == 1 else FILL["T"]) for q in STRAP_X]
            if i == 1: v.rect("cut", *REINF[:2], REINF[2], 40); 
            if i >= 2 and i != 4: v.poly("cut", rrect(0, 0, L, 385, (R_CORNER, R_CORNER, 0, 0)), hi if i == 2 else FILL["M2"]); 
            if i == 2: [v.rect("sew", *g) for g in GRIP]
            if i >= 3 and i != 4: v.rect("cut", 0, 375, L, 25, hi if i == 3 else FILL["T"])
            if i == 4:
                v.rect("cut", 290, 600, 220, 50, "#5E8FB5"); [v.rect("cut", q-35, 425, 70, 30, "#5E8FB5") for q in STRAP_X]
                for (a, b_, w, h) in ((265, 400, 270, 250), (12, 450, 240, 200)): v.rect("hid", a, b_, w, h)
            if i in (5, 6): v.rect("cut", 265, 400, 270, 250, hi); v.rect("cut", 277, 612, 246, 16, FILL["T"])
            if i == 6: v.line("tape", (265, 650), (265, 400), (535, 400), (535, 650))
            if i in (7, 8): v.rect("cut", 12, 450, 240, 200, hi if i == 7 else "#C5CACF"); [v.line("sew", (q, 450), (q, 630)) for q in (116, 178)]
            if i == 8: v.rect("cut", 12, 575, 240, 75, hi)
            if i >= 9: v.rect("cut", 265, 400, 270, 250, FILL["M3"]); v.rect("cut", 12, 450, 240, 200, "#C5CACF"); v.rect("cut", 12, 575, 240, 75, "#AEB6BD"); [v.rect("cut", q-10, 570, 20, 80, hi if i == 9 else FILL["T"]) for q in TAB_X]
            if i == 9: v.s.style("sew"); v.line("sew", (275, 650), (275, 410), (525, 410), (525, 650)); v.line("sew", (22, 650), (22, 460), (242, 460), (242, 650))
            if i == 10: s.style("cut"); c.setStrokeColor(HexColor(hi)); c.setLineWidth(1.6); X, Y = v.p(6, 6); c.roundRect(X, Y, (L-12)*k, (W-12)*k, 1.8)
        else: v.rect("cut", 60, 60, 240, 480, "#B9C9D8"); [v.line("seal", (q, 60), (q, 540)) for q in (66, 294)]; v.rect("cut", 10, 520, 340, 20, FILL["T"]); v.rect("cut", 480, 60, 185, 350, hi); v.rect("cut", 520, 410, 105, 40, FILL["T"])
        s.note(x+62, y+45, [d], 2.35, w=31 if i % 4 < 3 else 27)
    s.end()

PAGES = [p01, p02, p03, p04, p05, p06, p07, p08, p09, p10, p11, p12, p13, p14, p15]
def main(path=None):
    OUTP.mkdir(parents=True, exist_ok=True); path = path or OUTP/"RESET-STATION_Plans_A3.pdf"; c = canvas.Canvas(str(path)); c.setTitle("RIPOSE RESET STATION, plans industriels rév. "+REV); c.setAuthor("RIPOSE EQUIPMENT")
    for f in PAGES: f(c)
    c.save(); return path
def patterns_1to1():
    c = canvas.Canvas(str(OUTP/"RESET-STATION_Patrons_echelle-1-1.pdf")); c.setTitle("RIPOSE RESET STATION, patrons 1:1")
    for p in pieces():
        w = max(a for a, _ in p["outline"]); h = max(b for _, b in p["outline"]); s = Sheet.__new__(Sheet); s.c = c; s.w, s.h = max(w, 260)+60, h+90; c.setPageSize((s.w*mm, s.h*mm)); c.saveState(); c.scale(mm, mm); v = View(s, 30, 60, 1); v.poly("cut", p["outline"]); m = {"COUTURE": "sew", "PLI": "fold", "REPERE": "thin", "POSITION": "pos"}
        for l, a, b, t in p["lines"]:
            v.line(m[l], a, b)
            if t: v.txt(a[0]+2, a[1]+1.5, t, 3.4, col=GREY)
        s.t(30, 42, f'{p["ref"]}  {p["name"]}  x{p["qty"]}  {p["mat"]}  {fr(w)} x {fr(h)} mm  rév. {REV}', 5, b=1); s.t(30, 34, p["note"], 4)
        c.setLineWidth(.3); c.setStrokeColor(HexColor("#000000")); c.line(30, 20, 130, 20); c.line(30, 17, 30, 23); c.line(130, 17, 130, 23); s.t(134, 18.5, "contrôle : 100 mm (imprimer à 100 %)", 4); c.restoreState(); c.showPage()
    c.save()
if __name__ == "__main__": print(main()); patterns_1to1()
