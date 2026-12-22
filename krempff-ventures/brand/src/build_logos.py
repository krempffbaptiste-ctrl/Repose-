"""Génère les logos vectoriels KREMPFF VENTURES (texte converti en tracés, police Archivo, licence OFL).
Usage : python3 build_logos.py  (nécessite fonttools + brotli et `npm install` dans ../../site)"""
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
HERE = Path(__file__).parent; OUT = HERE.parent / "logo"
SRC = HERE.parents[1] / "site/node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2"
NIGHT, WHITE, SILVER = "#0B1B33", "#FFFFFF", "#B8C1CC"

def font(wdth, wght):
    f = TTFont(SRC); axes = {a.axisTag for a in f["fvar"].axes}
    return instantiateVariableFont(f, {k: v for k, v in {"wdth": wdth, "wght": wght}.items() if k in axes})
BOLD, REG = font(125, 700), font(125, 400)

def text(f, s, x, y, size, tracking, fill):
    gs, cmap, upm = f.getGlyphSet(), f.getBestCmap(), f["head"].unitsPerEm
    k = size / upm; d = []
    for ch in s:
        g = gs[cmap[ord(ch)]]; pen = SVGPathPen(gs, ntos=lambda v: f"{v:.2f}".rstrip("0").rstrip("."))
        g.draw(TransformPen(pen, (k, 0, 0, -k, x, y))); d.append(pen.getCommands()); x += g.width * k + tracking
    return f'<path fill="{fill}" d="{"".join(d)}"/>', x - tracking

def mark(bar, vee, x=0, y=0, s=1.0):
    """K = I + V : la barre porte, le V de Ventures (couché) ouvre vers la droite."""
    pts = [(96,0),(68,0),(26,48),(68,96),(96,96),(54,48)]
    p = " ".join(f"{x+a*s:g},{y+b*s:g}" for a, b in pts)
    return f'<rect x="{x:g}" y="{y:g}" width="{18*s:g}" height="{96*s:g}" fill="{bar}"/><polygon points="{p}" fill="{vee}"/>'

def svg(w, h, body, title="KREMPFF VENTURES", bg=None):
    r = f'<rect width="{w:g}" height="{h:g}" fill="{bg}"/>' if bg else ""
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w:g} {h:g}" role="img" aria-label="{title}"><title>{title}</title>{r}{body}</svg>\n'

for name, ink, vee, sub in [("bleu-nuit", NIGHT, "#7D8A9B", NIGHT), ("blanc", WHITE, SILVER, SILVER), ("monochrome", "#000000", "#000000", "#000000")]:
    (OUT/f"symbole-{name}.svg").write_text(svg(96, 96, mark(ink, vee)))
    t1, e1 = text(BOLD, "KREMPFF", 124, 47, 58, 2, ink); t2, e2 = text(REG, "VENTURES", 125, 96, 38, 0, sub)
    # VENTURES est justifié sur la largeur de KREMPFF
    t2, e2 = text(REG, "VENTURES", 125, 96, 38, (e1 - e2) / 7, sub)
    (OUT/f"logo-horizontal-{name}.svg").write_text(svg(e1 + 1, 97, mark(ink, vee) + t1 + t2))
    a, ea = text(BOLD, "KREMPFF VENTURES", 0, 150, 26, 2, ink)
    (OUT/f"logo-vertical-{name}.svg").write_text(svg(ea, 156, mark(ink, vee, ea/2 - 48) + a))
(OUT/"icone-app.svg").write_text(svg(192, 192, mark(WHITE, SILVER, 51, 48), bg=NIGHT))
site = HERE.parents[1]/"site/src/app"
site.mkdir(parents=True, exist_ok=True)
(site/"icon.svg").write_text((OUT/"icone-app.svg").read_text())
