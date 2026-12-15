"""Générateur de plans (SVG A3 + DXF 1:1) depuis le modèle geom.py.
Les vues sont calculées géométriquement à partir des boîtes englobantes des composants :
ce sont des plans de PRÉCONCEPTION (encombrements), pas des plans de détail de fabrication.
"""
from __future__ import annotations
import math, os, html, datetime
import ezdxf
from geom import Model, Comp

COL = {"STR": "#7a8794", "PAR": "#d9d4c7", "PLN": "#b9a98f", "TOI": "#c9ced6", "POR": "#2f6f8f", "VIT": "#9fd3e6",
       "THM": "#d9534f", "VEN": "#5bc0de", "ELE": "#f0ad4e", "IOT": "#8e6bbf", "SEC": "#e2231a", "MOB": "#5c9e5c",
       "CLN": "#999", "FIX": "#999", "LOG": "#999"}
CATNAME = {"STR": "Structure", "PAR": "Parois", "PLN": "Plancher", "TOI": "Toiture", "POR": "Porte", "VIT": "Vitrage",
           "THM": "Thermique", "VEN": "Ventilation", "ELE": "Électricité", "IOT": "Électronique/IoT", "SEC": "Sécurité",
           "MOB": "Mobilier"}
REV = "A"
DATE = "2026-12-15"
CONF = "DOCUMENT CONFIDENTIEL — RIPOSE — DOSSIER DE PRÉCONCEPTION DESTINÉ À BEC — NON LIBÉRÉ POUR FABRICATION"
SCALES = [5, 10, 15, 20, 25, 50, 75, 100, 200]


# ---------------------------------------------------------------------------
# Projections : retourne (u, v, depth) avec v vers le HAUT, depth croissant = plus loin
# ---------------------------------------------------------------------------
def proj(view, m: Model):
    L, W = m.L, m.W
    if view == "front":   # observateur côté -X regardant +X ; droite écran = -Y
        return lambda x, y, z: (W - y, z, x)
    if view == "rear":
        return lambda x, y, z: (y, z, L - x)
    if view == "left":    # observateur côté +Y regardant -Y ; droite écran = -X
        return lambda x, y, z: (L - x, z, W - y)
    if view == "right":
        return lambda x, y, z: (x, z, y)
    if view == "top":     # vue de dessus : X vers la droite, Y vers le haut
        return lambda x, y, z: (x, y, -z)
    if view == "bottom":  # vue de dessous : miroir
        return lambda x, y, z: (x, W - y, z)
    raise ValueError(view)


def box_rect(p, c):
    x, y, z, dx, dy, dz = c.geom
    pts = [p(x + a * dx, y + b * dy, z + e * dz) for a in (0, 1) for b in (0, 1) for e in (0, 1)]
    us = [q[0] for q in pts]; vs = [q[1] for q in pts]; ds = [q[2] for q in pts]
    return min(us), min(vs), max(us), max(vs), min(ds), max(ds)


class View:
    """Vue 2D en unités modèle (mm)."""
    def __init__(self, title, m):
        self.title = title; self.m = m; self.prims = []  # (kind, data, style)
        self.umin = self.vmin = 1e9; self.umax = self.vmax = -1e9

    def _ext(self, u, v):
        self.umin = min(self.umin, u); self.umax = max(self.umax, u)
        self.vmin = min(self.vmin, v); self.vmax = max(self.vmax, v)

    def rect(self, u0, v0, u1, v1, fill="none", stroke="#222", sw=0.25, dash=None, hatch=False, layer="0", opacity=1.0):
        self.prims.append(("rect", (u0, v0, u1, v1), dict(fill=fill, stroke=stroke, sw=sw, dash=dash, hatch=hatch, layer=layer, op=opacity)))
        self._ext(u0, v0); self._ext(u1, v1)

    def poly(self, pts, fill="none", stroke="#222", sw=0.25, dash=None, layer="0", closed=True, opacity=1.0):
        self.prims.append(("poly", pts, dict(fill=fill, stroke=stroke, sw=sw, dash=dash, layer=layer, closed=closed, op=opacity)))
        for u, v in pts:
            self._ext(u, v)

    def line(self, u0, v0, u1, v1, stroke="#222", sw=0.18, dash=None, layer="0", arrow=False):
        self.prims.append(("line", (u0, v0, u1, v1), dict(stroke=stroke, sw=sw, dash=dash, layer=layer, arrow=arrow)))

    def arc(self, cu, cv, r, a0, a1, stroke="#2f6f8f", sw=0.18, dash=(2, 1), layer="MOUV"):
        self.prims.append(("arc", (cu, cv, r, a0, a1), dict(stroke=stroke, sw=sw, dash=dash, layer=layer)))

    def text(self, u, v, s, size=2.2, anchor="middle", color="#111", layer="TEXTE", paper=True, rot=0):
        self.prims.append(("text", (u, v, s), dict(size=size, anchor=anchor, color=color, layer=layer, rot=rot)))

    def dim(self, p0, p1, off, label=None, horiz=True, layer="COTES"):
        """Cote : horiz=True -> cote horizontale placée à v=off ; sinon verticale à u=off."""
        self.prims.append(("dim", (p0, p1, off, label, horiz), dict(layer=layer)))
        if horiz:
            self._ext(p0, off); self._ext(p1, off)
        else:
            self._ext(off, p0); self._ext(off, p1)

    def balloon(self, u, v, n):
        self.prims.append(("balloon", (u, v, n), dict(layer="REPERES")))


def draw_boxes(vw: View, m: Model, p, comps, filled=True, light=False, with_motion=False, with_maint=False, label=False):
    items = []
    for c in comps:
        if not c.drawn or c.dx <= 0 or c.dy <= 0 or c.dz <= 0:
            continue
        r = box_rect(p, c)
        items.append((r, c))
    items.sort(key=lambda t: -t[0][4])  # loin d'abord
    for (u0, v0, u1, v1, d0, d1), c in items:
        col = COL.get(c.cat, "#ccc")
        vw.rect(u0, v0, u1, v1, fill=(col if filled else "none"), stroke="#333" if not light else "#9aa",
                sw=0.18 if not light else 0.1, layer=c.cat, opacity=0.35 if light else 0.85)
        if label and (u1 - u0) > 120 and (v1 - v0) > 60:
            vw.text((u0 + u1) / 2, (v0 + v1) / 2, c.code.replace("RIP-", ""), size=1.6, color="#000", paper=True)
    if with_motion:
        for _, c in items:
            if c.motion:
                mc = Comp("", "", c.cat, *c.motion)
                u0, v0, u1, v1, _, _ = box_rect(p, mc)
                vw.rect(u0, v0, u1, v1, stroke="#2f6f8f", dash=(3, 1.5), sw=0.25, layer="MOUV")
    if with_maint:
        for _, c in items:
            if c.maint:
                mc = Comp("", "", c.cat, *c.maint)
                u0, v0, u1, v1, _, _ = box_rect(p, mc)
                vw.rect(u0, v0, u1, v1, stroke="#c0392b", dash=(1.5, 1), sw=0.25, layer="MAINT")


def section(vw, m, axis, c0, comps, view_dir, filt=None):
    """Coupe par le plan axis=c0. view_dir: projection à utiliser. Les éléments coupés sont hachurés,
    les éléments au-delà (côté vu) dessinés en traits fins."""
    p = proj(view_dir, m)
    beyond, cut = [], []
    for c in comps:
        if not c.drawn or c.dx <= 0 or c.dy <= 0 or c.dz <= 0:
            continue
        if filt and c.cat not in filt:
            continue
        lo = {"x": c.x, "y": c.y, "z": c.z}[axis]; hi = lo + {"x": c.dx, "y": c.dy, "z": c.dz}[axis]
        if lo <= c0 <= hi:
            cut.append(c)
        else:
            # au-delà du plan dans la direction de visée
            r = box_rect(p, c)
            pc = p(*{"x": (c0, 0, 0), "y": (0, c0, 0), "z": (0, 0, c0)}[axis])[2] if axis != "z" else None
            if axis == "z":
                if hi < c0:
                    beyond.append(c)
            else:
                if r[4] >= pc - 1:
                    beyond.append(c)
    draw_boxes(vw, m, p, beyond, light=True)
    for c in cut:
        u0, v0, u1, v1, _, _ = box_rect(p, c)
        vw.rect(u0, v0, u1, v1, fill=COL.get(c.cat, "#ccc"), stroke="#000", sw=0.35, hatch=c.cat in ("PAR", "TOI", "PLN", "STR"),
                layer="COUPE", opacity=0.95)
    return p


def level_dims(vw, m, u_at, levels=None):
    lv = levels or [(0, "0 sol"), (m.z_feet, "pieds"), (m.z_feet + m.z_chassis, "châssis"), (m.ff, "sol fini"),
                    (m.ceiling, "plafond"), (m.H, "H")]
    lv = sorted(set(lv), key=lambda t: t[0])
    for (a, la), (b, lb) in zip(lv, lv[1:]):
        if b - a > 0:
            vw.dim(a, b, u_at, None, horiz=False)
    vw.dim(0, m.H, u_at - 350 * max(1, m.L / 3000), None, horiz=False)
    for z, la in lv:
        vw.text(u_at + 30, z, f"+{z:.0f} {la}", size=1.7, anchor="start")


def interior_dims_plan(vw, m):
    t = m.wall
    vw.dim(0, m.L, -250, horiz=True)
    vw.dim(t, m.L - t, -120, horiz=True)
    vw.dim(0, m.W, m.L + 250, horiz=False)
    vw.dim(t, m.W - t, m.L + 120, horiz=False)


# ---------------------------------------------------------------------------
# Isométrique
# ---------------------------------------------------------------------------
def iso_p(x, y, z):
    return ((x - y) * 0.7071, z * 0.8165 + (x + y) * 0.4082)


def shade(hexcol, f):
    h = hexcol.lstrip("#")
    if len(h) == 3:
        h = "".join(ch * 2 for ch in h)
    r, g, b = (int(h[i:i + 2], 16) for i in range(0, 6, 2))
    r, g, b = (max(0, min(255, int(v * f))) for v in (r, g, b))
    return f"#{r:02x}{g:02x}{b:02x}"


def iso_boxes(vw, comps, offs=None, balloons=None, colors=None, outline="#333"):
    items = []
    for c in comps:
        if not c.drawn or c.dx <= 0 or c.dy <= 0 or c.dz <= 0:
            continue
        ox, oy, oz = (offs or {}).get(c.group, (0, 0, 0)) if offs else (0, 0, 0)
        if offs and c.group == "walls":
            # éclaté des parois selon leur normale
            if c.x <= 1 and c.dx < 300: ox -= 700
            elif c.x + c.dx >= c._L - 1 and c.dx < 300: ox += 700
            elif c.y <= 1 and c.dy < 300: oy -= 700
            elif c.y + c.dy >= c._W - 1 and c.dy < 300: oy += 700
        items.append((c, c.x + ox, c.y + oy, c.z + oz))
    # tri peintre : distance à la caméra (-,-,+) -> dessiner d'abord les plus éloignés (x+y grands, z petits)
    items.sort(key=lambda t: -((t[1] + t[0].dx / 2) + (t[2] + t[0].dy / 2) - (t[3] + t[0].dz / 2) * 0.9))
    for c, x, y, z in items:
        col = (colors or {}).get(c.code, COL.get(c.cat, "#ccc"))
        dx, dy, dz = c.dx, c.dy, c.dz
        top = [iso_p(x, y, z + dz), iso_p(x + dx, y, z + dz), iso_p(x + dx, y + dy, z + dz), iso_p(x, y + dy, z + dz)]
        fx = [iso_p(x, y, z), iso_p(x, y + dy, z), iso_p(x, y + dy, z + dz), iso_p(x, y, z + dz)]     # face -X
        fy = [iso_p(x, y, z), iso_p(x + dx, y, z), iso_p(x + dx, y, z + dz), iso_p(x, y, z + dz)]     # face -Y
        vw.poly(fx, fill=shade(col, 0.78), stroke=outline, sw=0.12, layer=c.cat)
        vw.poly(fy, fill=shade(col, 0.92), stroke=outline, sw=0.12, layer=c.cat)
        vw.poly(top, fill=shade(col, 1.08), stroke=outline, sw=0.12, layer=c.cat)
    if balloons:
        for (code, n) in balloons.items():
            for c, x, y, z in items:
                if c.code == code:
                    u, v = iso_p(x + c.dx / 2, y + c.dy / 2, z + c.dz / 2)
                    vw.balloon(u, v, n)
                    break


# ---------------------------------------------------------------------------
# Feuille A3 (SVG) + DXF
# ---------------------------------------------------------------------------
class Sheet:
    W, H = 420, 297

    def __init__(self, m: Model, num, title, doc="PLN-03"):
        self.m = m; self.num = num; self.title = title; self.doc = doc; self.views = []  # (View, (x,y,w,h) zone papier)
        self.notes = []

    def add(self, vw, zone):
        self.views.append((vw, zone))

    def scale_for(self, vw, zone):
        w = (vw.umax - vw.umin) * 1.0; h = (vw.vmax - vw.vmin) * 1.0
        for s in SCALES:
            if w / s <= zone[2] - 16 and h / s <= zone[3] - 16:
                return s
        return 500

    def svg(self):
        o = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{self.W}mm" height="{self.H}mm" viewBox="0 0 {self.W} {self.H}" '
             f'font-family="DejaVu Sans, Arial, sans-serif">',
             '<defs><pattern id="h" width="2" height="2" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">'
             '<line x1="0" y1="0" x2="0" y2="2" stroke="#000" stroke-width="0.15"/></pattern>'
             '<marker id="ar" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="3" markerHeight="3" orient="auto-start-reverse">'
             '<path d="M0,0 L10,5 L0,10 z" fill="#111"/></marker>'
             '<marker id="af" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="4" markerHeight="4" orient="auto">'
             '<path d="M0,0 L10,5 L0,10 z" fill="#1f77b4"/></marker></defs>',
             f'<rect x="0" y="0" width="{self.W}" height="{self.H}" fill="#fff"/>',
             f'<rect x="8" y="8" width="{self.W-16}" height="{self.H-16}" fill="none" stroke="#000" stroke-width="0.5"/>']
        for vw, zone in self.views:
            s = self.scale_for(vw, zone)
            zx, zy, zw, zh = zone
            cu = (vw.umin + vw.umax) / 2; cv = (vw.vmin + vw.vmax) / 2
            ox = zx + zw / 2; oy = zy + zh / 2 + 2

            def T(u, v):
                return ox + (u - cu) / s, oy - (v - cv) / s
            o.append(f'<text x="{zx+2}" y="{zy+4}" font-size="3" font-weight="bold">{html.escape(vw.title)} — éch. 1:{s}</text>')
            for kind, d, st in vw.prims:
                if kind == "rect":
                    (a, b), (c_, e) = T(d[0], d[1]), T(d[2], d[3])
                    x0, x1 = min(a, c_), max(a, c_); y0, y1 = min(b, e), max(b, e)
                    dash = f' stroke-dasharray="{st["dash"][0]},{st["dash"][1]}"' if st["dash"] else ""
                    o.append(f'<rect x="{x0:.2f}" y="{y0:.2f}" width="{max(x1-x0,0.05):.2f}" height="{max(y1-y0,0.05):.2f}" '
                             f'fill="{st["fill"]}" fill-opacity="{st["op"]}" stroke="{st["stroke"]}" stroke-width="{st["sw"]}"{dash}/>')
                    if st["hatch"]:
                        o.append(f'<rect x="{x0:.2f}" y="{y0:.2f}" width="{max(x1-x0,0.05):.2f}" height="{max(y1-y0,0.05):.2f}" fill="url(#h)"/>')
                elif kind == "poly":
                    pts = " ".join(f"{T(u, v)[0]:.2f},{T(u, v)[1]:.2f}" for u, v in d)
                    tag = "polygon" if st["closed"] else "polyline"
                    dash = f' stroke-dasharray="{st["dash"][0]},{st["dash"][1]}"' if st["dash"] else ""
                    o.append(f'<{tag} points="{pts}" fill="{st["fill"]}" fill-opacity="{st["op"]}" stroke="{st["stroke"]}" stroke-width="{st["sw"]}"{dash}/>')
                elif kind == "line":
                    (a, b), (c_, e) = T(d[0], d[1]), T(d[2], d[3])
                    dash = f' stroke-dasharray="{st["dash"][0]},{st["dash"][1]}"' if st["dash"] else ""
                    mk = ' marker-end="url(#af)"' if st["arrow"] else ""
                    o.append(f'<line x1="{a:.2f}" y1="{b:.2f}" x2="{c_:.2f}" y2="{e:.2f}" stroke="{st["stroke"]}" stroke-width="{st["sw"]}"{dash}{mk}/>')
                elif kind == "arc":
                    cu_, cv_, r, a0, a1 = d
                    pts = []
                    for i in range(25):
                        a = math.radians(a0 + (a1 - a0) * i / 24)
                        pts.append(T(cu_ + r * math.cos(a), cv_ + r * math.sin(a)))
                    o.append('<polyline points="' + " ".join(f"{x:.2f},{y:.2f}" for x, y in pts) +
                             f'" fill="none" stroke="{st["stroke"]}" stroke-width="{st["sw"]}" stroke-dasharray="2,1"/>')
                elif kind == "text":
                    a, b = T(d[0], d[1])
                    o.append(f'<text x="{a:.2f}" y="{b:.2f}" font-size="{st["size"]}" text-anchor="{st["anchor"]}" fill="{st["color"]}" '
                             f'dominant-baseline="middle">{html.escape(str(d[2]))}</text>')
                elif kind == "balloon":
                    a, b = T(d[0], d[1])
                    o.append(f'<circle cx="{a:.2f}" cy="{b:.2f}" r="2.6" fill="#fff" stroke="#c0392b" stroke-width="0.3"/>'
                             f'<text x="{a:.2f}" y="{b+0.9:.2f}" font-size="2.6" text-anchor="middle" fill="#c0392b">{d[2]}</text>')
                elif kind == "dim":
                    p0, p1, off, label, horiz = d
                    lab = label or f"{abs(p1-p0):.0f}"
                    if horiz:
                        (a, b), (c_, e) = T(p0, off), T(p1, off)
                        o.append(f'<line x1="{a:.2f}" y1="{b:.2f}" x2="{c_:.2f}" y2="{e:.2f}" stroke="#111" stroke-width="0.15" '
                                 f'marker-start="url(#ar)" marker-end="url(#ar)"/>')
                        o.append(f'<text x="{(a+c_)/2:.2f}" y="{b-0.8:.2f}" font-size="2.2" text-anchor="middle">{lab}</text>')
                    else:
                        (a, b), (c_, e) = T(off, p0), T(off, p1)
                        o.append(f'<line x1="{a:.2f}" y1="{b:.2f}" x2="{c_:.2f}" y2="{e:.2f}" stroke="#111" stroke-width="0.15" '
                                 f'marker-start="url(#ar)" marker-end="url(#ar)"/>')
                        o.append(f'<text x="{a-0.8:.2f}" y="{(b+e)/2:.2f}" font-size="2.2" text-anchor="middle" '
                                 f'transform="rotate(-90 {a-0.8:.2f} {(b+e)/2:.2f})">{lab}</text>')
        o += self.cartouche()
        o.append("</svg>")
        return "\n".join(o)

    def cartouche(self):
        x0, y0 = self.W - 8 - 190, self.H - 8 - 34
        m = self.m
        r = [f'<rect x="{x0}" y="{y0}" width="190" height="34" fill="#fff" stroke="#000" stroke-width="0.4"/>',
             f'<rect x="{x0}" y="{y0}" width="38" height="34" fill="#0f2a3d"/>',
             f'<text x="{x0+19}" y="{y0+14}" font-size="7" font-weight="bold" fill="#fff" text-anchor="middle" letter-spacing="0.6">RIPOSE</text>',
             f'<text x="{x0+19}" y="{y0+20}" font-size="1.9" fill="#cfe3ef" text-anchor="middle">EXPERIENCE YOUR BEST SLEEP</text>',
             f'<text x="{x0+19}" y="{y0+28}" font-size="2" fill="#cfe3ef" text-anchor="middle">Industrial Engineering</text>',
             f'<text x="{x0+41}" y="{y0+6}" font-size="3.6" font-weight="bold">{html.escape(m.name)}</text>',
             f'<text x="{x0+41}" y="{y0+12}" font-size="3.2">{html.escape(self.title)}</text>',
             f'<text x="{x0+41}" y="{y0+18}" font-size="2.3">Plan n° {self.doc}-{m.key}-{self.num:02d} · Rév. {REV} · {DATE} · Format A3 · cotes en mm</text>',
             f'<text x="{x0+41}" y="{y0+22.5}" font-size="2.1">Référentiel : O = coin ext. avant-droit au sol ; +X avant→arrière ; +Y droite→gauche ; +Z haut</text>',
             f'<text x="{x0+41}" y="{y0+27}" font-size="2.1">Ext. {m.L} × {m.W} × {m.H} · Int. {m.Li} × {m.Wi} × {m.Hi} · sol fini +{m.ff}</text>',
             f'<text x="{x0+41}" y="{y0+31.5}" font-size="2.2" font-weight="bold" fill="#c0392b">STATUT : PRÉCONCEPTION — NON LIBÉRÉ POUR FABRICATION</text>',
             f'<text x="10" y="{self.H-3}" font-size="2.2" fill="#c0392b">{CONF}</text>',
             f'<text x="10" y="13" font-size="2" fill="#555">Encombrements issus du modèle paramétrique industrial/engine/geom.py. Tolérances : voir PDF 03 §Tolérances. '
             f'Sections, assemblages et ancrages : à dimensionner par ingénieur qualifié.</text>']
        # légende catégories
        lx, ly = 10, self.H - 8 - 34
        r.append(f'<rect x="{lx}" y="{ly}" width="96" height="34" fill="#fff" stroke="#000" stroke-width="0.3"/>')
        for i, (k, v) in enumerate(CATNAME.items()):
            cx = lx + 2 + (i % 3) * 32; cy = ly + 3 + (i // 3) * 5.5
            r.append(f'<rect x="{cx}" y="{cy}" width="4" height="3" fill="{COL[k]}" stroke="#333" stroke-width="0.1"/>'
                     f'<text x="{cx+5}" y="{cy+2.4}" font-size="2.1">{k} {v}</text>')
        r.append(f'<text x="{lx+2}" y="{ly+31}" font-size="1.9">⬚ bleu : zone de mouvement · ⬚ rouge : zone de maintenance · hachures : coupé</text>')
        nn = self.notes[:5]
        for i, n in enumerate(nn):
            r.append(f'<text x="110" y="{ly - 3 - (len(nn) - 1 - i) * 4.2:.1f}" font-size="2.1">{html.escape(n)}</text>')
        return r

    def dxf(self, path):
        doc = ezdxf.new("R2010", setup=True)
        doc.units = ezdxf.units.MM
        msp = doc.modelspace()
        for name in list(COL) + ["COUPE", "COTES", "TEXTE", "MOUV", "MAINT", "REPERES", "0"]:
            if name not in doc.layers:
                doc.layers.add(name)
        xoff = 0
        for vw, zone in self.views:
            du = xoff - vw.umin; dv = -vw.vmin
            msp.add_text(vw.title, dxfattribs={"height": 60, "layer": "TEXTE"}).set_placement((du + vw.umin, dv + vw.vmax + 150))
            for kind, d, st in vw.prims:
                lay = st.get("layer", "0")
                if lay not in doc.layers:
                    doc.layers.add(lay)
                if kind == "rect":
                    u0, v0, u1, v1 = d
                    msp.add_lwpolyline([(u0 + du, v0 + dv), (u1 + du, v0 + dv), (u1 + du, v1 + dv), (u0 + du, v1 + dv)], close=True,
                                       dxfattribs={"layer": lay})
                elif kind == "poly":
                    msp.add_lwpolyline([(u + du, v + dv) for u, v in d], close=st["closed"], dxfattribs={"layer": lay})
                elif kind == "line":
                    msp.add_line((d[0] + du, d[1] + dv), (d[2] + du, d[3] + dv), dxfattribs={"layer": lay})
                elif kind == "arc":
                    msp.add_arc((d[0] + du, d[1] + dv), d[2], d[3], d[4], dxfattribs={"layer": lay})
                elif kind == "text":
                    msp.add_text(str(d[2]), dxfattribs={"height": 40, "layer": "TEXTE"}).set_placement((d[0] + du, d[1] + dv))
                elif kind == "dim":
                    p0, p1, off, label, horiz = d
                    if horiz:
                        dm = msp.add_linear_dim(base=(p0 + du, off + dv), p1=(p0 + du, off + dv), p2=(p1 + du, off + dv),
                                                dimstyle="EZDXF", dxfattribs={"layer": "COTES"}, override={"dimtxt": 40, "dimasz": 30})
                    else:
                        dm = msp.add_linear_dim(base=(off + du, p0 + dv), p1=(off + du, p0 + dv), p2=(off + du, p1 + dv), angle=90,
                                                dimstyle="EZDXF", dxfattribs={"layer": "COTES"}, override={"dimtxt": 40, "dimasz": 30})
                    dm.render()
            xoff += (vw.umax - vw.umin) + 1500
        msp.add_text(CONF, dxfattribs={"height": 50, "layer": "TEXTE"}).set_placement((0, -800))
        doc.saveas(path)


# ---------------------------------------------------------------------------
# Construction des 20 plans
# ---------------------------------------------------------------------------
def tag_dims(m):
    for c in m.comps:
        c._L = m.L; c._W = m.W


def elev(m, view, title, comps=None, dims=True):
    vw = View(title, m)
    p = proj(view, m)
    draw_boxes(vw, m, p, comps or m.comps)
    if dims:
        span = m.W if view in ("front", "rear") else m.L
        vw.dim(0, span, -250, horiz=True)
        level_dims(vw, m, span + 200)
    return vw


def plan_view(m, title, z_cut, filt=None, motion=False, maint=False, door_arc=True, dims=True, label=True):
    vw = View(title, m)
    comps = [c for c in m.comps if (not filt or c.cat in filt or c.cat in ("PAR", "STR") and c.code.startswith(("RIP-PAR", "RIP-STR-020", "RIP-STR-040")))]
    p = section(vw, m, "z", z_cut, comps, "top")
    if label:
        for c in comps:
            if c.drawn and c.dx > 0 and c.dy > 0 and c.dz > 0 and c.cat in ("MOB", "THM", "VEN", "ELE", "IOT", "SEC") and (filt is None or c.cat in filt):
                if c.dx > 150 and c.dy > 150:
                    vw.text(c.x + c.dx / 2, c.y + c.dy / 2, c.code.replace("RIP-", ""), size=1.6)
    if motion:
        for c in comps:
            if c.motion:
                mc = Comp("", "", c.cat, *c.motion)
                u0, v0, u1, v1, _, _ = box_rect(p, mc)
                vw.rect(u0, v0, u1, v1, stroke="#2f6f8f", dash=(3, 1.5), sw=0.25, layer="MOUV")
    if maint:
        for c in m.comps:
            if c.maint:
                mc = Comp("", "", c.cat, *c.maint)
                u0, v0, u1, v1, _, _ = box_rect(p, mc)
                vw.rect(u0, v0, u1, v1, stroke="#c0392b", dash=(1.5, 1), sw=0.3, layer="MAINT")
                vw.text(u0 + 40, v1 - 60, "Zone maint.", size=1.6, anchor="start", color="#c0392b")
    if door_arc:
        for c in m.comps:
            if c.code in ("RIP-POR-001", "RIP-POR-010") and c.drawn:
                if c.dy > c.dx:  # porte en face avant/arrière, battant vers l'extérieur
                    sgn = -1 if c.x < m.L / 2 else 1
                    hinge_u = c.x if sgn < 0 else c.x + c.dx
                    hy = c.y
                    vw.arc(hinge_u, hy, c.dy, 90 if sgn < 0 else 0, 180 if sgn < 0 else 90)
                    vw.line(hinge_u, hy, hinge_u + sgn * c.dy, hy, stroke="#2f6f8f", dash=(2, 1), layer="MOUV")
                else:
                    vw.arc(c.x, c.y, c.dx, 270, 180, )
    if dims:
        interior_dims_plan(vw, m)
    return vw


def long_section(m, title, filt=None, flow=False):
    vw = View(title, m)
    yc = m.W / 2 if m.key != "SNOW" else m.W - m.wall - 300
    yc = {"SNOW": m.W - m.wall - 300, "COOL": m.W - m.wall - 300, "MOUNTAIN": m.W - m.wall - 300}.get(m.key, m.W / 2)
    comps = [c for c in m.comps if not filt or c.cat in filt or c.cat in ("PAR", "TOI", "PLN", "STR")]
    section(vw, m, "y", yc, comps, "right")
    vw.dim(0, m.L, -250)
    vw.dim(m.wall, m.L - m.wall, m.ff + 60, label=f"{m.Li} int.")
    level_dims(vw, m, m.L + 200)
    if flow:
        add_flow(vw, m, "right")
    vw.text(m.L / 2, m.H + 150, f"Plan de coupe Y = {yc:.0f}", size=2)
    return vw


def trans_section(m, title, filt=None, flow=False):
    vw = View(title, m)
    xc = m.L / 2
    comps = [c for c in m.comps if not filt or c.cat in filt or c.cat in ("PAR", "TOI", "PLN", "STR")]
    section(vw, m, "x", xc, comps, "front")
    vw.dim(0, m.W, -250)
    vw.dim(m.wall, m.W - m.wall, m.ff + 60, label=f"{m.Wi} int.")
    level_dims(vw, m, m.W + 200)
    vw.text(m.W / 2, m.H + 150, f"Plan de coupe X = {xc:.0f}", size=2)
    return vw


def add_flow(vw, m, view):
    sup = next((c for c in m.comps if c.code == "RIP-VEN-003"), None)
    exh = next((c for c in m.comps if c.code == "RIP-VEN-004"), None)
    if not sup or not exh:
        return
    p = proj(view, m)
    su, sv, _ = p(sup.x + sup.dx / 2, sup.y, sup.z)
    eu, ev, _ = p(exh.x + exh.dx / 2, exh.y, exh.z)
    mid = (m.ff + m.ceiling) / 2
    pts = [(su, sv), (su + 150, mid + 300), ((su + eu) / 2, m.ff + 700), (eu - 150, mid), (eu, ev)]
    for (a, b), (c_, d) in zip(pts, pts[1:]):
        vw.line(a, b, c_, d, stroke="#1f77b4", sw=0.4, dash=(3, 1.5), layer="VEN", arrow=True)
    vw.text(su, sv + 120, "Air neuf filtré (insufflation basse vitesse)", size=1.8, color="#1f77b4", anchor="start")
    vw.text(eu, ev + 120, "Extraction → rejet", size=1.8, color="#1f77b4", anchor="end")


def cable_routes(m, title):
    vw = plan_view(m, title, m.ff + 1000, filt=("ELE", "IOT", "SEC"), dims=False, label=False, door_arc=False)
    src = next((c for c in m.comps if c.code == "RIP-ELE-001"), None)
    if not src:
        return vw
    sx, sy = src.x + src.dx / 2, src.y + src.dy / 2
    # chemin principal : corniche (Y = W - t - 70) ou axe
    yc = m.W - m.wall - 70
    vw.line(m.wall, yc, m.L - m.wall, yc, stroke="#f0ad4e", sw=0.6, layer="ELE")
    vw.text(m.L / 2, yc - 60, "Chemin de câbles principal en corniche (puissance / commande / communication séparés)", size=1.7)
    for c in m.comps:
        if c.cat in ("ELE", "IOT", "SEC", "VEN", "THM", "POR") and c.drawn and c.dx > 0 and c is not src and c.code not in ("RIP-ELE-010", "RIP-POR-001", "RIP-POR-002"):
            cx, cy = c.x + c.dx / 2, c.y + c.dy / 2
            col = {"SEC": "#e2231a", "IOT": "#8e6bbf"}.get(c.cat, "#f0ad4e")
            vw.line(cx, cy, cx, yc, stroke=col, sw=0.25, dash=(2, 1), layer=c.cat)
            vw.text(cx, cy - 35, c.code.replace("RIP-", ""), size=1.5, color=col)
    vw.line(sx, sy, sx, yc, stroke="#000", sw=0.5, layer="ELE")
    vw.text(sx, sy + 50, "Coffret ELE", size=1.8)
    interior_dims_plan(vw, m)
    return vw


def exploded(m, title):
    vw = View(title, m)
    big = max(m.L, m.W)
    offs = {"roof": (0, 0, 1100 + 0.15 * m.H), "chassis": (0, 0, -900), "floor": (0, 0, -450), "door": (-1300, 0, 0),
            "tech": (0, 0, 500), "furn": (0, 0, 0), "walls": (0, 0, 0), "ext": (-600, -600, 0)}
    codes = []
    for c in m.comps:
        if c.drawn and c.dx > 0 and c.code not in codes and not c.code.startswith("RIP-HUB"):
            codes.append(c.code)
    balloons = {code: i + 1 for i, code in enumerate(codes)}
    iso_boxes(vw, [c for c in m.comps if c.code != "RIP-TOI-002"], offs=offs, balloons=balloons)
    return vw, balloons


def build_sheets(m: Model):
    tag_dims(m)
    S = []
    def sheet(n, title, views, notes=()):
        sh = Sheet(m, n, title)
        if len(views) == 1:
            sh.add(views[0], (10, 16, 400, 228))
        elif len(views) == 2:
            sh.add(views[0], (10, 16, 200, 228)); sh.add(views[1], (210, 16, 200, 228))
        sh.notes = list(notes)
        S.append(sh)
        return sh
    ext = [c for c in m.comps if c.cat not in ("MOB",)]
    sheet(1, "Vue de face (côté porte) cotée", [elev(m, "front", "Vue de face", ext)], ["Porte : ouverture vers l'extérieur — sortie libre mécanique."])
    sheet(2, "Vue arrière cotée", [elev(m, "rear", "Vue arrière", ext)])
    sheet(3, "Vue latérale gauche", [elev(m, "left", "Vue latérale gauche", ext)])
    sheet(4, "Vue latérale droite", [elev(m, "right", "Vue latérale droite", ext)])
    top = View("Vue de dessus", m); draw_boxes(top, m, proj("top", m), m.comps); interior_dims_plan(top, m)
    sheet(5, "Vue de dessus", [top])
    bot = View("Vue de dessous", m)
    draw_boxes(bot, m, proj("bottom", m), [c for c in m.comps if c.cat in ("STR", "PLN")])
    bot.dim(0, m.L, -250); bot.dim(0, m.W, m.L + 250, horiz=False)
    sheet(6, "Vue de dessous (pieds, châssis, fourreaux)", [bot], ["Pieds : positions à confirmer par calcul de descente de charges."])
    sheet(7, "Coupe longitudinale", [long_section(m, "Coupe longitudinale A-A")])
    sheet(8, "Coupe transversale", [trans_section(m, "Coupe transversale B-B")])
    iso = View("Vue isométrique (extérieur)", m); iso_boxes(iso, m.comps)
    isoi = View("Isométrie intérieure (toiture, paroi gauche et avant masquées)", m)
    iso_boxes(isoi, [c for c in m.comps if c.cat not in ("TOI",) and not (c.code.startswith("RIP-PAR-001") or c.code == "RIP-PAR-004")])
    sheet(9, "Vues isométriques", [iso, isoi])
    ex, balloons = exploded(m, "Vue éclatée numérotée")
    sh = sheet(10, "Vue éclatée numérotée", [ex])
    # nomenclature des repères en note
    sh.notes = [", ".join(f"{n}:{c.replace('RIP-','')}" for c, n in list(balloons.items())[i:i + 14]) for i in range(0, min(len(balloons), 56), 14)]
    sheet(11, "Plan du châssis", [plan_view(m, "Châssis — vue de dessus", m.z_feet + max(m.z_chassis, 1) / 2, filt=("STR",), door_arc=False, label=False),
                                   long_section(m, "Châssis — coupe longitudinale", filt=("STR",))],
          ["Profilés, soudures, ancrages : à dimensionner et valider par ingénieur structure."])
    sheet(12, "Plan du plancher", [plan_view(m, "Plancher — coupe horizontale Z = sol fini + 10", m.ff + 10, filt=("PLN", "MOB"), door_arc=True)],
          ["Revêtement R10/R11 remonté en plinthe à gorge ; seuil ≤ 20 mm."])
    sheet(13, "Plan des parois", [plan_view(m, "Parois — coupe horizontale Z = sol fini + 1000", m.ff + 1000, filt=("PAR", "VIT", "POR"), label=False),
                                   trans_section(m, "Parois — coupe transversale", filt=("PAR",))],
          [f"Composition : {m.wall_type[:90]}"])
    tv = View("Toiture — vue de dessus", m)
    draw_boxes(tv, m, proj("top", m), [c for c in m.comps if c.cat in ("TOI", "VEN", "STR")])
    interior_dims_plan(tv, m)
    sheet(14, "Plan de toiture", [tv, long_section(m, "Toiture — coupe", filt=("TOI", "VEN"))], [f"Composition : {m.roof_type[:90]}"])
    sheet(15, "Plan d'implantation du mobilier", [plan_view(m, "Mobilier — Z = sol fini + 600 (zones de mouvement en tireté bleu)", m.ff + 600,
                                                            filt=("MOB", "ELE", "IOT", "SEC"), motion=True)])
    dv = plan_view(m, "Porte — coupe horizontale Z = sol fini + 1000 (débattement)", m.ff + 1000, filt=("POR", "VIT", "IOT", "SEC"), motion=True)
    df = elev(m, "front", "Porte — élévation extérieure", [c for c in m.comps if c.cat in ("POR", "VIT", "IOT", "SEC", "PAR", "STR")])
    sheet(16, "Plan de la porte", [dv, df], ["Sortie libre : béquille/barre mécanique, sans clé, énergie ni réseau.", "Effort d'ouverture cible ≤ 50 N (à tester)."])
    sheet(17, "Plan des équipements techniques", [plan_view(m, "Équipements — Z = plafond − 100", m.ceiling - 100 if m.key not in ("SNOW", "COOL", "MOUNTAIN") else m.ff + 1300,
                                                            filt=("THM", "VEN", "ELE", "IOT", "SEC"), maint=True),
                                                  long_section(m, "Équipements — coupe longitudinale", filt=("THM", "VEN", "ELE", "IOT", "SEC"))])
    sheet(18, "Plan des passages de câbles (tracé de principe)", [cable_routes(m, "Cheminements câbles — principe")],
          ["Séparation physique puissance 230 V / TBTS 24 V / communication.", "Tracé de principe : à détailler par l'électricien."])
    sheet(19, "Plan de ventilation", [long_section(m, "Ventilation — coupe longitudinale (flux d'air)", filt=("VEN", "THM"), flow=True),
                                      plan_view(m, "Ventilation — plan au plafond", m.ceiling - 20, filt=("VEN", "THM"), door_arc=False)])
    sheet(20, "Plan des interfaces de maintenance", [plan_view(m, "Maintenance — zones d'intervention (tireté rouge)", m.ff + 1000, maint=True, motion=True)],
          ["Accès technique par l'extérieur ou trappe — personnel autorisé, cabine hors service."])
    return S


def build_hub_sheets(m):
    tag_dims(m)
    S = []
    top = View("Implantation MOUNTAIN HUB — vue de dessus", m)
    draw_boxes(top, m, proj("top", m), m.comps, label=False)
    for c in m.comps:
        top.text(c.x + c.dx / 2, c.y + c.dy / 2, c.name[:34], size=1.7)
    top.dim(0, m.L, -400); top.dim(0, m.W, m.L + 400, horiz=False)
    top.dim(2600, 5000, m.L + 200, horiz=False)
    sh = Sheet(m, 1, "Plan d'implantation"); sh.add(top, (10, 16, 400, 228)); S.append(sh)
    sh.notes = ["6 cabines MOUNTAIN 2600 × 1800 portes sur couloir ; 2 issues opposées.", "Implantation à adapter au site : vent, neige, accès secours."]
    iso = View("Isométrie MOUNTAIN HUB", m); iso_boxes(iso, m.comps)
    sh = Sheet(m, 2, "Vue isométrique"); sh.add(iso, (10, 16, 400, 228)); S.append(sh)
    fr = elev(m, "front", "Élévation pignon avant", m.comps, dims=False); fr.dim(0, m.W, -300)
    sh = Sheet(m, 3, "Élévation"); sh.add(fr, (10, 16, 400, 228)); S.append(sh)
    return S


def five_cabins_layout():
    """Implantation de 5 cabines ONE en ligne dans un hall (gabarit d'implantation)."""
    from geom import one
    m = one("R")
    vw = View("Implantation de 5 cabines ONE (hall intérieur) — gabarit", m)
    for i in range(5):
        y0 = i * (m.W + 100)
        for c in m.comps:
            if c.drawn and c.dx > 0 and c.dy > 0 and c.dz > 0:
                cc = Comp(c.code, c.name, c.cat, c.x, c.y + y0, c.z, c.dx, c.dy, c.dz)
                u0, v0, u1, v1, _, _ = box_rect(proj("top", m), cc)
        # contour + débattement de porte
        vw.rect(0, y0, m.L, y0 + m.W, fill="#d9d4c7", stroke="#333", sw=0.3)
        vw.rect(m.wall, y0 + m.wall, m.L - m.wall, y0 + m.W - m.wall, fill="#fff", stroke="#999", sw=0.15)
        vw.rect(1000 - 80 - 960 + 900, y0 + (m.W - 720) / 2, m.L - m.wall - 80, y0 + (m.W + 720) / 2, fill="#5c9e5c", stroke="#333", sw=0.15, opacity=0.6)
        vw.arc(0, y0 + 62, 820, 90, 180)
        vw.text(m.L / 2, y0 + m.W / 2, f"ONE n°{i+1}", size=2.2)
    tot = 5 * m.W + 4 * 100
    vw.rect(-1800, -300, 0, tot + 300, stroke="#2f6f8f", dash=(3, 2), sw=0.3)
    vw.text(-900, tot / 2, "Circulation ≥ 1800 (débattement portes 820 + passage ≥ 900)", size=1.8, rot=90)
    vw.rect(m.L, -300, m.L + 800, tot + 300, stroke="#c0392b", dash=(1.5, 1), sw=0.3)
    vw.text(m.L + 400, tot / 2, "Zone maintenance arrière 800", size=1.8)
    vw.dim(0, tot, m.L + 1100, horiz=False)
    vw.dim(-1800, m.L + 800, -600, label=f"{m.L + 2600} emprise totale")
    sh = Sheet(m, 21, "Implantation de cinq cabines", doc="PLN-03")
    sh.add(vw, (10, 16, 400, 228))
    sh.notes = ["Joint de dilatation / acoustique 100 mm entre cabines.", "Emprise : 5 × 1000 + 4 × 100 = 5400 mm × 4600 mm (avec circulation et maintenance)."]
    return sh


def write_all(outdir, models):
    os.makedirs(os.path.join(outdir, "svg"), exist_ok=True)
    os.makedirs(os.path.join(outdir, "dxf"), exist_ok=True)
    index = []
    for m in models:
        sheets = build_hub_sheets(m) if m.key == "HUB" else build_sheets(m)
        for sh in sheets:
            name = f"{sh.doc}-{m.key}-{sh.num:02d}"
            open(os.path.join(outdir, "svg", name + ".svg"), "w").write(sh.svg())
            sh.dxf(os.path.join(outdir, "dxf", name + ".dxf"))
            index.append((name, m.key, sh.title))
    sh = five_cabins_layout()
    name = "PLN-03-ONE-21"
    open(os.path.join(outdir, "svg", name + ".svg"), "w").write(sh.svg())
    sh.dxf(os.path.join(outdir, "dxf", name + ".dxf"))
    index.append((name, "ONE", sh.title))
    return index


if __name__ == "__main__":
    import sys
    from geom import all_models
    out = sys.argv[1] if len(sys.argv) > 1 else "../out/plans"
    idx = write_all(out, all_models())
    print(len(idx), "plans")
