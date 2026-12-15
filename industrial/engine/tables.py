"""Tableaux Markdown générés depuis le modèle et les calculs (injection dans les documents
via le marqueur {{T:nom}} ; valeurs ponctuelles via {{V:expression}})."""
from __future__ import annotations
import math
import calc
from calc import (WALLS, MAT, SCEN, SCEN_FOR, thermal, ventilation, acoustics, snow_table, wind, power_budget, mass_cog,
                  mass_by_cat, bom, cost_summary, scenarios, site_costs, production, tco, u_value, wall_key, SUPPLIER, RATE, LAB_H)
from geom import MAIN

MS = {m.key: m for m in calc.all_calcs()}
M = MS


def f0(x):
    return f"{x:,.0f}".replace(",", " ")


def f1(x):
    return f"{x:,.1f}".replace(",", " ").replace(".", ",")


def f2(x):
    return f"{x:.2f}".replace(".", ",")


def md(header, rows, align=None):
    esc = lambda s: str(s).replace("|", "/").replace("\n", " ")
    o = ["| " + " | ".join(esc(h) for h in header) + " |",
         "|" + "|".join((":--" if (align is None or align[i] == "l") else "--:" if align[i] == "r" else ":-:") for i in range(len(header))) + "|"]
    for r in rows:
        o.append("| " + " | ".join(esc(c) for c in r) + " |")
    return "\n".join(o)


T = {}


def table(name):
    def deco(fn):
        T[name] = fn
        return fn
    return deco


MODELS_DOC = ["ONE", "ONE-C", "ONE-XL", "ONE-T", "SNOW", "COOL", "MOUNTAIN", "ACCESS", "RECOVERY"]
CAT_LAB = {"STR": "Structure", "PAR": "Parois", "PLN": "Plancher", "TOI": "Toiture", "POR": "Porte", "VIT": "Vitrage", "THM": "Thermique",
           "VEN": "Ventilation", "ELE": "Électricité", "IOT": "Électronique/IoT", "SEC": "Sécurité", "MOB": "Mobilier", "CLN": "Nettoyage",
           "FIX": "Fixations", "LOG": "Logiciel"}


@table("dims")
def t_dims():
    rows = []
    for k in MODELS_DOC + ["HUB"]:
        m = M[k]
        rows.append((m.name, f"{m.L} × {m.W} × {m.H}", m.wall, m.roof, m.ff, f"{m.Li} × {m.Wi} × {m.Hi}", f2(m.footprint_m2), f2(m.floor_int_m2),
                     f2(m.volume_int_m3), m.occupants, m.env))
    return md(["Modèle", "Ext. L × l × H (mm)", "Paroi", "Toiture", "Sol fini +Z", "Int. L × l × h (mm)", "Emprise m²", "Sol int. m²", "Volume m³",
               "Occ.", "Usage"], rows, "llrrrlrrrrl")


def checks_md(k):
    m = M[k]
    return md(["Vérification", "Valeur", "Critère", "Résultat", "Statut"], m.checks, "lllll")


for _k in MODELS_DOC + ["HUB"]:
    T[f"checks_{_k}"] = (lambda k: (lambda: checks_md(k)))(_k)


@table("checks_all")
def t_checks_all():
    rows = []
    for k in MODELS_DOC + ["HUB"]:
        for c in M[k].checks:
            rows.append((k,) + tuple(c))
    return md(["Modèle", "Vérification", "Valeur", "Critère", "Résultat", "Statut"], rows)


@table("envelope")
def t_envelope():
    rows = []
    for k in MODELS_DOC:
        m = M[k]
        cs = [c for c in m.comps if c.drawn and c.dx > 0 and c.group != "ext"]
        x0 = min(c.x for c in cs); x1 = max(c.x + c.dx for c in cs); y0 = min(c.y for c in cs); y1 = max(c.y + c.dy for c in cs)
        z1 = max(c.z + c.dz for c in cs)
        over = sorted({c.code for c in cs if c.x < 0 or c.y < 0 or c.x + c.dx > m.L or c.y + c.dy > m.W or c.z + c.dz > m.H})
        ok = not over
        rows.append((k, f"{m.L} × {m.W} × {m.H}", f"{x1 - x0:.0f} × {y1 - y0:.0f} × {z1:.0f}", ", ".join(over) or "—",
                     "OK" if ok else "Dépassement à arbitrer"))
    return md(["Modèle", "Enveloppe nominale", "Encombrement hors tout calculé (hors équipements extérieurs posés au sol)", "Éléments en dépassement", "Résultat"], rows)


def stack_md(k):
    m = M[k]
    rows = [("Sol support", 0, 0, "Référence Z = 0"), ("Pieds réglables", 0, m.z_feet, "Course de réglage ± 20 à ± 50 mm à confirmer"),
            ("Châssis", m.z_feet, m.z_feet + m.z_chassis, "Profilés porteurs" if m.z_chassis else "Pas de châssis (plancher bas sur vérins)"),
            ("Plancher + revêtement", m.z_feet + m.z_chassis, m.ff, m.floor_type), ("Volume habitable", m.ff, m.ceiling, f"hauteur libre {m.Hi} mm"),
            ("Faux-plafond", m.ceiling, m.ceiling + m.lining_ceiling, "Absorbant démontable"), ("Toiture", m.H - m.roof, m.H, m.roof_type)]
    return md(["Couche", "Z bas (mm)", "Z haut (mm)", "Commentaire"], [(a, f0(b), f0(c), d) for a, b, c, d in rows], "lrrl")


for _k in MODELS_DOC:
    T[f"stack_{_k}"] = (lambda k: (lambda: stack_md(k)))(_k)


@table("chain_ONE")
def t_chain_one():
    m = M["ONE"]
    t = m.wall
    xrows = [("Paroi avant (porte affleurante)", t), ("Zone debout / accès devant fauteuil redressé", 836), ("Fauteuil redressé (profondeur)", 960),
             ("Jeu de dossier (mécanisme « wall-hugger »)", 80), ("Paroi arrière", t)]
    yrows = [("Paroi droite", t), ("Jeu latéral", 78), ("Fauteuil (largeur hors accoudoirs)", 720), ("Jeu latéral", 78), ("Paroi gauche", t)]
    zrows = [("Pieds", m.z_feet), ("Châssis", m.z_chassis), ("Plancher", m.floor_t), ("Hauteur libre (zone porte)", m.Hi), ("Faux-plafond", m.lining_ceiling),
             ("Toiture", m.roof)]
    o = []
    for lab, rows, tot in (("X (longueur)", xrows, m.L), ("Y (largeur)", yrows, m.W), ("Z (hauteur)", zrows, m.H)):
        s = sum(v for _, v in rows)
        o.append(md([f"Chaîne de cotes {lab}", "mm"], [(a, f0(b)) for a, b in rows] + [("**Somme**", f"**{f0(s)}**"), ("Cote nominale", f0(tot)),
                                                                                       ("Écart", f0(s - tot))], "lr"))
    return "\n\n".join(o)


def coords_md(k, cats=None):
    m = M[k]
    rows = []
    for c in m.comps:
        if cats and c.cat not in cats:
            continue
        if not c.drawn or c.dx <= 0:
            continue
        mz = "—" if not c.maint else f"X{c.maint[0]:.0f} Y{c.maint[1]:.0f} Z{c.maint[2]:.0f} / {c.maint[3]:.0f}×{c.maint[4]:.0f}×{c.maint[5]:.0f}"
        mv = "—" if not c.motion else f"X{c.motion[0]:.0f} Y{c.motion[1]:.0f} Z{c.motion[2]:.0f} / {c.motion[3]:.0f}×{c.motion[4]:.0f}×{c.motion[5]:.0f}"
        rows.append((c.code, c.name[:70], f0(c.x), f0(c.y), f0(c.z), f0(c.dx), f0(c.dy), f0(c.dz), mz, mv, c.iface[:70] or "—"))
    return md(["Réf.", "Désignation", "X", "Y", "Z", "Long. ΔX", "Larg. ΔY", "Haut. ΔZ", "Zone maintenance", "Zone mouvement", "Interfaces"], rows,
              "llrrrrrrlll")


for _k in MODELS_DOC + ["HUB"]:
    T[f"coords_{_k}"] = (lambda k: (lambda: coords_md(k)))(_k)


def layers_md(key):
    w = WALLS[key]
    rows = []
    cum = 0
    for nm, e, mk in w["layers"]:
        cum += e
        lam = MAT[mk]["lam"] if mk in MAT else None
        R = e / 1000 / lam if lam else (0.18 if mk == "air" else 0)
        rows.append((nm, f1(e), f1(cum), MAT[mk]["name"] if mk in MAT else ("Lame d'air" if mk in ("air", "ventil") else "—"),
                     f"{lam:g}" if lam else "—", f2(R) if R else "—"))
    U = u_value(key)
    rows.append(("**Total**", f"**{f1(cum)}**", "", "", f"Rsi + Rse = {f2(sum(w['rs']))}", f"U projet ≈ **{f2(U)}** W/m²K (ponts × {w['bridge']})"))
    return md(["Couche (ext. → int.)", "Ép. (mm)", "Cumul (mm)", "Matériau", "λ (W/m·K)", "R (m²K/W)"], rows, "lrrlrr")


for _k in WALLS:
    T[f"layers_{_k}"] = (lambda k: (lambda: layers_md(k)))(_k)


@table("materials")
def t_materials():
    rows = []
    for k, v in MAT.items():
        rows.append((v["name"], f"{v['lam']:g}", f0(v["rho"]), v["fire"], v["hum"], v["uv"], v["clean"], v["life"], v["cost"], v["fab"]))
    return md(["Désignation", "λ indicatif (W/m·K)", "ρ indicatif (kg/m³)", "Comportement au feu (à vérifier)", "Humidité", "UV", "Nettoyage", "Durée de vie est.",
               "Coût indicatif", "Contraintes de fabrication"], rows)


@table("uvalues")
def t_uvalues():
    rows = [(k, WALLS[k]["total"], f2(u_value(k)), WALLS[k]["areal"], WALLS[k]["note"]) for k in WALLS]
    return md(["Composition", "Épaisseur (mm)", "U projet (W/m²K)", "Masse surfacique (kg/m²)", "Remarque"], rows, "lrrrl")


def thermal_md(k):
    m = M[k]
    rows = []
    for s in SCEN_FOR.get(k, []):
        t = thermal(m, s)
        rows.append((t["label"], f"{t['Te']} → {t['Ti']}", t["mode"], f0(t["alt"]), f1(t["H_tr"]), f1(t["H_ve"] + t["H_inf"]), f0(t["Qtr"]),
                     f0(t["Qve"] + t["Qinf"]), f0(t.get("Qsol", 0)), f0(t.get("Qint", 0)), f0(t.get("Qlat", 0)), f0(t["P"]), f0(t["P_inst"]),
                     f2(t["E_el"]), f1(t["t_stab"]) if t["t_stab"] != float("inf") else "∞"))
    return md(["Scénario", "Te → Ti (°C)", "Mode", "Alt. (m)", "H_tr (W/K)", "H_vent+inf (W/K)", "Transmission (W)", "Air (W)", "Solaire (W)",
               "Internes (W)", "Latent (W)", "Charge (W)", "Puissance à installer (W)", "Élec. (kWh/j)", "Stabilisation (h)"], rows, "llllrrrrrrrrrrr")


for _k in MODELS_DOC:
    T[f"thermal_{_k}"] = (lambda k: (lambda: thermal_md(k)))(_k)


@table("thermal_all")
def t_thermal_all():
    rows = []
    for k in ["ONE", "ONE-XL", "SNOW", "COOL", "MOUNTAIN", "ACCESS", "RECOVERY"]:
        m = M[k]
        for s in SCEN_FOR.get(k, []):
            t = thermal(m, s)
            rows.append((k, t["label"], f"{t['Te']} → {t['Ti']}", t["mode"], f0(t["P"]), f0(t["P_inst"]), f2(t["E_el"]),
                         f1(t["t_stab"]) if t["t_stab"] != float("inf") else "∞"))
    return md(["Modèle", "Scénario", "Te → Ti (°C)", "Mode", "Charge (W)", "À installer (W)", "Élec. jour (kWh)", "Stabilisation (h)"], rows, "llllrrrr")


@table("areas")
def t_areas():
    rows = []
    for k in ["ONE", "ONE-XL", "SNOW", "COOL", "MOUNTAIN", "ACCESS", "RECOVERY"]:
        m = M[k]; A = calc.areas(m); wk, rk, fk = wall_key(m)
        rows.append((k, f2(A["walls"]), f2(A["roof"]), f2(A["floor"]), f2(A["door"]), f2(A["glazing"]), f2(A["total"]), f"{wk}/{rk}/{fk}",
                     f2(u_value(wk)), f2(u_value(rk)), f2(u_value(fk))))
    return md(["Modèle", "Parois opaques (m²)", "Toiture (m²)", "Plancher (m²)", "Porte (m²)", "Vitrages (m²)", "Total (m²)", "Compositions", "U paroi", "U toit", "U plancher"],
              rows, "lrrrrrrlrrr")


@table("teq_ONE")
def t_teq():
    m = M["ONE"]
    rows = []
    rho, cp = 1.19, 1006
    t = thermal(m, "STD")
    H = t["H_tr"]; Hinf = t["H_inf"]
    Qint = 70 + 60
    for Th in (20, 22, 24, 26, 28, 30):
        rows.append((f"{Th} °C",) + tuple(f1(Th + Qint / (H + rho * cp * q / 3600 + Hinf)) for q in (30, 60, 90, 120)))
    return md(["Température du hall", "q = 30 m³/h", "q = 60 m³/h", "q = 90 m³/h", "q = 120 m³/h"], rows, "lrrrr")


@table("vent")
def t_vent():
    rows = []
    for k in ["ONE", "ONE-XL", "SNOW", "COOL", "MOUNTAIN", "ACCESS", "RECOVERY"]:
        v = ventilation(M[k])
        rows.append((k, v["occ"], f2(v["V"]), f1(v["q_co2"]), f1(v["q_min"]), f0(v["q_nom"]), f0(v["q_boost"]), f1(v["ach_nom"]), f0(v["ss_co2"]),
                     f0(v["dp_tot"]), f0(v["dp_end"]), f1(v["P_fan"])))
    return md(["Modèle", "Occ.", "Volume (m³)", "q CO₂ 1000 ppm (m³/h)", "q mini alarme 1400 ppm", "q nominal", "q relance", "Renouvellements /h",
               "CO₂ régime établi (ppm)", "Δp neuf (Pa)", "Δp filtre colmaté (Pa)", "P ventilateurs relance (W)"], rows, "lrrrrrrrrrrr")


@table("dp")
def t_dp():
    rows = []
    for k in ["ONE", "SNOW"]:
        v = ventilation(M[k])
        for n, val in v["dp"].items():
            rows.append((k, n.replace("_", " "), val))
    return md(["Modèle", "Élément", "Δp (Pa) à débit de relance, hyp."], rows, "llr")


@table("acoustics")
def t_acou():
    rows = []
    for k in ["ONE", "SNOW", "ACCESS", "RECOVERY"]:
        a = acoustics(M[k])
        rows.append((k, f1(a["m_wall"]), f1(a["R500"]), a["Rw_wall"], a["Rw_door"], a["Rw_glass"], a["Dn_vent"], f1(a["R_glob"]), f2(a["T60"]),
                     f1(a["inside_airport"]), f1(a["inside_annonce"])))
    return md(["Modèle", "m' paroi (kg/m²)", "R loi de masse 500 Hz (dB)", "Rw paroi estimé", "Rw porte", "Rw vitrage", "Dn,e bouches", "R composite (dB)",
               "T réverb. (s)", "L int. pour 68 dB(A) ext.", "L int. pour 82 dB(A) annonce"], rows, "lrrrrrrrrrr")


@table("snow")
def t_snow():
    m = M["SNOW"]
    rows = [(r, f0(a), f2(sk), f2(s), f0(F)) for r, a, sk, s, F in snow_table(m)]
    return md(["Région (carte AN)", "Altitude (m)", "s_k sol (kN/m²)", "s toiture µ1 = 0,8 (kN/m²)", "Charge totale toiture 2,6 × 1,8 m (kN)"], rows, "lrrrr")


@table("wind")
def t_wind():
    rows = []
    for k in ["SNOW", "COOL", "MOUNTAIN"]:
        for vb in (22, 24, 26, 28, 35):
            w = wind(M[k], vb0=vb)
            rows.append((k, vb, f0(w["qp"]), f0(w["F_long"]), f0(w["M_over"]), f0(w["M_stab"]), f2(w["ratio"]), f0(w["uplift"]),
                         f0(w["T_anchor"]) if w["T_anchor"] > 0 else "0 (≥ stabilité, mais ancrage requis)"))
    return md(["Modèle", "v_b0 (m/s)", "q_p (Pa) c_e = 2,0", "Effort latéral (N)", "M renversement (N·m)", "M stabilisant ×0,9 (N·m)", "Ratio",
               "Soulèvement toiture (N)", "Traction par ancrage (N)"], rows, "lrrrrrrrl")


def power_md(k):
    p = power_budget(M[k])
    rows = [(r[0], r[1], r[2], r[3], r[4], r[5], f2(r[3] * r[5] / 1000), r[6], r[7], r[8]) for r in p["rows"]]
    rows.append(("**Total**", "", "", f"**{p['P_nom']}**", f"**{p['P_max']}**", "", f"**{f2(p['E_day'])}**", "", "", ""))
    return md(["Réf.", "Équipement", "Tension", "P nom. (W)", "P max (W)", "h/jour", "kWh/jour", "Circuit", "Interface", "Référence"], rows, "lllrrrrlll")


for _k in MODELS_DOC:
    T[f"power_{_k}"] = (lambda k: (lambda: power_md(k)))(_k)


@table("power_summary")
def t_power_sum():
    rows = []
    for k in ["ONE", "SNOW", "COOL", "MOUNTAIN", "ACCESS", "RECOVERY"]:
        p = power_budget(M[k])
        rows.append((k, p["P_nom"], p["P_max"], f1(p["I"]), f2(p["E_day_hors_cvc"]), f2(p["E_day"]), p["P_secu"], f0(p["batt_Wh"]), p["supply"]))
    return md(["Modèle", "P nominale (W)", "P max simultanée (W)", "I max (A, 230 V)", "Énergie hors CVC (kWh/j)", "Énergie avec CVC, jour de pointe (kWh/j)", "Charges secourues (W)",
               "Batterie 24 V (Wh, 1 h)", "Alimentation proposée"], rows, "lrrrrrrrl")


@table("mass")
def t_mass():
    rows = []
    for k in MODELS_DOC:
        m = M[k]
        Mt, cg = mass_cog(m)
        bc = mass_by_cat(m)
        rows.append((k, f0(Mt), f0(bc.get("STR", 0)), f0(bc.get("PAR", 0)), f0(bc.get("TOI", 0)), f0(bc.get("PLN", 0)), f0(bc.get("POR", 0) + bc.get("VIT", 0)),
                     f0(bc.get("MOB", 0)), f0(sum(bc.get(c, 0) for c in ("THM", "VEN", "ELE", "IOT", "SEC"))), f"{cg[0]:.0f} / {cg[1]:.0f} / {cg[2]:.0f}",
                     f0(Mt * 9.81 / 1000 / (m.L * m.W / 1e6) * 1000) + " N/m²"))
    return md(["Modèle", "Masse totale (kg)", "Structure", "Parois", "Toiture", "Plancher", "Porte+vitrage", "Mobilier", "Équipements",
               "CdG X / Y / Z (mm)", "Pression moyenne au sol"], rows, "lrrrrrrrrll")


def bom_md(k):
    rows = []
    for r in bom(M[k]):
        rows.append((r["code"], r["name"][:80] + (" (option)" if r["option"] else ""), r["qty"], r["mat"][:40] or "—", r["dims"], f1(r["mass"]),
                     r["proc"] or "—", f0(r["uc"]), f0(r["tc"]), SUPPLIER.get(r["cat"], "—")[:60], "à consulter", r["status"]))
    tot = sum(r["tc"] for r in bom(M[k]) if not r["option"])
    rows.append(("", "**Total hors options (fourniture)**", "", "", "", "", "", "", f"**{f0(tot)}**", "", "", ""))
    return md(["Réf. interne", "Désignation", "Qté", "Matériau", "Dimensions (mm)", "Masse u. (kg)", "Procédé", "Coût u. (€ HT)", "Coût total (€ HT)",
               "Fournisseur potentiel (famille)", "Délai", "Validation"], rows, "llrllrlrrlll")


for _k in MODELS_DOC:
    T[f"bom_{_k}"] = (lambda k: (lambda: bom_md(k)))(_k)


def scen_md(k):
    sc = scenarios(M[k])
    keys = list(sc["Standard"].keys())
    rows = [(kk, f0(sc["Économique"][kk]), f0(sc["Standard"][kk]), f0(sc["Premium"][kk])) for kk in keys]
    rows.append(("**Coût de revient usine**", *(f"**{f0(sum(sc[s].values()))}**" for s in ("Économique", "Standard", "Premium"))))
    sic = site_costs(M[k])
    for a, b in sic.items():
        rows.append((a, f0(b), f0(b), f0(b)))
    rows.append(("**Total livré installé**", *(f"**{f0(sum(sc[s].values()) + sum(sic.values()))}**" for s in ("Économique", "Standard", "Premium"))))
    return md(["Poste (€ HT, série ≈ 50 u.)", "Économique", "Standard", "Premium"], rows, "lrrr")


for _k in MODELS_DOC:
    T[f"cost_{_k}"] = (lambda k: (lambda: scen_md(k)))(_k)


@table("cost_summary")
def t_cost_sum():
    rows = []
    for k in MODELS_DOC:
        sc = scenarios(M[k]); cs = cost_summary(M[k])
        rows.append((k, f0(cs["mat"]), f0(cs["opt"]), cs["lab_h"], f0(cs["lab"]), *(f0(sum(sc[s].values())) for s in ("Économique", "Standard", "Premium"))))
    return md(["Modèle", "Fournitures BOM (€)", "Options (€)", "Heures (série)", "Main-d'œuvre (€)", "Économique", "Standard", "Premium"], rows, "lrrrrrrr")


def proto_budget():
    m = M["ONE"]; cs = cost_summary(m)
    h1 = LAB_H["ONE"] / (50 ** math.log2(0.85))
    lines = [("Fournitures BOM (prix unitaires petite série + 15 % prime quantité 1)", cs["mat"] * 1.15),
             ("Main-d'œuvre prototype (1re unité, courbe d'apprentissage 85 %)", h1 * RATE),
             ("Gabarits / outillage provisoire", 900), ("Transport + manutention prototype", 600)]
    base = sum(v for _, v in lines)
    extra = [("Études de détail (structure, électricité, CVC, acoustique) — hors BEC", 12000),
             ("Logiciel embarqué v0 (contrôleur, lecteur, supervision)", 8000),
             ("Essais : acoustique, électrique (vérification par organisme), ventilation, endurance porte", 6000),
             ("Aléas (15 %)", 0.15 * base)]
    return lines, base, extra, h1


@table("proto_ONE")
def t_proto():
    lines, base, extra, h1 = proto_budget()
    rows = [(a, f0(b)) for a, b in lines] + [("**Sous-total fabrication du prototype**", f"**{f0(base)}**"), ("Budget prototype initial (objectif)", "15 000"),
                                              ("**Écart fabrication / objectif**", f"**{f0(base - 15000)}**")]
    rows += [(a, f0(b)) for a, b in extra]
    rows.append(("**Total programme prototype (fabrication + études + essais + aléas)**", f"**{f0(base + sum(b for _, b in extra))}**"))
    return md(["Poste prototype ONE (€ HT, hypothèses)", "Montant"], rows, "lr")


def prod_md(k):
    rows = [(r["v"], r["months"], f1(r["h_unit"]), f0(r["h_tot"]), f1(r["fte"]), f1(r["rate"]), f0(r["surface"]), r["stock"]) for r in production(M[k])]
    return md(["Volume", "Durée (mois)", "h/unité (moy.)", "Heures totales", "ETP atelier", "Cadence (u./mois)", "Surface atelier (m²)", "Stock tampon (kits)"],
              rows, "rrrrrrrr")


for _k in ["ONE", "SNOW", "ACCESS", "RECOVERY"]:
    T[f"prod_{_k}"] = (lambda k: (lambda: prod_md(k)))(_k)


def tco_md(k):
    a, b = tco(M[k], 5), tco(M[k], 10)
    rows = [(n, f0(a["lines"][n]), f0(b["lines"][n])) for n in a["lines"]]
    rows.append(("**Total**", f"**{f0(a['total'])}**", f"**{f0(b['total'])}**"))
    rows.append(("Consommation annuelle estimée (kWh)", f0(a["kwh_y"]), f0(b["kwh_y"])))
    return md(["Poste (€ HT, hypothèses)", "5 ans", "10 ans"], rows, "lrr")


for _k in ["ONE", "SNOW", "COOL", "MOUNTAIN", "ACCESS", "RECOVERY"]:
    T[f"tco_{_k}"] = (lambda k: (lambda: tco_md(k)))(_k)


@table("tco_sens_ONE")
def t_sens():
    m = M["ONE"]
    base = tco(m, 10)["total"]
    cases = [("Référence (6 nettoyages/j × 10 min, 32 €/h, 0,20 €/kWh)", {}), ("Nettoyage 5 min", dict(clean_min=5)), ("Nettoyage 15 min", dict(clean_min=15)),
             ("3 nettoyages/jour", dict(clean_per_day=3)), ("10 nettoyages/jour", dict(clean_per_day=10)), ("Électricité 0,30 €/kWh", dict(price_kwh=0.30)),
             ("Taux horaire nettoyage 40 €/h", dict(clean_rate=40)), ("Exploitation 50 % de l'année", dict(util=0.5))]
    rows = []
    for lab, kw in cases:
        v = tco(m, 10, **kw)["total"]
        rows.append((lab, f0(v), f"{(v / base - 1) * 100:+.0f} %".replace(".", ",")))
    return md(["Hypothèse (ONE, 10 ans)", "TCO (€ HT)", "Écart"], rows, "lrr")


@table("suppliers")
def t_sup():
    crit = {"STR": "Tenue mécanique documentée, certificat matière 3.1, galvanisation EN ISO 1461 (ext.), capacité soudage certifiée",
            "PAR": "Classement feu déclaré, DoP, tolérances planéité, délai, panneaux sur mesure", "POR": "Endurance cycles déclarée, conformité sortie libre, acoustique Rw",
            "VIT": "Feuilleté EN 14449, valeurs Ug/g/Rw déclarées", "THM": "Courbes de puissance à −25 / +46 °C, classe climatique, niveau sonore, SAV France",
            "VEN": "Courbes débit-pression, puissance spécifique, niveau sonore, filtres standard", "ELE": "Conformité NF C 15-100 des composants, disponibilité 10 ans",
            "IOT": "Sécurité (mises à jour signées), protocoles ouverts, IP, plage température, pérennité", "SEC": "Conformité aux normes produit applicables, compatibilité SSI",
            "MOB": "Résistance (essais EN pour mobilier collectif à préciser), nettoyabilité, réparabilité, retour sans énergie", "PLN": "Classe glissance R10–R11, trafic, ERP",
            "TOI": "Avis technique / DTU, compatibilité neige", "FIX": "Inox A4 en extérieur, compatibilité galvanique", "CLN": "Fiches de données de sécurité"}
    rows = [(k, CAT_LAB.get(k, k), SUPPLIER[k], crit.get(k, "—")) for k in SUPPLIER]
    return md(["Code", "Famille", "Types de fournisseurs potentiels (à consulter)", "Critères de sélection prioritaires"], rows)


PLAN_TITLES = ["Vue de face cotée", "Vue arrière cotée", "Vue latérale gauche", "Vue latérale droite", "Vue de dessus", "Vue de dessous",
               "Coupe longitudinale", "Coupe transversale", "Vues isométriques", "Vue éclatée numérotée", "Plan du châssis", "Plan du plancher",
               "Plan des parois", "Plan de toiture", "Plan d'implantation du mobilier", "Plan de la porte", "Plan des équipements techniques",
               "Plan des passages de câbles", "Plan de ventilation", "Plan des interfaces de maintenance"]


@table("plans_index")
def t_plans():
    import os, glob
    names = {os.path.basename(n)[:-4] for n in glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "out", "plans", "svg", "*.svg"))}
    rows = []
    for i, t in enumerate(PLAN_TITLES, 1):
        av = [k for k in MODELS_DOC if f"PLN-03-{k}-{i:02d}" in names]
        rows.append((f"PLN-03-<modèle>-{i:02d}", t, ", ".join(av)))
    rows.append(("PLN-03-HUB-01…03", "Implantation, isométrie, élévation MOUNTAIN HUB", "HUB"))
    rows.append(("PLN-03-ONE-21", "Implantation de cinq cabines ONE", "ONE"))
    return md(["N° plan", "Contenu", "Modèles (SVG A3 + DXF 1:1)"], rows)


def _load_registers():
    """Charge les registres reg_*.py : chacun expose TABLES = {nom: fonction -> markdown}."""
    import glob, importlib, os
    for f in sorted(glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)), "reg_*.py"))):
        mod = importlib.import_module(os.path.basename(f)[:-3])
        for k, fn in getattr(mod, "TABLES", {}).items():
            T[k] = fn


def render(name):
    if name not in T:
        _load_registers()
    if name not in T:
        raise KeyError(f"tableau inconnu : {name}")
    return T[name]()


if __name__ == "__main__":
    for n in ["dims", "chain_ONE", "proto_ONE", "tco_sens_ONE", "teq_ONE", "cost_summary"]:
        print(render(n)); print()
    print(len(T), "tableaux")
