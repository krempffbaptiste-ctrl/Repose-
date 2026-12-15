"""Détection automatique des collisions entre boîtes d'encombrement (équipements, mobilier, porte)."""
from geom import all_models
CATS = {"VEN", "ELE", "IOT", "SEC", "THM", "MOB", "POR", "VIT"}
CONTAINERS = {"RIP-STR-040", "RIP-ELE-010"}
ALLOWED = {("RIP-VEN-003", "RIP-ELE-010"), ("RIP-POR-001", "RIP-VIT-001"), ("RIP-POR-002", "RIP-POR-001"), ("RIP-POR-002", "RIP-VIT-001"),
           ("RIP-POR-002", "RIP-POR-006"), ("RIP-POR-001", "RIP-POR-003"), ("RIP-MOB-012", "RIP-MOB-001"), ("RIP-MOB-012", "RIP-MOB-002"),
           ("RIP-MOB-021", "RIP-PLN-002")}


def inter(a, b, tol=1):
    return all(a[i] + tol < b[i] + b[i + 3] and b[i] + tol < a[i] + a[i + 3] for i in range(3))


def clashes(m):
    cs = [c for c in m.comps if c.drawn and c.dx > 0 and c.dy > 0 and c.dz > 0 and c.cat in CATS and c.code not in CONTAINERS]
    out = []
    for i in range(len(cs)):
        for j in range(i + 1, len(cs)):
            a, b = cs[i], cs[j]
            pair = tuple(sorted((a.code, b.code)))
            if pair in ALLOWED or (pair[1], pair[0]) in ALLOWED or a.code == b.code:
                continue
            if inter(a.geom, b.geom):
                out.append((a.code, a.name[:40], b.code, b.name[:40]))
    return out


if __name__ == "__main__":
    for m in all_models():
        c = clashes(m)
        print(m.key, len(c))
        for x in c:
            print("   ", x)
