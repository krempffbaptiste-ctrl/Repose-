"""Descente d'une jambe HUMA après coupure du courant (modèle simplifié).

Deux segments, hanche guidée à la verticale au-dessus de la cheville. Le freinage est
visqueux et passe de c1 à c2 (N.m.s/rad) sur les derniers centimètres. Hypothèses de
préconception : souplesse, échauffement et saturation du moteur sont ignorés. Le simulateur de huma/frein.js utilise le même modèle.
"""
import math
import random

L1, L2, G = 0.40, 0.385, 9.81
H0, COURSE = 0.776, 0.38
FROTTEMENT, INERTIE = 5.0, 0.15


def descente(masse, c1, c2=None, zone=0.15, frottement=FROTTEMENT, inertie=INERTIE,
             h0=H0, retard=0.02, elan=0.0):
    c2 = c1 if c2 is None else c2
    h, v, t, couple_max, dt = h0, elan, 0.0, 0.0, 5e-4
    while h > H0 - COURSE and t < 20:
        k = math.pi - math.acos((L1**2 + L2**2 - h * h) / (2 * L1 * L2))
        levier = L1 * L2 * math.sin(k) / h
        reste = h - (H0 - COURSE)
        u = min(1, max(0, (zone + 0.06 - reste) / 0.06))
        c = c1 + (c2 - c1) * u if t >= retard else 0  # le frein met du temps à s'établir
        couple = c * v / levier + frottement
        couple_max = max(couple_max, couple)
        v = max(0, v + (masse * G - couple / levier) / (masse + inertie / levier**2) * dt)
        h -= v * dt
        t += dt
    return round(t, 2), round(v, 2), round(couple_max)


def robustesse(c1, c2, zone=0.15, n=300):
    """Part des cas variés qui respectent 0,8 à 1,6 s, 0,5 m/s et 300 N.m."""
    alea, bons = random.Random(2), 0
    for _ in range(n):
        k = alea.uniform(0.72, 1.1)  # le cuivre chaud freine moins
        t, v, couple = descente(alea.uniform(40, 53), c1 * k, c2 * k, zone, alea.uniform(2, 12),
                                h0=alea.uniform(0.74, 0.776), retard=alea.uniform(0.005, 0.03),
                                elan=alea.uniform(0, 0.15))
        bons += 0.8 <= t <= 1.6 and v <= 0.5 and couple <= 300
    return round(100 * bons / n)


if __name__ == "__main__":
    print("masse, c1, c2, zone -> durée (s), vitesse d'arrivée (m/s), couple maximal (N.m)")
    print("sans frein", descente(46.5, 0, frottement=0, inertie=0))
    for cas in ((46.5, 28, 28), (46.5, 80, 80), (46.5, 20, 120, 0.12), (46.5, 28, 160), (55, 28, 160), (18, 10.8, 62)):
        print(cas, descente(*cas))
    print("moteur chaud", descente(46.5, 28 * 0.72, 160 * 0.72))
    print("cas variés réussis (%) :", robustesse(20, 120, 0.12), "avant,", robustesse(28, 160), "réglage retenu")
