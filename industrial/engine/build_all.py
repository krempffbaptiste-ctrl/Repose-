"""Régénère l'ensemble du dossier : plans, CAO, rendus, Excel, PDF. Usage : python3 build_all.py [--no-cad]"""
import os, sys, glob, subprocess, shutil
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, "..", "out")
sys.path.insert(0, HERE); os.chdir(HERE)
from geom import all_models
import draw, render
draw.write_all(os.path.join(OUT, "plans"), all_models())
render.render_all(os.path.join(OUT, "renders"))
os.makedirs(os.path.join(OUT, "plans", "png"), exist_ok=True)
svgs = sorted(glob.glob(os.path.join(OUT, "plans", "svg", "*.svg")))
subprocess.run(["node", "svg2png.js", "1.4"] + [os.path.abspath(s) for s in svgs], check=True)
for s in svgs:
    p = s[:-4] + ".png"; shutil.move(p, os.path.join(OUT, "plans", "png", os.path.basename(p)))
subprocess.run(["node", "svg2png.js", "1"] + [os.path.abspath(s) for s in glob.glob(os.path.join(OUT, "renders", "*.svg"))], check=True)
if "--no-cad" not in sys.argv:
    import cad
    for m in all_models():
        cad.export(m, os.path.join(OUT, "cad"))
if os.path.exists(os.path.join(HERE, "xlsx_out.py")):
    subprocess.run([sys.executable, "xlsx_out.py"], check=True)
import build_docs
build_docs.main()
import plans_pdf
