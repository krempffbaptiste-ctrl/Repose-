"""Matrice de plateforme : présence de chaque référence interne par modèle (communes / spécifiques)."""
from collections import Counter
from tables import md, M

KEYS = ["ONE", "SNOW", "COOL", "MOUNTAIN", "ACCESS", "RECOVERY"]


def _sets():
    return {k: {c.code: c.name for c in M[k].comps if not c.code.startswith("RIP-HUB")} for k in KEYS}


def t_matrix():
    s = _sets()
    names = {}
    for k in KEYS:
        for code, n in s[k].items():
            names.setdefault(code, n.split(" #")[0].split(" — poste")[0][:60])
    cnt = Counter(c for k in KEYS for c in s[k])
    rows = []
    for code in sorted(names):
        n = cnt[code]
        nature = "Commune (6/6)" if n == 6 else ("Partagée" if n >= 2 else "Spécifique")
        rows.append((code, names[code], *("●" if code in s[k] else "" for k in KEYS), nature))
    return md(["Réf.", "Désignation", *KEYS, "Nature"], rows, "ll" + "c" * len(KEYS) + "l")


def t_summary():
    s = _sets()
    cnt = Counter(c for k in KEYS for c in s[k])
    tot = len(cnt)
    rows = [("Références internes distinctes (6 modèles)", tot), ("Communes aux 6 modèles", sum(1 for c in cnt if cnt[c] == 6)),
            ("Partagées par 2 à 5 modèles", sum(1 for c in cnt if 2 <= cnt[c] < 6)), ("Spécifiques à un seul modèle", sum(1 for c in cnt if cnt[c] == 1)),
            ("Taux de références partagées (≥ 2 modèles)", f"{100 * sum(1 for c in cnt if cnt[c] >= 2) / tot:.0f} %"),
            ("Somme des références si chaque modèle était conçu isolément", sum(len(v) for v in s.values()))]
    return md(["Indicateur de plateforme", "Valeur"], rows, "lr")


TABLES = {"platform_matrix": t_matrix, "platform_summary": t_summary}
