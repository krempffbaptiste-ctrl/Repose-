"""Export CAO : STEP (AP214, via OpenCascade/CadQuery), STL (maillage), OpenSCAD (.scad paramétrique),
FreeCAD (macro Python .FCMacro). Les solides sont les ENCOMBREMENTS (boîtes) du modèle geom.py :
maquette numérique d'implantation, pas un modèle de détail de fabrication."""
import os, sys
import cadquery as cq
from geom import all_models, MAIN

HDR = ("RIPOSE x BEC — maquette d'encombrement — {name} — Rév. A — 2026-12-15\n"
       "DOCUMENT CONFIDENTIEL — RIPOSE — DOSSIER DE PRÉCONCEPTION DESTINÉ À BEC — NON LIBÉRÉ POUR FABRICATION\n"
       "Unités : mm. Référentiel : O = coin ext. avant-droit au sol ; +X avant→arrière ; +Y droite→gauche ; +Z haut.")

RGB = {"STR": (0.48, 0.53, 0.58), "PAR": (0.85, 0.83, 0.78), "PLN": (0.73, 0.66, 0.56), "TOI": (0.79, 0.81, 0.84),
       "POR": (0.18, 0.44, 0.56), "VIT": (0.62, 0.83, 0.9), "THM": (0.85, 0.33, 0.31), "VEN": (0.36, 0.75, 0.87),
       "ELE": (0.94, 0.68, 0.31), "IOT": (0.56, 0.42, 0.75), "SEC": (0.89, 0.14, 0.1), "MOB": (0.36, 0.62, 0.36)}


def solids(m):
    for i, c in enumerate(m.comps):
        if c.drawn and c.dx > 0 and c.dy > 0 and c.dz > 0:
            yield i, c


def export(m, outdir):
    os.makedirs(outdir, exist_ok=True)
    asm = cq.Assembly(name=f"RIPOSE_{m.key}")
    for i, c in solids(m):
        b = cq.Workplane("XY").box(c.dx, c.dy, c.dz, centered=False).translate((c.x, c.y, c.z))
        r, g, bl = RGB.get(c.cat, (0.7, 0.7, 0.7))
        asm.add(b, name=f"{i:03d}_{c.code}", color=cq.Color(r, g, bl))
    step = os.path.join(outdir, f"RIPOSE_{m.key}_encombrement.step")
    asm.save(step, exportType="STEP")
    comp = asm.toCompound()
    cq.exporters.export(cq.Workplane().add(comp), os.path.join(outdir, f"RIPOSE_{m.key}_encombrement.stl"), tolerance=0.5)
    # maquette 1:20 (STL) : enveloppe extérieure + mobilier seulement
    env = cq.Workplane("XY").box(m.L, m.W, m.H, centered=False)
    env = env.cut(cq.Workplane("XY").box(m.Li, m.Wi, m.H, centered=False).translate((m.wall, m.wall, m.ff)))
    for i, c in solids(m):
        if c.cat == "MOB" and c.x >= 0 and c.y >= 0:
            env = env.union(cq.Workplane("XY").box(c.dx, c.dy, c.dz, centered=False).translate((c.x, c.y, c.z)))
    env = env.val().scale(1 / 20)
    cq.exporters.export(cq.Workplane().add(env), os.path.join(outdir, f"RIPOSE_{m.key}_maquette_1-20.stl"), tolerance=0.05)
    # OpenSCAD
    lines = ["// " + l for l in HDR.format(name=m.name).splitlines()]
    lines += [f"// Paramètres principaux", f"L = {m.L}; W = {m.W}; H = {m.H}; wall = {m.wall}; roof = {m.roof}; ff = {m.ff};",
              "show_cat = [\"STR\",\"PAR\",\"PLN\",\"TOI\",\"POR\",\"VIT\",\"THM\",\"VEN\",\"ELE\",\"IOT\",\"SEC\",\"MOB\"];",
              "module comp(cat, p, s, col) { if (search([cat], show_cat)[0] != []) color(col) translate(p) cube(s); }", ""]
    for i, c in solids(m):
        r, g, bl = RGB.get(c.cat, (0.7, 0.7, 0.7))
        lines.append(f'comp("{c.cat}", [{c.x:.1f}, {c.y:.1f}, {c.z:.1f}], [{c.dx:.1f}, {c.dy:.1f}, {c.dz:.1f}], [{r}, {g}, {bl}]); // {c.code} {c.name[:60]}')
    open(os.path.join(outdir, f"RIPOSE_{m.key}.scad"), "w").write("\n".join(lines) + "\n")
    # FreeCAD macro
    fl = ["# " + l for l in HDR.format(name=m.name).splitlines()]
    fl += ["# Exécuter dans FreeCAD : Macro > Macros… > Exécuter. Crée un document avec un solide par composant.",
           "import FreeCAD as App, Part", f"doc = App.newDocument('RIPOSE_{m.key}')", "def comp(name, p, s, col):",
           "    o = doc.addObject('Part::Box', name)", "    o.Length, o.Width, o.Height = s",
           "    o.Placement.Base = App.Vector(*p)", "    try:\n        o.ViewObject.ShapeColor = col\n    except Exception:\n        pass", ""]
    for i, c in solids(m):
        r, g, bl = RGB.get(c.cat, (0.7, 0.7, 0.7))
        fl.append(f"comp('C{i:03d}_{c.code.replace('-', '_')}', ({c.x:.1f}, {c.y:.1f}, {c.z:.1f}), ({c.dx:.1f}, {c.dy:.1f}, {c.dz:.1f}), ({r}, {g}, {bl}))")
    fl += ["doc.recompute()", f"doc.saveAs(App.getUserAppDataDir() + 'RIPOSE_{m.key}.FCStd')"]
    open(os.path.join(outdir, f"RIPOSE_{m.key}.FCMacro"), "w").write("\n".join(fl) + "\n")


if __name__ == "__main__":
    out = sys.argv[1] if len(sys.argv) > 1 else "../out/cad"
    for m in all_models():
        if m.key in MAIN or m.key.startswith("ONE"):
            export(m, out)
            print("ok", m.key)
