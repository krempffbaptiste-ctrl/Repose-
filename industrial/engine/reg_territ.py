"""Registre territoires (fork D) : altitudes indicatives des stations par territoire et enveloppes
de charge de neige (formules AN — régions et valeurs À CONFIRMER commune par commune) ; charge latente
d'un scénario subtropical humide (hypothèse type Brisbane)."""
from tables import md, M, f0, f1, f2
import calc

TERR = [  # territoire, altitudes indicatives des fronts de neige (m), climat, réglementaire, logistique
    ("Savoie", (1300, 2300), "Froid alpin, fortes chutes, −25 °C possible en altitude, rayonnement UV élevé",
     "Loi Montagne (UTN), PPR avalanches/chutes de blocs, zonage sismique à vérifier, règlement du domaine skiable",
     "Accès routier hivernal (chaînes), grutage contraint, certains sites accessibles par remontée uniquement"),
    ("Haute-Savoie", (1000, 1850), "Froid alpin humide, fortes précipitations neigeuses", "Idem Savoie ; forte pression foncière, autorisations d'urbanisme",
     "Vallées encombrées en saison ; livraisons hors saison recommandées"),
    ("Isère", (1300, 1900), "Froid alpin, contrastes jour/nuit", "Loi Montagne, PPR, zonage sismique à vérifier", "Accès via vallées (Oisans, Belledonne) ; routes de col"),
    ("Hautes-Alpes", (1350, 2000), "Climat sec et ensoleillé, grands froids nocturnes, cycles gel-dégel", "Loi Montagne, PPR, zonage sismique à vérifier",
     "Éloignement des centres logistiques ; délais de transport"),
    ("Alpes-Maritimes", (1500, 2000), "Ensoleillement fort, épisodes neigeux méditerranéens intenses et irréguliers", "Loi Montagne, PPR, zonage sismique à vérifier (secteur actif)",
     "Routes de montagne sinueuses ; gabarit des véhicules à vérifier"),
    ("Pyrénées", (1400, 2100), "Ouest océanique humide (neige lourde), Est plus sec", "Loi Montagne, PPR, zonage sismique à vérifier",
     "Accès par vallées ; transport depuis le Sud-Ouest"),
    ("Jura", (900, 1200), "Froid continental marqué (gel intense), neige abondante à basse altitude", "Loi Montagne, PPR", "Accès routier aisé ; forte saisonnalité nordique"),
    ("Vosges", (650, 1200), "Humide, gel-dégel fréquent, neige irrégulière", "Loi Montagne, PPR", "Accès aisé ; enneigement aléatoire → usages 4 saisons prioritaires"),
    ("Massif central", (1100, 1400), "Vent fort, burons exposés, gel, brouillard givrant", "Loi Montagne, PPR, sites classés (volcans) à vérifier",
     "Accès routier ; exposition au vent → ancrages renforcés"),
]


def t_terr():
    rows = []
    for t, (a0, a1), clim, reg, log in TERR:
        lo = calc.snow_sk("C2", a0) * 0.8
        hi = calc.snow_sk("E", a1) * 0.8
        rows.append((t, f"{a0}–{a1}", f"{f2(lo)} à {f2(hi)}", clim, reg, log))
    return md(["Territoire", "Altitudes indicatives des stations (m)", "Enveloppe s toiture (kN/m²) — C2 bas / E haut, à confirmer", "Exigences climatiques",
               "Exigences réglementaires (à confirmer)", "Exigences logistiques"], rows, "llrlll")


def t_brisbane():
    m = M["COOL"]
    rows = []
    for lab, Te, RH in (("Été humide (hyp.)", 32, 0.70), ("Épisode chaud (hyp.)", 36, 0.55), ("Désert chaud +45 °C (réf. COOL)", 45, 0.20)):
        rho, p = calc.rho_air(0, 29)
        we, wi = calc.wratio(Te, RH, p), calc.wratio(26, 0.5, p)
        q = 30 / 3600
        lat_vent = rho * q * 2.45e6 * max(we - wi, 0) * (1 - 0.3)   # récupération enthalpique partielle (hyp.)
        lat_inf = rho * m.volume_int_m3 * 0.5 / 3600 * 2.45e6 * max(we - wi, 0)
        sens_air = rho * 1006 * q * (1 - 0.6) * (Te - 26)
        rows.append((lab, Te, f"{RH*100:.0f} %", f1(we * 1000), f1(wi * 1000), f0(lat_vent + lat_inf + 35), f0(sens_air)))
    return md(["Scénario", "Te (°C)", "HR ext.", "w ext. (g/kg)", "w int. 26 °C/50 % (g/kg)", "Charge latente air + occupant (W)", "Charge sensible air neuf (W)"],
              rows, "lrrrrrr")


TABLES = {"territories": t_terr, "brisbane_latent": t_brisbane}
