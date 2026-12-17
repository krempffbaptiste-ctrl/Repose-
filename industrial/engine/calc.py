"""RIPOSE x BEC — calculs préliminaires (thermique, ventilation, acoustique, structure,
électricité, masses, coûts, production, TCO).

STATUT : CALCULS PRÉLIMINAIRES DE PRÉCONCEPTION. Les valeurs d'entrée sont des hypothèses
explicitées dans chaque fonction. Aucun résultat ne vaut justification réglementaire :
les dimensionnements définitifs relèvent d'ingénieurs qualifiés (structure, thermique,
électricité, acoustique) et d'essais sur prototype.
"""
from __future__ import annotations
import math
from geom import all_models, Model, Comp

# ============================================================================
# 1. MATÉRIAUX ET COMPOSITIONS
# ============================================================================
# λ en W/(m·K), ρ en kg/m³ : valeurs indicatives de littérature / fiches génériques,
# à remplacer par les valeurs déclarées (DoP / fiches techniques) des produits retenus.
MAT = {
    "HPL": dict(name="Stratifié compact HPL (EN 438-4)", lam=0.30, rho=1400, fire="Classe Euroclasses à vérifier ; versions ignifugées (ex. B-s1,d0 déclarées) à exiger",
                hum="Excellente", uv="Bonne (qualité extérieure EDF requise en ext.)", clean="Excellente (non poreux)", life="20–25 ans", cost="45–80 €/m² (8 mm)",
                fab="Découpe CN, perçage, chants vifs à chanfreiner"),
    "LR": dict(name="Laine de roche (panneau semi-rigide)", lam=0.035, rho=70, fire="A1 typiquement déclarée — à vérifier", hum="Sensible si non protégée (pare-vapeur)",
               uv="Sans objet (protégée)", clean="Sans objet", life="> 30 ans", cost="6–12 €/m² (45 mm)", fab="Découpe, port d'EPI (fibres)"),
    "PIR": dict(name="Mousse polyisocyanurate (PIR) parements alu", lam=0.022, rho=32, fire="Souvent D/E ou B-s2,d0 selon parement — point critique à vérifier", hum="Bonne",
                uv="Sans objet (protégée)", clean="Sans objet", life="> 30 ans", cost="18–30 €/m² (100 mm)", fab="Découpe, jonctions collées/adhésivées"),
    "FB": dict(name="Fibre de bois (panneau rigide)", lam=0.040, rho=140, fire="E typiquement — à vérifier", hum="Moyenne (hygroscopique)", uv="Faible",
               clean="Sans objet", life="> 30 ans", cost="20–35 €/m² (100 mm)", fab="Découpe, poussières"),
    "LIEGE": dict(name="Liège expansé (ICB)", lam=0.040, rho=110, fire="E typiquement — à vérifier", hum="Bonne", uv="Moyenne", clean="Moyenne", life="> 40 ans",
                  cost="35–60 €/m² (100 mm)", fab="Découpe, collage"),
    "COMP": dict(name="Panneau composite sandwich (âme PET/PU, peaux GRP/alu)", lam=0.030, rho=80, fire="Très variable — à vérifier par produit", hum="Excellente",
                 uv="Bonne (gelcoat/laque)", clean="Excellente", life="20–30 ans", cost="60–120 €/m²", fab="Collage structural, outillage moules si GRP"),
    "ALU": dict(name="Tôle aluminium thermolaquée 1,5–3 mm / composite alu 4 mm", lam=160, rho=2700, fire="Tôle : A1 ; composite à âme PE INTERDIT — âme minérale (A2) requise",
                hum="Excellente", uv="Excellente (laque qualité façade)", clean="Excellente", life="25–40 ans", cost="35–70 €/m²", fab="Pliage, poinçonnage, rivetage"),
    "BOIS": dict(name="Bois/contreplaqué traité (CTB-X, classe d'emploi adaptée)", lam=0.13, rho=550, fire="D-s2,d0 typique ; ignifugation possible", hum="Moyenne (classe 2–3)",
                 uv="Faible (grisaillement)", clean="Moyenne (vernis requis)", life="10–25 ans", cost="25–50 €/m² (18 mm)", fab="Usinage CN, finition"),
    "VERRE": dict(name="Verre feuilleté de sécurité 44.2 (EN 14449) / triple vitrage", lam=1.0, rho=2500, fire="A1 (verre) ; intercalaire à vérifier", hum="Excellente",
                  uv="Excellente", clean="Excellente", life="> 30 ans", cost="90–250 €/m²", fab="Achat sur mesure, pose parclose"),
}

# Compositions (épaisseur mm, clé matériau ou "air", λ ou R imposé)
WALLS = {
    "W-IN": dict(total=62, rs=(0.13, 0.13), bridge=1.40, areal=30.5, layers=[
        ("Parement extérieur HPL compact", 8, "HPL"), ("Ossature alu 45 × 45 + laine de roche", 45, "LR"),
        ("Membrane lourde (≈ 5 kg/m²)", 3, None), ("Parement intérieur HPL compact", 6, "HPL")], note="Indoor ; facteur ponts thermiques ossature alu +40 % (hyp.)"),
    "W-OUT": dict(total=165, rs=(0.13, 0.13), bridge=1.25, areal=30.0, layers=[
        ("Bardage composite alu à âme minérale", 4, "ALU"), ("Lame d'air ventilée (non comptée)", 25, "ventil"),
        ("Pare-pluie HPV", 1, None), ("PIR (ossature acier à rupteurs)", 100, "PIR"), ("Pare-vapeur (sd ≥ 18 m, hyp.)", 0.5, None),
        ("Vide technique (lame d'air non ventilée, R = 0,18)", 25, "air"), ("Parement intérieur HPL compact", 8, "HPL"),
        ("Jeux / tolérances / colles", 1.5, None)], note="Ventilée : couches extérieures à la lame non comptées, Rse = Rsi"),
    "R-IN": dict(total=62, rs=(0.10, 0.10), bridge=1.40, areal=30.5, layers=[("Panneau identique W-IN", 62, "WIN")], note=""),
    "R-OUT": dict(total=200, rs=(0.10, 0.04), bridge=1.20, areal=27.0, layers=[
        ("Membrane EPDM/TPO", 2, None), ("Support contreplaqué CTB-X", 18, "BOIS"), ("PIR en 2 couches croisées", 120, "PIR"),
        ("Pare-vapeur", 0.5, None), ("Ossature / pente (vide)", 39.5, None), ("Parement HPL", 20, None)], note="Pente ≥ 2 % par ossature"),
    "F-IN": dict(total=20, rs=(0.17, 0.17), bridge=1.0, areal=15.0, layers=[("Contreplaqué bouleau 18", 18, "BOIS"), ("Sol PVC", 2, None)], note=""),
    "F-OUT": dict(total=135, rs=(0.17, 0.04), bridge=1.40, areal=29.0, layers=[
        ("Tôle sous-face acier galva 1 mm", 1, None), ("PIR entre longerons", 100, "PIR"), ("Contreplaqué CTB-X 22", 22, "BOIS"),
        ("Sol PVC/caoutchouc R11", 3, None), ("Colles/jeux", 9, None)], note="Longerons acier traversants : facteur +40 % (hyp.)"),
    "F-LOW": dict(total=30, rs=(0.17, 0.17), bridge=1.0, areal=20.0, layers=[("Panneau composite plancher bas", 27, "COMP"), ("Sol PVC", 3, None)], note=""),
}


def u_value(key):
    w = WALLS[key]
    R = w["rs"][0] + w["rs"][1]
    for _, e, mk in w["layers"]:
        if mk in MAT:
            R += e / 1000 / MAT[mk]["lam"]
        elif mk == "air":
            R += 0.18
        elif mk == "WIN":
            return u_value("W-IN") / WALLS["W-IN"]["bridge"] * w["bridge"] * (0.26 / 0.26)
    return 1 / R * w["bridge"]


def wall_key(m: Model):
    return ("W-OUT", "R-OUT", "F-OUT") if m.env == "extérieur" else ("W-IN", "R-IN", "F-LOW" if "LOW" in m.floor_type else "F-IN")


# ============================================================================
# 2. MASSES (complète les parois/plancher/toiture) + CENTRE DE GRAVITÉ
# ============================================================================
def fill_masses(m: Model):
    wk, rk, fk = wall_key(m)
    for c in m.comps:
        if c.mass:
            continue
        if c.cat == "PAR" and c.drawn:
            a = sorted([c.dx, c.dy, c.dz])[1:]
            c.mass = round(a[0] * a[1] / 1e6 * WALLS[wk]["areal"], 1)
        elif c.code == "RIP-TOI-001":
            c.mass = round(c.dx * c.dy / 1e6 * WALLS[rk]["areal"], 1)
        elif c.code == "RIP-TOI-002":
            c.mass = round(c.dx * c.dy / 1e6 * 4.0, 1)
        elif c.code == "RIP-PLN-001":
            c.mass = round(c.dx * c.dy / 1e6 * WALLS[fk]["areal"], 1)
        elif c.code == "RIP-PLN-002":
            c.mass = round(c.dx * c.dy / 1e6 * 5.0, 1)
    return m


def mass_cog(m: Model):
    M = 0; sx = sy = sz = 0
    for c in m.comps:
        if c.code.startswith("RIP-HUB") or c.cat in ("LOG",) or c.group == "ext":
            continue
        mm = c.mass * c.qty
        if c.drawn and c.dx > 0:
            cx, cy, cz = c.x + c.dx / 2, c.y + c.dy / 2, c.z + c.dz / 2
        else:
            cx, cy, cz = m.L / 2, m.W / 2, m.H / 2
        M += mm; sx += mm * cx; sy += mm * cy; sz += mm * cz
    return M, (sx / M, sy / M, sz / M) if M else (0, 0, 0)


def mass_by_cat(m):
    d = {}
    for c in m.comps:
        if c.code.startswith("RIP-HUB") or c.group == "ext":
            continue
        d[c.cat] = d.get(c.cat, 0) + c.mass * c.qty
    return d


# ============================================================================
# 3. THERMIQUE
# ============================================================================
def rho_air(alt_m, T_c=20):
    p = 101325 * (1 - 2.25577e-5 * alt_m) ** 5.25588
    return p / (287.05 * (T_c + 273.15)), p


def psat(T):  # Pa, Magnus
    return 610.94 * math.exp(17.625 * T / (T + 243.04))


def wratio(T, RH, p):
    pw = RH * psat(T)
    return 0.622 * pw / (p - pw)


SCEN = [
    # clé, libellé, Te_ext_base, Te_moy_jour, Ti, HR_ext, HR_int, alt, irr_toit, irr_mur, mode
    ("STD", "Intérieur standard (hall)", 30, 24, 24, 0.50, 0.50, 200, 0, 0, "froid"),
    ("STDH", "Intérieur standard — hall froid", 15, 17, 21, 0.40, 0.45, 200, 0, 0, "chaud"),
    ("HIV", "Hiver montagne", -25, -12, 20, 0.80, 0.40, 2000, 0, 0, "chaud"),
    ("ETE", "Été montagne", 35, 24, 26, 0.35, 0.50, 1500, 1000, 600, "froid"),
    ("C45", "Chaleur extrême", 45, 37, 26, 0.20, 0.50, 0, 1000, 600, "froid"),
    ("C50", "Variante renforcée", 50, 41, 27, 0.15, 0.50, 0, 1050, 650, "froid"),
]

SCEN_FOR = {"ONE": ["STD", "STDH"], "ONE-XL": ["STD", "STDH"], "ONE-C": ["STD"], "ONE-T": ["STD"], "ACCESS": ["STD", "STDH"],
            "RECOVERY": ["STD", "STDH"], "SNOW": ["HIV", "ETE"], "MOUNTAIN": ["HIV", "ETE"], "COOL": ["C45", "C50", "ETE"]}

Q_VENT = {"ONE": 30, "ONE-C": 30, "ONE-XL": 30, "ONE-T": 30, "SNOW": 30, "COOL": 30, "MOUNTAIN": 30, "ACCESS": 45, "RECOVERY": 6 * 30}
ERV = {"SNOW": 0.70, "COOL": 0.60, "MOUNTAIN": 0.70}  # efficacité sensible hyp. de l'échangeur


# Puissance de chauffage réellement disponible (hyp.) : PAC dégradée à −25 °C + appoint résistif
P_EQUIP_HEAT = {"SNOW": 1200 + 1000, "MOUNTAIN": 1200 + 1000}


def areas(m: Model):
    """Surfaces d'échange extérieures (m²)."""
    glazing = sum(c.dx * c.dz / 1e6 if c.dy > c.dx else c.dy * c.dz / 1e6 for c in m.comps if c.cat == "VIT" and c.drawn and c.dz > 0)
    glazing = 0
    for c in m.comps:
        if c.cat == "VIT" and c.drawn and c.dz > 0:
            glazing += (max(c.dx, c.dy) if min(c.dx, c.dy) < 100 else c.dy) * c.dz / 1e6
    door = sum(c.dy * c.dz / 1e6 if c.dy > c.dx else c.dx * c.dz / 1e6 for c in m.comps if c.code in ("RIP-POR-001", "RIP-POR-010"))
    h_wall = m.H - m.z_feet - m.z_chassis
    walls = 2 * (m.L + m.W) * h_wall / 1e6 - door - glazing
    roof = m.L * m.W / 1e6
    floor = m.L * m.W / 1e6
    return dict(walls=walls, roof=roof, floor=floor, door=door - 0.15 if door else 0, glazing=glazing, total=walls + roof + floor + door)


def thermal(m: Model, sk):
    s = next(x for x in SCEN if x[0] == sk)
    _, lab, Te, Tm, Ti, RHe, RHi, alt, Ir, Iw, mode = s
    wk, rk, fk = wall_key(m)
    A = areas(m)
    out = m.env == "extérieur"
    Uw, Ur, Uf = u_value(wk), u_value(rk), u_value(fk)
    Ud = 1.2 if out else 2.0
    Ug = 0.9 if out else 5.0
    UA = {"Parois": Uw * A["walls"], "Toiture": Ur * A["roof"], "Plancher": Uf * A["floor"] * (0.6 if not out else 1.0),
          "Porte": Ud * A["door"], "Vitrages": Ug * A["glazing"]}
    H_tr = sum(UA.values())
    dT = Ti - Te  # >0 chauffage
    rho, p = rho_air(alt, (Ti + Te) / 2)
    cp = 1006
    q = Q_VENT.get(m.key, 30) / 3600  # m³/s
    eta = ERV.get(m.key, 0.0)
    H_ve = rho * cp * q * (1 - eta)
    V = m.volume_int_m3
    n_inf = 0.5 if out else 0.3   # vol/h, infiltration + ouvertures de porte (hyp.)
    H_inf = rho * cp * V * n_inf / 3600
    occ = m.occupants
    Qocc_s, Qocc_l = 70 * occ, 35 * occ
    Qeq = 60 if occ == 1 else 30 + 25 * occ
    # solaire
    alpha = 0.3 if m.key != "COOL" else 0.25
    shade_roof = 0.25 if m.key == "COOL" else 1.0
    Qsol_opaque = (Ur * A["roof"] * alpha * Ir / 25 * shade_roof + Uw * (A["walls"] / 4) * alpha * Iw / 25) if out else 0
    g = 0.35 if m.key == "COOL" else 0.5
    Qsol_glaz = A["glazing"] * g * Iw * 0.7 if out else 0
    res = dict(model=m.key, scen=sk, label=lab, Te=Te, Ti=Ti, alt=alt, rho=rho, Uw=Uw, Ur=Ur, Uf=Uf, A=A, UA=UA, H_tr=H_tr, H_ve=H_ve, H_inf=H_inf,
               q=q * 3600, eta=eta)
    if mode == "chaud":
        Qtr = H_tr * dT; Qve = H_ve * dT; Qinf = H_inf * dT
        gains = 0.5 * Qocc_s  # crédit partiel (cabine inoccupée possible)
        P = Qtr + Qve + Qinf - gains
        P_inst = max(P, 0) * 1.2 + 0.0
        # temps de relance depuis cabine à Te (froid) jusqu'à Ti-1
        C = rho * cp * V + (A["walls"] + A["roof"] + A["floor"]) * 0.008 * 1400 * 1300 * 0.5  # air + 50 % masse parement int.
        Htot = H_tr + H_ve + H_inf
        P_run = P_EQUIP_HEAT.get(m.key, P_inst)
        Tinf = Te + P_run / Htot
        tau = C / Htot
        t_stab = tau * math.log((Tinf - Te) / max(Tinf - (Ti - 1), 0.1)) / 3600 if Tinf > Ti - 1 else float("inf")
        # énergie journalière : à Te moyenne
        dTm = Ti - Tm
        Qd = max((H_tr + H_ve + H_inf) * dTm - gains, 0) * 24 / 1000
        cop = 2.0 if Te < -15 else 2.8 if Te < 5 else 3.5
        if not out:
            cop = 3.0 if m.key in HVAC_EQUIPPED else 1.0  # PAC réversible (RECOVERY) sinon appoint résistif éventuel
        res.update(P_equip=P_run, mode="Chauffage", Qtr=Qtr, Qve=Qve, Qinf=Qinf, Qint=-gains, Qsol=0, Qlat=0, P=P, P_inst=P_inst, t_stab=t_stab,
                   E_th=Qd, cop=cop, E_el=Qd / cop)
    else:
        dTc = Te - Ti
        Qtr = H_tr * dTc; Qve_s = H_ve * dTc; Qinf = H_inf * dTc
        we, wi = wratio(Te, RHe, p), wratio(Ti, RHi, p)
        Qlat_ve = rho * q * 2.45e6 * max(we - wi, 0) * (1 - (0.5 * eta if eta else 0)) + rho * V * n_inf / 3600 * 2.45e6 * max(we - wi, 0)
        Qlat = Qlat_ve + Qocc_l
        Qsol = Qsol_opaque + Qsol_glaz
        Qint = Qocc_s + Qeq
        P = Qtr + Qve_s + Qinf + Qsol + Qint + Qlat
        derate = 1.0
        if Te >= 50: derate = 0.72
        elif Te >= 45: derate = 0.80
        elif Te >= 35: derate = 0.95
        if alt >= 1500: derate *= 0.92
        P_inst = P * 1.15 / derate
        dTm = Tm - Ti
        Qd = max((H_tr + H_ve + H_inf) * dTm + Qint + Qocc_l + 0.5 * Qsol, 0) * 24 / 1000
        eer = 1.8 if Te >= 50 else 2.0 if Te >= 45 else 2.8
        Htot = H_tr + H_ve + H_inf
        res.update(mode="Refroidissement", Qtr=Qtr, Qve=Qve_s, Qinf=Qinf, Qint=Qint, Qsol=Qsol, Qlat=Qlat, P=P, P_inst=P_inst,
                   derate=derate, E_th=Qd, cop=eer, E_el=Qd / eer,
                   T_free=Te + Qint / Htot if not out else None)
        res["cooled"] = m.key in HVAC_EQUIPPED
        if not out:
            # cabine intérieure : température d'équilibre avec ventilation seule (sans groupe froid ou en panne de groupe froid) → température d'équilibre avec ventilation seule
            res["T_eq"] = {qq: Te + (Qint + 0) / (H_tr + rho * cp * qq / 3600 + H_inf) for qq in (30, 60, 90, 120)}
            res["P"] = P - 0  # charge à évacuer
        C = rho * cp * V + (A["walls"] + A["roof"] + A["floor"]) * 0.008 * 1400 * 1300 * 0.5
        res["t_stab"] = C / Htot / 3600 * math.log(4)
    return res


# ============================================================================
# 4. VENTILATION
# ============================================================================
def ventilation(m: Model):
    G = 0.0045  # L/s CO2 par personne au repos (hyp. littérature, à confirmer)
    Ce = 420; Ci = 1000; Calarm = 1400
    occ = m.occupants
    q_co2 = occ * G * 3.6 / ((Ci - Ce) * 1e-6)  # m³/h
    q_min = occ * G * 3.6 / ((Calarm - Ce) * 1e-6)
    q_nom = Q_VENT.get(m.key, 30)
    q_boost = q_nom * 2
    V = m.volume_int_m3
    dp = dict(prefiltre=30, filtre_ePM1=120, echangeur=110 if m.key in ERV else 0, gaines=40, grilles=25, silencieux=20, prise_rejet=20)
    dp_tot = sum(dp.values())
    dp_end = dp_tot + dp["filtre_ePM1"]  # colmatage : ×2 sur filtre
    eta_fan = 0.30
    P_fan = 2 * (q_boost / 3600) * dp_end / eta_fan  # 2 ventilateurs (insufflation + extraction)
    return dict(model=m.key, occ=occ, V=V, q_co2=q_co2, q_min=q_min, q_nom=q_nom, q_boost=q_boost, ach_nom=q_nom / V, ach_boost=q_boost / V,
                dp=dp, dp_tot=dp_tot, dp_end=dp_end, P_fan=P_fan, ss_co2=Ce + occ * G * 3.6 / q_nom * 1e6)


# ============================================================================
# 5. ACOUSTIQUE (loi de masse, paroi composite) — ordre de grandeur uniquement
# ============================================================================
def mass_law(m_kg, f=500):
    return 20 * math.log10(m_kg * f) - 47


def acoustics(m: Model):
    A = areas(m)
    out = m.env == "extérieur"
    Rw_wall = 38 if not out else 42      # estimation (double paroi découplée partiellement) — À MESURER
    Rw_roof = Rw_wall
    Rw_door = 30                         # porte avec joints périphériques + seuil automatique (hyp.)
    Rw_glass = 33 if not out else 38     # 44.2 feuilleté / triple feuilleté (ordre de grandeur)
    Dn_vent = 38                         # entrée/sortie d'air avec silencieux (hyp.)
    S = A["walls"] + A["roof"] + A["door"] + A["glazing"]
    tau = (A["walls"] * 10 ** (-Rw_wall / 10) + A["roof"] * 10 ** (-Rw_roof / 10) + A["door"] * 10 ** (-Rw_door / 10)
           + A["glazing"] * 10 ** (-Rw_glass / 10) + 2 * 10 * 10 ** (-Dn_vent / 10) / 10)
    R_glob = -10 * math.log10(tau / S)
    V = m.volume_int_m3
    # réverbération Sabine : absorption plafond (αw 0.8) + mobilier
    Aeq = (m.Li * m.Wi / 1e6) * 0.8 + 1.0 * m.occupants + 0.5
    T = 0.16 * V / Aeq
    return dict(model=m.key, m_wall=WALLS[wall_key(m)[0]]["areal"], R500=mass_law(WALLS[wall_key(m)[0]]["areal"]), Rw_wall=Rw_wall,
                Rw_door=Rw_door, Rw_glass=Rw_glass, Dn_vent=Dn_vent, R_glob=R_glob, T60=T, Aeq=Aeq,
                inside_airport=68 - R_glob + 10 * math.log10(S / Aeq), inside_annonce=82 - R_glob + 10 * math.log10(S / Aeq))


# ============================================================================
# 6. STRUCTURE : neige (NF EN 1991-1-3 + AN, formules d'altitude) et vent (ordre de grandeur)
# ============================================================================
SK200 = {"A1": 0.45, "A2": 0.45, "B1": 0.55, "B2": 0.55, "C1": 0.65, "C2": 0.65, "D": 0.90, "E": 1.40}


def snow_sk(region, alt):
    """Valeur caractéristique au sol (kN/m²) — formules de l'Annexe nationale française telles que
    connues à la rédaction ; À VÉRIFIER par l'ingénieur structure sur le texte en vigueur."""
    s = SK200[region]
    A = alt
    if region == "E":
        if A <= 200: d = 0
        elif A <= 500: d = 1.5 * A / 1000 - 0.30
        elif A <= 1000: d = 3.5 * A / 1000 - 1.30
        else: d = 7.0 * A / 1000 - 4.80
    else:
        if A <= 200: d = 0
        elif A <= 500: d = A / 1000 - 0.20
        elif A <= 1000: d = 1.5 * A / 1000 - 0.45
        else: d = 3.5 * A / 1000 - 2.45
    return s + d


def snow_table(m: Model):
    rows = []
    for reg in ("C1", "C2", "D", "E"):
        for alt in (500, 1000, 1500, 2000):
            if alt > 2000:
                continue
            sk = snow_sk(reg, alt)
            s = 0.8 * 1.0 * 1.0 * sk  # µ1 = 0,8 toiture plate, Ce = Ct = 1 (hyp.)
            rows.append((reg, alt, sk, s, s * m.L * m.W / 1e6))
    return rows


def wind(m: Model, vb0=26, ce=2.0, cf=1.3):
    rho = 1.225
    qp = 0.5 * rho * vb0 ** 2 * ce  # Pa
    A_long = m.L * m.H / 1e6
    A_short = m.W * m.H / 1e6
    F_long = qp * cf * A_long
    M_over = F_long * m.H / 2000      # N·m, bras H/2
    M, cog = mass_cog(m)
    M_stab = M * 9.81 * (m.W / 2000) * 0.9  # coefficient 0,9 sur action favorable
    upl = qp * 0.8 * m.L * m.W / 1e6  # soulèvement toiture (cpe ~ -0.8 hyp.)
    # traction par ancrage côté au vent (n/2 ancrages)
    n = 6
    T = max(0, (M_over - M_stab) / (m.W / 1000) / (n / 2))
    return dict(vb0=vb0, ce=ce, cf=cf, qp=qp, F_long=F_long, M_over=M_over, M=M, M_stab=M_stab, uplift=upl, T_anchor=T,
                ratio=M_stab / M_over if M_over else 99)


# ============================================================================
# 7. BILAN DE PUISSANCE ÉLECTRIQUE
# ============================================================================
def power_budget(m: Model):
    k = m.key
    rows = []  # (code, équipement, tension, P_nom, P_max, h/j, circuit, interface, référence)
    occ = m.occupants
    rows += [
        ("RIP-VEN-001", "Ventilation (2 ventilateurs EC)" + (" + échangeur" if k in ERV else ""), "24 V DC / 230 V", 12 if k not in ERV else 25,
         45 if k not in ERV else 60, 24, "Ventilation", "0-10 V + tachy", "À sélectionner (EC, ≤ 25 dB(A) à 1 m)"),
        ("RIP-ELE-020", "Éclairage général indirect LED", "24 V DC", 15 * max(1, occ // 2), 25 * max(1, occ // 2), 6, "Éclairage", "DALI/PWM", "À sélectionner"),
        ("RIP-ELE-021", "Liseuse(s) LED", "24 V DC", 3 * occ, 4 * occ, 2, "Éclairage", "PWM", "À sélectionner"),
        ("RIP-SEC-003", "Éclairage de sécurité / balisage", "230 V (autonome) ou 24 V", 3, 6, 24, "Sécurité", "Test auto", "À sélectionner (conformité à vérifier)"),
        ("RIP-ELE-031", "Chargeur(s) USB-C PD", "230 V / 24 V", 5 * occ, 45 * occ, 4, "Prises", "—", "À sélectionner"),
        ("RIP-ELE-030", "Prise(s) 230 V usager (limitée)", "230 V AC", 0, 100 * occ, 1, "Prises", "Protection 30 mA", "Limitation à définir"),
        ("RIP-IOT-001", "Contrôleur EDGE + E/S", "24 V DC", 8, 15, 24, "Commande (secouru)", "Ethernet / RS-485", "À sélectionner"),
        ("RIP-IOT-002", "Lecteur QR/NFC extérieur", "12–24 V DC", 3, 6, 24, "Commande (secouru)", "OSDP", "À sélectionner"),
        ("RIP-IOT-003", "Écran(s) intérieur(s)", "24 V DC", 3 * (1 if occ == 1 else 2), 6 * (1 if occ == 1 else 2), 8, "Commande", "Ethernet/RS-485", "À sélectionner"),
        ("RIP-IOT-004/005", "Capteurs T/HR/CO₂, présence, porte", "24 V DC", 2, 4, 24, "Commande (secouru)", "Modbus / TOR", "À sélectionner"),
        ("RIP-IOT-006", "Passerelle réseau / 4G", "24 V DC", 4, 8, 24, "Communication (secouru)", "Ethernet/LTE", "À sélectionner"),
        ("RIP-POR-004", "Verrouillage électromécanique", "24 V DC", 1, 12, 24, "Commande (secouru)", "Relais contrôleur", "À sélectionner"),
        ("RIP-SEC-001/002/004", "SOS, détection fumée, signal extérieur", "24 V DC", 1, 5, 24, "Sécurité (secouru)", "Entrées supervisées", "À sélectionner"),
    ]
    if k in ("SNOW", "MOUNTAIN"):
        rows += [("RIP-THM-001", "PAC monobloc réversible (compresseur)", "230 V AC", 600, 1100, 10, "CVC (dédié)", "Modbus", "À sélectionner — courbe −25 °C"),
                 ("RIP-THM-001b", "Appoint résistif (régulé + limiteur indépendant)", "230 V AC", 0, 1000, 3, "CVC (dédié)", "Relais statique", "À sélectionner"),
                 ("RIP-THM-002", "Cordon chauffant condensats / hors gel", "230 V AC", 20, 30, 12, "CVC", "Thermostat", "À sélectionner"),
                 ("RIP-MOB-020", "Séchage ventilé casier (ventilateur + résistance basse T)", "24 V / 230 V", 10, 80, 4, "Confort", "Relais", "À sélectionner"),
                 ("RIP-PLN-010", "Seuil chauffant (option)", "230 V AC", 0, 150, 6, "Option", "Thermostat", "Option")]
    if k == "COOL":
        rows += [("RIP-THM-001", "Climatiseur monobloc classe T3 (compresseur)", "230 V AC", 700, 1400, 14, "CVC (dédié)", "Modbus", "À sélectionner — ISO 5151 T3"),
                 ("RIP-THM-002", "Évacuation condensats (pompe si nécessaire)", "230 V AC", 5, 20, 6, "CVC", "—", "À sélectionner")]
    if k == "RECOVERY":
        rows += [("RIP-THM-001/003", "PAC split réversible gainable ≈ 3,5 kW froid (unités int. + ext.)", "230 V AC", 900, 1400, 10, "CVC (dédié)", "Modbus / contact sec", "À sélectionner — EER ≥ 2,8 (hyp.)"),
                 ("RIP-THM-002", "Pompe de relevage condensats", "230 V AC", 5, 20, 6, "CVC", "Alarme niveau → contrôleur", "À sélectionner")]
    if k in ("ONE", "ONE-XL", "ONE-C", "ONE-T", "ACCESS"):
        rows += [("RIP-THM-010", "Option rafraîchissement compact / appoint rayonnant", "230 V AC", 0, 350 if occ == 1 else 1200, 0, "Option", "Relais", "Non résolue")]
    P_nom = sum(r[3] for r in rows)
    P_max = sum(r[4] for r in rows if not (r[6] == "Option"))
    E_day = sum(r[3] * r[5] for r in rows) / 1000
    E_day_hors_cvc = sum(r[3] * r[5] for r in rows if not r[0].startswith("RIP-THM")) / 1000
    secu = [r for r in rows if "secouru" in r[6]]
    P_secu = sum(r[3] for r in secu) + 3
    batt_Wh = P_secu * 1.0 / 0.8 * 1.25  # 1 h, DoD 80 %, vieillissement 25 %
    I = P_max / 230
    return dict(rows=rows, P_nom=P_nom, P_max=P_max, E_day=E_day, E_day_hors_cvc=E_day_hors_cvc, P_secu=P_secu, batt_Wh=batt_Wh, I=I,
                supply="230 V mono 16 A dédié" if P_max < 2500 else "230 V mono 32 A dédié ou 400 V tri (à arbitrer)")


# ============================================================================
# 8. COÛTS
# ============================================================================
PRICE = {  # € HT unitaires indicatifs, petite série (10–50 u.), fourniture seule — HYPOTHÈSES À CONSULTER
    "RIP-STR-001": (25, 60), "RIP-STR-015": 0, "RIP-STR-016": 60, "RIP-STR-040": (180, 450), "RIP-POR-001": (650, 1100), "RIP-POR-002": (350, 600),
    "RIP-POR-003": 180, "RIP-POR-004": (350, 450), "RIP-POR-005": 120, "RIP-POR-006": 40, "RIP-POR-010": 1400, "RIP-VIT-001": 150, "RIP-VIT-002": 450,
    "RIP-VIT-010": 60, "RIP-VEN-001": (450, 1400), "RIP-VEN-002": 25, "RIP-VEN-003": 60, "RIP-VEN-004": 30, "RIP-VEN-006": 45, "RIP-VEN-005": (120, 250),
    "RIP-ELE-001": (450, 650), "RIP-ELE-002": 350, "RIP-ELE-020": 120, "RIP-ELE-021": 60, "RIP-ELE-022": 40, "RIP-ELE-030": 15, "RIP-ELE-031": 70,
    "RIP-ELE-032": 60, "RIP-IOT-001": 450, "RIP-IOT-002": (350, 450), "RIP-IOT-003": 250, "RIP-IOT-004": 150, "RIP-IOT-005": 80, "RIP-IOT-006": 250,
    "RIP-IOT-007": 90, "RIP-IOT-008": 60, "RIP-SEC-001": 45, "RIP-SEC-002": 60, "RIP-SEC-003": 90, "RIP-SEC-004": 60, "RIP-SEC-005": 60, "RIP-SEC-010": 80,
    "RIP-THM-001": 0, "RIP-THM-002": (80, 140), "RIP-THM-010": 0, "RIP-THM-003": 0, "RIP-THM-004": 650, "RIP-THM-005": 180, "RIP-MOB-001": 900, "RIP-MOB-002": 650, "RIP-MOB-010": 80, "RIP-MOB-011": 25,
    "RIP-MOB-012": 90, "RIP-MOB-013": 40, "RIP-MOB-014": 0, "RIP-MOB-015": 60, "RIP-MOB-020": 180, "RIP-MOB-021": 250, "RIP-MOB-022": 60,
    "RIP-MOB-023": 900, "RIP-MOB-030": 180, "RIP-MOB-031": 280, "RIP-TOI-010": 250, "RIP-TOI-011": 600, "RIP-PLN-010": 250, "RIP-PLN-011": 450,
    "RIP-PLN-012": 350, "RIP-PAR-010": 200, "RIP-FIX-001": (150, 300), "RIP-FIX-002": (120, 250), "RIP-LOG-001": 0, "RIP-CLN-001": 40, "RIP-CLN-002": 0,
}
THM_PRICE = {"SNOW": 2800, "MOUNTAIN": 2800, "COOL": 3200, "RECOVERY": 2600}  # RECOVERY : unités int. + ext. (hyp.)
HVAC_EQUIPPED = {"SNOW", "MOUNTAIN", "COOL", "RECOVERY"}  # modèles avec production de froid/chaud thermodynamique
AREA_PRICE = {"W-IN": 110, "W-OUT": 165, "R-IN": 110, "R-OUT": 145, "F-IN": 60, "F-OUT": 120, "F-LOW": 90}
KG_PRICE = {"alu": 9.0, "acier": 4.3}
OPTIONS = {"RIP-MOB-023", "RIP-PLN-010", "RIP-THM-010", "RIP-VIT-010"}
LAB_H = {"ONE": 45, "ONE-C": 45, "ONE-XL": 48, "ONE-T": 40, "SNOW": 78, "COOL": 74, "MOUNTAIN": 80, "ACCESS": 85, "RECOVERY": 156}  # RECOVERY : +6 h intégration gainable en plénum
RATE = 55.0  # €/h atelier chargé (hypothèse, à remplacer par le taux BEC)


def unit_cost(m: Model, c: Comp):
    out = m.env == "extérieur"
    wk, rk, fk = wall_key(m)
    if c.code in ("RIP-STR-010", "RIP-STR-011", "RIP-STR-012", "RIP-STR-013", "RIP-STR-020", "RIP-STR-030"):
        return round(c.mass * (KG_PRICE["acier"] if out else KG_PRICE["alu"]), 0)
    if c.cat == "PAR" and c.code != "RIP-PAR-010":
        return round(c.mass / WALLS[wk]["areal"] * AREA_PRICE[wk], 0)
    if c.code == "RIP-TOI-001":
        return round(c.dx * c.dy / 1e6 * AREA_PRICE[rk], 0)
    if c.code == "RIP-TOI-002":
        return round(c.dx * c.dy / 1e6 * 70, 0)
    if c.code == "RIP-PLN-001":
        return round(c.dx * c.dy / 1e6 * AREA_PRICE[fk], 0)
    if c.code == "RIP-PLN-002":
        return round(c.dx * c.dy / 1e6 * 45, 0)
    if c.code == "RIP-ELE-010":
        return round(60 * c.dx / 1000, 0)
    if c.code == "RIP-THM-001":
        return THM_PRICE.get(m.key, 0)
    p = PRICE.get(c.code, 0)
    if isinstance(p, tuple):
        return p[1] if out or m.key in ("RECOVERY",) and c.code in ("RIP-FIX-001", "RIP-FIX-002") else p[0]
    return p


def bom(m: Model):
    """Agrège la nomenclature par référence."""
    rows = {}
    for c in m.comps:
        if c.code.startswith("RIP-HUB"):
            continue
        key = (c.code, c.name.split(" #")[0].split(" — poste")[0] if c.cat in ("STR", "MOB", "IOT", "SEC") else c.name)
        if c.code == "RIP-PAR-001" or c.code == "RIP-PAR-002":
            key = (c.code, c.name)
        uc = unit_cost(m, c)
        dims = f"{c.dx:.0f} × {c.dy:.0f} × {c.dz:.0f}" if c.drawn and c.dx > 0 else "—"
        r = rows.setdefault(key, dict(code=c.code, name=key[1], qty=0, mat=c.mat, dims=dims, mass=c.mass, proc=c.proc, uc=uc, status=c.status,
                                      cat=c.cat, option=c.code in OPTIONS))
        r["qty"] += c.qty
    out = sorted(rows.values(), key=lambda r: r["code"])
    for r in out:
        r["tc"] = r["uc"] * r["qty"]
    return out


SUPPLIER = {  # familles de fournisseurs potentiels (types, pas de références commerciales inventées)
    "STR": "Profileurs alu / métalliers-serruriers régionaux / galvanisateurs", "PAR": "Fabricants de panneaux sandwich ; distributeurs HPL compact",
    "PLN": "Distributeurs sols PVC/caoutchouc ERP ; panneautiers", "TOI": "Étancheurs ; panneautiers", "POR": "Menuisiers alu / fabricants de portes techniques ; quincailliers",
    "VIT": "Miroitiers / transformateurs verriers", "THM": "Fabricants CVC monobloc / distributeurs génie climatique", "VEN": "Fabricants de VMC/CTA compactes ; distributeurs",
    "ELE": "Distributeurs matériel électrique ; tableautiers", "IOT": "Intégrateurs contrôle d'accès / automatismes ; distributeurs électronique",
    "SEC": "Distributeurs sécurité incendie / appel malade", "MOB": "Fabricants de fauteuils de relaxation / literie collective ; menuisiers-agenceurs",
    "FIX": "Distributeurs visserie inox / colles structurales", "CLN": "Fournisseurs hygiène professionnelle", "LOG": "Interne RIPOSE",
}


def cost_summary(m: Model, qty_series=50):
    b = bom(m)
    mat = sum(r["tc"] for r in b if not r["option"])
    opt = sum(r["tc"] for r in b if r["option"])
    by = {}
    for r in b:
        if r["option"]:
            continue
        by[r["cat"]] = by.get(r["cat"], 0) + r["tc"]
    lab = LAB_H.get(m.key, 60) * RATE
    return dict(mat=mat, opt=opt, by=by, lab=lab, lab_h=LAB_H.get(m.key, 60))


def scenarios(m: Model):
    cs = cost_summary(m)
    base = cs["mat"]
    groups = {
        "Matières premières (structure, parois, plancher, toiture, fixations)": ("STR", "PAR", "PLN", "TOI", "FIX"),
        "Composants (porte, vitrage, ventilation)": ("POR", "VIT", "VEN"),
        "Mobilier": ("MOB",), "Électronique / IoT": ("IOT",), "Électricité": ("ELE",), "Sécurité": ("SEC",), "Climatisation / chauffage": ("THM",),
        "Nettoyage (kit)": ("CLN",),
    }
    fac = {"Économique": dict(STR=0.9, PAR=0.85, PLN=0.85, TOI=0.85, FIX=1, POR=0.85, VIT=0.8, VEN=0.9, MOB=0.7, IOT=0.85, ELE=0.85, SEC=1.0, THM=0.9, CLN=1),
           "Standard": {k: 1.0 for k in ("STR", "PAR", "PLN", "TOI", "FIX", "POR", "VIT", "VEN", "MOB", "IOT", "ELE", "SEC", "THM", "CLN")},
           "Premium": dict(STR=1.1, PAR=1.35, PLN=1.3, TOI=1.2, FIX=1.1, POR=1.3, VIT=1.8, VEN=1.2, MOB=2.0, IOT=1.3, ELE=1.4, SEC=1.1, THM=1.15, CLN=1.2)}
    lab_f = {"Économique": 0.9, "Standard": 1.0, "Premium": 1.2}
    res = {}
    for sc, f in fac.items():
        lines = {}
        for g, cats in groups.items():
            lines[g] = sum(cs["by"].get(c, 0) * f.get(c, 1) for c in cats)
        lines["Main-d'œuvre fabrication"] = cs["lab"] * lab_f[sc]
        lines["Outillage (amorti sur 50 u.)"] = {"ONE": 6000, "ONE-XL": 6000}.get(m.key, 9000) / 50
        lines["Logiciel (amorti sur 200 u.)"] = 60000 / 200
        lines["Essais / contrôle (FAT)"] = 4 * RATE + 60
        lines["Études (amorties sur 50 u.)"] = 40000 / 50
        lines["Emballage"] = 150 if m.L <= 2200 else 300
        lines["Garantie (provision 3 %)"] = 0.03 * sum(lines.values())
        res[sc] = lines
    return res


SITE_RATE = 65.0  # €/h technicien monteur en déplacement (hypothèse, à remplacer par le taux BEC)
# Modèles livrés en modules (largeur > 2,55 m) et assemblés sur site — décomposition explicite (hypothèses, PDF 09 / PDF 10)
SITE_ASSEMBLY = {
    "RECOVERY": dict(crew=2, days=2.5, nights=2, lodging=160, lift_days=1, lift_rate=450, sat_days=1, dismantle_h=8,
                     transport="1 semi-remorque plateau : 2 demi-châssis + racks de panneaux (hyp.)"),
    "ACCESS": dict(crew=2, days=1.5, nights=1, lodging=160, lift_days=1, lift_rate=450, sat_days=0.5, dismantle_h=6,
                   transport="1 porteur plateau : 2 demi-modules ≤ 3800 × 1500 + racks (hyp.)"),
}


def site_costs(m: Model):
    out = m.env == "extérieur"
    sa = SITE_ASSEMBLY.get(m.key)
    transport = 600 if m.L <= 2200 else 1400 if m.L <= 2600 else 2800
    if sa:
        h_site = sa["crew"] * sa["days"] * 8
        days = f"{sa['days']:g}".replace(".", ",")
        sat = f"{sa['sat_days']:g}".replace(".", ",")
        lines = {
            f"Transport (France, < 500 km) — {sa['transport']}": transport,
            f"Démontage en modules après FAT et conditionnement ({sa['dismantle_h']} h atelier)": sa["dismantle_h"] * RATE,
            f"Assemblage des modules sur site ({sa['crew']} monteurs × {days} j = {h_site:.0f} h)": h_site * SITE_RATE,
            f"Déplacement et hébergement de l'équipe ({sa['crew']} pers. × {sa['nights']} nuits)": sa["crew"] * sa["nights"] * sa["lodging"],
            f"Moyen de levage / manutention sur site ({sa['lift_days']} j de location)": sa["lift_days"] * sa["lift_rate"],
            "Raccordement électrique et réseau, vérification initiale (électricien)": 600,
            f"Mise en service et essais SAT ({sat} j, 1 technicien)": sa["sat_days"] * 8 * SITE_RATE,
        }
        if m.key in HVAC_EQUIPPED:
            lines["Pose unité extérieure PAC + mise en service frigorifique (frigoriste)"] = 900
        return lines
    return {"Transport (France, < 500 km, hyp.)": transport,
            "Installation / raccordement / mise en service": 600 if not out else 2200,
            "Fondations / ancrages (site extérieur)": 0 if not out else 1800}


# ============================================================================
# 9. PRODUCTION (courbe d'apprentissage) et capacités
# ============================================================================
VOLUMES = [1, 5, 10, 50, 100, 500, 1000]


def production(m: Model, b=0.85):
    h_series = LAB_H.get(m.key, 60)   # heures à la ~50e unité
    h1 = h_series / (50 ** math.log2(b))
    rows = []
    for v in VOLUMES:
        tot = sum(h1 * (n ** math.log2(b)) for n in range(1, v + 1))
        hmean = tot / v
        months = {1: 2, 5: 4, 10: 6, 50: 12, 100: 12, 500: 12, 1000: 12}[v]
        fte = tot / (1450 / 12 * months)
        stations = max(1, math.ceil(v / months / 21 * hmean / 7 / 6)) if v > 10 else 1
        area_per = 25 if m.L <= 2200 else 40
        surf = (6 * area_per * max(1, math.ceil(stations / 1))) + (60 if v <= 10 else 150 + 0.3 * v / months * area_per)
        rows.append(dict(v=v, months=months, h_unit=hmean, h_tot=tot, fte=fte, lines=stations, surface=surf,
                         rate=v / months, stock=max(2, math.ceil(v / months * 1.5)) if v > 1 else 1))
    return rows


# ============================================================================
# 10. TCO
# ============================================================================
def tco(m: Model, years, price_kwh=0.20, clean_per_day=6, clean_min=10, clean_rate=32, util=1.0):
    pb = power_budget(m)
    th = [thermal(m, s) for s in SCEN_FOR.get(m.key, [])]
    e_hvac = max((t["E_el"] for t in th if m.key in HVAC_EQUIPPED), default=0) * 0.5  # moyenne annuelle ~ 50 % du jour de pointe (hyp.)
    # E_day_hors_cvc : la CVC est comptée une seule fois, via e_hvac (correction du double comptage)
    kwh_y = (pb["E_day_hors_cvc"] + e_hvac) * 365 * util
    cs = cost_summary(m)
    sc = scenarios(m)["Standard"]
    capex = sum(sc.values()) + sum(site_costs(m).values())
    lines = {
        "Investissement initial (coût de revient + transport + installation)": capex,
        "Électricité": kwh_y * price_kwh * years,
        "Nettoyage": clean_per_day * clean_min / 60 * clean_rate * 365 * util * years,
        "Maintenance préventive et corrective": (2 * 2.5 * 70 + 4 * 25 + 120) * years * (1.5 if m.env == "extérieur" else 1),
        "Pièces détachées (3 %/an des équipements)": 0.03 * (cs["by"].get("IOT", 0) + cs["by"].get("ELE", 0) + cs["by"].get("VEN", 0) + cs["by"].get("THM", 0) + cs["by"].get("POR", 0)) * years,
        "Connectivité (4G/Ethernet + supervision)": 15 * 12 * years,
        "Assurance (1 %/an de la valeur, hyp.)": 0.01 * capex * years,
        "Remplacements (garnitures 3 ans, fauteuil/literie 5 ans, électronique 7 ans, CVC 10 ans)":
            (years // 3) * 300 * m.occupants + (years // 5) * 900 * m.occupants + (1 if years >= 7 else 0) * 1200 + (1 if years >= 10 and m.key in HVAC_EQUIPPED else 0) * THM_PRICE.get(m.key, 0),
        "Fin de vie (démontage, tri, net de la valeur matière)": 300 if years >= 10 else 0,
    }
    return dict(lines=lines, total=sum(lines.values()), kwh_y=kwh_y)


def all_calcs():
    ms = all_models()
    for m in ms:
        fill_masses(m)
    return ms


if __name__ == "__main__":
    ms = all_calcs()
    for m in ms:
        if m.key == "HUB":
            continue
        M, cg = mass_cog(m)
        print(f"\n=== {m.key}: masse {M:.0f} kg  CdG ({cg[0]:.0f},{cg[1]:.0f},{cg[2]:.0f})")
        for s in SCEN_FOR.get(m.key, []):
            t = thermal(m, s)
            print(f"  {s}: {t['mode']} P={t['P']:.0f} W  Pinst={t['P_inst']:.0f} W  E_el={t['E_el']:.2f} kWh/j  Uw={t['Uw']:.2f} Ur={t['Ur']:.2f} Uf={t['Uf']:.2f} "
                  f"Htr={t['H_tr']:.1f} Hve={t['H_ve']:.1f} t_stab={t['t_stab']:.2f} h  {t.get('T_eq','')}")
        v = ventilation(m); print(f"  vent q_co2={v['q_co2']:.1f} q_min={v['q_min']:.1f} ach={v['ach_nom']:.1f} dp={v['dp_tot']} Pfan={v['P_fan']:.1f}W  CO2ss={v['ss_co2']:.0f}")
        a = acoustics(m); print(f"  acou Rglob={a['R_glob']:.1f} T60={a['T60']:.2f} inside_airport={a['inside_airport']:.1f}")
        p = power_budget(m); print(f"  elec Pnom={p['P_nom']} Pmax={p['P_max']} Eday={p['E_day']:.2f} batt={p['batt_Wh']:.0f}Wh I={p['I']:.1f}A")
        cs = cost_summary(m); sc = scenarios(m)
        print(f"  coût mat={cs['mat']:.0f} opt={cs['opt']:.0f} lab={cs['lab']:.0f}  " + "  ".join(f"{k}={sum(v.values()):.0f}" for k, v in sc.items()))
        if m.env == "extérieur":
            w = wind(m); print(f"  vent qp={w['qp']:.0f} Pa F={w['F_long']:.0f} N Mover={w['M_over']:.0f} Mstab={w['M_stab']:.0f} T/ancrage={w['T_anchor']:.0f} N")
        t5 = tco(m, 5); t10 = tco(m, 10); print(f"  TCO5={t5['total']:.0f} TCO10={t10['total']:.0f} kWh/an={t5['kwh_y']:.0f}")
