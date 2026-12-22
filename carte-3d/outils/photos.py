"""Photos aeriennes IGN (BD ORTHO 20 cm) : python3 outils/photos.py marseille nice ...
Vue d'ensemble par tuile z14 (0,85 m/px) et detail par quart z16 (0,21 m/px) sur le centre."""
import io, math, os, re, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
ici = os.path.dirname(os.path.abspath(__file__)); out = f"{ici}/../data/p"; os.makedirs(out, exist_ok=True)
src = open(f"{ici}/villes.mjs").read(); T = 2 * math.pi * 6378137
def prendre(a):
    z, x, y, px, q = a; nom = f"{out}/{z}-{x}-{y}.webp"
    if os.path.exists(nom): return 0
    c = T / 2 ** z; b = f"{x*c-T/2},{T/2-(y+1)*c},{(x+1)*c-T/2},{T/2-y*c}"
    u = f"https://data.geopf.fr/wms-r/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&STYLES=&CRS=EPSG:3857&BBOX={b}&LAYERS=HR.ORTHOIMAGERY.ORTHOPHOTOS&WIDTH={px}&HEIGHT={px}&FORMAT=image/jpeg"
    for k in range(6):
        try:
            d = subprocess.run(["curl", "-sSf", "-m", "50", u], capture_output=True).stdout
            assert d[-2:] == b"\xff\xd9", "image coupee"
            im = Image.open(io.BytesIO(d)); im.load(); im.convert("RGB").save(nom + ".tmp", "WEBP", quality=q, method=4); os.replace(nom + ".tmp", nom); return os.path.getsize(nom)
        except Exception as e: err = e; time.sleep(1 + 2 * k)
    print("ECHEC", a, err, flush=True); return 0
for v in sys.argv[1:]:
    lat, lng = map(float, re.search(rf'"?{v}"?: \[([-\d.]+), ([-\d.]+)\]', src).groups())
    fx = lambda z: (lng + 180) / 360 * 2 ** z; fy = lambda z: (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * 2 ** z
    X, Y = round(fx(14)) - 1, round(fy(14)) - 1; cx, cy = round(fx(16)), round(fy(16))
    L = [(14, X + i, Y + j, 2048, 74) for i in (0, 1) for j in (0, 1)] + [(16, x, y, 2048, 68) for x in range(cx - 3, cx + 3) for y in range(cy - 3, cy + 3) if X * 4 <= x < X * 4 + 8 and Y * 4 <= y < Y * 4 + 8]
    with ThreadPoolExecutor(4) as p: t = sum(p.map(prendre, L))
    print(v, len(L), "images", round(t / 1e6, 1), "Mo", flush=True)
