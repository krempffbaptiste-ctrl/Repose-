"""PDF unique : dossier + rendus pleine page + patrons 1:1 + fichiers de fabrication en pièces jointes."""
import io, sys
import fitz
from PIL import Image
from params import *
F = "/usr/share/fonts/opentype/inter/Inter-"; REG, BOLD = F+"Regular.otf", F+"SemiBold.otf"
NAVY, INK, SOFT = (.078, .165, .259), (.145, .157, .173), (.4, .44, .48)
VUES = [("01_exterieur_ferme", "Vue 1. Station fermée"), ("02_station_ouverte", "Vue 2. Station ouverte"), ("03_vue_aerienne_90", "Vue 3. Vue aérienne à 90°"), ("04_vue_profil", "Vue 4. Profil droit"),
        ("05_vue_face", "Vue 5. Face"), ("06_vue_arriere", "Vue 6. Arrière"), ("07_vue_eclatee", "Vue 7. Vue éclatée"), ("08A_clean_surface", "Vue 8A. Surface propre"), ("08B_clean_storage", "Vue 8B. Rangement propre"),
        ("08C_wet_storage", "Vue 8C. Rangement humide"), ("08D_accessory_storage", "Vue 8D. Accessoires"), ("09A_fixation_sac_humide", "Vue 9A. Attache du sac humide"), ("09B_fixation_fermeture", "Vue 9B. Sangle et passant"),
        ("09C_face_sol", "Vue 9C. Face sol"), ("10_situation_apres_seance", "Vue 10. Après une séance"), ("11B_black_edition_ferme", "V02 Black Edition, fermée"), ("11B_black_edition_ouverte", "V02 Black Edition, ouverte"),
        ("11C_light_edition_ferme", "V03 Light Edition, fermée"), ("11C_light_edition_ouverte", "V03 Light Edition, ouverte")]
JOINTS = [("nomenclature", "Nomenclature et budget"), ("dxf", "Patrons et placements pour la découpe, 1:1, en mm"), ("cad", "Modèles 3D : STEP, STL, 3MF")]
AT = "--atelier" in sys.argv
if AT: JOINTS = JOINTS[1:]                                          # le classeur contient les prix
def t(p, x, y, s, size=10, font=REG, color=INK): p.insert_text((x, y), s, fontsize=size, fontfile=font, fontname="IB" if font == BOLD else "IR", color=color)
def main():
    out = fitz.open((OUT/"_draft"/"html_atelier" if AT else OUT/"dossier")/"RESET-STATION_Dossier-technique.pdf"); toc = out.get_toc(); n0 = len(out); W, H = out[1].rect.width, out[1].rect.height
    a = len(out)+1                                                   # A. rendus
    for i, (n, leg) in enumerate(VUES, 1):
        im = Image.open(OUT/"renders"/f"{n}.png").convert("RGB"); b = io.BytesIO(); im.thumbnail((1600, 1600) if AT else im.size); im.save(b, "JPEG", quality=74 if AT else 90); p = out.new_page(width=W, height=H)
        p.insert_image(fitz.Rect(28, 28, W-28, H-44), stream=b.getvalue()); t(p, 28, H-22, leg, 10, BOLD, NAVY); s = f"Annexe A, {i} / {len(VUES)}"; t(p, W-28-fitz.Font(fontfile=REG).text_length(s, 8), H-22, s, 8, REG, SOFT)
    pat = fitz.open(OUT/"plans"/"RESET-STATION_Patrons_echelle-1-1.pdf"); c = len(out)+1      # B. patrons
    p = out.new_page(width=W, height=H); t(p, 43, 62, "Annexe B. Patrons à l'échelle 1:1", 22, BOLD, NAVY)
    for i, s in enumerate((f"Les {len(pat)} pages suivantes sont au format réel des pièces, donc plus grandes que l'A4.", "Imprimer sur traceur à 100 %, sans ajustement à la page.", "Mesurer le trait de contrôle de 100 mm sur chaque page avant de couper.", "En cas de doute, le fichier DXF joint fait foi.")): t(p, 43, 98+i*20, s, 12)
    t(p, 43, H-22, "RIPOSE RESET STATION, révision "+REV, 8, REG, SOFT); assert all(q.search_for("100 mm") for q in pat), "trait de contrôle absent"
    out.insert_pdf(pat)
    d = len(out)+1; p = out.new_page(width=W, height=H); t(p, 43, 62, "Annexe C. Fichiers de fabrication joints", 22, BOLD, NAVY)    # C. pièces jointes
    t(p, 43, 88, "Ces fichiers sont enregistrés dans ce PDF. Les ouvrir depuis le volet « Pièces jointes » d'un lecteur PDF sur ordinateur, par exemple Adobe Acrobat Reader ou Firefox.", 9.5)
    y0 = 122
    for (k, titre), x in zip(JOINTS, (43, 300, 560)):
        y = y0; t(p, x, y, titre, 10, BOLD, NAVY); y += 18
        for f in sorted((OUT/k).iterdir()):
            out.embfile_add(f.name, f.read_bytes(), filename=f.name, desc=titre); t(p, x, y, f.name, 7.6); y += 14.5
    t(p, 43, H-22, "RIPOSE RESET STATION, révision "+REV, 8, REG, SOFT)
    s = out[1]                                                       # sommaire
    for i, (l, titre, n) in enumerate((("A", "Rendus en pleine page", a), ("B", "Patrons à l'échelle 1:1", c), ("C", "Fichiers de fabrication joints", d))):
        y = 400+i*26; t(s, 43, y, l, 11); t(s, 71, y, titre, 11); t(s, 395, y, str(n), 11); s.insert_link({"kind": fitz.LINK_GOTO, "from": fitz.Rect(43, y-12, 408, y+5), "page": n-1})
    out.set_toc(toc+[[1, "A. Rendus en pleine page", a], [1, "B. Patrons à l'échelle 1:1", c], [1, "C. Fichiers de fabrication joints", d]]); out.set_metadata({"title": "RIPOSE RESET STATION, dossier complet", "author": "RIPOSE EQUIPMENT"})
    f = OUT/"dossier"/f"RESET-STATION_Dossier-{'atelier' if AT else 'complet'}.pdf"; out.subset_fonts(); out.save(f, garbage=4, deflate=True)
    v = fitz.open(f)                                                 # relecture
    for k, _ in JOINTS:
        for g in (OUT/k).iterdir(): assert v.embfile_get(g.name) == g.read_bytes(), g
    for i in range(len(pat)): assert v[c+i].rect == pat[i].rect
    print("OK", f, len(v), "pages, dossier", n0, ", joints", v.embfile_count(), ",", f.stat().st_size//1024, "Ko")
if __name__ == "__main__": main()
