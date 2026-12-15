"""RIPOSE x BEC — modèle géométrique paramétrique de référence (source unique).

Toutes les cotes sont en millimètres. Toutes les valeurs sont des HYPOTHÈSES de
préconception sauf mention contraire : elles doivent être validées par BEC et par
les spécialistes compétents avant toute fabrication.

Référentiel commun (identique pour tous les modèles) :
  - Origine O : coin extérieur AVANT-DROIT de l'enveloppe, au niveau du sol support
    (Z = 0 = dessous des pieds réglables en position nominale).
  - Face AVANT = face portant la porte principale.
  - +X : de l'avant vers l'arrière (profondeur / longueur L).
  - +Y : de la droite vers la gauche, vu de l'extérieur face à la porte (largeur W).
  - +Z : vers le haut (hauteur H).
  Repère direct (X ^ Y = Z). Chaque composant est décrit par son coin minimal
  (x, y, z) et ses dimensions (dx, dy, dz).
"""
from __future__ import annotations
from dataclasses import dataclass, field, asdict
from typing import Optional

# ----------------------------------------------------------------------------
# Composant
# ----------------------------------------------------------------------------
@dataclass
class Comp:
    code: str            # référence interne RIP-xxx-nnn
    name: str            # désignation
    cat: str             # STR PAR PLN TOI POR VIT THM VEN ELE IOT SEC MOB CLN FIX LOG
    x: float = 0; y: float = 0; z: float = 0
    dx: float = 0; dy: float = 0; dz: float = 0
    mat: str = ""
    mass: float = 0.0    # kg (unitaire, estimatif)
    qty: int = 1
    proc: str = ""       # procédé
    maint: Optional[tuple] = None   # zone de maintenance (x,y,z,dx,dy,dz)
    motion: Optional[tuple] = None  # zone de mouvement (x,y,z,dx,dy,dz)
    func: Optional[tuple] = None    # encombrement fonctionnel si différent
    iface: str = ""      # interfaces
    status: str = "Hypothèse"
    group: str = ""      # groupe pour la vue éclatée
    drawn: bool = True   # présent géométriquement

    @property
    def geom(self):
        return (self.x, self.y, self.z, self.dx, self.dy, self.dz)

    def as_row(self):
        d = asdict(self)
        return d


@dataclass
class Model:
    key: str
    name: str
    L: int; W: int; H: int
    wall: int            # épaisseur paroi courante
    roof: int            # épaisseur toiture (cassette)
    lining_ceiling: int  # faux-plafond acoustique
    z_feet: int          # hauteur pieds (nominale)
    z_chassis: int       # hauteur châssis
    floor_t: int         # épaisseur plancher au-dessus du châssis
    env: str             # intérieur / extérieur
    wall_type: str
    roof_type: str
    floor_type: str
    occupants: int
    notes: list = field(default_factory=list)
    comps: list = field(default_factory=list)
    checks: list = field(default_factory=list)   # (libellé, valeur, critère, ok, statut)

    # --- cotes dérivées -----------------------------------------------------
    @property
    def ff(self):  # niveau du sol fini
        return self.z_feet + self.z_chassis + self.floor_t

    @property
    def ceiling(self):
        return self.H - self.roof - self.lining_ceiling

    @property
    def Li(self):
        return self.L - 2 * self.wall

    @property
    def Wi(self):
        return self.W - 2 * self.wall

    @property
    def Hi(self):
        return self.ceiling - self.ff

    @property
    def footprint_m2(self):
        return self.L * self.W / 1e6

    @property
    def floor_int_m2(self):
        return self.Li * self.Wi / 1e6

    @property
    def volume_int_m3(self):
        return self.Li * self.Wi * self.Hi / 1e9

    def add(self, *cs):
        for c in cs:
            self.comps.append(c)

    def check(self, label, value, crit, ok, status="Calcul préliminaire"):
        self.checks.append((label, value, crit, "OK" if ok else "CONFLIT", status))


# ----------------------------------------------------------------------------
# Briques communes
# ----------------------------------------------------------------------------
def shell(m: Model, door, chassis_mat="Alu 6060-T6", post=None, feet=4,
          windows=()):
    """Châssis, poteaux, parois, toiture, plancher, porte. door = dict(face, y0, w, h, leaf)."""
    L, W, H, t = m.L, m.W, m.H, m.wall
    zf, zc = m.z_feet, m.z_feet + m.z_chassis
    if m.z_chassis == 0:
        zc = zf + m.floor_t  # parois et poteaux posés sur la lisse basse périphérique
    post = post or t
    out = m.env == "extérieur"
    # Pieds
    fpos = [(0, 0), (L - 120, 0), (0, W - 120), (L - 120, W - 120)]
    if feet == 6:
        fpos += [(L / 2 - 60, 0), (L / 2 - 60, W - 120)]
    if feet == 8:
        fpos += [(L / 3 - 60, 0), (2 * L / 3 - 60, 0), (L / 3 - 60, W - 120), (2 * L / 3 - 60, W - 120)]
    for i, (fx, fy) in enumerate(fpos):
        m.add(Comp("RIP-STR-001", f"Pied réglable {'à platine d’ancrage' if out else 'vérin'} #{i+1}", "STR",
                   fx, fy, 0, 120, 120, zf, "Acier galvanisé / inox A4" if out else "Acier zingué + patin EPDM",
                   2.5 if not out else 6.0, proc="Achat catalogue", status="À valider par BEC",
                   iface="Châssis bas (platine boulonnée M12) / sol support", group="chassis"))
    # Châssis bas : 2 longerons + traverses (modèles avec châssis porteur) ; sinon lisse périphérique basse
    cw = 80 if m.z_chassis <= 120 else 100
    cs_mass = 4.3 if "Alu" in chassis_mat else 12.0  # kg/m (estimatif)
    if m.z_chassis > 0:
        m.add(Comp("RIP-STR-010", "Longeron châssis droit", "STR", 0, 0, zf, L, cw, m.z_chassis, chassis_mat,
                   cs_mass * L / 1000, proc="Débit + soudure/visserie", group="chassis",
                   iface="Pieds, poteaux d'angle, plancher", status="À valider par un spécialiste"))
        m.add(Comp("RIP-STR-011", "Longeron châssis gauche", "STR", 0, W - cw, zf, L, cw, m.z_chassis, chassis_mat,
                   cs_mass * L / 1000, proc="Débit + soudure/visserie", group="chassis",
                   iface="Pieds, poteaux d'angle, plancher", status="À valider par un spécialiste"))
        n_tr = max(2, round(L / 650) + 1)
        for i in range(n_tr):
            x = (L - cw) * i / (n_tr - 1)
            m.add(Comp("RIP-STR-012", f"Traverse châssis #{i+1}", "STR", x, cw, zf, cw, W - 2 * cw, m.z_chassis,
                       chassis_mat, cs_mass * (W - 2 * cw) / 1000, proc="Débit + soudure/visserie", group="chassis",
                       iface="Longerons, plancher", status="À valider par un spécialiste"))
    else:
        for nm, (x0, y0, dx, dy) in {"avant": (0, 0, t, W), "arrière": (L - t, 0, t, W), "droite": (t, 0, L - 2 * t, t),
                                     "gauche": (t, W - t, L - 2 * t, t)}.items():
            ln = max(dx, dy)
            m.add(Comp("RIP-STR-013", f"Lisse basse périphérique {nm} (pied de paroi, sans châssis porteur)", "STR", x0, y0, zf, dx, dy, m.floor_t,
                       "Alu 6060-T6", 2.2 * ln / 1000, proc="Débit + usinage", group="chassis",
                       iface="Vérins, panneaux de paroi, plancher bas", status="À valider par un spécialiste"))
    # Points de manutention (fourreaux) — modèles extérieurs à châssis acier uniquement
    if out:
        m.add(Comp("RIP-STR-015", "Fourreaux de fourches (×2) intégrés au châssis", "STR", L / 2 - 500, 0, zf, 1000, W, m.z_chassis,
                   chassis_mat, 0, proc="Intégré", drawn=False, group="chassis",
                   status="À valider par un spécialiste", iface="Chariot élévateur — capacité à dimensionner"))
    else:
        m.add(Comp("RIP-STR-016", "Points de manutention (logements transpalette/roulettes de déplacement sous châssis ou lisse)", "STR",
                   mass=2.0, mat=chassis_mat, proc="Intégré", drawn=False, group="chassis", status="À valider par un spécialiste",
                   iface="Manutention intérieure — capacité à dimensionner"))
    # Plancher
    m.add(Comp("RIP-PLN-001", "Cassette de plancher" + (" isolée" if out else ""), "PLN",
               t, t, zf + m.z_chassis if not out else zf + 20, L - 2 * t, W - 2 * t, (m.floor_t if not out else m.z_chassis - 20 + m.floor_t) - 3,
               m.floor_type, 0, proc="Sandwich collé / vissé", group="floor",
               iface="Châssis (vis + mastic), pied de paroi (joint), seuil porte", status="Hypothèse"))
    m.add(Comp("RIP-PLN-002", "Revêtement de sol PVC/caoutchouc antidérapant R10/R11", "PLN",
               t, t, m.ff - 3, L - 2 * t, W - 2 * t, 3, "Sol PVC homogène ou caoutchouc, remonté en plinthe gorge 100 mm",
               0, proc="Collage + soudure à chaud des joints", group="floor", status="Hypothèse",
               iface="Plinthe à gorge, seuil"))
    # Poteaux d'angle
    for i, (px, py) in enumerate([(0, 0), (L - post, 0), (0, W - post), (L - post, W - post)]):
        m.add(Comp("RIP-STR-020", f"Poteau d'angle #{i+1}", "STR", px, py, zc, post, post, H - zc - m.roof,
                   chassis_mat, (3.0 if "Alu" in chassis_mat else 8.0) * (H - zc) / 1000, proc="Profilé, usinage",
                   group="walls", iface="Châssis bas, ceinture haute, panneaux", status="À valider par un spécialiste"))
    # Ceinture haute
    m.add(Comp("RIP-STR-030", "Ceinture haute (cadre)", "STR", 0, 0, H - m.roof - 60, L, W, 60, chassis_mat,
               (2.5 if "Alu" in chassis_mat else 6.5) * 2 * (L + W) / 1000, proc="Profilé, assemblage", drawn=False,
               group="roof", iface="Poteaux, toiture, parois", status="À valider par un spécialiste"))
    # Parois (hauteur entre dessus châssis et dessous toiture)
    zb, hp = zc, H - m.roof - zc
    m.add(Comp("RIP-PAR-002", "Paroi arrière", "PAR", L - t, post, zb, t, W - 2 * post, hp, m.wall_type, 0,
               proc="Panneau sandwich", group="walls", iface="Poteaux (rainure + joint), toiture, châssis"))
    m.add(Comp("RIP-PAR-003", "Paroi latérale droite", "PAR", post, 0, zb, L - 2 * post, t, hp, m.wall_type, 0,
               proc="Panneau sandwich", group="walls", iface="Poteaux, toiture, châssis"))
    m.add(Comp("RIP-PAR-004", "Paroi latérale gauche", "PAR", post, W - t, zb, L - 2 * post, t, hp, m.wall_type, 0,
               proc="Panneau sandwich", group="walls", iface="Poteaux, toiture, châssis"))
    # Paroi avant découpée autour de la porte
    face = door.get("face", "front")
    y0, dw, dh = door["y0"], door["w"], door["h"]
    if face == "front":
        z_top = m.ff + dh
        if y0 - post > 0:
            m.add(Comp("RIP-PAR-001", "Paroi avant — trumeau droit", "PAR", 0, post, zb, t, y0 - post, hp, m.wall_type, 0,
                       proc="Panneau sandwich", group="walls", iface="Poteau, huisserie"))
        if W - post - (y0 + dw) > 0:
            m.add(Comp("RIP-PAR-001", "Paroi avant — trumeau gauche", "PAR", 0, y0 + dw, zb, t, W - post - (y0 + dw), hp,
                       m.wall_type, 0, proc="Panneau sandwich", group="walls", iface="Poteau, huisserie"))
        m.add(Comp("RIP-PAR-001", "Paroi avant — imposte", "PAR", 0, y0, z_top, t, dw, zb + hp - z_top, m.wall_type, 0,
                   proc="Panneau sandwich", group="walls", iface="Huisserie, ceinture haute"))
    # Toiture
    m.add(Comp("RIP-TOI-001", "Cassette de toiture" + (" isolée, pente 2 % mini" if out else ""), "TOI", 0, 0, H - m.roof, L, W,
               m.roof, m.roof_type, 0, proc="Sandwich + étanchéité" if out else "Panneau sandwich", group="roof",
               iface="Ceinture haute, gaines techniques, trappe", status="Hypothèse"))
    m.add(Comp("RIP-TOI-002", "Faux-plafond acoustique démontable (absorbant revêtu lavable)", "TOI", t, t, m.ceiling, L - 2 * t,
               W - 2 * t, m.lining_ceiling, "Panneau PET/mélamine revêtu film lavable", 0, proc="Achat + découpe",
               group="roof", iface="Ossature plafond (clips)"))
    # Porte
    leaf = door["leaf"]
    swing_out = door.get("swing", "out") == "out"
    m.add(Comp("RIP-POR-002", "Huisserie (bâti) aluminium à rupture de pont thermique" if out else "Huisserie aluminium",
               "POR", 0, y0, m.ff, t, dw, dh, "Alu 6060 anodisé/thermolaqué", 9 if not out else 14,
               proc="Profilés + usinage", group="door", iface="Trumeaux, seuil, gâche/ventouse", status="À valider par BEC"))
    lx = 0 if swing_out else t - 45  # vantail affleurant la face extérieure (dans l'épaisseur de paroi)
    m.add(Comp("RIP-POR-001", "Vantail de porte" + (" isolé" if out else " acoustique"), "POR",
               lx, y0 + (dw - leaf) / 2, m.ff + 5, 45, leaf, dh - 20, "Cadre alu + âme isolante + parements HPL",
               28 if not out else 38, proc="Assemblage", group="door",
               motion=(-leaf - 50, y0, m.ff, leaf + 50, dw, dh) if swing_out else (t, y0, m.ff, leaf, dw, dh),
               iface="Paumelles (3), joint périphérique, crémone/barre", status="À valider par un spécialiste"))
    m.add(Comp("RIP-POR-003", "Poignée intérieure de sortie libre (béquille ou barre, mécanique)", "POR",
               t, y0 + 60, m.ff + 1000, 60, 150, 60, "Inox / alu", 0.8, proc="Achat", group="door",
               iface="Serrure mécanique à fouillot — sortie sans clé ni énergie", status="À valider par un spécialiste"))
    m.add(Comp("RIP-POR-004", "Verrouillage électromécanique côté extérieur (gâche à rupture / serrure motorisée, sortie mécanique prioritaire)",
               "POR", 0, y0 - 25 if y0 > 40 else y0, m.ff + 900, t, 25, 250, "—", 1.2, proc="Achat", group="door",
               iface="Contrôleur d'accès (sec), bus 24 V", status="À valider par un spécialiste"))
    m.add(Comp("RIP-POR-005", "Ferme-porte à glissière côté intérieur (effort ≤ 50 N) + arrêt de porte", "POR", t, y0, m.ff + dh - 80, 40, 300, 60,
               "—", 1.5, proc="Achat", group="door", iface="Vantail, imposte", status="À tester"))
    m.add(Comp("RIP-POR-006", "Contact de position de porte + contact de pêne", "POR", 0, y0 + dw - 30, m.ff + 1200, t, 20, 40,
               "—", 0.05, proc="Achat", group="door", iface="Contrôleur IoT (entrée TOR)", status="Hypothèse", drawn=False))
    m.add(Comp("RIP-VIT-001", "Oculus de porte — verre feuilleté de sécurité 44.2 + film de confidentialité (opalescent en absence d'alimentation)",
               "VIT", lx, y0 + (dw - leaf) / 2 + (leaf - 250) / 2, m.ff + 1100, 45, 250, 600, "Verre feuilleté 44.2 (option PDLC)", 6,
               proc="Achat sur mesure", group="door", iface="Vantail (parclose + joint)", status="À valider par un spécialiste"))
    for i, w in enumerate(windows):
        # w = (face, pos, z, width, height)
        f, p, zz, ww, hh = w
        if f == "left":
            m.add(Comp("RIP-VIT-002", f"Fenêtre fixe triple vitrage feuilleté #{i+1}", "VIT", p, W - t, zz, ww, t, hh,
                       "Triple vitrage feuilleté, Ug ≈ 0,6–0,8 (à confirmer)", 25, proc="Achat sur mesure", group="walls",
                       iface="Paroi gauche (cadre + joint)", status="Hypothèse"))
        if f == "right":
            m.add(Comp("RIP-VIT-002", f"Fenêtre fixe vitrage feuilleté #{i+1}", "VIT", p, 0, zz, ww, t, hh,
                       "Vitrage feuilleté", 25, proc="Achat sur mesure", group="walls", iface="Paroi droite", status="Hypothèse"))
    # fixations (kit)
    m.add(Comp("RIP-FIX-001", "Kit visserie inox A4 / rivets / inserts M6–M12", "FIX", drawn=False, mass=6 if m.L < 3000 else 14,
               mat="Inox A2/A4", proc="Achat", status="À valider par BEC"))
    m.add(Comp("RIP-FIX-002", "Mastics, joints EPDM, adhésifs structuraux", "FIX", drawn=False, mass=4 if m.L < 3000 else 10,
               mat="EPDM / MS-polymère", proc="Achat", status="À valider par BEC"))


def common_tech(m: Model, tech_box, screen_pos, sos_pos, door, exhaust, supply, cornice=True, hvac=None, out=False):
    """Équipements techniques et électroniques communs."""
    tx, ty, tz, tdx, tdy, tdz = tech_box
    m.add(Comp("RIP-VEN-001", "Unité de ventilation double flux " + ("à récupération (échangeur enthalpique)" if out else "simple (insufflation + extraction, ventilateurs EC)"),
               "VEN", tx + 20, ty + 20, tz + 10, min(600, tdx - 40), min(400, tdy - 40), min(160, tdz - 20) if not out else 300,
               "Caisson acier/ABS + ventilateurs EC", 9 if not out else 22, proc="Achat", group="tech",
               maint=(tx, ty, tz, tdx, tdy, tdz), iface="Gaines Ø80–Ø125, coffret ELE (24 V / 230 V), contrôleur (0-10 V + tachy)",
               status="À valider par un spécialiste"))
    m.add(Comp("RIP-VEN-002", "Filtre air neuf ePM1 ≥ 50 % (ISO 16890) + préfiltre", "VEN", tx + 30, ty + 30, tz + 15, 200, 150, 40,
               "Média synthétique", 0.3, proc="Consommable", group="tech", drawn=False, iface="Unité VEN (tiroir sans outil)",
               status="Hypothèse"))
    sx, sy, sz, sdx, sdy, sdz = supply
    m.add(Comp("RIP-VEN-003", "Diffuseur d'insufflation basse vitesse (fente linéaire)", "VEN", sx, sy, sz, sdx, sdy, sdz,
               "Alu laqué", 0.8, proc="Achat", group="tech", iface="Gaine plate, corniche", status="Hypothèse"))
    ex, ey, ez, edx, edy, edz = exhaust
    m.add(Comp("RIP-VEN-004", "Bouche d'extraction (démontable sans outil)", "VEN", ex, ey, ez, edx, edy, edz,
               "Alu laqué / ABS", 0.5, proc="Achat", group="tech", iface="Plénum technique", status="Hypothèse"))
    m.add(Comp("RIP-VEN-005", "Gaines (insufflation + rejet + prise d'air) et silencieux", "VEN", drawn=False, mass=3 if not out else 6,
               mat="Gaine semi-rigide alu isolée / PE", proc="Achat", status="Hypothèse",
               iface="Unité VEN, traversées toiture (manchettes étanches)"))
    m.add(Comp("RIP-VEN-006", "Pressostat différentiel (détection défaut débit / filtre colmaté)", "VEN", drawn=False, mass=0.2,
               mat="Achat catalogue", proc="Achat", status="Hypothèse",
               func="Détection panne ventilation indépendante du capteur CO2 (alarme SAFE)",
               iface="Prises de pression amont/aval unité VEN, entrée TOR contrôleur"))
    if cornice:
        m.add(Comp("RIP-ELE-010", "Corniche technique (gaine plate d'air + chemin de câbles + LED indirecte)", "ELE",
                   m.wall, m.W - m.wall - 140, m.ceiling - 90, m.L - 2 * m.wall, 140, 90, "Alu extrudé laqué", 1.2 * m.L / 1000,
                   proc="Profilé + découpe", group="tech", iface="Plafond, VEN-003, ELE-020", status="Hypothèse"))
    # Électricité
    m.add(Comp("RIP-ELE-001", "Coffret électrique (disjoncteur différentiel 30 mA, protections, alim. 24 V)", "ELE",
               tx + tdx - 260, ty + 20, tz + 340 if out else tz + 10, 240, 160 if tdy > 200 else tdy - 40, 300 if out else 150,
               "Coffret IP adapté", 6, proc="Câblage atelier", group="tech", maint=(tx, ty, tz, tdx, tdy, tdz),
               iface="Alimentation site, tous circuits", status="À valider par un spécialiste"))
    m.add(Comp("RIP-ELE-002", "Batterie/ASI 24 V des fonctions de sécurité (≥ 1 h, à dimensionner)", "ELE",
               tx + tdx - 520 if tdx > 600 else tx + 20, ty + tdy - 170 if not out else ty + 20, tz + 10 if not out else tz + 660, 220, 150, 120,
               "LiFePO4 ou AGM", 5, proc="Achat", group="tech", maint=(tx, ty, tz, tdx, tdy, tdz),
               iface="Coffret ELE, contrôleur, éclairage de sécurité, SOS", status="À valider par un spécialiste"))
    m.add(Comp("RIP-ELE-020", "Éclairage LED indirect blanc dynamique 2700–4000 K (variable)", "ELE", drawn=False, mass=0.6,
               mat="Ruban LED 24 V + profilé diffusant", proc="Achat", status="Hypothèse", iface="Driver DALI/0-10V, contrôleur"))
    m.add(Comp("RIP-ELE-021", "Liseuse LED orientable", "ELE", screen_pos[0], screen_pos[1], m.ff + 1300 if m.Hi > 1900 else m.ff + 1150,
               60, 60, 60, "Alu", 0.2, proc="Achat", group="furn", iface="24 V, contrôleur", status="Hypothèse"))
    m.add(Comp("RIP-ELE-022", "Balisage de sol / circulation (LED basse luminance)", "ELE", drawn=False, mass=0.2,
               mat="LED 24 V", proc="Achat", status="Hypothèse"))
    m.add(Comp("RIP-ELE-030", "Prise 230 V 2P+T (sous protection 30 mA)", "ELE", screen_pos[0] + 100, screen_pos[1], m.ff + 700, 80, 40, 80,
               "PC", 0.1, proc="Achat", group="furn", iface="Circuit prises 16 A", status="Hypothèse"))
    m.add(Comp("RIP-ELE-031", "Chargeur USB-C PD (≥ 45 W)", "ELE", screen_pos[0] + 200, screen_pos[1], m.ff + 700, 80, 40, 80,
               "PC", 0.1, proc="Achat", group="furn", iface="24 V ou 230 V", status="Hypothèse"))
    m.add(Comp("RIP-ELE-032", "Chargeur sans fil Qi (facultatif) intégré tablette", "ELE", drawn=False, mass=0.15, mat="—", proc="Achat",
               status="Hypothèse", iface="Tablette MOB, 5–15 W"))
    # IoT
    m.add(Comp("RIP-IOT-001", "Contrôleur local RIPOSE EDGE (automate/SBC industriel, watchdog)", "IOT",
               tx + 20, ty + tdy - 180 if tdy > 400 else ty + 20, tz + 10 if not out else tz + 800, 200, 150, 60,
               "Boîtier DIN", 0.6, proc="Achat + intégration", group="tech", maint=(tx, ty, tz, tdx, tdy, tdz),
               iface="Ethernet/4G, RS-485/Modbus, E/S TOR, 0-10 V", status="À valider par un spécialiste"))
    dy0 = door["y0"]
    if dy0 + door["w"] + 30 + 100 <= m.W - 40:
        rdr = (0, dy0 + door["w"] + 30, 25, 100)
    elif dy0 - 140 >= 40:
        rdr = (0, dy0 - 140, 25, 100)
    else:  # façade entièrement occupée par la porte (ONE) : lecteur encastré en face droite, près de l'angle avant
        rdr = (m.wall + 60, 0, 100, 25)
    m.add(Comp("RIP-IOT-002", "Lecteur extérieur QR + NFC + clavier encastré (IP65 si ext.)", "IOT", rdr[0], rdr[1], m.ff + 1050, rdr[2], rdr[3], 160,
               "Boîtier PC/alu", 0.4, proc="Achat", group="door",
               iface="Contrôleur (RS-485/Wiegand chiffré ou OSDP)", status="À valider par un spécialiste"))
    m.add(Comp("RIP-IOT-003", "Écran de commande intérieur 7\" tactile (lumière, ventilation, température, SOS, réveil)", "IOT",
               screen_pos[0], screen_pos[1], m.ff + 900, 180, 30, 120, "Verre trempé + boîtier", 0.5, proc="Achat",
               group="furn", iface="Contrôleur (Ethernet/RS-485)", status="Hypothèse"))
    m.add(Comp("RIP-IOT-004", "Module capteurs T / HR / CO₂ (NDIR) + COV", "IOT", ex, ey + 20 if edy > 60 else ey, ez - 40, 80, 80, 30,
               "PC", 0.1, proc="Achat", group="tech", iface="Contrôleur (Modbus/I²C)", status="Hypothèse"))
    m.add(Comp("RIP-IOT-005", "Détecteur de présence non intrusif (radar mmWave ou IR passif, sans image)", "IOT",
               m.L / 2, m.W / 2, m.ceiling - 30, 60, 60, 30, "PC", 0.1, proc="Achat", group="tech",
               iface="Contrôleur (TOR/UART)", status="À tester"))
    m.add(Comp("RIP-IOT-006", "Passerelle réseau (Ethernet PoE / 4G LTE-M en secours), VLAN dédié", "IOT", drawn=False, mass=0.3,
               mat="—", proc="Achat", status="Hypothèse", iface="Contrôleur, réseau site"))
    m.add(Comp("RIP-IOT-007", "Compteur d'énergie modulaire (Modbus)", "IOT", drawn=False, mass=0.2, mat="—", proc="Achat", status="Hypothèse"))
    # Sécurité
    for i, sp in enumerate(sos_pos):
        m.add(Comp("RIP-SEC-001", f"Bouton SOS #{i+1} (bouton à accrochage + tirette si couchage, signal lumineux d’acquittement)", "SEC",
                   sp[0], sp[1], sp[2], 60, 30 if sp[1] < 100 or sp[1] > m.W - 100 else 60, 60, "PC jaune/rouge", 0.15, proc="Achat",
                   group="furn", iface="Contrôleur (entrée sécurisée) + relais local vers buzzer/flash extérieur",
                   status="À valider par un spécialiste"))
    m.add(Comp("RIP-SEC-002", "Détecteur de fumée optique (autonome ou relié au SSI du site — à déterminer)", "SEC",
               m.L / 2 - 200, m.W / 2 - 50, m.ceiling - 50, 100, 100, 50, "PC", 0.15, proc="Achat", group="tech",
               iface="Contrôleur + SSI site", status="À valider par un spécialiste"))
    m.add(Comp("RIP-SEC-003", "Bloc d'éclairage de sécurité / balisage sortie (autonomie ≥ 1 h, à confirmer)", "SEC",
               m.wall, door["y0"] + door["w"] / 2 - 100, m.ff + door["h"] + 20, 40, 200, 60, "PC", 0.6, proc="Achat",
               group="door", iface="Circuit éclairage, test périodique", status="À valider par un spécialiste"))
    m.add(Comp("RIP-SEC-004", "Signal extérieur d'alerte (flash + buzzer) et voyant d'état, encastré", "SEC", 0, door["y0"] - 60 if door["y0"] > 80 else door["y0"] + door["w"] + 10,
               m.ff + door["h"] - 50, 10, 50, 50, "PC", 0.2, proc="Achat", group="door", iface="Contrôleur", status="Hypothèse"))
    m.add(Comp("RIP-SEC-005", "Thermostat de sécurité / limiteur de température indépendant", "SEC", drawn=False, mass=0.2,
               mat="—", proc="Achat", status="À valider par un spécialiste", iface="Coupure matérielle chauffage"))
    if hvac:
        hx, hy, hz, hdx, hdy, hdz, label, mass = hvac
        m.add(Comp("RIP-THM-001", label, "THM", hx, hy, hz, hdx, hdy, hdz, "—", mass, proc="Achat", group="tech",
                   maint=(hx - 600 if hx > 600 else hx, hy, hz, 600, hdy, hdz),
                   iface="Coffret ELE (circuit dédié), contrôleur (Modbus/0-10V), évacuation condensats, manchettes Ø160 ou liaisons",
                   status="À valider par un spécialiste"))
        m.add(Comp("RIP-THM-002", "Évacuation des condensats (siphon + cordon chauffant hors gel si ext.)", "THM", drawn=False, mass=0.5,
                   mat="PVC / PE", proc="Achat", status="À valider par un spécialiste"))
    # Logiciel / nettoyage (non géométriques)
    m.add(Comp("RIP-LOG-001", "RIPOSE OS — logiciel embarqué EDGE (licence interne)", "LOG", drawn=False, proc="Développement",
               status="Hypothèse"))
    m.add(Comp("RIP-CLN-001", "Kit nettoyage cabine (raclette, microfibres codées couleur, flacon pH neutre, sacs)", "CLN", drawn=False,
               mass=1.0, mat="—", proc="Achat", status="Hypothèse"))
    m.add(Comp("RIP-CLN-002", "Bouton/QR « nettoyage effectué » côté personnel (via lecteur extérieur badge agent)", "CLN", drawn=False,
               proc="Logiciel", status="Hypothèse"))


def recliner(m, x_back, y, label="Fauteuil inclinable « zéro gravité » à mécanisme manuel (retour sans énergie)", code="RIP-MOB-001",
             recl=1750, upright=960, w=720, h=1050, wallhug=80, idx=""):
    """Fauteuil orienté selon -X (tête côté arrière). x_back = face dossier redressé."""
    x0 = x_back - upright
    m.add(Comp(code, label + idx, "MOB", x0, y, m.ff, upright, w, h, "Structure acier + mousse HR revêtue simili-cuir enduit PU lavable",
               38, proc="Achat + adaptation", group="furn",
               motion=(x_back - recl + wallhug, y, m.ff, recl, w, 900),
               iface="Platine plancher (4 × M8 dans inserts), prise 24 V si option chauffage", status="À tester"))
    return x_back - recl + wallhug


def bed(m, x, y, l, w, h=450, label="Couchette compacte (sommier lattes + matelas mousse HR housse lavable)", code="RIP-MOB-002"):
    m.add(Comp(code, label + f" {l}×{w}", "MOB", x, y, m.ff, l, w, h, "Structure alu/contreplaqué + matelas 120 mm", 30, proc="Fabrication",
               group="furn", iface="Parois (fixations), plancher", status="À tester"))


def furniture_common(m, tab, hook, bag, headrest=None, foot=None):
    m.add(Comp("RIP-MOB-010", "Tablette rabattable (charge 15 kg, bords arrondis)", "MOB", *tab, "HPL compact 12 mm", 2.5, proc="Découpe CN",
               group="furn", motion=(tab[0], tab[1] - (300 if tab[1] > m.W / 2 else -tab[4]), tab[2] - 300, tab[3], 300, 300),
               iface="Paroi (charnière + compas)", status="Hypothèse"))
    m.add(Comp("RIP-MOB-011", "Patère double renforcée", "MOB", *hook, "Inox brossé", 0.3, proc="Achat", group="furn",
               iface="Paroi (insert fileté)", status="Hypothèse"))
    m.add(Comp("RIP-MOB-012", "Rangement sac (casier ouvert, ≥ 30 L)", "MOB", *bag, "HPL compact 10 mm", 4, proc="Découpe CN",
               group="furn", iface="Plancher/paroi", status="Hypothèse"))
    m.add(Comp("RIP-MOB-013", "Appuie-tête amovible (housse lavable)", "MOB", drawn=False, mass=0.5, mat="Mousse + enduit PU", proc="Achat"))
    m.add(Comp("RIP-MOB-014", "Repose-pieds (intégré au fauteuil / pouf fixe selon variante)", "MOB", drawn=False, mass=0, proc="Intégré"))
    m.add(Comp("RIP-MOB-015", "Plinthes à gorge et cornières de protection", "MOB", drawn=False, mass=2, mat="PVC/inox", proc="Achat"))


# ----------------------------------------------------------------------------
# Modèles
# ----------------------------------------------------------------------------
WALL_IN = "W-IN 62 mm : HPL compact 8 + ossature alu 45 / laine de roche 45 + membrane lourde 3 + HPL 6"
WALL_OUT = "W-OUT 165 mm : bardage alu 4 + lame d'air 25 + pare-pluie + PIR 100 (ossature à rupteur) + pare-vapeur + vide technique 25 + HPL 8 (+ jeux/tolérances)"
ROOF_IN = "R-IN 62 mm : panneau identique W-IN"
ROOF_OUT = "R-OUT 200 mm : membrane EPDM/TPO + support 18 + PIR 120 + pare-vapeur + ossature + parement"
FLOOR_IN = "F-IN : contreplaqué CTBX/bouleau 18 + sol PVC 2 sur châssis"
FLOOR_OUT = "F-OUT : tôle sous-face 1 + PIR 100 entre longerons + contreplaqué 22 + sol PVC/caoutchouc 3"
FLOOR_LOW = "F-LOW : plancher bas 30 sur vérins 20 (sans châssis porteur — dalle support requise)"


def one(variant="R"):
    """RIPOSE ONE — 2000 × 1000 × 2300. variant R = fauteuil, C = couchage compact, XL = agrandie, T = technique déportée."""
    if variant == "XL":
        m = Model("ONE-XL", "RIPOSE ONE XL (variante agrandie)", 2200, 1100, 2300, 62, 62, 20, 40, 80, 20, "intérieur",
                  WALL_IN, ROOF_IN, FLOOR_IN, 1)
    else:
        m = Model("ONE" if variant == "R" else f"ONE-{variant}",
                  {"R": "RIPOSE ONE (référence — fauteuil inclinable)", "C": "RIPOSE ONE-C (couchage compact, porte latérale)",
                   "T": "RIPOSE ONE-T (équipements techniques déportés)"}[variant],
                  2000, 1000, 2300, 62, 62, 20, 40, 80, 20, "intérieur", WALL_IN, ROOF_IN, FLOOR_IN, 1)
    L, W, t, ff, ceil = m.L, m.W, m.wall, m.ff, m.ceiling
    if variant == "C":
        door = dict(face="right", y0=0, w=0, h=2000, leaf=820)
        # porte latérale (face droite) — on modélise la porte dans la paroi droite
        shell(m, dict(face="none", y0=0, w=0, h=0, leaf=0))
        # retire le vantail/huisserie fictifs créés en face avant avec w=0
        m.comps = [c for c in m.comps if not (c.cat in ("POR", "VIT") and c.dy <= 0)]
        m.comps = [c for c in m.comps if c.code not in ("RIP-POR-001", "RIP-POR-002", "RIP-VIT-001")]
        dx0 = 400
        m.add(Comp("RIP-POR-002", "Huisserie latérale aluminium", "POR", dx0, 0, ff, 880, t, 2000, "Alu", 9, group="door",
                   proc="Profilés", status="À valider par BEC", iface="Paroi droite"))
        m.add(Comp("RIP-POR-001", "Vantail latéral ouvrant vers l'extérieur", "POR", dx0 + 30, 0, ff + 5, 820, 45, 1980,
                   "Cadre alu + âme + HPL", 28, group="door", motion=(dx0, -870, ff, 880, 870, 1980), status="À valider par un spécialiste",
                   iface="Paumelles, joint"))
        door = dict(face="right", y0=dx0, w=880, h=2000, leaf=820)
    else:
        door = dict(face="front", y0=(W - 876) / 2 + 0, w=876, h=2000, leaf=820)
        shell(m, door)
    T = variant != "T"
    # plénum technique arrière (sauf variante T)
    if T:
        tech = (L - t - 900, t, ceil - 180, 900, W - 2 * t, 180)
        m.add(Comp("RIP-STR-040", "Plénum technique arrière (caisson acoustique, trappe d'accès extérieure côté droit)", "STR",
                   *tech, "Tôle alu 2 + isolant acoustique", 9, proc="Pliage + rivetage", group="tech",
                   maint=(L - t - 900, -800, ceil - 180, 900, 800, 180), iface="Toiture (traversées), corniche, paroi droite (trappe)",
                   status="Hypothèse"))
    else:
        tech = (L - t - 600, t, ceil - 120, 600, 300, 120)
        m.notes.append("Variante T : seuls le contrôleur, les capteurs et un coffret de dérivation restent dans la cabine ; ventilation et "
                       "énergie proviennent d'un local technique mutualisé (1 pour 4 à 8 cabines) — interfaces à définir avec l'exploitant du site.")
    if variant == "C":
        bed(m, L - t - 1850, W - t - 720, 1850, 720)
        screen = (L - t - 700, W - t - 30)
        sos = [(L - t - 400, W - t - 30, ff + 600), (door["y0"] + 900, t, ff + 900)]
        furniture_common(m, (t + 20, W - t - 30, ff + 750, 400, 30, 300), (t + 20, t, ff + 1600, 100, 60, 100),
                         (t + 10, t + 10, ff, 300, 300, 400))
    else:
        xb = L - t - 80
        cy = (W - 720) / 2 if variant != "XL" else t + 60
        reach = recliner(m, xb, cy)
        m.check("Extrémité repose-pieds en position inclinée (X)", f"{reach:.0f} mm", f"> face intérieure porte {t} mm", reach > t,
                "Calcul préliminaire")
        m.check("Zone debout devant fauteuil redressé (X)", f"{xb - 960 - t:.0f} mm", "≥ 700 mm", xb - 960 - t >= 700, "Calcul préliminaire")
        screen = (L - t - 1050, W - t - 30)
        sos = [(L - t - 600, W - t - 30, ff + 650), (t + 10, door["y0"] + door["w"] + 5 if door["y0"] + door["w"] + 70 < W - t else t + 5, ff + 1000)]
        furniture_common(m, (t + 300, W - t - 30, ff + 750, 350, 30, 280), (t + 20, t, ff + 1650, 100, 60, 100),
                         (xb - 960 + 100, cy + 100, ff + 60, 500, 520, 280))  # bac sous assise
    hv = None
    common_tech(m, tech, screen, sos, door,
                exhaust=(L - t - 300, W / 2 - 100, ceil - 180 - 10 if T else ceil - 10, 200, 200, 10),
                supply=(t + 50, W - t - 140, ceil - 90, 400, 140, 20), hvac=hv, out=False)
    if variant == "T":
        m.comps = [c for c in m.comps if c.code not in ("RIP-VEN-001", "RIP-ELE-002")]
        m.add(Comp("RIP-VEN-001", "Raccordement à la ventilation mutualisée (manchettes Ø100 + registres)", "VEN", drawn=False, mass=1,
                   proc="Achat", status="Non résolue"))
    m.add(Comp("RIP-THM-010", "Option rafraîchissement : module compact à compresseur (≈ 400–600 W froid) en plénum — ou débit d'air renforcé (voir PDF 05)",
               "THM", drawn=False, mass=0, proc="Option", status="Non résolue"))
    # --- vérifications
    m.check("Surface extérieure au sol", f"{m.footprint_m2:.2f} m²", "≤ 2,00 m² (ONE)" if variant != "XL" else "variante XL (> 2 m² assumé)",
            m.footprint_m2 <= 2.0 or variant == "XL", "Définie")
    m.check("Largeur intérieure", f"{m.Wi} mm", "≥ 720 (fauteuil) + 2 × 60 jeu = 840", m.Wi >= 840)
    m.check("Hauteur libre (hors plénum)", f"{m.Hi} mm", "≥ 2000 mm (passage porte)", m.Hi >= 2000)
    if T:
        m.check("Hauteur libre sous plénum arrière", f"{m.Hi - 180} mm", "≥ 1400 mm (tête assise + marge)", m.Hi - 180 >= 1400)
    if variant == "C":
        m.check("Longueur de couchage", "1850 mm", "≥ 1950 mm pour P95 homme (≈ 1,88 m + 70 mm)", False, "Non résolue")
    else:
        pu = door["leaf"] - 40
        m.check("Passage utile de porte (estim.)", f"{pu} mm", "≥ 770 mm (local < 30 m², à confirmer)", pu >= 770, "À valider par un spécialiste")
    m.check("Retournement fauteuil roulant Ø1500", "impossible", "ONE non accessible UFR → voir ACCESS", False, "Définie")
    return m


def outdoor(key):
    names = {"SNOW": "RIPOSE SNOW (stations de ski, froid)", "COOL": "RIPOSE COOL (chaleur extrême +45/+50 °C)",
             "MOUNTAIN": "RIPOSE MOUNTAIN (quatre saisons)"}
    m = Model(key, names[key], 2600, 1800, 2500, 165, 200, 20, 50, 160, 25, "extérieur", WALL_OUT, ROOF_OUT, FLOOR_OUT, 1)
    L, W, t, ff, ceil = m.L, m.W, m.wall, m.ff, m.ceiling
    door = dict(face="front", y0=W - t - 880, w=880, h=2000, leaf=830)
    shell(m, door, chassis_mat="Acier S235 galvanisé à chaud", post=165, feet=6,
          windows=[("right", 900, ff + 900, 700, 500)])
    # m.ff here: feet 50 + chassis 160 + 25 = 235 ; plancher isolé entre longerons
    # Colonne technique arrière gauche, accessible par l'extérieur (paroi arrière)
    tech = (L - t - 450, W - t - 620, ff, 450, 620, ceil - ff)
    m.add(Comp("RIP-STR-040", "Colonne technique arrière-gauche (cloison isolée + porte de service extérieure)", "STR", *tech,
               "Tôle acier galva 1,5 + isolant acoustique 30", 35, proc="Pliage + rivetage", group="tech",
               maint=(L, W - t - 620, ff, 800, 620, ceil - ff), iface="Paroi arrière (porte de service verrouillée), toiture, plancher",
               status="Hypothèse"))
    hvlabel = {"SNOW": "PAC air/air monobloc réversible (sans unité extérieure) ≈ 2,0 kW + appoint résistif 1,0 kW (−25 °C) — à sélectionner",
               "COOL": "Climatiseur/PAC monobloc ≈ 2,5 kW froid à +35 °C, sélection selon courbe constructeur à +45/+50 °C — à sélectionner",
               "MOUNTAIN": "PAC air/air monobloc réversible ≈ 2,0 kW + appoint 1,0 kW — à sélectionner"}[key]
    hv = (L - t - 440, W - t - 610, ff + 1100, 430, 600, 900, hvlabel, 45)
    bed(m, L - t - 450 - 1900 if False else L - t - 1900 - 0, t, 1900, 800)  # tête à l'arrière, côté droit
    bed_x = L - t - 1900
    screen = (L - t - 1500, t)
    sos = [(L - t - 500, t, ff + 600), (t + 200, W - t - 30, ff + 1000)]
    furniture_common(m, (bed_x + 1200, t, ff + 800, 400, 30, 280), (t + 20, t + 40, ff + 1650, 120, 60, 120),
                     (bed_x + 200, t + 20, ff + 50, 600, 760, 300))
    if key in ("SNOW", "MOUNTAIN"):
        m.add(Comp("RIP-MOB-020", "Rangement casque + gants (casier ventilé, égouttoir) dans le vestibule, hors cheminement", "MOB",
                   t, t + 180, ff + 900, 300, 400, 550, "HPL compact perforé", 6, proc="Découpe CN", group="furn",
                   iface="Paroi avant (trumeau droit)", status="Hypothèse"))
        m.add(Comp("RIP-MOB-021", "Zone chaussures humides : bac inox encastré affleurant + caillebotis + rigole", "MOB", t + 10, W - t - 450, ff - 40,
                   350, 440, 40, "Inox 304 + caillebotis", 7, proc="Pliage + soudure", group="floor",
                   iface="Plancher (réservation), évacuation EU / bac d'évaporation", status="Hypothèse"))
        m.add(Comp("RIP-MOB-022", "Porte-manteau renforcé (charge 20 kg) au-dessus du casier, séchage par reprise d'air", "MOB", t, t + 180, ff + 1550,
                   60, 400, 150, "Inox", 1, proc="Achat", group="furn", status="Hypothèse"))
        m.add(Comp("RIP-MOB-023", "Consigne à skis extérieure facultative (4 paires, cadenassable) — face droite, hors fenêtre et hors zone de maintenance", "MOB", 1650, -450, 0, 900, 400, 1900,
                   "Acier galva thermolaqué", 45, proc="Mécano-soudure", group="ext", iface="Ancrage sol indépendant — hors passage d'évacuation",
                   status="Hypothèse"))
        m.add(Comp("RIP-PAR-010", "Protections anti-chocs bas de paroi (h 400) + cornières", "PAR", drawn=False, mass=8, mat="HPL/inox",
                   proc="Achat", status="Hypothèse"))
        m.add(Comp("RIP-TOI-010", "Arrêts de neige + bavette anti-chute de glace au-dessus de la porte", "TOI", 0, 0, m.H, L, W, 40,
                   "Alu/acier galva", 12, proc="Achat", group="roof", iface="Toiture", status="À valider par un spécialiste"))
        m.add(Comp("RIP-PLN-010", "Grille gratte-pieds (option seuil chauffant)", "PLN", -600, door["y0"], 0, 600, 880, 30,
                   "Acier galva", 25, proc="Achat", group="ext", status="Hypothèse"))
    if key == "COOL":
        m.add(Comp("RIP-TOI-011", "Ombrière ventilée de toiture (lame d'air 60 mm, tôle claire)", "TOI", -150, -150, m.H, L + 300, W + 300, 60,
                   "Alu laqué blanc (indice de réflexion à préciser)", 40, proc="Pliage", group="roof", iface="Toiture (entretoises)",
                   status="Hypothèse"))
        m.add(Comp("RIP-VIT-010", "Film de contrôle solaire sur vitrages", "VIT", drawn=False, mass=0, proc="Achat"))
    # Marche / rampe : niveau fini à 235 mm
    m.add(Comp("RIP-PLN-011", "Marche/palier extérieur amovible (2 marches) — rampe si accessibilité requise", "PLN", -600, door["y0"] - 60,
               0, 600, 1000, ff - 20 - 0, "Acier galva caillebotis", 40, proc="Mécano-soudure", group="ext",
               iface="Seuil porte (ressaut ≤ 20 mm)", status="Hypothèse"))
    common_tech(m, tech, screen, sos, door, exhaust=(L - t - 450 - 220, W - t - 400, ceil - 10, 200, 200, 10),
                supply=(t + 50, W - t - 140, ceil - 90, 400, 140, 20), hvac=hv, out=True)
    m.check("Largeur intérieure", f"{m.Wi} mm", "≥ couchette 800 + allée 600", m.Wi >= 1400)
    m.check("Longueur intérieure", f"{m.Li} mm", "≥ couchette 1900 + vestibule 300", m.Li >= 2200)
    m.check("Allée latérale le long de la couchette (X 535→1985)", f"{m.Wi - 800} mm sur {L - t - 450 - (L - t - 1900):.0f} mm de long",
            "≥ 600 mm sur le cheminement d'évacuation", m.Wi - 800 >= 600, "Calcul préliminaire")
    m.check("Allée au droit de la colonne technique (tête de couchette)", f"{m.Wi - 800 - 620} mm",
            "non utilisé pour l'évacuation (sortie latérale de couchette sur 1450 mm)", True, "Calcul préliminaire")
    m.check("Hauteur libre", f"{m.Hi} mm", "≥ 2000 mm", m.Hi >= 2000)
    m.check("Ressaut d'accès (niveau fini)", f"{m.ff} mm", "marche/palier requis ; non accessible UFR sans rampe", False, "Non résolue")
    if key == "COOL":
        m.check("Hauteur hors tout avec ombrière", f"{m.H + 60} mm", "enveloppe de référence 2500 mm", False, "À valider par BEC")
    return m


def access():
    m = Model("ACCESS", "RIPOSE ACCESS (accessible UFR)", 3800, 3000, 2400, 62, 62, 20, 20, 0, 30, "intérieur",
              WALL_IN, ROOF_IN, FLOOR_LOW, 1)
    L, W, t, ff, ceil = m.L, m.W, m.wall, m.ff, m.ceiling
    door = dict(face="front", y0=t + 200, w=1000, h=2100, leaf=930)
    shell(m, door, feet=8)
    tech = (L - t - 900, W - t - 1000, ceil - 180, 900, 1000, 180)
    m.add(Comp("RIP-STR-040", "Plénum technique arrière-gauche", "STR", *tech, "Tôle alu + isolant", 12, group="tech",
               maint=(L, W - t - 1000, ceil - 180, 800, 1000, 180), proc="Pliage", status="Hypothèse"))
    # lit 2000 × 900 tête au mur arrière, passages 900 de part et d'autre
    bx, by = L - t - 2000, t + 900
    bed(m, bx, by, 2000, 900, h=480, label="Lit à hauteur 450–500 mm (transfert latéral), barre d'appui relevable")
    m.add(Comp("RIP-MOB-030", "Barre d'appui relevable côté transfert", "MOB", bx + 300, by - 80, ff + 700, 700, 80, 60, "Inox", 4,
               group="furn", status="À valider par un spécialiste"))
    screen = (bx + 1500, t)
    sos = [(bx + 1700, t, ff + 800), (t + 10, t + 120, ff + 900), (bx + 1000, by + 900 + 10, ff + 300)]
    furniture_common(m, (t + 600, W - t - 30, ff + 750, 600, 30, 300), (t + 20, W - t - 60, ff + 1200, 100, 60, 100),
                     (t + 1200, W - t - 400, ff, 500, 380, 600))
    common_tech(m, tech, screen, sos, door, exhaust=(L - t - 400, W - t - 600, ceil - 190, 200, 200, 10),
                supply=(t + 50, W - t - 140, ceil - 90, 600, 140, 20), out=False)
    m.add(Comp("RIP-PLN-012", "Rampe d'accès intégrée (ressaut 50 mm, pente ≤ 10 % — longueur 500 mm)", "PLN", -500, door["y0"], 0, 500,
               door["w"], ff, "Alu antidérapant", 12, proc="Pliage", group="ext", status="À valider par un spécialiste"))
    m.add(Comp("RIP-SEC-010", "Tirette d'appel au sol (cordon) + boucle magnétique (option)", "SEC", drawn=False, mass=0.3, proc="Achat",
               status="À valider par un spécialiste"))
    foot = bx - t
    m.check("Aire de rotation Ø1500 au pied du lit", f"{foot} × {m.Wi} mm", "≥ 1500 × 1500", foot >= 1500 and m.Wi >= 1500,
            "À valider par un spécialiste")
    m.check("Passage côté droit du lit", f"{by - t} mm", "≥ 900 mm (référentiel chambre adaptée à confirmer)", by - t >= 900, "À valider par un spécialiste")
    m.check("Passage côté gauche du lit", f"{W - t - by - 900} mm", "≥ 900 mm", W - t - by - 900 >= 900, "À valider par un spécialiste")
    m.check("Passage utile porte", f"{door['leaf'] - 50} mm", "≥ 830 mm (à confirmer)", door["leaf"] - 50 >= 830, "À valider par un spécialiste")
    m.check("Ressaut d'accès", f"{ff} mm + rampe 500 mm (10 %)", "≤ 20 mm de ressaut ou rampe conforme", True, "À valider par un spécialiste")
    m.check("Hauteur des commandes", "900–1300 mm (écran 900, SOS 800 + 300)", "0,90–1,30 m (commandes) — à confirmer", True,
            "À valider par un spécialiste")
    return m


def recovery():
    m = Model("RECOVERY", "RIPOSE RECOVERY (salle collective — 6 fauteuils)", 6000, 3000, 2700, 62, 62, 20, 20, 0, 30, "intérieur",
              WALL_IN, ROOF_IN, FLOOR_LOW, 6)
    L, W, t, ff, ceil = m.L, m.W, m.wall, m.ff, m.ceiling
    door = dict(face="front", y0=(W - 1000) / 2, w=1000, h=2100, leaf=930)
    shell(m, door, feet=8, post=100)
    # issue de secours arrière (même huisserie) — représentée par une découpe simplifiée
    m.comps = [c for c in m.comps if c.code != "RIP-PAR-002"]
    for nm, yy, ww in (("droit", 100, (W - 1000) / 2 - 100), ("gauche", (W + 1000) / 2, (W - 1000) / 2 - 100)):
        m.add(Comp("RIP-PAR-002", f"Paroi arrière — trumeau {nm}", "PAR", L - t, yy, 0, t, ww, m.H - m.roof, WALL_IN, 0, group="walls",
                   proc="Panneau sandwich"))
    m.add(Comp("RIP-PAR-002", "Paroi arrière — imposte", "PAR", L - t, (W - 1000) / 2, ff + 2100, t, 1000, m.H - m.roof - ff - 2100, WALL_IN, 0,
               group="walls"))
    m.add(Comp("RIP-POR-010", "Porte d'issue arrière (barre anti-panique, sortie libre)", "POR", L - 45, (W - 930) / 2, ff + 5, 45, 930, 2080,
               "Cadre alu + HPL", 30, group="door", motion=(L, (W - 1000) / 2, ff, 980, 1000, 2080), status="À valider par un spécialiste"))
    tech = (t, (W - 1000) / 2, ceil - 300, L - 2 * t, 1000, 300)
    m.add(Comp("RIP-STR-040", "Plénum technique central (au-dessus de l'allée), trappes d'accès en sous-face", "STR", *tech,
               "Tôle alu + isolant acoustique", 60, group="tech", maint=(t, (W - 1000) / 2, ff, L - 2 * t, 1000, ceil - 300 - ff), proc="Pliage",
               status="Hypothèse"))
    pitch = (L - 2 * t) / 3
    for side, cy in (("D", t + 60), ("G", W - t - 60 - 720)):
        for i in range(3):
            xb = t + pitch * (i + 1) - 100
            recliner(m, xb, cy, idx=f" — poste {side}{i+1}")
            if i < 2:
                m.add(Comp("RIP-MOB-031", f"Écran séparatif acoustique h 1400 (poste {side}{i+1}/{side}{i+2})", "MOB", xb + 20, cy - 40 if side == "D" else cy,
                           ff, 40, 800, 1400, "Panneau PET revêtu lavable", 8, group="furn", status="Hypothèse"))
            m.add(Comp("RIP-IOT-008", f"Commande individuelle (lumière/réveil/SOS) poste {side}{i+1}", "IOT", xb - 600, t if side == "D" else W - t - 30,
                       ff + 700, 120, 30, 80, "PC", 0.2, group="furn", status="Hypothèse"))
    screen = (L / 2, t)
    sos = [(t + 10, (W + 1000) / 2 + 50, ff + 1000), (L - t - 30, (W + 1000) / 2 + 50, ff + 1000)]
    m.add(Comp("RIP-MOB-012", "Casiers à sacs (6) côté entrée", "MOB", t + 10, t + 10, ff, 400, 0, 0, drawn=False, mass=25))
    # CVC : unité intérieure gainable extra-plate réversible dans le plénum (charge froid ≈ 2,2 kW à 30 °C hall, PDF 05)
    hv = (t + 1400, (W - 700) / 2, ceil - 300 + 25, 900, 700, 250,
          "PAC split réversible gainable extra-plate ≈ 3,5 kW froid (unité intérieure en plénum)", 30)
    common_tech(m, tech, screen, sos, door, exhaust=(L - t - 600, (W - 200) / 2, ceil - 310, 300, 200, 10),
                supply=(t + 300, (W - 200) / 2, ceil - 310, 600, 200, 10), hvac=hv, out=False)
    m.add(Comp("RIP-THM-003", "Unité extérieure PAC (hors bâtiment ou sur boucle d'eau du site — à décider avec le site)", "THM",
               drawn=False, mass=35, proc="Achat", status="À valider par BEC",
               iface="Liaisons frigorifiques ≤ 15 m (hyp.), alimentation dédiée, support antivibratile",
               func="Rejet de chaleur hors du hall (ne pas rejeter dans le volume du hall)"))
    m.add(Comp("RIP-THM-004", "Liaisons frigorifiques isolées + câble de liaison, mise en service par frigoriste (attestation de capacité)", "THM",
               drawn=False, mass=8, proc="Sous-traitance", status="À valider par un spécialiste",
               iface="Traversée paroi/plénum avec manchette étanche, THM-001/THM-003"))
    m.add(Comp("RIP-THM-005", "Grilles de soufflage (×3) et reprise du gainable, plénum de soufflage isolé", "THM",
               drawn=False, mass=6, proc="Achat", status="Hypothèse",
               iface="Sous-face du plénum technique, trappes d'accès filtre"))
    aisle = W - 2 * t - 2 * (60 + 720)
    m.check("Allée centrale", f"{aisle:.0f} mm", "≥ 900 mm (≥ 1 UP) — à confirmer", aisle >= 900, "À valider par un spécialiste")
    m.check("Deux issues opposées", "avant + arrière", "recommandé (effectif ≤ 19 à confirmer)", True, "À valider par un spécialiste")
    m.check("Longueur par poste incliné", f"{pitch:.0f} mm", "≥ 1750 + 150 mm", pitch >= 1900)
    m.check("Hauteur libre sous plénum", f"{m.Hi - 300} mm", "≥ 2200 mm", m.Hi - 300 >= 2200)
    m.check("Unité gainable dans le plénum (hauteur)", "250 mm + 2 × 25 mm", "≤ 300 mm de plénum — modèle à confirmer", True,
            "À valider par BEC")
    return m


def hub():
    """MOUNTAIN HUB : 6 cabines MOUNTAIN + module de circulation 6000 × 2400 + local technique."""
    m = Model("HUB", "RIPOSE MOUNTAIN HUB (6 MOUNTAIN + module circulation)", 6000, 2600 + 2400 + 2600, 2800, 165, 200, 20, 50, 160, 25,
              "extérieur", WALL_OUT, ROOF_OUT, FLOOR_OUT, 6)
    # Les cabines : longueur 2600 orientée selon Y, porte face au couloir
    for i in range(3):
        for side in (0, 1):
            x0 = 300 + i * 1800
            y0 = 0 if side == 0 else 2600 + 2400
            m.add(Comp("RIP-HUB-0%d%d" % (side, i), f"Cabine MOUNTAIN {'D' if side == 0 else 'G'}{i+1} (porte côté couloir)", "STR",
                       x0, y0, 0, 1800, 2600, 2500, "Module MOUNTAIN", 0, group="mod", status="Hypothèse"))
    m.add(Comp("RIP-HUB-100", "Module de circulation (couloir 1600 + casiers + racks skis + banc)", "STR", 0, 2600, 0, 6000, 2400, 2800,
               "Ossature acier + W-OUT", 0, group="mod", status="Hypothèse"))
    m.add(Comp("RIP-HUB-110", "Sas d'entrée / issue n°1 (pignon avant)", "POR", -1200, 2600 + 400, 0, 1200, 1600, 2700, "—", 0, group="mod"))
    m.add(Comp("RIP-HUB-111", "Issue n°2 (pignon arrière)", "POR", 6000, 2600 + 700, 0, 300, 1000, 2200, "—", 0, group="mod"))
    m.add(Comp("RIP-HUB-120", "Local technique mutualisé (TGBT, CTA, réseau)", "THM", 0, 2600, 0, 300, 2400, 2800, "—", 0, group="mod"))
    m.check("Largeur de couloir", "1600 mm net (entre casiers 400)", "≥ 1400 mm (2 UP) — à confirmer", True, "À valider par un spécialiste")
    m.check("Distance max d'une porte de cabine à une issue", "≤ 3,6 m", "à vérifier selon règlement applicable", True, "À valider par un spécialiste")
    return m


def all_models():
    return [one("R"), one("C"), one("XL"), one("T"), outdoor("SNOW"), outdoor("COOL"), outdoor("MOUNTAIN"), access(), recovery(), hub()]


MAIN = ["ONE", "SNOW", "COOL", "MOUNTAIN", "ACCESS", "RECOVERY", "HUB"]


if __name__ == "__main__":
    for m in all_models():
        print(f"{m.key:10s} ext {m.L}x{m.W}x{m.H}  int {m.Li}x{m.Wi}x{m.Hi}  FF {m.ff}  plafond {m.ceiling}  "
              f"S {m.footprint_m2:.2f} m²  Sint {m.floor_int_m2:.2f}  V {m.volume_int_m3:.2f} m³  comps {len(m.comps)}")
        for c in m.checks:
            print("    ", c)
