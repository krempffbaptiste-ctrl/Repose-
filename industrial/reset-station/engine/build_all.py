"""Régénère tous les livrables. Les rendus (plus d'une heure sur 4 cœurs) ne sont refaits qu'avec --rendus."""
import subprocess, sys
S = ["feasibility.py", "patterns.py", "cad.py", "plans.py"]+(["assets.py", "render.py"] if "--rendus" in sys.argv else [])+["annotate.py", "xlsx_out.py", "dossier.py", "complet.py", "dossier.py --atelier", "complet.py --atelier", "check.py"]
for s in S: print("==", s, flush=True); subprocess.run([sys.executable, *s.split()], check=True)
