"""Patrons de découpe : géométrie unique -> DXF 1:1 (R2010, mm), PDF 1:1, placement."""
import math, re, unicodedata, ezdxf
from ezdxf.enums import TextEntityAlignment as TA
from shapely.geometry import Polygon, box
from params import *

DXFD = OUT / "dxf"
LAY = {"COUPE": 7, "COUTURE": 1, "PLI": 5, "REPERE": 3, "POSITION": 4, "TEXTE": 8, "DROIT_FIL": 6}

def rrect(x, y, w, h, r=(0, 0, 0, 0), n=10):
    """rayons : avant-gauche, avant-droit, arrière-droit, arrière-gauche"""
    pts = []
    for (cx, cy, a0), rr in zip(((x, y, 180), (x+w, y, 270), (x+w, y+h, 0), (x, y+h, 90)), r):
        if not rr: pts.append((cx, cy)); continue
        ox = cx + rr if a0 in (180, 90) else cx - rr
        oy = cy + rr if a0 in (180, 270) else cy - rr
        for i in range(n+1):
            a = math.radians(a0 + 90*i/n); pts.append((ox + rr*math.cos(a), oy + rr*math.sin(a)))
    return pts

def ln(l, x0, y0, x1, y1, t=""): return (l, (x0, y0), (x1, y1), t)
def rect(l, x, y, w, h, t=""):
    return [ln(l, x, y, x+w, y, t), ln(l, x+w, y, x+w, y+h), ln(l, x+w, y+h, x, y+h), ln(l, x, y+h, x, y)]

def pieces():
    P = []
    part = {p[0]: p for p in PARTS}
    def add(ref, outline, lines, note=""):
        p = part[ref]; P.append(dict(ref=ref, name=p[1], mat=p[3], qty=p[5], outline=outline, lines=lines, note=note or p[6]))
    r = R_CORNER
    s = [ln("PLI", x, 0, x, W, f"pli X{i+1} : {x}") for i, x in enumerate(FX)] + [ln("PLI", 0, y, L, y, f"pli Y{i+1} : {y}") for i, y in enumerate(FY)]
    s += rect("POSITION", B["x"], B["y"], B["w"], B["h"], "RS-06") + rect("POSITION", D["x"], D["y"], D["w"], D["h"], "RS-10")
    s += rect("POSITION", *REINF, "RS-05") + [ln("POSITION", 0, BAR_Y[0], L, BAR_Y[0], "RS-04"), ln("POSITION", 0, BAR_Y[1], L, BAR_Y[1])]
    for x in TAB_X: s += rect("POSITION", x-10, W-30, 20, 30, "RS-21")
    add("RS-01", rrect(0, 0, L, W, (r,)*4), s, "Vue côté TPU (face supérieure)")
    s = [ln("PLI", x, 0, x, W) for x in FX] + [ln("PLI", 0, y, L, y) for y in FY]
    for g in GRIP: s += rect("POSITION", L-g[0]-g[2], g[1], g[2], g[3], "RS-03")
    for x in STRAP_X:
        s += rect("POSITION", L-x-10, W-STRAP_ANCH, 20, STRAP_ANCH, "RS-22") + rect("POSITION", L-x-PASS_L/2, PASS_Y-10, PASS_L, 20, "RS-25")
    for x in HANDLE_X: s += rect("POSITION", L-x-10, W-STRAP_ANCH, 20, STRAP_ANCH, "RS-26")
    s += rect("POSITION", L-LOGO_EXT[0]-LOGO_EXT[2]/2, LOGO_EXT[1]-12, LOGO_EXT[2], 24, "RS-30")
    P.append(dict(ref="RS-01-SOL", name="Semelle, gabarit de pose face sol", mat="M1", qty=0, outline=rrect(0, 0, L, W, (r,)*4), lines=s, note="Gabarit de traçage (miroir), ne pas recouper"))
    add("RS-02", rrect(0, 0, L, A_CUT_Y, (r, r, 0, 0)), [ln("PLI", x, 0, x, A_CUT_Y) for x in FX] + [ln("PLI", 0, y, L, y) for y in FY if y < A_CUT_Y])
    add("RS-03", rrect(0, 0, GRIP[0][2], GRIP[0][3]), rect("COUTURE", 4, 4, GRIP[0][2]-8, GRIP[0][3]-8))
    add("RS-05", rrect(0, 0, REINF[2], REINF[3]), [])
    s = [ln("COUTURE", 10, 10, 10, B["h"]), ln("COUTURE", 10, 10, B["w"]-10, 10), ln("COUTURE", B["w"]-10, 10, B["w"]-10, B["h"]), ln("PLI", 0, FY[2]-B["y"], B["w"], FY[2]-B["y"])]
    add("RS-06", rrect(0, 0, B["w"], B["h"]), s)
    w, h, n = B["cut_w"], B["cut_h"], B["notch"]
    o = [(n, 0), (w-n, 0), (w-n, n), (w, n), (w, h), (0, h), (0, n), (n, n)]
    d = B["depth"]
    s = [ln("PLI", SA+d, n, SA+d, h, "arête de soufflet"), ln("PLI", w-SA-d, n, w-SA-d, h), ln("PLI", n, SA+d, w-n, SA+d),
         ln("COUTURE", SA, n, SA, h), ln("COUTURE", w-SA, n, w-SA, h), ln("COUTURE", n, SA, w-n, SA), ln("COUTURE", 0, h-SA_ZIP, w, h-SA_ZIP),
         ln("COUTURE", 0, n+SA, n, n+SA, "angle"), ln("COUTURE", n+SA, 0, n+SA, n), ln("COUTURE", w-n, n+SA, w, n+SA), ln("COUTURE", w-n-SA, 0, w-n-SA, n)]
    for c in (SA+d+40, w-SA-d-40):       # 2 plis de 50 pris en tête (vers le zip)
        s += [ln("REPERE", c-25, h, c-25, h-20, "pli 50"), ln("REPERE", c, h, c, h-12), ln("REPERE", c+25, h, c+25, h-20)]
    add("RS-07", o, s)
    hh = [p for p in PARTS if p[0] == "RS-08"][0][4][1]
    add("RS-08", rrect(0, 0, B["w"], hh), [ln("COUTURE", 0, SA_ZIP, B["w"], SA_ZIP, "zip")])
    s = [ln("COUTURE", 10, 10, 10, D["h"]), ln("COUTURE", 10, 10, D["w"]-10, 10), ln("COUTURE", D["w"]-10, 10, D["w"]-10, D["h"]), ln("PLI", 0, FY[2]-D["y"], D["w"], FY[2]-D["y"])]
    xx = SA
    for c in D["comps"][:2]: xx += c; s.append(ln("COUTURE", xx, 0, xx, D["open_y"]-D["y"], "cloison"))
    add("RS-10", rrect(0, 0, D["w"], D["h"]), s)
    s = [ln("PLI", 0, D["cut_h"]-D["hem"], D["cut_w"], D["cut_h"]-D["hem"], "ourlet"), ln("COUTURE", SA, 0, SA, D["cut_h"]), ln("COUTURE", D["cut_w"]-SA, 0, D["cut_w"]-SA, D["cut_h"]), ln("COUTURE", 0, SA, D["cut_w"], SA)]
    xx = SA
    for i, c in enumerate(D["comps"]):
        q = xx + (c + D["pleat"]) / 2
        for k in (-D["pleat"]/2, 0, D["pleat"]/2): s.append(ln("REPERE", q+k, 0, q+k, 15 if k else 9, "pli 15" if not k else ""))
        lv = (70, 45, 45)[i]; s += rect("POSITION", q-lv/2, D["velcro_y"][0]-D["y"], lv, 20, "RS-14")
        xx += c + D["pleat"]
        if i < 2: s.append(ln("COUTURE", xx, 0, xx, D["cut_h"]-D["hem"], "cloison"))
    add("RS-11", rrect(0, 0, D["cut_w"], D["cut_h"]), s)
    fh = W - D["flap_y"]
    add("RS-12", rrect(0, 0, D["w"], fh, (10, 10, 0, 0)), rect("POSITION", 20, D["velcro_y"][0]-D["flap_y"], 200, 20, "RS-13") + [ln("COUTURE", 0, fh-10, D["w"], fh-10)])
    w, h = C["cut_w"], C["body_cut_h"]; g = C["gusset"]/2
    s = [ln("PLI", 0, h/2, w, h/2, "pli de fond"), ln("PLI", 0, h/2-g, w, h/2-g, "fond boxé"), ln("PLI", 0, h/2+g, w, h/2+g),
         ln("COUTURE", C["weld"], 0, C["weld"], h, "soudure 12"), ln("COUTURE", w-C["weld"], 0, w-C["weld"], h),
         ln("PLI", 0, C["hem"], w, C["hem"], "ourlet"), ln("PLI", 0, h-C["hem"], w, h-C["hem"])]
    for k in (1, 2, 3):
        for yy in (C["hem"]+25*k, h-C["hem"]-25*k): s.append(ln("REPERE", 0, yy, 10, yy, f"tour {k}"))
    yl = h/2 - g - C["loop_h"]
    for yy in (yl, h-yl):
        for xx in (0, w-12): s += rect("POSITION", xx, yy-12.5, 12, 25, "RS-20")
    add("RS-17", rrect(0, 0, w, h), s)
    return P

def slug(t):
    t = unicodedata.normalize("NFKD", t).encode("ascii", "ignore").decode()
    return re.sub(r"[^A-Za-z0-9]+", "-", t).strip("-")

def area(o): return Polygon(o).area

def new_doc():
    d = ezdxf.new("R2010", setup=True); d.header["$INSUNITS"] = 4; d.header["$MEASUREMENT"] = 1
    for k, c in LAY.items(): d.layers.add(k, color=c, linetype={"COUTURE": "DASHED", "PLI": "CENTER"}.get(k, "Continuous"))
    d.header["$LTSCALE"] = 10
    return d

def draw(msp, p, dx=0, dy=0):
    msp.add_lwpolyline([(x+dx, y+dy) for x, y in p["outline"]], close=True, dxfattribs={"layer": "COUPE"})
    for l, a, b, t in p["lines"]:
        msp.add_line((a[0]+dx, a[1]+dy), (b[0]+dx, b[1]+dy), dxfattribs={"layer": l})
        if t: msp.add_text(t, height=5, dxfattribs={"layer": "TEXTE"}).set_placement((a[0]+dx+3, a[1]+dy+2))
    xs = [x for x, _ in p["outline"]]; ys = [y for _, y in p["outline"]]; cx, cy = max(xs)/2+dx, max(ys)/2+dy
    hh = min(10, max(ys)/8)
    msp.add_text(f'{p["ref"]} {p["name"]} x{p["qty"]}', height=hh, dxfattribs={"layer": "TEXTE"}).set_placement((cx, cy+hh), align=TA.MIDDLE_CENTER)
    msp.add_text(f'{p["mat"]} {max(xs):.0f} x {max(ys):.0f} mm rev {REV}', height=hh*.7, dxfattribs={"layer": "TEXTE"}).set_placement((cx, cy-hh), align=TA.MIDDLE_CENTER)
    k = min(60, max(xs)*.3)
    msp.add_line((cx-k, cy-2.2*hh), (cx+k, cy-2.2*hh), dxfattribs={"layer": "DROIT_FIL"})

def nest(mat, laize, copies=1, gap=8):
    """Placement par rangées (rotation 0/90 non utilisée : droit-fil conservé)."""
    items = [p for p in pieces() if p["mat"] == mat and p["qty"] for _ in range(p["qty"]*copies)]
    size = lambda p: (max(x for x, _ in p["outline"]), max(y for _, y in p["outline"]))
    rot = lambda p: p["ref"] == "RS-17"        # sac : grand côté en laize (documenté)
    it = []
    for p in items:
        o = [(y, x) for x, y in p["outline"]] if rot(p) else p["outline"]
        it.append((p, o, max(x for x, _ in o), max(y for _, y in o)))
    it.sort(key=lambda t: -t[3]); rows = []; out = []
    for p, o, w, h in it:
        for r in rows:
            if r["x"] + w <= laize - 10 and h <= r["h"]: break
        else:
            r = dict(x=10, y=(rows[-1]["y"]+rows[-1]["h"]+gap if rows else 10), h=h); rows.append(r)
        out.append((p, [(x+r["x"], y+r["y"]) for x, y in o])); r["x"] += w + gap
    polys = [Polygon(o) for _, o in out]
    for i in range(len(polys)):
        for j in range(i): assert polys[i].intersection(polys[j]).area < 1e-6, "chevauchement"
        assert box(0, 0, laize, 1e5).covers(polys[i])
    length = rows[-1]["y"] + rows[-1]["h"] + 10
    return out, length, sum(a.area for a in polys) / (laize*length)

LAIZE = {"M1": 1500, "M2": 1400, "M3": 1470, "M4": 1400}

def main():
    DXFD.mkdir(parents=True, exist_ok=True)
    for f in DXFD.glob("*.dxf"): f.unlink()
    P = pieces()
    for p in P:
        d = new_doc(); draw(d.modelspace(), p); d.saveas(DXFD / f'{p["ref"]}_{slug(p["name"])}.dxf')
    d = new_doc(); x = y = 0; rowh = 0
    for p in P:
        w = max(a for a, _ in p["outline"]); h = max(b for _, b in p["outline"])
        if x + w > 1900: x = 0; y += rowh + 60; rowh = 0
        draw(d.modelspace(), p, x, y); x += w + 60; rowh = max(rowh, h)
    d.saveas(DXFD / "RESET-STATION_tous-patrons.dxf")
    for m in ("M1", "M2", "M3", "M4"):
        out, ln_, eff = nest(m, LAIZE[m]); d = new_doc(); ms = d.modelspace()
        ms.add_lwpolyline([(0, 0), (LAIZE[m], 0), (LAIZE[m], ln_), (0, ln_)], close=True, dxfattribs={"layer": "TEXTE"})
        for p, o in out:
            ms.add_lwpolyline(o, close=True, dxfattribs={"layer": "COUPE"})
            c = Polygon(o).centroid; ms.add_text(p["ref"], height=12, dxfattribs={"layer": "TEXTE"}).set_placement((c.x, c.y), align=TA.MIDDLE_CENTER)
        d.saveas(DXFD / f"PLACEMENT_{m}_laize-{LAIZE[m]}.dxf"); print(m, f"{ln_:.0f} mm, rendement {eff:.0%}")
    # contrôles : relecture + cohérence patron / nomenclature
    part = {p[0]: p for p in PARTS}
    for f in sorted(DXFD.glob("*.dxf")):
        a = ezdxf.readfile(f).audit(); assert not a.has_errors, f
    for p in P:
        if p["qty"]:
            assert abs(area(p["outline"])/1e6 - part_area_m2(part[p["ref"]])) < 6e-4, (p["ref"], area(p["outline"])/1e6, part_area_m2(part[p["ref"]]))
    # montabilité : longueurs de couture
    assert B["cut_w"] - 2*SA - 2*B["pleat"] == B["iw"]; assert D["cut_w"] - 2*SA - 3*D["pleat"] == D["iw"]
    assert B["cut_h"] - SA - B["depth"] - SA_ZIP == B["face_h"]; assert B["x"] > FX[0] and B["x"]+B["w"] < FX[1]
    assert C["xc"]-C["w"]/2 > FX[1] and C["xc"]+C["w"]/2 < L; assert D["x"]+D["w"] < FX[0]
    assert all(not (B["y1"] <= y <= B["y2"]) for y in FY)
    print("patrons OK", len(P))
if __name__ == "__main__": main()
