"""Contrôle de cohérence des livrables produits (relit les fichiers, ne fait pas confiance aux scripts)."""
import csv, json, math, sys
import ezdxf, pymupdf, trimesh, cadquery as cq
from openpyxl import load_workbook
from PIL import Image
from shapely.geometry import Polygon
from content import *
from feasibility import R, FOLD
from annotate import VIEW
bad = []
def ok(c, t): print(("ok   " if c else "ÉCHEC"), t); c or bad.append(t)
wb = load_workbook(OUT/"nomenclature"/"RESET-STATION_Nomenclature.xlsx", data_only=True); ws = wb["Nomenclature"]
rows = {r[0]: r for r in ws.iter_rows(min_row=5, values_only=True) if r[0]}; tot = [r for r in ws.iter_rows(min_row=5, values_only=True) if r[1] == "TOTAL"][0]
ok(list(rows) == [p[0] for p in PARTS], "classeur : 32 références dans l'ordre")
ok(all((rows[p[0]][5], rows[p[0]][6]) == ((p[4] or (None, None))[0], (p[4] or (None, None))[1]) and rows[p[0]][7] == p[5] for p in PARTS), "classeur : dimensions et quantités")
ok(abs(tot[11]-mass_total()) < .5 and tot[11] <= 800, f"masse recalculée {tot[11]:.0f} g")
ok(not [c for s in wb for r in s.iter_rows(values_only=True) for c in r if isinstance(c, str) and c.startswith("#")], "classeur : aucune erreur de formule")
b = [r for r in wb["Budget prototype"].iter_rows(min_row=5, values_only=True) if r[0] == "TOTAL"][0]; ok(abs(b[5]-B_TOTAL) < .02 and b[5] <= 1000, f"budget {b[5]:.2f} €")
c = list(csv.reader(open(OUT/"nomenclature"/"RESET-STATION_Nomenclature.csv", encoding="utf-8-sig"), delimiter=";")); ok([r[0] for r in c[1:]] == [p[0] for p in PARTS], "CSV : mêmes références")
for p in PARTS:
    if p[3] in MAT:
        f = list((OUT/"dxf").glob(p[0]+"_*.dxf")); d = ezdxf.readfile(f[0]); pl = [e for e in d.modelspace().query("LWPOLYLINE") if e.dxf.layer == "COUPE"]; x = Polygon(pl[0].get_points("xy"))
        w, h = x.bounds[2]-x.bounds[0], x.bounds[3]-x.bounds[1]; ok(abs(w-p[4][0]) < .1 and abs(h-p[4][1]) < .1 and abs(x.area/1e6-part_area_m2(p)) < 2e-4, f"DXF {p[0]} : {w:.0f} x {h:.0f}")
s = cq.importers.importStep(str(OUT/"cad"/"RESET-STATION_pliee.step")); ok(all(q.isValid() for q in s.solids().vals()), "STEP pliée : solides valides")
for f in ("RS-32_tirette", "GAB-01_angle-R25-bordure", "GAB-02_plis"): ok(trimesh.load(OUT/"cad"/f"{f}.stl").is_watertight and (OUT/"cad"/f"{f}.3mf").stat().st_size > 0, f"{f} : STL fermé, 3MF présent")
ok(max(R["fold"][k]["X"] for k in R["fold"]) <= 300 and max(R["fold"][k]["Y"] for k in R["fold"]) <= 200 and R["t_loaded"] <= 80, "encombrement plié")
d = pymupdf.open(OUT/"plans"/"RESET-STATION_Plans_A3.pdf"); t = " ".join(p.get_text() for p in d); ok(len(d) == 15 and all(p[0] in t for p in PARTS), "plans : 15 planches, 32 repères cités")
ok(all(q[0] in " ".join(x[0] for x in TESTS) for q in [("E-02",), ("E-06",), ("E-10",), ("E-12",)]), "essais cités par les plans")
V = list(VIEW)+["10_situation_apres_seance", "11B_black_edition_ferme", "11C_light_edition_ferme", "11B_black_edition_ouverte", "11C_light_edition_ouverte"]
for v in V:
    f = OUT/"renders"/f"{v}.png"; ok(f.exists() and Image.open(f).width >= 2400, f"rendu {v}")
f = OUT/"dossier"/"RESET-STATION_Dossier-technique.pdf"; d = pymupdf.open(f); t = "\n".join(p.get_text() for p in d); toc = [x[1] for x in d.get_toc()]
ok(len(toc) == 12 and all(p[0] in t for p in PARTS) and f"{L} x {W}" in t and "@@P" not in " ".join(toc), "dossier : 12 sections, 32 références")
print("BILAN :", "tout est cohérent" if not bad else f"{len(bad)} écart(s)"); sys.exit(bool(bad))
