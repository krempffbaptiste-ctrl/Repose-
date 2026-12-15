"""Rendus conceptuels SCHÉMATIQUES (non photoréalistes), générés depuis le modèle geom.py :
les proportions sont exactement celles des plans. Sortie SVG + PNG."""
import os, sys, math, random, html
from geom import all_models, one, outdoor, hub, Comp
from draw import View, iso_boxes, iso_p, COL, shade, CONF
import calc

W, H = 1600, 1000


def svg_scene(vw, title, sub, bg=("#dfe9f3", "#f7fafc"), ground="#d9d9d9", deco=None, scale=None, note=None):
    pad = 120
    uw = vw.umax - vw.umin; vh = vw.vmax - vw.vmin
    s = scale or min((W - 2 * pad) / uw, (H - 2 * pad - 80) / vh)
    cu = (vw.umin + vw.umax) / 2; cv = (vw.vmin + vw.vmax) / 2

    def T(u, v):
        return W / 2 + (u - cu) * s, H / 2 + 40 - (v - cv) * s
    o = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" font-family="DejaVu Sans, Arial">',
         f'<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{bg[0]}"/><stop offset="1" stop-color="{bg[1]}"/></linearGradient>'
         '<marker id="af" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#1f77b4"/></marker>'
         '<marker id="ar" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#c0392b"/></marker></defs>',
         f'<rect width="{W}" height="{H}" fill="url(#sky)"/>']
    if deco:
        o += deco(T, s)
    for kind, d, st in vw.prims:
        if kind == "poly":
            pts = " ".join(f"{T(u, v)[0]:.1f},{T(u, v)[1]:.1f}" for u, v in d)
            o.append(f'<polygon points="{pts}" fill="{st["fill"]}" fill-opacity="{st["op"]}" stroke="{st["stroke"]}" stroke-width="0.6"/>')
        elif kind == "line":
            (a, b), (c_, e) = T(d[0], d[1]), T(d[2], d[3])
            mk = ' marker-end="url(#af)"' if st["arrow"] else ""
            dash = f' stroke-dasharray="{st["dash"][0]*3},{st["dash"][1]*3}"' if st["dash"] else ""
            o.append(f'<line x1="{a:.1f}" y1="{b:.1f}" x2="{c_:.1f}" y2="{e:.1f}" stroke="{st["stroke"]}" stroke-width="{st["sw"]*6}"{dash}{mk}/>')
        elif kind == "text":
            a, b = T(d[0], d[1])
            o.append(f'<text x="{a:.1f}" y="{b:.1f}" font-size="{st["size"]*7}" text-anchor="{st["anchor"]}" fill="{st["color"]}">{html.escape(str(d[2]))}</text>')
        elif kind == "balloon":
            a, b = T(d[0], d[1])
            o.append(f'<circle cx="{a:.1f}" cy="{b:.1f}" r="13" fill="#fff" stroke="#c0392b" stroke-width="2"/>'
                     f'<text x="{a:.1f}" y="{b+5:.1f}" font-size="14" text-anchor="middle" fill="#c0392b">{d[2]}</text>')
        elif kind == "rect":
            (a, b), (c_, e) = T(d[0], d[1]), T(d[2], d[3])
            dash = f' stroke-dasharray="{st["dash"][0]*3},{st["dash"][1]*3}"' if st["dash"] else ""
            o.append(f'<rect x="{min(a,c_):.1f}" y="{min(b,e):.1f}" width="{abs(c_-a):.1f}" height="{abs(e-b):.1f}" fill="{st["fill"]}" '
                     f'fill-opacity="{st["op"]}" stroke="{st["stroke"]}" stroke-width="{st["sw"]*6}"{dash}/>')
    o.append(f'<rect x="0" y="0" width="{W}" height="86" fill="#0f2a3d"/>'
             f'<text x="40" y="52" font-size="34" font-weight="bold" fill="#fff" letter-spacing="3">RIPOSE</text>'
             f'<text x="230" y="40" font-size="24" fill="#fff">{html.escape(title)}</text>'
             f'<text x="230" y="68" font-size="16" fill="#cfe3ef">{html.escape(sub)}</text>')
    o.append(f'<text x="40" y="{H-40}" font-size="15" fill="#333">Rendu conceptuel SCHÉMATIQUE généré depuis le modèle paramétrique (proportions = plans PDF 03). '
             f'Non photoréaliste ; ne remplace pas les plans cotés.</text>')
    if note:
        o.append(f'<text x="40" y="{H-62}" font-size="15" fill="#333">{html.escape(note)}</text>')
    o.append(f'<text x="40" y="{H-16}" font-size="13" fill="#c0392b">{CONF}</text></svg>')
    return "\n".join(o)


def ground_poly(T, x0, y0, x1, y1, col):
    pts = [iso_p(x0, y0, 0), iso_p(x1, y0, 0), iso_p(x1, y1, 0), iso_p(x0, y1, 0)]
    return f'<polygon points="{" ".join(f"{T(u, v)[0]:.1f},{T(u, v)[1]:.1f}" for u, v in pts)}" fill="{col}"/>'


def mountains(col="#9fb3c8", snow="#fff", y=420):
    def f(T, s):
        o = [f'<polygon points="0,{y+200} 220,{y-40} 380,{y+80} 600,{y-140} 820,{y+120} 1050,{y-60} 1300,{y+90} 1600,{y-20} 1600,{y+300} 0,{y+300}" fill="{col}"/>']
        if snow:
            o.append(f'<polygon points="560,{y-80} 600,{y-140} 650,{y-75} 620,{y-90}" fill="{snow}"/><polygon points="1010,{y-20} 1050,{y-60} 1095,{y-15}" fill="{snow}"/>')
        return o
    return f


def env_ground(m, col, margin=2500):
    def f(T, s):
        return [ground_poly(T, -margin, -margin, m.L + margin, m.W + margin, col)]
    return f


def combine(*fs):
    def f(T, s):
        o = []
        for g in fs:
            o += g(T, s)
        return o
    return f


def flakes(n=260, seed=3):
    def f(T, s):
        random.seed(seed)
        return [f'<circle cx="{random.uniform(0, W):.0f}" cy="{random.uniform(90, H-80):.0f}" r="{random.uniform(1.5, 4):.1f}" fill="#fff" fill-opacity="0.9"/>' for _ in range(n)]
    return f


def sun(cx=1350, cy=200, r=70, col="#ffb347"):
    def f(T, s):
        o = [f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{col}" fill-opacity="0.95"/>']
        for i in range(12):
            a = i * math.pi / 6
            o.append(f'<line x1="{cx+math.cos(a)*(r+15):.0f}" y1="{cy+math.sin(a)*(r+15):.0f}" x2="{cx+math.cos(a)*(r+45):.0f}" '
                     f'y2="{cy+math.sin(a)*(r+45):.0f}" stroke="{col}" stroke-width="5"/>')
        return o
    return f


def person(x, y, h=1750):
    """Silhouette de référence (1,75 m) en boîtes, pour l'échelle."""
    return [Comp("P", "pers", "MOB", x, y, 0, 250, 400, h * 0.55), Comp("P", "pers", "MOB", x + 25, y + 75, h * 0.55, 200, 250, h * 0.33),
            Comp("P", "pers", "MOB", x + 60, y + 130, h * 0.88, 130, 140, h * 0.12)]


def tag(m):
    for c in m.comps:
        c._L, c._W = m.L, m.W


def render_all(outdir):
    os.makedirs(outdir, exist_ok=True)
    R = {}
    ms = {m.key: m for m in calc.all_calcs()}
    for m in ms.values():
        tag(m)
    pc = {"P": "#555"}

    def save(name, svg):
        open(os.path.join(outdir, name + ".svg"), "w").write(svg)
        R[name] = svg

    one_m = ms["ONE"]
    vw = View("", one_m); iso_boxes(vw, one_m.comps + person(-1400, 300), colors=pc)
    save("R01_ONE_exterieur", svg_scene(vw, "RIPOSE ONE — vue extérieure", "2000 × 1000 × 2300 mm · emprise 2,00 m² · hall intérieur (aéroport, gare)",
                                        deco=env_ground(one_m, "#cfcfcf"), note="Silhouette de référence : 1,75 m."))
    vw = View("", one_m)
    iso_boxes(vw, [c for c in one_m.comps if c.cat != "TOI" and not c.code.startswith("RIP-PAR-001") and c.code != "RIP-PAR-003" and c.code != "RIP-STR-040"])
    for c in one_m.comps:
        if c.code == "RIP-MOB-001" and c.motion:
            mc = Comp("RIP-MOB-001m", "", "MOB", *c.motion)
            u0, v0 = iso_p(mc.x, mc.y, mc.z + 450); u1, v1 = iso_p(mc.x + mc.dx, mc.y, mc.z + 450)
            vw.line(u0, v0, u1, v1, stroke="#2f6f8f", sw=0.5, dash=(3, 1.5))
            vw.text(u0, v0 + 120, "Débattement fauteuil incliné 1750", size=2.4, color="#2f6f8f", anchor="start")
    save("R02_ONE_interieur", svg_scene(vw, "RIPOSE ONE — intérieur (écorché)", "Fauteuil zéro gravité à retour manuel · plénum technique arrière · corniche LED/air",
                                       deco=env_ground(one_m, "#e5e5e5", 800)))
    snow = ms["SNOW"]
    vw = View("", snow); iso_boxes(vw, snow.comps + person(-1600, 1200))
    save("R03_SNOW_station", svg_scene(vw, "RIPOSE SNOW — en station de ski", "2600 × 1800 × 2500 mm · REST BEYOND EXTREMES",
                                       bg=("#bcd3ea", "#eef4fa"), deco=combine(mountains(), env_ground(snow, "#f4f8fb", 4000))))
    sk = calc.snow_sk("C2", 1500) * 0.8
    hs = sk / 2.0 * 1000  # densité neige ~ 2 kN/m³ (hyp.) -> hauteur mm
    layer = Comp("SNOWL", "neige", "TOI", 0, 0, snow.H + 40, snow.L, snow.W, hs)
    vw = View("", snow); iso_boxes(vw, snow.comps + [layer], colors={"SNOWL": "#ffffff"})
    save("R04_SNOW_fortes_chutes", svg_scene(vw, "RIPOSE SNOW — fortes chutes de neige",
                                             f"Couche illustrée : s = {sk:.2f} kN/m² (zone C2, 1500 m, µ1 = 0,8) ≈ {hs:.0f} mm à 2 kN/m³ — calcul de site obligatoire",
                                             bg=("#8ea3b7", "#d9e3ec"), deco=combine(mountains("#7d93a8", "#eef3f7"), env_ground(snow, "#ffffff", 4000), flakes())))
    cool = ms["COOL"]
    vw = View("", cool); iso_boxes(vw, cool.comps + person(-1600, 1200))
    save("R05_COOL_chaleur", svg_scene(vw, "RIPOSE COOL — environnement très chaud", "Ombrière ventilée · climatiseur classe T3 · étude +45 °C / variante +50 °C",
                                       bg=("#f6c98b", "#fff4e0"), deco=combine(sun(), env_ground(cool, "#e8cfa0", 4000))))
    mo = ms["MOUNTAIN"]
    vw = View("", mo); iso_boxes(vw, mo.comps + person(-1600, 1200))
    save("R06_MOUNTAIN_ete", svg_scene(vw, "RIPOSE MOUNTAIN — été (randonnée, trail, VTT)", "Quatre saisons · PAC réversible · 2600 × 1800 × 2500 mm",
                                       bg=("#a9d1f0", "#eef7ff"), deco=combine(mountains("#7fa37a", None), env_ground(mo, "#a8c98f", 4000), sun(1380, 180, 50, "#ffd34d"))))
    vw = View("", mo); iso_boxes(vw, mo.comps + person(-1600, 1200))
    save("R07_MOUNTAIN_hiver", svg_scene(vw, "RIPOSE MOUNTAIN — hiver", "Arrêts de neige · bavette anti-chute de glace au-dessus de la porte",
                                         bg=("#c5d6e6", "#f3f7fb"), deco=combine(mountains(), env_ground(mo, "#f7fafc", 4000))))
    from draw import exploded
    ex, balloons = exploded(one_m, "")
    save("R08_vue_eclatee", svg_scene(ex, "Vue éclatée industrielle — RIPOSE ONE", "Repères = références RIP-xxx (légende : plan PLN-03-ONE-10)"))
    # coupe thermique
    save("R09_coupe_thermique", thermal_section_svg(snow))
    save("R10_coupe_acoustique", acoustic_section_svg(one_m))
    vw = View("", one_m); iso_boxes(vw, [c for c in one_m.comps if c.cat in ("MOB", "PLN")])
    save("R11_mobilier", svg_scene(vw, "Mobilier — RIPOSE ONE", "Fauteuil, tablette rabattable, patère, rangement sac, SOS à portée de main assise", deco=None))
    vw = View("", snow); iso_boxes(vw, [c for c in snow.comps if c.cat in ("THM", "VEN", "ELE", "IOT", "SEC", "PLN") or c.code == "RIP-STR-040"])
    save("R12_compartiment_technique", svg_scene(vw, "Compartiment technique — SNOW / MOUNTAIN / COOL", "Colonne arrière-gauche 450 × 620 mm, accès par porte de service extérieure"))
    vw = View("", one_m); iso_boxes(vw, [c for c in one_m.comps if c.cat in ("POR", "VIT", "IOT", "SEC") and c.x < 200] +
                                     [c for c in one_m.comps if c.code.startswith("RIP-PAR-001")])
    save("R13_systeme_porte", svg_scene(vw, "Système de porte — RIPOSE ONE", "Ouverture vers l'extérieur · béquille mécanique de sortie libre · lecteur QR/NFC · oculus feuilleté"))
    save("R14_nettoyage", cleaning_svg(one_m))
    vw = View("", one_m)
    offs = {"roof": (0, 0, 600), "chassis": (0, 0, -400), "floor": (0, 0, -200), "door": (-600, 0, 0), "tech": (0, 0, 300), "furn": (0, 0, 0), "walls": (0, 0, 0)}
    iso_boxes(vw, [c for c in one_m.comps if c.cat in ("STR", "PAR", "TOI", "PLN", "POR")], offs=offs)
    save("R15_modules_assembles", svg_scene(vw, "Modules assemblés — plateforme commune", "Châssis · cassette plancher · 4 parois · toiture · bloc porte · module technique"))
    # 5 cabines
    vw = View("", one_m); comps = []
    for i in range(5):
        for c in one_m.comps:
            if c.drawn and c.dx > 0:
                cc = Comp(c.code, c.name, c.cat, c.x, c.y + i * 1100, c.z, c.dx, c.dy, c.dz); cc.group = c.group; cc._L, cc._W = one_m.L, one_m.W
                comps.append(cc)
    iso_boxes(vw, comps + person(-1500, 2500))
    save("R16_cinq_cabines", svg_scene(vw, "Implantation de cinq cabines ONE", "Pas de 1100 mm · circulation ≥ 1800 mm côté portes · maintenance 800 mm à l'arrière",
                                       deco=lambda T, s: [ground_poly(T, -2500, -800, 3000, 6300, "#d5d5d5")]))
    hb = ms["HUB"]
    vw = View("", hb); iso_boxes(vw, hb.comps)
    save("R17_MOUNTAIN_HUB", svg_scene(vw, "RIPOSE MOUNTAIN HUB", "6 cabines MOUNTAIN + module de circulation (casiers, racks skis) + local technique",
                                       bg=("#c5d6e6", "#f3f7fb"), deco=combine(mountains(), env_ground(hb, "#f7fafc", 5000))))
    save("R18_chaine_production", production_svg())
    return R


def thermal_section_svg(m):
    w = calc.WALLS["W-OUT"]
    x0, y0, sc = 250, 220, 3.2
    o = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" font-family="DejaVu Sans, Arial"><rect width="{W}" height="{H}" fill="#fff"/>',
         f'<rect x="0" y="0" width="{W}" height="86" fill="#0f2a3d"/><text x="40" y="52" font-size="34" font-weight="bold" fill="#fff" letter-spacing="3">RIPOSE</text>'
         f'<text x="230" y="40" font-size="24" fill="#fff">Coupe thermique — paroi W-OUT (SNOW / MOUNTAIN / COOL)</text>'
         f'<text x="230" y="68" font-size="16" fill="#cfe3ef">Profil de température en régime permanent, Te = −25 °C, Ti = +20 °C (calcul 1D, hors ponts thermiques)</text>']
    cols = {"ALU": "#b0b7bf", "ventil": "#eef6fb", "PIR": "#f3e19a", "air": "#eef6fb", "HPL": "#c9b28f", None: "#888"}
    Te, Ti = -25, 20
    R = []
    for nm, e, mk in w["layers"]:
        r = 0
        if mk in calc.MAT: r = e / 1000 / calc.MAT[mk]["lam"]
        elif mk == "air": r = 0.18
        R.append(r)
    Rtot = 0.13 + 0.13 + sum(r for (nm, e, mk), r in zip(w["layers"], R) if mk != "ventil" and mk not in ("ALU",))
    q = (Ti - Te) / Rtot
    x = x0; T = Te + q * 0.13
    pts = [(x0 - 60, Te), (x, Te)]
    for (nm, e, mk), r in zip(w["layers"], R):
        wpx = max(e * sc, 4)
        o.append(f'<rect x="{x:.0f}" y="{y0}" width="{wpx:.0f}" height="470" fill="{cols.get(mk, "#888")}" stroke="#333" stroke-width="1"/>')
        o.append(f'<text x="{x + wpx/2:.0f}" y="{y0 + 490}" font-size="12" text-anchor="end" transform="rotate(-35 {x + wpx/2:.0f} {y0 + 490})">{html.escape(nm)} ({e:g} mm)</text>')
        if mk not in ("ventil", "ALU"):
            T0 = T; T = T + q * r
            pts.append((x, T0)); pts.append((x + wpx, T))
        else:
            pts.append((x + wpx, T))
        x += wpx
    pts.append((x + 60, Ti))
    ty = lambda t: y0 + 450 - (t - Te) / (Ti - Te) * 420
    o.append('<polyline points="' + " ".join(f"{px:.0f},{ty(t):.0f}" for px, t in pts) + '" fill="none" stroke="#d9534f" stroke-width="4"/>')
    for t in (-25, -10, 0, 10, 20):
        o.append(f'<line x1="{x0-80}" y1="{ty(t):.0f}" x2="{x+80}" y2="{ty(t):.0f}" stroke="#ccc" stroke-dasharray="4,4"/><text x="{x0-90}" y="{ty(t)+5:.0f}" font-size="14" text-anchor="end">{t} °C</text>')
    o.append(f'<text x="{x0-60}" y="{y0-20}" font-size="18">EXTÉRIEUR −25 °C</text><text x="{x+60}" y="{y0-20}" font-size="18" text-anchor="end">INTÉRIEUR +20 °C</text>')
    U = 1 / Rtot
    pw = calc.psat(20) * 0.40
    Td = 243.04 * math.log(pw / 610.94) / (17.625 - math.log(pw / 610.94))
    o.append(f'<g font-size="17"><text x="1000" y="260">R (hors ponts) = {Rtot:.2f} m²K/W → U = {U:.3f} W/m²K</text>'
             f'<text x="1000" y="290">U de projet avec ponts thermiques (×{w["bridge"]}) ≈ {U*w["bridge"]:.2f} W/m²K</text>'
             f'<text x="1000" y="320">Flux : {q:.1f} W/m² · point de rosée intérieur (20 °C, 40 % HR) ≈ {Td:.1f} °C</text>'
             f'<text x="1000" y="350">→ pare-vapeur côté chaud OBLIGATOIRE ; le plan de condensation</text>'
             f'<text x="1000" y="374">potentiel se situe dans le PIR près de la face froide.</text>'
             f'<text x="1000" y="410">Vérification Glaser / WUFI à réaliser par le thermicien.</text></g>')
    o.append(f'<text x="40" y="{H-16}" font-size="13" fill="#c0392b">{CONF}</text></svg>')
    return "\n".join(o)


def acoustic_section_svg(m):
    a = calc.acoustics(m)
    o = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" font-family="DejaVu Sans, Arial"><rect width="{W}" height="{H}" fill="#fff"/>',
         '<defs><marker id="ar" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#c0392b"/></marker></defs>',
         f'<rect x="0" y="0" width="{W}" height="86" fill="#0f2a3d"/><text x="40" y="52" font-size="34" font-weight="bold" fill="#fff" letter-spacing="3">RIPOSE</text>'
         f'<text x="230" y="40" font-size="24" fill="#fff">Coupe acoustique — RIPOSE ONE (chemins de transmission)</text>'
         f'<text x="230" y="68" font-size="16" fill="#cfe3ef">Ordres de grandeur à confirmer par mesures (protocole PDF 05 §Acoustique)</text>']
    X0, Y0, sc = 420, 160, 0.30
    Lx, Hz = m.L * sc, m.H * sc
    o.append(f'<rect x="{X0}" y="{Y0}" width="{Lx}" height="{Hz}" fill="#f3f0ea" stroke="#333" stroke-width="{m.wall*sc}"/>')
    o.append(f'<rect x="{X0 + (m.L-m.wall-900)*sc}" y="{Y0 + m.roof*sc}" width="{900*sc}" height="{180*sc}" fill="#7a8794"/>')
    o.append(f'<text x="{X0 + (m.L-450)*sc}" y="{Y0 + m.roof*sc + 35}" font-size="13" fill="#fff" text-anchor="middle">Ventilateurs EC sur plots</text>')
    o.append(f'<rect x="{X0 + (m.L - m.wall - 80 - 960)*sc}" y="{Y0 + (m.H - m.ff - 1050)*sc}" width="{960*sc}" height="{1050*sc}" fill="#5c9e5c" opacity="0.6"/>')
    paths = [("Bruit aérien hall (65–70 dB(A))", 40, 400, X0 - 5, 420, f"Paroi Rw ≈ {a['Rw_wall']} dB (estim.)"),
             ("Annonces (≈ 80 dB(A) crête)", 40, 300, X0 - 5, 330, f"Porte Rw ≈ {a['Rw_door']} dB (joints + seuil auto)"),
             ("Vibrations sol (roulage, escalators)", 40, 760, X0 + 60, Y0 + Hz + 5, "Plots élastomère sous pieds (à dimensionner)"),
             ("Bouches d'air", X0 + Lx + 200, 170, X0 + Lx - 40, Y0 + 20, f"Silencieux Dn,e ≈ {a['Dn_vent']} dB (hyp.)")]
    for lab, x1, y1, x2, y2, rem in paths:
        o.append(f'<line x1="{x1+250 if x1 < X0 else x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="#c0392b" stroke-width="3" marker-end="url(#ar)"/>')
        o.append(f'<text x="{x1}" y="{y1-12}" font-size="15" fill="#c0392b">{html.escape(lab)}</text><text x="{x1}" y="{y1+22}" font-size="13">{html.escape(rem)}</text>')
    o.append(f'<g font-size="16"><text x="{X0}" y="{Y0+Hz+80}">Isolement global estimé (composite parois + porte + oculus + bouches) : R ≈ {a["R_glob"]:.0f} dB</text>'
             f'<text x="{X0}" y="{Y0+Hz+106}">Niveau intérieur estimé pour 68 dB(A) en hall : ≈ {a["inside_airport"]:.0f} dB(A) — objectif sommeil ≤ 35 dB(A) NON ATTEINT sans renfort</text>'
             f'<text x="{X0}" y="{Y0+Hz+132}">Réverbération estimée (Sabine) : T ≈ {a["T60"]:.2f} s · faux-plafond absorbant αw ≈ 0,8 (hyp.)</text>'
             f'<text x="{X0}" y="{Y0+Hz+158}">Leviers : porte Rw ≥ 35 dB, double joint, paroi à double ossature découplée, masquage sonore (option), sélection des sites.</text></g>')
    o.append(f'<text x="40" y="{H-16}" font-size="13" fill="#c0392b">{CONF}</text></svg>')
    return "\n".join(o)


def cleaning_svg(m):
    o = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" font-family="DejaVu Sans, Arial"><rect width="{W}" height="{H}" fill="#fff"/>',
         f'<rect x="0" y="0" width="{W}" height="86" fill="#0f2a3d"/><text x="40" y="52" font-size="34" font-weight="bold" fill="#fff" letter-spacing="3">RIPOSE</text>'
         f'<text x="230" y="40" font-size="24" fill="#fff">RIPOSE CLEAN — séquence de nettoyage entre deux utilisateurs (ONE)</text>'
         f'<text x="230" y="68" font-size="16" fill="#cfe3ef">Du haut vers le bas, du propre vers le sale, du fond vers la porte — aucune pulvérisation automatique, ni ozone, ni UV-C</text>']
    X0, Y0, sc = 120, 200, 0.32
    o.append(f'<rect x="{X0}" y="{Y0}" width="{m.L*sc}" height="{m.W*sc}" fill="#f3f0ea" stroke="#333" stroke-width="{m.wall*sc}"/>')
    o.append(f'<rect x="{X0 + (m.L-m.wall-80-960)*sc}" y="{Y0 + (m.W-720)/2*sc}" width="{960*sc}" height="{720*sc}" fill="#5c9e5c" opacity="0.6"/>')
    steps = [(1880, 500, "1 Plénum/bouche : contrôle visuel"), (1500, 140, "2 Écran, SOS, liseuse"), (1400, 500, "3 Fauteuil : têtière, accoudoirs"),
             (700, 860, "4 Tablette, patère, poignée"), (300, 500, "5 Bac sac, plinthes"), (1700, 820, "6 Sol fond → porte"), (80, 500, "7 Oculus, seuil")]
    pts = []
    for x, y, lab in steps:
        cx, cy = X0 + x * sc, Y0 + y * sc
        pts.append((cx, cy))
        o.append(f'<circle cx="{cx}" cy="{cy}" r="14" fill="#2f6f8f"/><text x="{cx}" y="{cy+5}" font-size="14" fill="#fff" text-anchor="middle">{lab[0]}</text>')
    o.append('<polyline points="' + " ".join(f"{a:.0f},{b:.0f}" for a, b in pts) + '" fill="none" stroke="#2f6f8f" stroke-width="2" stroke-dasharray="6,4"/>')
    for i, (x, y, lab) in enumerate(steps):
        o.append(f'<text x="{X0 + m.L*sc + 80}" y="{Y0 + 20 + i*34}" font-size="18">{html.escape(lab)}</text>')
    flow = ["Fin réservation", "Sortie confirmée", "NETTOYAGE REQUIS", "Notification agent", "Badge agent", "Inspection", "Nettoyage", "Contrôle", "Validation", "DISPONIBLE"]
    for i, f in enumerate(flow):
        x = 60 + i * 152; y = 720
        o.append(f'<rect x="{x}" y="{y}" width="140" height="60" rx="8" fill="{"#f0ad4e" if "REQUIS" in f else "#5c9e5c" if f == "DISPONIBLE" else "#e8eef3"}" stroke="#333"/>'
                 f'<text x="{x+70}" y="{y+36}" font-size="14" text-anchor="middle">{html.escape(f)}</text>')
        if i < len(flow) - 1:
            o.append(f'<line x1="{x+140}" y1="{y+30}" x2="{x+152}" y2="{y+30}" stroke="#333" stroke-width="2"/>')
    o.append(f'<text x="60" y="830" font-size="16">Durées étudiées : 5 / 10 / 15 min — à confirmer par essais chronométrés sur prototype (PDF 08).</text>')
    o.append(f'<text x="40" y="{H-16}" font-size="13" fill="#c0392b">{CONF}</text></svg>')
    return "\n".join(o)


def production_svg():
    st = [("P1", "Réception & contrôle", "#e8eef3"), ("P2", "Châssis (débit, assemblage)", "#7a8794"), ("P3", "Panneaux (sous-traités ou internes)", "#d9d4c7"),
          ("P4", "Assemblage caisson", "#c9ced6"), ("P5", "Intégration CVC/ventilation", "#5bc0de"), ("P6", "Intégration électrique & IoT", "#f0ad4e"),
          ("P7", "Mobilier & finitions", "#5c9e5c"), ("P8", "FAT (essais usine)", "#e2231a"), ("P9", "Nettoyage, emballage, expédition", "#2f6f8f")]
    o = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" font-family="DejaVu Sans, Arial"><rect width="{W}" height="{H}" fill="#fff"/>',
         f'<rect x="0" y="0" width="{W}" height="86" fill="#0f2a3d"/><text x="40" y="52" font-size="34" font-weight="bold" fill="#fff" letter-spacing="3">RIPOSE</text>'
         f'<text x="230" y="40" font-size="24" fill="#fff">Chaîne de production industrielle (principe) — atelier BEC</text>'
         f'<text x="230" y="68" font-size="16" fill="#cfe3ef">Flux en U ; postes P1–P9 ; surfaces et effectifs par volume : PDF 10</text>']
    for i, (k, lab, col) in enumerate(st):
        row = 0 if i < 5 else 1
        j = i if row == 0 else 8 - i
        x = 80 + j * 290; y = 200 if row == 0 else 560
        o.append(f'<rect x="{x}" y="{y}" width="240" height="200" rx="10" fill="{col}" fill-opacity="0.55" stroke="#333" stroke-width="2"/>'
                 f'<text x="{x+120}" y="{y+40}" font-size="28" font-weight="bold" text-anchor="middle">{k}</text>'
                 f'<text x="{x+120}" y="{y+80}" font-size="15" text-anchor="middle">{html.escape(lab)}</text>'
                 f'<rect x="{x+80}" y="{y+110}" width="80" height="60" fill="#fff" stroke="#333"/><text x="{x+120}" y="{y+146}" font-size="12" text-anchor="middle">cabine</text>')
    for i in range(8):
        a = i; b = i + 1
        if a < 4:
            o.append(f'<line x1="{80+a*290+240}" y1="300" x2="{80+b*290}" y2="300" stroke="#333" stroke-width="3"/>')
        elif a == 4:
            o.append(f'<line x1="{80+4*290+120}" y1="400" x2="{80+4*290+120}" y2="560" stroke="#333" stroke-width="3"/>')
        else:
            o.append(f'<line x1="{80+(8-a)*290}" y1="660" x2="{80+(8-b)*290+240}" y2="660" stroke="#333" stroke-width="3"/>')
    o.append(f'<text x="80" y="830" font-size="16">Stock matières en amont de P1 ; stock produits finis (protégés, bâchés) en aval de P9 ; zone d’essais isolée pour P8 (sécurité électrique).</text>')
    o.append(f'<text x="40" y="{H-16}" font-size="13" fill="#c0392b">{CONF}</text></svg>')
    return "\n".join(o)


if __name__ == "__main__":
    out = sys.argv[1] if len(sys.argv) > 1 else "../out/renders"
    R = render_all(out)
    print(len(R), "rendus")
