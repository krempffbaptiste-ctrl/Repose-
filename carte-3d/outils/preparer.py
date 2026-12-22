"""Prepare les donnees IGN pour la carte 3D.
Usage : python3 preparer.py <dossier contenant batiment.json, dem.bil, zone_d_activite_ou_d_interet.json> <dossier de sortie>
Source : IGN Geoplateforme (BD TOPO, RGE ALTI, BD ORTHO), Licence Ouverte 2.0."""
import io, json, math, os, subprocess, sys, time
import numpy as np
from PIL import Image
src, out = sys.argv[1:3]
S, W, N, E = 43.281, 5.348, 43.306, 5.392
KX, KZ = 111320 * math.cos(math.radians((S + N) / 2)), 111100
LX, LZ = (E - W) * KX, (N - S) * KZ
def loc(p): return ((p[0] - W) * KX - LX / 2, (N - p[1]) * KZ - LZ / 2)

# Photo aerienne, 4 x 4 tuiles, chaque tuile verifiee
im = Image.new("RGB", (4096, 3200))
for j in range(4):
    for i in range(4):
        b = f"{N-(N-S)*(j+1)/4},{W+(E-W)*i/4},{N-(N-S)*j/4},{W+(E-W)*(i+1)/4}"
        u = f"https://data.geopf.fr/wms-r/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&STYLES=&CRS=EPSG:4326&BBOX={b}&LAYERS=HR.ORTHOIMAGERY.ORTHOPHOTOS&WIDTH=1024&HEIGHT=800&FORMAT=image/png"
        for k in range(6):
            try:
                t = Image.open(io.BytesIO(subprocess.run(["curl", "-sS", "-f", "-m", "40", u], capture_output=True).stdout)).convert("RGB"); break
            except Exception as e: err = e; time.sleep(1 + 2 * k)
        else: raise SystemExit(f"tuile {i},{j}: {err}")
        im.paste(t, (i * 1024, j * 800))
im.save(f"{out}/marseille.jpg", quality=84, optimize=True)

dem = np.fromfile(f"{src}/dem.bil", "<f4").reshape(400, 512)
def h(x, z):
    c = min(511, max(0, int((x / LX + .5) * 512))); r = min(399, max(0, int((z / LZ + .5) * 400)))
    return float(dem[r, c])
rows = [json.dumps({"z": np.round(r * 10).astype(int).tolist()}, separators=(",", ":")) for r in dem]
open(f"{out}/relief.json", "w").write("[\n" + ",\n".join(rows) + "\n]")

def simp(p, tol=.35):
    if len(p) < 3: return p
    (ax, ay), (bx, by) = p[0], p[-1]; L = math.hypot(bx - ax, by - ay)
    d = [abs((bx-ax)*(ay-y)-(ax-x)*(by-ay))/L if L > .01 else math.hypot(x-ax, y-ay) for x, y in p]
    k = max(range(len(p)), key=d.__getitem__)
    return simp(p[:k+1], tol)[:-1] + simp(p[k:], tol) if d[k] > tol else [p[0], p[-1]]
def ring(r):
    p = simp([loc(c) for c in r])[:-1]
    a = sum(p[i-1][0]*p[i][1] - p[i][0]*p[i-1][1] for i in range(len(p))) / 2
    return p, abs(a)
res = []; skipped = 0
for f in json.load(open(f"{src}/batiment.json")):
    q = f["properties"]
    if q["etat_de_l_objet"] != "En service": skipped += 1; continue
    H = q.get("hauteur") or 4
    for poly in f["geometry"]["coordinates"]:
        rs = [ring(r) for r in poly]
        if len(rs[0][0]) < 3 or rs[0][1] < 6: skipped += 1; continue
        rs = [rs[0]] + [r for r in rs[1:] if len(r[0]) > 2 and r[1] > 4]
        g = [h(*p) for p in rs[0][0]]; sol = q.get("altitude_minimale_sol"); sol = min(g) if sol is None else sol
        res.append({"b": round(min(min(g), sol) - 1, 1), "t": round(max(sol + H, min(g) + 2), 1), "k": {"Industriel, agricole ou commercial": 1, "Eglise": 2, "Chapelle": 2, "Monument": 2, "Fort, blockhaus, casemate": 2}.get(q["nature"], 0),
                    "r": [[round(v * 10) for p in r for v in p] for r, _ in rs]})
open(f"{out}/batiments.json", "w").write("[\n" + ",\n".join(json.dumps(r, separators=(",", ":")) for r in res) + "\n]")

lieux = {}
for f in json.load(open(f"{src}/zone_d_activite_ou_d_interet.json")):
    q = f["properties"]; n = q.get("toponyme")
    if not n or q.get("fictif"): continue
    r = f["geometry"]["coordinates"][0][0]; x, z = loc([sum(c[0] for c in r)/len(r), sum(c[1] for c in r)/len(r)])
    if abs(x) < LX/2 and abs(z) < LZ/2: lieux.setdefault(n, {"nom": n, "type": q["nature"], "x": round(x), "z": round(z)})
open(f"{out}/lieux.json", "w").write("[\n" + ",\n".join(json.dumps(v, ensure_ascii=False) for v in lieux.values()) + "\n]")
print("batiments", len(res), "ecartes", skipped, "lieux", len(lieux), "taille", LX, LZ)
for v in lieux.values():
    if any(s in v["nom"] for s in ("Garde", "Mucem", "Major", "Pharo", "Charles", "Charit", "Victor")): print(v)
x, z = loc([5.37115, 43.28402]); print("ND garde", x, z, h(x, z), [r for r in res if any(abs(r["r"][0][i]/10-x) < 25 and abs(r["r"][0][i+1]/10-z) < 25 for i in range(0, len(r["r"][0]), 2))][:6])
