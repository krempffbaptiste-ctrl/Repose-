"""Génère src/club/geo.ts depuis les contours officiels (geo.api.gouv.fr, france-geojson/IGN).
Usage : python3 build-geo.py arrondissements.json paca.geojson > ../src/club/geo.ts"""
import json, math, sys
def merc(lo, la): return math.radians(lo), math.log(math.tan(math.pi/4+math.radians(la)/2))
def simp(p, e):
    if len(p) < 3: return p
    (x1,y1),(x2,y2) = p[0],p[-1]; L = math.hypot(x2-x1,y2-y1); m=0; k=0
    for i in range(1,len(p)-1):
        x,y=p[i]; d = abs((y2-y1)*x-(x2-x1)*y+x2*y1-y2*x1)/L if L else math.hypot(x-x1,y-y1)
        if d>m: m,k=d,i
    return simp(p[:k+1],e)[:-1]+simp(p[k:],e) if m>e else [p[0],p[-1]]
def ringpath(r, box, W, e):
    x0,y0=merc(box[0],box[1]); x1,y1=merc(box[2],box[3]); s=W/(x1-x0)
    q=[((merc(*c[:2])[0]-x0)*s,(y1-merc(*c[:2])[1])*s) for c in r]
    h=len(q)//2; q=simp(q[:h+1],e)[:-1]+simp(q[h:],e)
    return "" if len(q)<4 else "M"+"L".join(f"{x:.1f} {y:.1f}" for x,y in q[:-1])+"Z"
def path(g, box, W, e):
    polys = g["coordinates"] if g["type"]=="MultiPolygon" else [g["coordinates"]]
    return "".join(ringpath(p[0],box,W,e) for p in polys)
def size(box,W):
    x0,y0=merc(box[0],box[1]); x1,y1=merc(box[2],box[3]); return round((y1-y0)*W/(x1-x0))
sys.setrecursionlimit(20000)
M=[5.262,43.205,5.475,43.352]; P=[4.15,42.93,7.78,45.17]
a=json.load(open(sys.argv[1])); p=json.load(open(sys.argv[2]))
print("// Généré par scripts/build-geo.py — contours geo.api.gouv.fr et IGN (Licence Ouverte)")
print("export type Box = [number, number, number, number];")
for n,box,rows in (("marseille",M,[(x["nom"].replace("Marseille ","").replace(" Arrondissement",""),x["contour"]) for x in a]),("paca",P,[(f["properties"]["nom"],f["geometry"]) for f in p["features"]])):
    print(f"export const {n} = "+json.dumps({"box":box,"w":800,"h":size(box,800),"areas":[{"name":k,"d":path(g,box,800,.9)} for k,g in rows]},ensure_ascii=False)+" as {box:Box;w:number;h:number;areas:{name:string;d:string}[]};")
print("""const merc = (lon: number, lat: number) => [lon * Math.PI / 180, Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360))] as const;
export function project(lon: number, lat: number, box: Box, w: number) {
  const [x0] = merc(box[0], box[1]); const [x1, y1] = merc(box[2], box[3]); const [x, y] = merc(lon, lat); const s = w / (x1 - x0);
  const r = (n: number) => Math.round(n * 10) / 10; // arrondi : rendu identique serveur et navigateur
  return [r((x - x0) * s), r((y1 - y) * s)] as const;
}""")
