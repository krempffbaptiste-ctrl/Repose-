"""Descente d'une jambe HUMA après coupure du courant (modèle simplifié).

Deux segments, hanche guidée à la verticale au-dessus de la cheville. Le freinage est
visqueux et passe de c1 à c2 (N.m.s/rad) sur les derniers centimètres. Hypothèses de
préconception : souplesse, échauffement et saturation du moteur sont ignorés.
"""
import math

L1, L2, G = 0.40, 0.385, 9.81
H0, COURSE = 0.776, 0.38
FROTTEMENT, INERTIE = 5.0, 0.15


def descente(masse, c1, c2=None, zone=0.12, frottement=FROTTEMENT, inertie=INERTIE):
    c2 = c1 if c2 is None else c2
    h, v, t, couple_max, dt = H0, 0.0, 0.0, 0.0, 1e-4
    while h > H0 - COURSE and t < 20:
        k = math.pi - math.acos((L1**2 + L2**2 - h * h) / (2 * L1 * L2))
        levier = L1 * L2 * math.sin(k) / h
        reste = h - (H0 - COURSE)
        u = min(1, max(0, (zone + 0.06 - reste) / 0.06))
        couple = (c1 + (c2 - c1) * u) * v / levier + frottement
        couple_max = max(couple_max, couple)
        v = max(0, v + (masse * G - couple / levier) / (masse + inertie / levier**2) * dt)
        h -= v * dt
        t += dt
    return round(t, 2), round(v, 2), round(couple_max)


if __name__ == "__main__":
    print("masse, c1, c2 -> durée (s), vitesse d'arrivée (m/s), couple maximal (N.m)")
    print("sans frein", descente(46.5, 0, frottement=0, inertie=0))
    for cas in ((46.5, 20), (46.5, 80), (46.5, 20, 120), (55, 24, 120), (20, 9, 52)):
        print(cas, descente(*cas))
