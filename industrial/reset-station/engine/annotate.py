"""Vues repérées : rendus + bulles RS-xx placées sur les ancres 3D projetées -> out/renders/reperes/*.jpg"""
import json, sys
from PIL import Image, ImageDraw, ImageFont
from params import *
RD = OUT/"renders"; F = "/usr/share/fonts/opentype/inter/Inter-"
NAMES = {p[0]: p[1] for p in PARTS}; NAMES.update({"D1": "Compartiment téléphone", "D2": "Compartiment clés", "D3": "Petits objets"}); NAMES["RS-09"] = "Fermeture à glissière"; NAMES["RS-24"] = "Garniture auto-agrippante"
VIEW = {  # vue : pièces réellement visibles
 "01_exterieur_ferme": "01 22 25 26 30 27", "02_station_ouverte": "01 02 04 07 08 09 11 12 16 17 20 21 22 23 26 27 28 30",
 "03_vue_aerienne_90": "01 02 04 07 08 09 11 12 16 17 21 22 23 26 27 28 30 32", "04_vue_profil": "01 03 17 20 22 23 26", "05_vue_face": "01 07 11 12 17 23 27",
 "06_vue_arriere": "07 09 11 12 16 17 21 22 23 26 27", "07_vue_eclatee": "01 02 03 04 05 06 07 08 09 10 11 12 13 14 16 17 19 21 22 23 27 28 30 32",
 "08A_clean_surface": "02 04 27 28 07 11 12 01", "08B_clean_storage": "07 08 09 32 28 30 26 22 21 16 04", "08C_wet_storage": "17 18 20 21 16 23 04", "08D_accessory_storage": "11 D1 D2 D3 12 13 14 15 16 01",
 "09A_fixation_sac_humide": "16 20 21", "09B_fixation_fermeture": "01 22 25 27 30", "09C_face_sol": "01 03 22 25 26 27 30"}
MOVE = {("02_station_ouverte", "RS-30"): (.486, .376), ("01_exterieur_ferme", "RS-30"): (0.574, 0.309), ("01_exterieur_ferme", "RS-01"): (0.489, 0.461), ("09B_fixation_fermeture", "RS-30"): (0.894, 0.08), ("09B_fixation_fermeture", "RS-01"): (0.754, 0.26), ("09C_face_sol", "RS-30"): (0.455, 0.577), ("08A_clean_surface", "RS-07"): (0.718, 0.2), ("03_vue_aerienne_90", "RS-30"): (0.533, 0.473), ("08C_wet_storage", "RS-16"): (0.783, 0.412), ("08C_wet_storage", "RS-21"): (0.803, 0.419), ("08C_wet_storage", "RS-20"): (0.747, 0.405), ("08C_wet_storage", "RS-04"): (0.657, 0.745), ("08C_wet_storage", "RS-18"): (0.683, 0.15),
 ("07_vue_eclatee", "RS-30"): (.502, .272), ("07_vue_eclatee", "RS-16"): (.714, .380), ("07_vue_eclatee", "RS-10"): (.22, .42), ("07_vue_eclatee", "RS-22"): (.302, .475), ("07_vue_eclatee", "RS-27"): (.199, .62), ("08D_accessory_storage", "RS-16"): (.555, .40), ("08D_accessory_storage", "RS-11"): (.31, .60), ("08D_accessory_storage", "D1"): (.40, .56)}   # corrections d'ancre éventuelles {(vue, ref): (x, y)}
def run(name):
    im = Image.open(RD/f"{name}.png").convert("RGB"); A = json.loads((RD/f"{name}.json").read_text()); W0, H0 = im.size; k = 2400/W0
    pad = int(W0*(.30 if name[:2] in ("04", "05", "06", "08", "09") and name != "09C_face_sol" else .235)); big = name[:2] in ("04", "05", "06", "08", "09") and name != "09C_face_sol"; fs = int((46 if big else 30)/k); ft = ImageFont.truetype(F+"SemiBold.otf", fs); fr_ = ImageFont.truetype(F+"Regular.otf", int(fs*.86)); th = int(H0*.10) if H0 < W0*.5 else 0
    out = Image.new("RGB", (W0+2*pad, H0), "white"); out.paste(im, (pad, 0)); d = ImageDraw.Draw(out)
    refs = [r if r[0] == "D" else "RS-"+r for r in VIEW[name].split()]; pts = []
    for r in refs:
        x, y = MOVE.get((name, r), A.get(r, (9, 9))[:2])
        if 0 < x < 1 and 0 < y < 1: pts.append((r, pad+x*W0, y*H0))
        else: print("hors cadre", name, r)
    pts.sort(key=lambda t: t[1]); n = len(pts); half = (n+1)//2
    for side, grp in (("l", pts[:half]), ("r", pts[half:])):
        grp.sort(key=lambda t: t[2]); m = len(grp); gap = min(H0*(.165 if big else .13), H0*.92/max(m, 1)); bl = []
        for i, g in enumerate(grp):                      # écart minimal avec déplacement minimal (régression isotone)
            bl.append([g[2]-i*gap, 1])
            while len(bl) > 1 and bl[-2][0] > bl[-1][0]: v, c = bl.pop(); bl[-1] = [(bl[-1][0]*bl[-1][1]+v*c)/(bl[-1][1]+c), bl[-1][1]+c]
        z = [v for v, c in bl for _ in range(c)]; ys = [min(max(v, H0*.05), H0*.95-gap*(m-1))+i*gap for i, v in enumerate(z)]
        for (r, x, y), yy in zip(grp, ys):
            xe = pad-14/k if side == "l" else pad+W0+14/k
            d.line([(xe, yy), (x, y)], fill="white", width=max(2, int(7/k))); d.line([(xe, yy), (x, y)], fill="#142A42", width=max(1, int(2.6/k)))
            q = 7/k; d.ellipse([x-q, y-q, x+q, y+q], fill="#142A42", outline="white", width=max(1, int(2/k)))
            words = NAMES[r].split(); ls = [""]; mw = pad-46/k
            for w in words:
                if fr_.getlength((ls[-1]+" "+w).strip()) > mw: ls.append(w)
                else: ls[-1] = (ls[-1]+" "+w).strip()
            an = "ra" if side == "l" else "la"; tx = pad-24/k if side == "l" else pad+W0+24/k; y0 = yy-(fs*1.15+len(ls)*fs*1.05)/2
            d.text((tx, y0), r, font=ft, fill="#142A42", anchor=an)
            for i, l in enumerate(ls): d.text((tx, y0+fs*1.2+i*fs*1.05), l, font=fr_, fill="#25282C", anchor=an)
    o = RD/"reperes"; o.mkdir(exist_ok=True); out.save(o/f"{name}.jpg", quality=90)
if __name__ == "__main__":
    for v in sys.argv[1:] or VIEW:
        if (RD/f"{v}.png").exists(): run(v)
