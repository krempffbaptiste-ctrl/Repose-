---
docnum: PDF 03
ref: RIP-BEC-03
slug: Plans_cotes_et_vues_industrielles
title: Plans cotés et vues industrielles
rev: A
date: 2026-12-15
status: Préconception — pour revue BEC — NON LIBÉRÉ POUR FABRICATION
---

# Objet et portée {.nobreak}

Ce document rassemble les plans de préconception des gammes RIPOSE : ONE (et ses variantes C, XL, T), SNOW, COOL, MOUNTAIN, ACCESS, RECOVERY et MOUNTAIN HUB. Il fixe aussi le référentiel de cotation commun, les chaînes de cotes, le tableau général des coordonnées et les tolérances proposées.

Tous les plans sont **générés automatiquement** depuis un modèle paramétrique unique (`industrial/engine/geom.py`). Les plans, la nomenclature (PDF 04), les calculs (PDF 05, 06), les fichiers CAO et les rendus (PDF 13) partagent donc exactement les mêmes cotes. Toute modification de cote se fait dans le modèle, puis l'ensemble est régénéré (`python3 industrial/engine/build_all.py`).

> **Nature des plans.** Ce sont des plans d'**encombrement et d'implantation** (boîtes englobantes des composants, interfaces, zones de mouvement et de maintenance). Ce ne sont pas des plans de détail de fabrication. Profilés, assemblages, soudures, ancrages et détails de menuiserie restent à établir par BEC et par les ingénieurs compétents après validation des études (voir §Points à valider).

# Référentiel commun

| Élément | Définition |
|:--|:--|
| Origine O | Coin **extérieur avant-droit** de l'enveloppe, au niveau du **sol support** (dessous des pieds en position nominale) |
| Face avant | Face portant la porte principale (exception : ONE-C, porte sur la face droite) |
| Axe +X | De l'avant vers l'arrière (longueur L) |
| Axe +Y | De la droite vers la gauche, vu de l'extérieur face à la porte (largeur W) |
| Axe +Z | Vers le haut (hauteur H) |
| Sens | Repère direct (X ∧ Y = Z) |
| Unités | Millimètres ; angles en degrés |
| Description d'un composant | Coin minimal (X, Y, Z) + dimensions (ΔX, ΔY, ΔZ) ; zones de maintenance et de mouvement décrites de la même façon |

Projections utilisées sur les plans : vue de face = observateur côté −X (la droite du plan correspond à −Y) ; vue latérale gauche = observateur côté +Y ; vues de dessus avec X vers la droite et Y vers le haut du plan. Les coupes sont repérées par la valeur du plan de coupe (ex. « Plan de coupe Y = 500 »).

# Synthèse dimensionnelle des gammes

{{T:dims}}

## Empilement vertical (niveaux Z)

### RIPOSE ONE (intérieur)
{{T:stack_ONE}}

### SNOW / COOL / MOUNTAIN (extérieur)
{{T:stack_SNOW}}

### ACCESS et RECOVERY (plancher bas)
{{T:stack_ACCESS}}

# Faisabilité de la cabine ONE de 2 m²

## Chaînes de cotes de la version de référence (fauteuil inclinable)

{{T:chain_ONE}}

Les trois chaînes de cotes bouclent exactement sur l'enveloppe de 2000 × 1000 × 2300 mm. Les marges sont faibles et sont toutes listées dans les vérifications ci-dessous.

{{T:checks_ONE}}

## Conflits dimensionnels identifiés (non masqués)

1. **Couchage à plat** : une couchette de 1850 mm (ONE-C) tient dans 1876 mm intérieurs, mais elle est **trop courte pour un utilisateur de grande taille**. Il faut environ 1950 mm pour couvrir un homme du 95e centile, à confirmer par des données anthropométriques à jour. Le couchage plat impose aussi une **porte latérale** et une sortie « assis au bord du lit ». **Statut : Non résolue.**
2. **Passage de porte** : avec un vantail de 820 mm dans une face de 1000 mm, le passage utile estimé est de 780 mm. Le critère envisagé (≥ 770 mm pour un local de moins de 30 m², référentiel accessibilité ERP à confirmer) laisse **10 mm de marge**. L'huisserie doit être intégrée aux poteaux d'angle. **Statut : À valider par un spécialiste.**
3. **Accessibilité UFR** : un fauteuil roulant ne peut pas faire demi-tour (Ø 1500) dans la ONE. **La ONE n'est pas accessible** ; l'offre accessible est la cabine ACCESS. **Statut : Définie.**
4. **Hauteur sous plénum** : 1898 mm au droit du plénum arrière, au-dessus de la tête de l'occupant assis ou incliné. C'est acceptable pour l'usage, mais la zone de porte doit rester à 2078 mm. **Statut : Calcul préliminaire.**
5. **Thermique** : sans rafraîchissement actif, la cabine dépasse la température du hall d'environ 4,6 K à 30 m³/h (voir PDF 05). **Statut : Non résolue.** C'est une décision BEC/RIPOSE (voir PDF 14).

## Variantes étudiées

| Variante | Enveloppe (mm) | Emprise | Usage | Avantages | Limites | Statut |
|:--|:--|--:|:--|:--|:--|:--|
| ONE (R) — fauteuil inclinable | 2000 × 1000 × 2300 | 2,00 m² | Repos assis / semi-allongé | Respecte 2 m² ; porte frontale ; zone debout de 836 mm | Pas de couchage à plat ; fauteuil à retour **manuel** obligatoire | Référence proposée |
| ONE-C — couchage compact | 2000 × 1000 × 2300 | 2,00 m² | Sommeil allongé | Couchage à plat | Couchette 1850 mm trop courte pour les grands ; porte latérale ; sortie assise au bord du lit ; dégagement extérieur latéral ≥ 900 mm | Non résolue |
| ONE-XL — légèrement agrandie | 2200 × 1100 × 2300 | 2,42 m² | Repos assis ou couchage 1950 × 800 | Marges confortables (zone debout 1036 mm, largeur 976 mm) | Dépasse 2 m² (+21 %) | Hypothèse — recommandée si l'emprise le permet |
| ONE-T — technique déportée | 2000 × 1000 × 2300 | 2,00 m² | Comme ONE | Hauteur libre de 2078 mm partout ; ventilateurs hors cabine (acoustique) ; masse réduite | Local technique mutualisé à créer sur site ; interfaces à définir avec l'exploitant | Non résolue (dépend du site) |

{{T:checks_ONE-C}}

{{T:checks_ONE-XL}}

# Vérifications dimensionnelles des autres gammes

## SNOW / COOL / MOUNTAIN
{{T:checks_SNOW}}

COOL — vérification complémentaire :
{{T:checks_COOL}}

## ACCESS
{{T:checks_ACCESS}}

## RECOVERY
{{T:checks_RECOVERY}}

## MOUNTAIN HUB
{{T:checks_HUB}}

## Contrôle d'encombrement hors tout (chaîne de cotes globale)

Le contrôle ci-dessous est calculé automatiquement : il compare l'encombrement de tous les composants (hors équipements posés au sol à l'extérieur : marche, consigne à skis, grille) à l'enveloppe nominale.

{{T:envelope}}

Les dépassements relevés sont des **éléments de toiture extérieurs** : arrêts de neige (+40 mm, SNOW/MOUNTAIN) et ombrière ventilée (+60 mm en hauteur, débord de 150 mm, COOL). C'est une **décision à prendre avec BEC** : accepter une hauteur hors tout de 2540/2560 mm, ou réduire l'épaisseur de toiture d'autant, ce qui modifie la thermique.

# Recherche de conflits d'encombrement (clash)

Contrôles effectués sur le modèle :

| Contrôle | Méthode | Résultat | Action |
|:--|:--|:--|:--|
| Débattement fauteuil incliné (ONE) / paroi avant | Zone de mouvement X 188 → 1938 comparée à la face intérieure de porte (X 62) | Jeu de 126 mm | Porte ouvrant vers l'extérieur : pas d'interférence avec le vantail |
| Débattement fauteuil / plénum | Hauteur maxi du fauteuil incliné ≈ 900 mm < 1898 mm sous plénum | OK | — |
| Vantail ouvert / circulation extérieure | Zone balayée R 820 mm côté extérieur | **Empiète sur la circulation** | Prévoir une bande de circulation ≥ 1800 mm devant les portes (plan PLN-03-ONE-21) |
| Consigne à skis / zone de maintenance (SNOW, MOUNTAIN) | Intersection de boîtes | Conflit détecté en version initiale, **corrigé** : consigne déplacée en face droite (X 1650–2550, Y −450…−50) | Vérifier qu'elle ne masque pas la fenêtre (X 900–1600) |
| Casier casque / patères / allée d'évacuation (SNOW, MOUNTAIN) | Intersection avec l'allée Y 965–1635 | Conflit détecté en version initiale (allée réduite à 370 mm), **corrigé** : casier et patère regroupés dans le vestibule avant-droit | Les équipements de ski n'obstruent plus le passage |
| Colonne technique / allée (SNOW, MOUNTAIN, COOL) | Allée de 50 mm au droit de la colonne (tête de couchette) | Accepté : ce n'est pas un cheminement | Sortie latérale de couchette sur 1450 mm |
| Porte avant / lecteur extérieur (ONE) | Détection automatique de collisions (`engine/clash.py`) | Conflit initial : la façade de 1000 mm est entièrement occupée par la baie de porte (Y 62–938). **Corrigé** : lecteur encastré en face droite, près de l'angle avant (X 122–222) | Vérifier la lisibilité et le cheminement de l'usager |
| Plénum ONE : unité de ventilation / batterie 24 V | Détection automatique | Conflit initial (boîtes superposées). **Corrigé** : batterie déplacée côté gauche du plénum (Y 768–918) | Valider avec les dimensions réelles des équipements |
| Prises / chargeur / SOS (ONE) | Détection automatique | Conflit initial. **Corrigé** : SOS n°1 déplacé près de l'accoudoir (X 1338, Z sol + 650) | Vérifier l'atteinte en position inclinée (maquette 1:1) |
| Colonne technique extérieure : ventilation / coffret / batterie / contrôleur | Détection automatique | Conflit initial. **Corrigé** par empilement vertical : ventilation Z +10, coffret +340, batterie +660, contrôleur +800, CVC +1100 | Vérifier les accès de maintenance de chaque niveau |
| Tablette / écran ; casier casque / SOS n°2 (SNOW, MOUNTAIN) | Détection automatique | Conflits initiaux. **Corrigés** : écran à X 935 ; SOS n°2 sur la paroi gauche, près de la porte | — |
| Synthèse | `engine/clash.py` sur tous les modèles | {{V:sum(len(__import__('clash').clashes(M[k])) for k in tables.MODELS_DOC)}} collision résiduelle | Contrôle à relancer à chaque modification du modèle |

# Tableau général des coordonnées

Les tableaux ci-dessous donnent, pour chaque composant dessiné : coordonnées du coin minimal, dimensions, zone de maintenance, zone de mouvement et interfaces. L'encombrement fonctionnel est égal à l'encombrement géométrique, augmenté de la zone de mouvement quand il y en a une. Les composants non géométriques (visserie, logiciel, consommables) n'apparaissent que dans la nomenclature (PDF 04).

## RIPOSE ONE (référence)
{{T:coords_ONE}}

## RIPOSE SNOW
{{T:coords_SNOW}}

## RIPOSE COOL
{{T:coords_COOL}}

## RIPOSE MOUNTAIN
{{T:coords_MOUNTAIN}}

## RIPOSE ACCESS
{{T:coords_ACCESS}}

## RIPOSE RECOVERY
{{T:coords_RECOVERY}}

## RIPOSE MOUNTAIN HUB
{{T:coords_HUB}}

## Variantes ONE-C, ONE-XL, ONE-T
{{T:coords_ONE-C}}

{{T:coords_ONE-XL}}

{{T:coords_ONE-T}}

# Tolérances proposées

Les tolérances sont différenciées **par fonction et par procédé**, sans valeur unique pour tout le produit. Ce sont des propositions à confirmer par BEC selon ses moyens (référence de principe : ISO 2768 pour l'usinage, ISO 13920 pour la mécano-soudure, EN 1090-2 pour l'exécution des structures, tolérances des fournisseurs de panneaux).

| Fonction / interface | Procédé | Tolérance proposée | Justification |
|:--|:--|:--|:--|
| Enveloppe extérieure L, W (cabine assemblée) | Assemblage | ± 3 mm | Juxtaposition de cabines (joint de 100 mm), transport |
| Hauteur hors tout H | Assemblage + pieds réglables | ± 5 mm (réglage ± 20 mm) | Compensée par les pieds |
| Diagonales du châssis | Mécano-soudure / assemblage | écart ≤ 3 mm | Équerrage : conditionne la pose des panneaux et de la porte |
| Planéité du châssis (appuis des pieds) | Mécano-soudure | ≤ 3 mm sur 2 m | Répartition des charges ; reprise par les pieds |
| Débit des profilés | Scie CN | ± 0,5 mm | ISO 2768-m |
| Perçages d'assemblage | Usinage CN | ± 0,2 mm (position) | Alignement des inserts et goujons |
| Panneaux sandwich (L, l) | Débit panneau | ± 1 mm ; équerrage ≤ 1 mm/m | Joints et rainures |
| Épaisseur de panneau | Fournisseur | ± 0,5 mm (HPL), ± 2 mm (PIR) | Déclarations fournisseur, à confirmer |
| Baie de porte (largeur × hauteur) | Assemblage | + 2 / 0 mm | Passage utile critique (10 mm de marge sur ONE) |
| Jeu de vantail (périphérique) | Menuiserie | 3 ± 1 mm | Efficacité du joint (acoustique) et absence de frottement |
| Planéité du sol fini | Plancher | ≤ 2 mm sous la règle de 2 m ; ressaut ≤ 2 mm entre éléments | Glissade, chute, nettoyage |
| Seuil de porte | Menuiserie | ressaut ≤ 20 mm (objectif ≤ 15) | Accessibilité, trébuchement |
| Position des commandes (SOS, écran) | Pose | ± 10 mm | Atteinte en position assise / allongée |
| Fixations du mobilier (inserts) | Usinage / pose | ± 1 mm | Interchangeabilité des fauteuils |
| Traversées de toiture (gaines) | Découpe | ± 2 mm | Étanchéité des manchettes |

# Liste des plans

Le dossier contient **20 plans par modèle** pour ONE, ONE-C, ONE-XL, ONE-T, SNOW, COOL, MOUNTAIN, ACCESS et RECOVERY. Il contient aussi 3 plans pour le MOUNTAIN HUB (implantation, isométrie, élévation) et 1 plan d'implantation de 5 cabines. Chaque plan existe en **SVG** (A3, cartouche, éch. normalisée) et en **DXF** (R2010, 1:1, calques par famille de composants, cotes associatives) dans `industrial/out/plans/`.

Numérotation : `PLN-03-<MODÈLE>-<n°>`. n° 01 face · 02 arrière · 03 gauche · 04 droite · 05 dessus · 06 dessous · 07 coupe longitudinale · 08 coupe transversale · 09 isométries · 10 vue éclatée numérotée · 11 châssis · 12 plancher · 13 parois · 14 toiture · 15 mobilier · 16 porte · 17 équipements techniques · 18 passages de câbles · 19 ventilation · 20 interfaces de maintenance.

{{T:plans_index}}

# Planches — RIPOSE ONE (référence)

{{IMG:plans/png/PLN-03-ONE-01.png|PLN-03-ONE-01 — Vue de face cotée|100%}}
{{IMG:plans/png/PLN-03-ONE-02.png|PLN-03-ONE-02 — Vue arrière cotée|100%}}
{{IMG:plans/png/PLN-03-ONE-03.png|PLN-03-ONE-03 — Vue latérale gauche|100%}}
{{IMG:plans/png/PLN-03-ONE-04.png|PLN-03-ONE-04 — Vue latérale droite|100%}}
{{IMG:plans/png/PLN-03-ONE-05.png|PLN-03-ONE-05 — Vue de dessus|100%}}
{{IMG:plans/png/PLN-03-ONE-06.png|PLN-03-ONE-06 — Vue de dessous|100%}}
{{IMG:plans/png/PLN-03-ONE-07.png|PLN-03-ONE-07 — Coupe longitudinale|100%}}
{{IMG:plans/png/PLN-03-ONE-08.png|PLN-03-ONE-08 — Coupe transversale|100%}}
{{IMG:plans/png/PLN-03-ONE-09.png|PLN-03-ONE-09 — Isométries|100%}}
{{IMG:plans/png/PLN-03-ONE-10.png|PLN-03-ONE-10 — Vue éclatée numérotée|100%}}
{{IMG:plans/png/PLN-03-ONE-11.png|PLN-03-ONE-11 — Châssis|100%}}
{{IMG:plans/png/PLN-03-ONE-12.png|PLN-03-ONE-12 — Plancher|100%}}
{{IMG:plans/png/PLN-03-ONE-13.png|PLN-03-ONE-13 — Parois|100%}}
{{IMG:plans/png/PLN-03-ONE-14.png|PLN-03-ONE-14 — Toiture|100%}}
{{IMG:plans/png/PLN-03-ONE-15.png|PLN-03-ONE-15 — Mobilier|100%}}
{{IMG:plans/png/PLN-03-ONE-16.png|PLN-03-ONE-16 — Porte|100%}}
{{IMG:plans/png/PLN-03-ONE-17.png|PLN-03-ONE-17 — Équipements techniques|100%}}
{{IMG:plans/png/PLN-03-ONE-18.png|PLN-03-ONE-18 — Passages de câbles|100%}}
{{IMG:plans/png/PLN-03-ONE-19.png|PLN-03-ONE-19 — Ventilation|100%}}
{{IMG:plans/png/PLN-03-ONE-20.png|PLN-03-ONE-20 — Interfaces de maintenance|100%}}
{{IMG:plans/png/PLN-03-ONE-21.png|PLN-03-ONE-21 — Implantation de cinq cabines|100%}}

# Planches — SNOW, COOL, MOUNTAIN

{{IMG:plans/png/PLN-03-SNOW-01.png|PLN-03-SNOW-01 — Vue de face|100%}}
{{IMG:plans/png/PLN-03-SNOW-07.png|PLN-03-SNOW-07 — Coupe longitudinale|100%}}
{{IMG:plans/png/PLN-03-SNOW-08.png|PLN-03-SNOW-08 — Coupe transversale|100%}}
{{IMG:plans/png/PLN-03-SNOW-09.png|PLN-03-SNOW-09 — Isométries|100%}}
{{IMG:plans/png/PLN-03-SNOW-10.png|PLN-03-SNOW-10 — Vue éclatée|100%}}
{{IMG:plans/png/PLN-03-SNOW-15.png|PLN-03-SNOW-15 — Mobilier et équipements ski|100%}}
{{IMG:plans/png/PLN-03-SNOW-17.png|PLN-03-SNOW-17 — Équipements techniques|100%}}
{{IMG:plans/png/PLN-03-SNOW-20.png|PLN-03-SNOW-20 — Maintenance|100%}}
{{IMG:plans/png/PLN-03-COOL-01.png|PLN-03-COOL-01 — Vue de face (ombrière)|100%}}
{{IMG:plans/png/PLN-03-COOL-09.png|PLN-03-COOL-09 — Isométries|100%}}
{{IMG:plans/png/PLN-03-MOUNTAIN-09.png|PLN-03-MOUNTAIN-09 — Isométries|100%}}
{{IMG:plans/png/PLN-03-MOUNTAIN-15.png|PLN-03-MOUNTAIN-15 — Mobilier|100%}}

# Planches — ACCESS, RECOVERY, MOUNTAIN HUB

{{IMG:plans/png/PLN-03-ACCESS-05.png|PLN-03-ACCESS-05 — Vue de dessus|100%}}
{{IMG:plans/png/PLN-03-ACCESS-15.png|PLN-03-ACCESS-15 — Mobilier, aire de rotation et passages|100%}}
{{IMG:plans/png/PLN-03-ACCESS-09.png|PLN-03-ACCESS-09 — Isométries|100%}}
{{IMG:plans/png/PLN-03-RECOVERY-15.png|PLN-03-RECOVERY-15 — Implantation des 6 postes|100%}}
{{IMG:plans/png/PLN-03-RECOVERY-09.png|PLN-03-RECOVERY-09 — Isométries|100%}}
{{IMG:plans/png/PLN-03-RECOVERY-07.png|PLN-03-RECOVERY-07 — Coupe longitudinale|100%}}
{{IMG:plans/png/PLN-03-HUB-01.png|PLN-03-HUB-01 — Implantation MOUNTAIN HUB|100%}}
{{IMG:plans/png/PLN-03-HUB-02.png|PLN-03-HUB-02 — Isométrie MOUNTAIN HUB|100%}}

Les autres planches (toutes les vues de tous les modèles) se trouvent dans `industrial/out/plans/svg` et `industrial/out/plans/dxf`.

# Hypothèses retenues

- Épaisseurs : paroi intérieure W-IN 62 mm ; paroi extérieure W-OUT 165 mm ; toiture extérieure 200 mm (compositions : PDF 04).
- Niveaux : pieds de 40 mm (intérieur) / 50 mm (extérieur) ; châssis de 80 mm (ONE) / 160 mm (extérieur) ; plancher bas sans châssis porteur pour ACCESS et RECOVERY (dalle support requise).
- Fauteuil zéro gravité : redressé 960 × 720 × 1050 mm, incliné 1750 mm, dossier à 80 mm du mur. Ces dimensions sont **génériques** : à remplacer par celles du modèle retenu.
- Porte ONE : vantail de 820 mm, ouvrant vers l'extérieur, affleurant la face extérieure.
- Les plans représentent les encombrements, pas les détails d'assemblage.

# Points à valider

| N° | Point | Responsable | Statut |
|:--|:--|:--|:--|
| P03-01 | Passage utile de porte ONE ≥ 770 mm (critère applicable à confirmer) — marge de 10 mm | Bureau de contrôle / accessibilité + BEC | À valider par un spécialiste |
| P03-02 | Choix entre ONE (2 m²) et ONE-XL (2,42 m²) | RIPOSE + BEC | Décision |
| P03-03 | Couchage compact ONE-C : longueur de couchage insuffisante | RIPOSE | Non résolue |
| P03-04 | Hauteur hors tout SNOW/MOUNTAIN (arrêts de neige) et COOL (ombrière) | BEC | À valider par BEC |
| P03-05 | Ressaut de 235 mm des modèles extérieurs : marche / rampe / plateforme | RIPOSE + accessibilité | Non résolue |
| P03-06 | Dimensions réelles du fauteuil retenu (débattement, retour manuel) | RIPOSE + fournisseur | À tester |
| P03-07 | Applicabilité du référentiel « chambre adaptée » à ACCESS | Bureau de contrôle | À valider par un spécialiste |
| P03-08 | Tolérances : à confirmer selon les moyens de BEC | BEC | À valider par BEC |
| P03-09 | Plans de détail (profilés, assemblages, menuiserie) | BEC + ingénieur structure | Non résolue |
