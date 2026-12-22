"""Liste les tuiles et photos presentes, pour que la page sache quoi demander."""
import json, os
d = os.path.dirname(os.path.abspath(__file__)) + "/../data"
l = [{"k": k, "n": f.rsplit(".", 1)[0]} for k in "tp" for f in sorted(os.listdir(d + ("/b" if k == "t" else "/p"))) if f.endswith((".json", ".webp"))]
open(f"{d}/inventaire.json", "w").write("[\n" + ",\n".join(map(json.dumps, l)) + "\n]"); print(len(l), "fichiers")
