"""Vérification géométrique : pliage, épaisseur, volumes, masse, ergonomie."""
import json, math
import numpy as np
from params import *

def layer_map(step=2):
    """Épaisseur de matière (non foisonnée) en chaque point de la station ouverte, contenants vides."""
    x = np.arange(step/2, L, step); y = np.arange(step/2, W, step)
    X, Y = np.meshgrid(x, y); T = np.full(X.shape, MAT["M1"]["th"])
    def add(x0, y0, w, h, t): T[(X >= x0) & (X < x0+w) & (Y >= y0) & (Y < y0+h)] += t
    m3 = MAT["M3"]["th"]
    add(0, 0, L, A_CUT_Y, MAT["M2"]["th"])
    for g in GRIP: add(*g, MAT["M4"]["th"])
    add(0, BAR_Y[0], L, 25, LIN["T1"]["th"])
    add(*REINF, MAT["M1"]["th"])
    add(B["x"], B["y"], B["w"], B["h"], m3 * 2)
    # surlargeur de la face (plis) répartie : (350/246) x (250/200) env.
    add(B["x"]+SA, B["y0"], B["iw"], B["face_h"], m3 * ((B["iw"]+2*B["depth"]) * (B["face_h"]+B["depth"]) / (B["iw"]*B["face_h"]) - 1))
    add(B["x"], B["y1"], B["w"], 16, LIN["Z1"]["th"])
    add(D["x"], D["y"], D["w"], D["h"], m3 * (2 + 45/216))
    add(D["x"], D["flap_y"], D["w"], 75, m3)
    add(D["x"]+20, D["velcro_y"][0], 200, 20, 2.6)
    add(C["xc"]-120, W-C["flat_h"], C["w"], C["flat_h"], m3 * 2)
    add(C["xc"]-120, W-40, C["w"], 20, 2 * LIN["T2"]["th"])
    for x0, y0, w, h in ((0,0,L,BIND),(0,W-BIND,L,BIND),(0,0,BIND,W),(L-BIND,0,BIND,W)): add(x0, y0, w, h, 2*LIN["T1"]["th"])
    for s in STRAP_X: add(s-10, W-STRAP_ANCH, 20, STRAP_ANCH, 1.2)
    return X, Y, T

def fold(loft):
    X, Y, T = layer_map()
    # pli X : gauche rabattue sur le centre, droite rabattue par-dessus
    px = [(0, FX[0]), FX, (FX[1], L)]
    py = [(0, FY[0]), (FY[0], FY[1]), (FY[1], FY[2]), (FY[2], W)]
    t3 = []
    for a, b in py:
        r = (Y >= a) & (Y < b); s = 0
        for c, d in px: s += T[r & (X >= c) & (X < d)].mean()
        t3.append(s * loft)
    t1 = [T[(X >= c) & (X < d)].mean() * loft for c, d in px]
    # largeur pliée X : panneau central + bombé des 2 plis (rayon extérieur = moitié de la pile enveloppée)
    bul_l = (t1[0] + t1[1]) / 2; bul_r = sum(t1) / 2
    t1 = [float(v) for v in t1]
    X_out = (FX[1] - FX[0]) + bul_l + bul_r
    # enroulement Y : P1 -> P2 -> P3 -> P4. arcs consommés (demi-cercles aplatis, fibre moyenne)
    p1, p2, p3, p4 = t3
    arcs = [math.pi * (p1+p2)/4, math.pi * ((p2+p3)/2 + p1)/2, math.pi * ((p3+p4)/2 + p1 + p2)/2]
    t3 = [float(v) for v in t3]; T_out = sum(t3)
    # P4 : panneau extérieur ; sa partie plane + bombé du dos
    flat4 = (W - FY[2]) - arcs[2] / 2
    Y_out = flat4 + T_out / 2 + 0
    flat3 = (FY[2] - FY[1]) - arcs[2]/2 - arcs[1]/2
    Y_out3 = flat3 + T_out/2 + ((p2+p3)+p1)/2
    return dict(loft=loft, t3=[round(v, 1) for v in t3], X=round(X_out, 1), Y=round(max(Y_out, Y_out3), 1), T=round(T_out, 1),
                flat=[round(v,1) for v in (FY[0]-arcs[0]/2, FY[1]-FY[0]-arcs[0]/2-arcs[1]/2, flat3, flat4)])

def grids():
    """Comparaison des trames régulières contre 300 x 200 (bombé forfaitaire 12 en X et 25 en Y pour la pile)."""
    rows = []
    for nx, ny in ((3, 4), (4, 3), (5, 3), (4, 4), (3, 3)):
        px, py = L/nx, W/ny
        a, b = max(px, py), min(px, py)
        rows.append(dict(grille=f"{nx} x {ny}", couches=nx*ny, panneau=f"{px:.0f} x {py:.0f}",
                         marge_300=round(300-a, 0), marge_200=round(200-b, 0),
                         ok=bool(300-a >= 12 and 200-b >= 25)))
    return rows

def wet_section(s):
    """Demi-largeur et épaisseur du sac garni à l'abscisse s depuis le fond (0..use_h)."""
    n0 = C["use_h"] - C["neck"]
    f0 = 0.72 + 0.28 * math.sin(min(s/45, 1) * math.pi/2)      # arrondi du fond
    if s <= n0: return C["fw"]*(0.94+0.06*min(s/45,1)), C["fh"] * f0
    k = (s - n0) / C["neck"]; k = k*k*(3-2*k)
    return C["fw"] + (C["w"]-C["fw"])*k, C["fh"]*(1-k) + 1*k

def volumes():
    b = B["iw"] * (B["face_h"]*B["depth"] + (B["y3"]-B["y1"])*B["depth"]/2) / 1e6
    n = 540; ds = C["use_h"]/n; v = 0
    for i in range(n):
        w, h = wet_section((i+.5)*ds); r = min(C["fr"], h/2); v += (w*h-(4-math.pi)*r*r)*ds
    prism = (C["w"]-C["gusset"])*C["gusset"]*C["use_h"]/1e6
    ref = (300-2*SA)*(200*50+25.5*25)/1e6
    return dict(B_geo=round(b, 2), B_utile=round(b*.8, 1), C_geo=round(v/1e6, 2), C_prisme=round(prism, 2), C_utile=round(v/1e6*.85, 1), B_ref300=round(ref, 2))

def run():
    m = mass_total()
    F = {k: fold(v) for k, v in dict(serre=1.6, nominal=2.2, foisonne=3.0).items()}
    # tolérances de découpe/couture +-5 sur chaque cote pliée
    d = dict(fold=F, grids=grids(), vol=volumes(), mass=round(m), mass_min=round(m*.92), mass_max=round(m*1.15),
             mass_450=round(m + (450-275)*(part_area_m2(PARTS[0])+part_area_m2(PARTS[4]))),
             standing=(L, BAR_Y[0]), phone_ease=round(D["comps"][0]+D["pleat"]/2-(PHONE[1]+PHONE[2]), 1), phone_h=D["ih"]-PHONE[0],
             t_loaded=round(F["nominal"]["T"] + volumes()["B_utile"]*1e6/(284*175), 0),
             fold300=round(300+14+ (F["nominal"]["X"]-284), 0))
    return d
R = run()
FOLD = R["fold"]["nominal"]
if __name__ == "__main__":
    print(json.dumps(R, indent=1, ensure_ascii=False)); print(BIND_L, BIND_P, SEAM_L)
    for p in PARTS:
        g, e = part_mass_cost(p); print(p[0], p[1], f"{g:.1f} g {e:.2f} €")
