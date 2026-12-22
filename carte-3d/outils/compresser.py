"""Compresse les tuiles : data/t/X-Y.json -> data/b/X-Y.bin (gzip), environ trois fois plus leger a charger."""
import gzip, os
from concurrent.futures import ProcessPoolExecutor
d = os.path.dirname(os.path.abspath(__file__)) + "/../data"
def un(f):
    o = gzip.compress(open(f"{d}/t/{f}", "rb").read(), 9, mtime=0); open(f"{d}/b/{f[:-5]}.bin", "wb").write(o); return len(o)
if __name__ == "__main__":
    os.makedirs(d + "/b", exist_ok=True); l = sorted(f for f in os.listdir(d + "/t") if f.endswith(".json"))
    with ProcessPoolExecutor() as p: print(len(l), "tuiles", round(sum(p.map(un, l)) / 1e6, 1), "Mo")
