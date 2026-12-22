"""CAO CadQuery : STEP (ouverte garnie, éclatée, pliée), STL et 3MF des pièces rigides et gabarits."""
import math, sys
import cadquery as cq
from params import *
from feasibility import FOLD, wet_section
from patterns import rrect

CADD = OUT / "cad"
def col(h, a=1): h = h.lstrip("#"); return cq.Color(*[int(h[i:i+2], 16)/255 for i in (0, 2, 4)], a)
def plate(pts, t, z=0): return cq.Workplane("XY").workplane(offset=z).polyline(pts).close().extrude(t)
def bx(x, y, w, h, t, z=0): return cq.Workplane("XY").box(w, h, t, centered=False).translate((x, y, z))

def pocket_shell(x, w, prof, t):
    """Enveloppe mince : profil YZ extrudé en X, évidé (dessous ouvert)."""
    out = cq.Workplane("YZ").polyline(prof).close().extrude(w).translate((x, 0, 0))
    ys = [p[0] for p in prof]; y0, y1 = min(ys), max(ys)
    from shapely.geometry import Polygon
    ip = Polygon(prof).buffer(-t, join_style=2)
    inner = cq.Workplane("YZ").polyline(list(ip.exterior.coords)[:-1]).close().extrude(w-2*t).translate((x+t, 0, 0))
    under = bx(x+t, y0+t, w-2*t, y1-y0-8*t, 2*t, prof[0][1]-t)
    return out.cut(inner).cut(under)

def buckle_env():
    f = cq.Workplane("XY").box(27, 26, 9).edges("|Z").fillet(3).edges("|X").fillet(1.5)
    m = cq.Workplane("XY").box(24, 24, 8).translate((0, -22, 0)).edges("|Z").fillet(3)
    s = cq.Workplane("XY").box(21, 4, 20)
    return f.union(m).cut(s.translate((0, 8, 0))).cut(s.translate((0, -29, 0)))

def hook_env():
    ring = cq.Workplane("XY").slot2D(30, 16, 90).extrude(4).cut(cq.Workplane("XY").slot2D(22, 9, 90).extrude(4))
    bar = cq.Workplane("XY").rect(26, 12).extrude(4).cut(cq.Workplane("XY").rect(21, 4).extrude(4)).translate((0, 19, 0))
    return ring.union(bar)

def zip_pull():
    """RS-32 : tirette 42 x 12 x 3, trou 4 x 8 côté curseur, 3 rainures d'adhérence."""
    p = cq.Workplane("XY").slot2D(42, 12).extrude(3)
    p = p.faces(">Z").edges().chamfer(.5).faces("<Z").edges().chamfer(.5)
    p = p.cut(cq.Workplane("XY").slot2D(8, 4).extrude(3).translate((-13.5, 0, 0)))
    for x in (4, 8, 12): p = p.cut(bx(x-.75, -4, 1.5, 8, .8, 2.2))
    return p

def corner_jig():
    """Gabarit d'atelier : arrondi R25 + butée de bordure 12,5 + repère SA 12."""
    p = plate(rrect(0, 0, 90, 90, (R_CORNER, 0, 0, 0)), 3)
    p = p.cut(bx(BIND, 40, .8, 45, 1, 2.2)).cut(bx(40, BIND, 45, .8, 1, 2.2)).cut(bx(SA+18, SA+18, 40, 40, 3))
    return p

def pleat_jig():
    """Gabarit de plis : encoches tous les 25 (pochette propre) et 7,5 (accessoires)."""
    p = bx(0, 0, 120, 40, 3)
    for x in (35, 60, 85): p = p.cut(bx(x-.75, 28, 1.5, 12, 3))
    for x in (52.5, 60, 67.5): p = p.cut(bx(x-.75, 0, 1.5, 10, 3))
    return p

def wet_solid():
    from cadquery import Solid
    n = C["use_h"]; ws = []
    for s in [0, 20, 60, 150, n-C["neck"], n-65, n-40, n-15, n]:
        a, h = wet_section(s); h = max(h, 2.0); r = min(C["fr"], h*.49)
        zc = 1 + max(h/2, C["fh"]*.5 if s <= n-C["neck"] else C["fh"]*.5*(1-(s-n+C["neck"])/C["neck"]) + 12)
        y = C["y_base"]+s
        sk = cq.Workplane("XZ", origin=(C["xc"], y, zc)).rect(a, h).extrude(-0.5).edges("|Y").fillet(r)
        ws.append(sk.faces("<Y").wires().val())
    return cq.Workplane(obj=Solid.makeLoft(ws, True))

def open_parts():
    """liste (ref, zone, solide, rang Z d'éclaté)"""
    m1, m2, m3, m4 = (MAT[k]["th"] for k in ("M1", "M2", "M3", "M4")); T1, T2 = .5, 1.2
    r = R_CORNER; Q = []
    a = lambda ref, s, lvl: Q.append((ref, s, lvl))
    a("RS-01", plate(rrect(0, 0, L, W, (r,)*4), m1), 0)
    a("RS-02", plate(rrect(0, 0, L, A_CUT_Y, (r, r, 0, 0)), m2, m1), 2)
    for i, g in enumerate(GRIP): a(f"RS-03.{i+1}", bx(*g, m4, -m4), -1)
    a("RS-04", bx(0, BAR_Y[0], L, 25, T1, m1+m2), 3)
    a("RS-05", bx(*REINF, m1, m1), 1)
    z = 2*m1
    a("RS-06", bx(B["x"], B["y"], B["w"], B["h"], m3, z), 3)
    z += m3; d = B["depth"]
    ym = lambda y: z + d * (B["y3"]-y) / (B["y3"]-B["y1"])
    a("RS-07", pocket_shell(B["x"]+SA, B["iw"], [(B["y0"], z), (B["y0"], z+d), (B["y1"], z+d), (B["y1"], z)], m3), 4)
    zp = cq.Workplane("YZ").polyline([(B["y1"], ym(B["y1"])), (B["y2"], ym(B["y2"])), (B["y2"], ym(B["y2"])-1.5), (B["y1"], ym(B["y1"])-1.5)]).close().extrude(B["iw"]).translate((B["x"]+SA, 0, 0))
    a("RS-09", zp, 5.2)
    bd = cq.Workplane("YZ").polyline([(B["y2"], ym(B["y2"])), (W-BIND, z+.2), (W, z+.2), (W, z), (W-BIND-.4, z), (B["y2"], ym(B["y2"])-.3)]).close().extrude(B["iw"]).translate((B["x"]+SA, 0, 0))
    a("RS-08", bd, 6)
    a("RS-32", zip_pull().rotate((0,0,0), (1,0,0), -math.degrees(math.atan2(d, B["y3"]-B["y1"]))).translate((B["x"]+60, B["zip_c"], ym(B["zip_c"])+1)), 6.6)
    z = m1
    a("RS-10", bx(D["x"], D["y"], D["w"], D["h"], m3, z), 3); z += m3
    e = D["depth"]; x = D["x"]+SA; sh = None
    for c in D["comps"]:
        s = pocket_shell(x+.2, c-.4, [(D["y"]+SA, z), (D["y"]+SA+6, z+e), (D["open_y"]-.1, z+e), (D["open_y"], z)], m3)
        s = s.cut(bx(x, D["open_y"]-1, c, 2, e-m3, z)); sh = s if sh is None else sh.union(s); x += c
    a("RS-11", sh, 4)
    fz = z+e+1.6
    fl = cq.Workplane("YZ").polyline([(D["flap_y"], fz), (D["open_y"], fz), (W-BIND, z+.4), (W, z+.4), (W, z+.4+m3), (W-BIND, z+.4+m3), (D["open_y"], fz+m3), (D["flap_y"], fz+m3)]).close().extrude(D["w"]).translate((D["x"], 0, 0))
    a("RS-12", fl, 6)
    a("RS-13", bx(D["x"]+20, D["velcro_y"][0], 200, 20, .8, fz-.8), 5.4)
    x = D["x"]+SA
    for i, (c, lv) in enumerate(zip(D["comps"], (70, 45, 45))): a(f"RS-14.{i+1}", bx(x+c/2-lv/2, D["velcro_y"][0], lv, 20, .8, z+e), 4.8); x += c
    a("RS-15", bx(D["x"]+SA+D["comps"][0]+25, 560, 12, 55, 1, z+3), 3.4)
    a("RS-16.3", hook_env().rotate((0,0,0), (0,0,1), 180).translate((D["x"]+SA+D["comps"][0]+31, 545, z+3)), 3.4)
    a("RS-17", wet_solid(), 5)
    yr = C["y_base"]+C["use_h"]
    a("RS-18", bx(C["xc"]-170, yr+2, 340, 20, T2, 22), 6.4)
    a("RS-19", bx(C["xc"]-120, yr+2, 240, 20, T2, 18), 5.8)
    a("RS-23", buckle_env().rotate((0,0,0), (0,0,1), 90).translate((C["xc"]-11, yr+12, 40)), 7)
    for i, (x, sg) in enumerate(zip(TAB_X, (-1, 1))):
        a(f"RS-20.{i+1}", bx(C["xc"]+sg*92-(20 if sg < 0 else 0), C["loop_y"]-12.5, 20, 25, 1, 40), 5)
        a(f"RS-16.{i+1}", hook_env().translate((x, C["loop_y"]+8, 3)), 2)
        a(f"RS-21.{i+1}", bx(x-10, W-30-TAB_FREE, 20, TAB_FREE+30, T2, m1), 1)
    for i, x in enumerate(STRAP_X):
        a(f"RS-22.{i+1}", bx(x-10, W-STRAP_ANCH, 20, STRAP_L, T2, -T2), -1)
        a(f"RS-24.{i+1}", bx(x-10, W+STRAP_L-STRAP_ANCH-280, 20, 275, 1.4, -T2-1.4), -2)
        a(f"RS-25.{i+1}", bx(x-PASS_L/2, PASS_Y-10, PASS_L, 20, T2, -T2), -1)
    hx0, hx1 = HANDLE_X
    path = cq.Workplane("XY").moveTo(hx0, W-STRAP_ANCH).lineTo(hx0, W+20).threePointArc(((hx0+hx1)/2, W+75), (hx1, W+20)).lineTo(hx1, W-STRAP_ANCH)
    a("RS-26", cq.Workplane("XZ", origin=(hx0, W-STRAP_ANCH, 0)).rect(20, T2).sweep(path).translate((0, 0, -T2/2-T2*1.1)), -1)
    ring = plate(rrect(-.5, -.5, L+1, W+1, (r+.5,)*4), m1+m2+2*T1, -T1).cut(plate(rrect(BIND, BIND, L-2*BIND, W-2*BIND, (r-BIND,)*4), 5, -2)).cut(plate(rrect(0, 0, L, W, (r,)*4), m1+m2))
    a("RS-27", ring, 1.4)
    for i, (x0, y0, w, h, zz) in enumerate(((B["x"], B["y"], B["w"], W-BIND-B["y"], 2*m1+m3), (D["x"], D["y"], D["w"], D["flap_y"]-D["y"], m1+m3))):
        t = bx(x0, y0, w, h, .5, zz+.17).cut(bx(x0+BIND, y0+BIND, w-2*BIND, h, 3, zz-1)); a(f"RS-28.{i+1}", t, 4.4)
    a("RS-29", bx(B["x"], B["y"], B["w"], 20, .15, -.15), -1.5)
    return Q

def role_color(ref, v="V01"):
    V = VERSIONS[v]; base = ref.split(".")[0]
    p = {q[0]: q for q in PARTS}[base]
    if base in ("RS-06", "RS-07", "RS-08"): k = V["B"]
    elif base in ("RS-10", "RS-11", "RS-12"): k = V["D"]
    elif base == "RS-17": k = V["C"]
    elif p[3] in ("M1", "M2", "M4"): k = V[p[3]]
    else: k = V["trim"]
    return COLORS[k]

def folded_parts():
    """Paquet plié : les 4 panneaux à 3 épaisseurs, ordre réel P4 / P2 / P1 / P3 et dos d'enroulement."""
    p1, p2, p3, p4 = FOLD["t3"]; f1, f2, f3, f4 = FOLD["flat"]; Xo = FOLD["X"]; Q = []
    T = FOLD["T"]; yo = 0.0; yb = yo + f4                       # dos côté +Y
    z4, z2, z1, z3 = 0, p4, p4+p2, p4+p2+p1                     # P4 dessous, P2, P1, P3 dessus
    g = .3
    def pl(y0, y1, z, t): return bx(0, y0, Xo, y1-y0, t-g, z)
    def bend(yc, z0, t0, z1_, t1, sgn):
        """demi-tour de matière entre deux plis (extérieur - intérieur)."""
        zt = z1_+t1-g; ro = (zt-z0)/2; ri = max((z1_-(z0+t0-g))/2, .05)
        o = cq.Workplane("YZ").center(yc, (zt+z0)/2).ellipse(min(ro, T/2), ro).extrude(Xo)
        i = cq.Workplane("YZ").center(yc, ((z0+t0-g)+z1_)/2).ellipse(min(ri, T/2), ri).extrude(Xo)
        h = bx(-1, yc if sgn > 0 else yc-200, Xo+2, 200, 200, -50)
        return o.cut(i).intersect(h)
    b3 = bend(yb, z4, p4, z3, p3, 1); ys = yb - f3               # pli P3/P4 = dos
    b2 = bend(ys, z2, p2, z3, p3, -1)                            # pli P2/P3 côté ouverture
    ye = ys + f2; b1 = bend(ye, z2, p2, z1, p1, 1)
    Q.append(("PLI-P4", pl(yo, yb, z4, p4))); Q.append(("PLI-dos", b3)); Q.append(("PLI-P3", pl(ys, yb, z3, p3)))
    Q.append(("PLI-P2P3", b2)); Q.append(("PLI-P2", pl(ys, ye, z2, p2))); Q.append(("PLI-P1P2", b1)); Q.append(("PLI-P1", pl(ye-f1 if ye-f1 > ys else ys, ye, z1, p1)))
    x0 = -((FX[1]-FX[0]) - Xo)/2
    for i, x in enumerate(STRAP_X):
        xx = x - FX[0] + x0
        s = cq.Workplane("YZ").polyline([(45, -1.5), (-6, -1.5), (-8, T/2), (-6, T+1.5), (118, T+1.5), (118, T+.3), (-4.8, T+.3), (-6.6, T/2), (-4.8, -.3), (45, -.3)]).close().extrude(20).translate((xx-10, 0, 0))
        Q.append((f"RS-22.{i+1}", s))
    hx = [h - FX[0] + x0 for h in HANDLE_X]
    path = cq.Workplane("XY").moveTo(hx[0], 40).lineTo(hx[0], -20).threePointArc(((hx[0]+hx[1])/2, -75), (hx[1], -20)).lineTo(hx[1], 40)
    Q.append(("RS-26", cq.Workplane("XZ", origin=(hx[0], 40, 0)).rect(20, 1.2).sweep(path).translate((0, 0, -1))))
    return Q

def export(name, items):
    A = cq.Assembly(name=name)
    for n, s, c in items: A.add(s, name=n, color=col(c))
    A.save(str(CADD / f"{name}.step"))
    return A

def main():
    CADD.mkdir(parents=True, exist_ok=True)
    Q = open_parts()
    for r, s, _ in Q: assert s.val().isValid(), r
    export("RESET-STATION_ouverte-garnie", [(r, s, role_color(r)) for r, s, _ in Q])
    export("RESET-STATION_eclatee", [(r, s.translate((0, 0, l*70)), role_color(r)) for r, s, l in Q])
    F = folded_parts()
    export("RESET-STATION_pliee", [(r, s, COLORS["navy"] if r.startswith("PLI") else COLORS["anthracite"]) for r, s in F])
    for n, s in (("RS-32_tirette", zip_pull()), ("GAB-01_angle-R25-bordure", corner_jig()), ("GAB-02_plis", pleat_jig())):
        assert s.val().isValid() and s.solids().size() == 1, n
        cq.exporters.export(s, str(CADD/f"{n}.step")); cq.exporters.export(s, str(CADD/f"{n}.stl"), tolerance=.02); cq.exporters.export(s, str(CADD/f"{n}.3mf"), tolerance=.02)
    for n, s in (("ENV_RS-23_boucle-20", buckle_env()), ("ENV_RS-16_mousqueton-20", hook_env())): cq.exporters.export(s, str(CADD/f"{n}.step"))
    # contrôles d'encombrement par relecture
    import trimesh
    s1 = [s for r, s, _ in Q if r == "RS-01"][0].val().BoundingBox(); assert abs(s1.xlen-L) < .01 and abs(s1.ylen-W) < .01
    c = cq.Compound.makeCompound([s.val() for r, s in F if r.startswith("PLI")]).BoundingBox()
    print("plié (corps)", round(c.xlen, 1), round(c.ylen, 1), round(c.zlen, 1), "| calcul", FOLD["X"], FOLD["Y"], FOLD["T"])
    n = len(cq.importers.importStep(str(CADD/"RESET-STATION_ouverte-garnie.step")).solids().vals()); print("solides relus", n, "pièces", len(Q))
    for f in CADD.glob("*.stl"): m = trimesh.load(f); assert m.is_watertight, f; print(f.name, m.extents)
if __name__ == "__main__": main()
