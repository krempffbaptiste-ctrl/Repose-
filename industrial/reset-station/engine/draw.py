"""Bibliothèque de dessin technique A3 (ReportLab) : cadre, cartouche, vues à l'échelle, cotes, repères."""
import math
from reportlab.pdfgen import canvas
from reportlab.lib.units import mm
from reportlab.lib.colors import HexColor
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from params import *
F = "/usr/share/fonts/truetype/liberation/LiberationSans-"
pdfmetrics.registerFont(TTFont("R", F+"Regular.ttf")); pdfmetrics.registerFont(TTFont("Bd", F+"Bold.ttf"))
NAVY, ANT, GREY, RED, BLUE, GREEN = "#142A42", "#25282C", "#7A828A", "#B3261E", "#1F5FA8", "#2E7D4F"
FILL = {"M1": "#C9D3DE", "M2": "#D9DADB", "M3": "#EAF1F5", "M4": "#B9BEC3", "T": "#8E969E"}
A3 = (420, 297)

class Sheet:
    total = 0
    def __init__(s, c, num, title, scale, legend=(), size=A3):
        s.c, s.num = c, num; s.w, s.h = size; c.setPageSize((s.w*mm, s.h*mm)); c.saveState(); c.scale(mm, mm)
        c.setLineWidth(.5); c.setStrokeColor(HexColor(NAVY)); c.rect(10, 10, s.w-20, s.h-20)
        W0 = 180; x = s.w-10-W0; c.rect(x, 10, W0, 30); c.setLineWidth(.2)
        for yy in (20, 30): c.line(x, yy, x+W0, yy)
        for xx in (62, 105, 135): c.line(x+xx, 10, x+xx, 20)
        c.line(x+135, 20, x+135, 40)
        s.t(x+3, 33, "RIPOSE EQUIPMENT   RESET STATION, First Edition", 3.4, b=1, col=NAVY); s.t(x+3, 23.2, title, 4.2, b=1)
        s.t(x+138, 36.6, "Plan n°", 2, col=GREY); s.t(x+138, 32, f"RS-PL-{num:02d}", 4, b=1)
        s.t(x+138, 27, "Échelle (A3)", 2, col=GREY); s.t(x+138, 22, scale, 3.6, b=1)
        s.t(x+3, 16.8, "Unités / tolérances", 2, col=GREY); s.t(x+3, 12.4, "mm ; voir RS-PL-13", 2.9)
        s.t(x+65, 16.8, "Date", 2, col=GREY); s.t(x+65, 12.4, DATE, 2.9); s.t(x+108, 16.8, "Révision", 2, col=GREY); s.t(x+108, 12.4, REV+" (prototype)", 2.9)
        s.t(x+138, 16.8, "Statut", 2, col=GREY); s.t(x+138, 12.4, "Pour consultation atelier", 2.9)
        if legend:
            y = 35
            for i, (k, tx) in enumerate(legend):
                xx = 14+(i//4)*55; yy = y-(i % 4)*6.2; s.style(k); c.line(xx, yy+1, xx+11, yy+1); c.setDash(); s.t(xx+13, yy, tx, 2.5)
    def style(s, k):
        c = s.c; c.setDash()
        w, col, d = dict(cut=(.45, "#000000", None), thin=(.18, "#333333", None), sew=(.25, RED, (1.6, .9)), fold=(.22, BLUE, (4, 1, .6, 1)), pos=(.22, GREEN, None), hid=(.2, "#555555", (1.4, .8)), dim=(.13, "#222222", None), axis=(.13, "#777777", (6, 1, 1, 1)), seal=(.7, "#5E8FB5", None), tape=(.5, ANT, None))[k]
        c.setLineWidth(w); c.setStrokeColor(HexColor(col)); 
        if d: c.setDash(*d) if len(d) == 1 else c.setDash(list(d))
    def t(s, x, y, tx, sz=2.6, b=0, col="#111111", al="l", rot=0):
        c = s.c; c.saveState(); c.translate(x, y); c.rotate(rot); c.setFillColor(HexColor(col)); c.setFont("Bd" if b else "R", sz)
        (c.drawString if al == "l" else c.drawCentredString if al == "c" else c.drawRightString)(0, 0, str(tx)); c.restoreState()
    def note(s, x, y, lines, sz=2.7, lead=1.45, w=None):
        for l in lines:
            b = l.startswith("*"); l = l.lstrip("*"); cur = ""
            words = l.split(" ") if w else [l]
            for wd in words:
                if w and pdfmetrics.stringWidth(cur+" "+wd, "Bd" if b else "R", sz) > w: s.t(x, y, cur, sz, b); y -= sz*lead; cur = wd
                else: cur = (cur+" "+wd).strip()
            s.t(x, y, cur, sz, b); y -= sz*lead
        return y
    def table(s, x, y, cols, rows, sz=2.5, rh=5, head=True):
        c = s.c
        for i, r in enumerate(rows):
            if i == 0 and head: c.setFillColor(HexColor(NAVY)); c.rect(x, y-rh, sum(cols), rh, stroke=0, fill=1)
            c.setDash(); c.setLineWidth(.12); c.setStrokeColor(HexColor("#9AA3AB")); xx = x
            for w, v in zip(cols, r):
                c.rect(xx, y-rh, w, rh); z = sz
                while pdfmetrics.stringWidth(str(v), "R", z) > w-2 and z > 1.7: z -= .1
                s.t(xx+1.2, y-rh+(rh-z*.7)/2, v, z, b=(i == 0 and head), col="#FFFFFF" if i == 0 and head else "#111111"); xx += w
            y -= rh
        return y
    def end(s): s.c.restoreState(); s.c.showPage()

class View:
    """k = mm papier par mm réel ; (ox, oy) = position papier de l'origine modèle."""
    def __init__(s, sh, ox, oy, k, title=None, tx=0, ty=0):
        s.s, s.ox, s.oy, s.k = sh, ox, oy, k
        if title: sh.t(ox+tx, oy+ty, title, 3.2, b=1, col=NAVY)
    def p(s, x, y): return s.ox+x*s.k, s.oy+y*s.k
    def line(s, k, *pts):
        s.s.style(k); c = s.s.c; q = [s.p(*a) for a in pts]; pa = c.beginPath(); pa.moveTo(*q[0]); [pa.lineTo(*a) for a in q[1:]]; c.drawPath(pa); c.setDash()
    def poly(s, k, pts, fill=None):
        c = s.s.c; s.s.style(k); q = [s.p(*a) for a in pts]; pa = c.beginPath(); pa.moveTo(*q[0]); [pa.lineTo(*a) for a in q[1:]]; pa.close()
        if fill: c.setFillColor(HexColor(fill))
        c.drawPath(pa, fill=1 if fill else 0); c.setDash()
    def rect(s, k, x, y, w, h, fill=None): s.poly(k, [(x, y), (x+w, y), (x+w, y+h), (x, y+h)], fill)
    def _arrow(s, x, y, a):
        c = s.s.c; c.setFillColor(HexColor("#222222")); pa = c.beginPath(); pa.moveTo(x, y)
        for d in (.16, -.16): pa.lineTo(x-1.9*math.cos(a+d), y-1.9*math.sin(a+d))
        pa.close(); c.drawPath(pa, fill=1, stroke=0)
    def dim(s, a, b, off, tx=None, sz=2.6):
        """cote horizontale ou verticale entre points modèle ; off = décalage papier (signé)."""
        c = s.s.c; (x0, y0), (x1, y1) = s.p(*a), s.p(*b); s.s.style("dim"); L_ = None
        if abs(b[1]-a[1]) < 1e-6:
            v = abs(b[0]-a[0]); y = y0+off; g = math.copysign(1, off); c.line(x0, y0+g, x0, y+g); c.line(x1, y1+g, x1, y+g); c.line(x0, y, x1, y)
            w = abs(x1-x0); tx = tx if tx is not None else fr(v)
            if w > 7: s._arrow(max(x0, x1), y, 0); s._arrow(min(x0, x1), y, math.pi)
            else:
                for xx, a_ in ((min(x0, x1), 0), (max(x0, x1), math.pi)): s._arrow(xx, y, a_)
            tw = pdfmetrics.stringWidth(str(tx), "R", sz)
            s.s.t((x0+x1)/2 if tw < w+1 else max(x0, x1)+1.5+tw/2, y+.8, tx, sz, al="c")
        else:
            v = abs(b[1]-a[1]); x = x0+off; g = math.copysign(1, off); c.line(x0+g, y0, x+g, y0); c.line(x1+g, y1, x+g, y1); c.line(x, y0, x, y1)
            w = abs(y1-y0); tx = tx if tx is not None else fr(v)
            for yy, a_ in ((max(y0, y1), math.pi/2), (min(y0, y1), -math.pi/2)): s._arrow(x, yy, a_ if w > 7 else -a_)
            tw = pdfmetrics.stringWidth(str(tx), "R", sz)
            s.s.t(x-.8, (y0+y1)/2 if tw < w+1 else max(y0, y1)+1.5+tw/2, tx, sz, al="c", rot=90)
    def ball(s, x, y, ref, dx, dy, r=4.0):
        """repère de pièce : bulle au bout d'une ligne ; dx,dy en mm papier."""
        c = s.s.c; X, Y = s.p(x, y); bx, by = X+dx, Y+dy; d = math.hypot(dx, dy) or 1; s.s.style("dim"); c.setLineWidth(.18); c.line(X, Y, bx-dx/d*r, by-dy/d*r)
        c.setFillColor(HexColor("#111111")); c.circle(X, Y, .5, fill=1, stroke=0); c.setFillColor(HexColor("#FFFFFF")); c.setStrokeColor(HexColor(NAVY)); c.setLineWidth(.3); c.circle(bx, by, r, fill=1)
        s.s.t(bx, by-.95, ref, 2.7, b=1, col=NAVY, al="c")
    def txt(s, x, y, t, sz=2.6, **k): X, Y = s.p(x, y); s.s.t(X, Y, t, sz, **k)
    def lead(s, x, y, t, dx, dy, sz=2.6):
        X, Y = s.p(x, y); c = s.s.c; s.s.style("dim"); c.line(X, Y, X+dx, Y+dy); e = 3 if dx >= 0 else -3; c.line(X+dx, Y+dy, X+dx+e, Y+dy); s._arrow(X, Y, math.atan2(-dy, -dx))
        s.s.t(X+dx+e*1.3, Y+dy-.9, t, sz, al="l" if dx >= 0 else "r")

def fr(v):
    v = round(float(v), 1); return str(int(v)) if v == int(v) else str(v).replace(".", ",")
