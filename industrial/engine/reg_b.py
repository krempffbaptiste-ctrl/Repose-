"""Tableaux complémentaires PDF 04 / 05 / 06 (fork B)."""
import calc
from tables import md, M, f0, f1, f2


def t_insul_compare():
    """Isolant de la paroi W-OUT : U obtenu à 100 mm et épaisseur requise pour U projet = 0,25 W/m²K."""
    base = calc.WALLS["W-OUT"]
    other_R = 0.13 + 0.13 + 0.18 + 0.008 / calc.MAT["HPL"]["lam"]
    rows = []
    for k in ("PIR", "LR", "FB", "LIEGE", "COMP"):
        mat = calc.MAT[k]
        U100 = 1 / (other_R + 0.1 / mat["lam"]) * base["bridge"]
        # épaisseur pour U = 0,25 avec facteur ponts
        Rneed = base["bridge"] / 0.25 - other_R
        e = Rneed * mat["lam"] * 1000
        rows.append((mat["name"], f"{mat['lam']:g}", f2(U100), f0(e), f0(e + 65.5), f1(mat["rho"] * e / 1000), mat["fire"]))
    return md(["Isolant (paroi W-OUT)", "λ (W/m·K)", "U projet à 100 mm", "Épaisseur pour U = 0,25 (mm)", "Paroi totale résultante (mm)",
               "Masse isolant (kg/m²)", "Feu (à vérifier)"], rows, "lrrrrrl")


def t_scen():
    rows = [(s[0], s[1], s[2], s[3], s[4], f"{int(s[5]*100)} %", f"{int(s[6]*100)} %", s[7], s[8], s[9], s[10]) for s in calc.SCEN]
    return md(["Code", "Scénario", "Te base (°C)", "Te moyenne jour (°C)", "Ti visée (°C)", "HR ext.", "HR int.", "Altitude (m)", "I toit (W/m²)",
               "I façade (W/m²)", "Mode"], rows, "llrrrrrrrrl")


def t_rho():
    rows = []
    for alt in (0, 500, 1000, 1500, 2000, 2500):
        r, p = calc.rho_air(alt, 20)
        rows.append((alt, f0(p), f"{r:.3f}".replace(".", ","), f"{r/calc.rho_air(0,20)[0]*100:.0f} %"))
    return md(["Altitude (m)", "Pression (Pa)", "ρ air à 20 °C (kg/m³)", "Capacité volumique relative"], rows, "rrrr")


def t_cool_select():
    m = M["COOL"]
    rows = []
    for s in ("ETE", "C45", "C50"):
        t = calc.thermal(m, s)
        rows.append((t["label"], t["Te"], f0(t["P"]), f"{t['derate']:.2f}".replace(".", ","), f0(t["P_inst"]), f1(t["cop"]), f2(t["E_el"])))
    return md(["Scénario", "Te (°C)", "Charge (W)", "Facteur de déclassement", "Puissance nominale à exiger (W, marge 15 %)", "EER hyp.", "Élec. jour (kWh)"],
              rows, "lrrrrrr")


def t_light():
    rows = [
        ("Éclairage général indirect", "Ambiance, nettoyage", "≥ 100 lx moyen au sol (mode nettoyage 200 lx)", "2700–4000 K", "Ra ≥ 80", "0,5–100 %", "UGR ≤ 19 (sans source vue directe)"),
        ("Éclairage de lecture", "Lecture assise / allongée", "300–500 lx sur le plan de lecture", "3000–4000 K", "Ra ≥ 90", "10–100 %", "Faisceau orientable, pas d'éblouissement du voisin (RECOVERY)"),
        ("Veilleuse / circulation", "Lever nocturne", "1–5 lx au sol", "≤ 2200 K (ambre)", "—", "fixe", "Balisage sol + poignée"),
        ("Réveil lumineux (option)", "Réveil progressif", "0 → 250 lx en 15–30 min", "2200 → 4000 K", "Ra ≥ 80", "progressif", "Piloté par la réservation"),
        ("Éclairage de sécurité", "Évacuation / coupure", "valeur réglementaire à confirmer (repère : 1 lx minimum sur le cheminement, à vérifier)", "—", "—", "—", "Autonomie ≥ 1 h à confirmer ; test périodique"),
        ("Mode maintenance", "Intervention technique", "≥ 300 lx au plan de travail (plénum, colonne)", "4000 K", "Ra ≥ 80", "100 %", "Baladeuse ou éclairage dédié dans le compartiment"),
    ]
    return md(["Fonction", "Usage", "Niveau visé (mesurable)", "CCT", "IRC", "Gradation", "Remarque"], rows)


TABLES = {"insul_compare": t_insul_compare, "scen_list": t_scen, "rho_alt": t_rho, "cool_select": t_cool_select, "light_levels": t_light}
