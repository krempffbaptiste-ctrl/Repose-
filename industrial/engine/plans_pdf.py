"""Assemble toutes les planches SVG en un PDF VECTORIEL A3 paysage (dossier de plans)."""
import os, glob, json, subprocess
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "out")
order = ["ONE", "ONE-C", "ONE-XL", "ONE-T", "SNOW", "COOL", "MOUNTAIN", "ACCESS", "RECOVERY", "HUB"]
files = sorted(glob.glob(os.path.join(OUT, "plans", "svg", "*.svg")), key=lambda f: (order.index(os.path.basename(f).split("-")[2] if os.path.basename(f).split("-")[2] in order else "ONE") if True else 0, f))
def key(f):
    b = os.path.basename(f)[:-4]; parts = b.split("-")
    mk = "-".join(parts[2:-1]); return (order.index(mk) if mk in order else 99, b)
files = sorted(files, key=key)
pages = []
for f in files:
    s = open(f, encoding="utf-8").read().replace('width="420mm" height="297mm"', 'width="420mm" height="296mm"')
    pages.append(f'<div class="p">{s}</div>')
html = ('<!doctype html><html><head><meta charset="utf-8"><style>@page{size:420mm 297mm;margin:0}body{margin:0}'
        '.p{width:420mm;height:297mm;page-break-after:always;overflow:hidden}</style></head><body>' + "".join(pages) + "</body></html>")
hp = os.path.join(OUT, "_html", "plans.html"); os.makedirs(os.path.dirname(hp), exist_ok=True)
open(hp, "w", encoding="utf-8").write(html)
js = os.path.join(OUT, "_html", "plans_pdf.js")
open(js, "w").write("const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage();"
                    f"await p.goto('file://{hp}');await p.pdf({{path:'{os.path.join(OUT, 'plans', 'RIPOSE_BEC_Dossier_de_plans_A3.pdf')}',"
                    "width:'420mm',height:'297mm',printBackground:true,margin:{top:0,bottom:0,left:0,right:0}});await b.close();})();")
subprocess.run(["node", js], check=True, cwd=os.path.dirname(os.path.abspath(__file__)))
print(len(files), "planches")
