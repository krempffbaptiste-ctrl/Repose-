---
docnum: PDF 02
ref: RIP-BEC-02
slug: Dossier_de_conception_mecanique
title: Dossier de conception mécanique
rev: A
date: 2026-12-15
status: Préconception — pour revue BEC — NON LIBÉRÉ POUR FABRICATION
---

# Objet {.nobreak}

Ce document définit l'architecture mécanique de la plateforme RIPOSE :

- découpage en modules, composants communs et spécifiques ;
- choix de châssis, de parois, de plancher, de toiture et de porte ;
- masses, interfaces et démontabilité.

Il justifie les décisions techniques proposées et isole ce qui reste à dimensionner.

> **Limite de responsabilité.** Les sections de profilés, les soudures, les assemblages, les ancrages et les capacités de levage indiqués ici sont des **hypothèses de préconception**. Ils doivent être **dimensionnés et validés par un ingénieur structure qualifié** (Eurocodes et annexes nationales en vigueur) avant toute fabrication.

# Architecture de plateforme commune

## Principe

La gamme repose sur **deux plateformes d'enveloppe** et **un socle d'équipements commun** :

| Plateforme | Modèles | Paroi | Châssis | Plancher | Particularités |
|:--|:--|:--|:--|:--|:--|
| **P-IN** (intérieur) | ONE (+ C, XL, T), ACCESS, RECOVERY | W-IN 62 mm | Alu 6060-T6 (ONE) ; sans châssis porteur pour plancher bas (ACCESS, RECOVERY) | F-IN sur châssis / F-LOW sur vérins | Plénum technique en plafond |
| **P-OUT** (extérieur) | SNOW, COOL, MOUNTAIN (+ HUB) | W-OUT 165 mm | Acier S235 galvanisé à chaud | F-OUT isolé entre longerons | Colonne technique arrière accessible de l'extérieur |
| **Socle commun** | Tous | — | — | — | Porte et sa quincaillerie de sortie libre, contrôleur EDGE, lecteur, capteurs, SOS, éclairage, coffret, ventilation (2 tailles), mobilier modulaire |

Les trois modèles extérieurs partagent **la même enveloppe** (2600 × 1800 × 2500 mm), la même colonne technique et la même porte. Ils se différencient par le générateur thermique, quelques équipements de toiture et les équipements ski. ONE, ONE-C, ONE-XL et ONE-T partagent la même paroi, la même porte et le même plénum. Seules les longueurs de panneaux changent.

## Indicateurs de réduction des références

{{T:platform_summary}}

Les références sont communes en **désignation et en interface**, pas toujours en dimension : une paroi « RIP-PAR-003 » n'a pas la même longueur sur ONE et sur RECOVERY. La standardisation porte donc sur trois niveaux :

- les **profils et compositions** (une seule composition W-IN, une seule W-OUT) ;
- les **pas de panneaux** : il est proposé de calepiner les parois en modules de largeur 1000 mm et 1300 mm, à confirmer avec le fournisseur de panneaux ;
- les **équipements achetés**, identiques sur tous les modèles.

## Composants communs et spécifiques par modèle

{{T:platform_matrix}}

# Architecture de référence

| Sous-ensemble | ONE (référence) | SNOW / COOL / MOUNTAIN | ACCESS / RECOVERY |
|:--|:--|:--|:--|
| Appuis | 4 vérins réglables + patins EPDM | 6 pieds à platine d'ancrage, inox/galva | 8 vérins (plancher bas) |
| Châssis | Cadre alu 80 × 40, 4 traverses | Cadre acier galvanisé 160 × 80, 5 traverses, fourreaux de fourches | Pas de châssis porteur ; lisse périphérique + ceinture haute |
| Ossature verticale | 4 poteaux d'angle 62 × 62 alu | 4 poteaux 165 × 165 (acier + rupteur) | Poteaux alu 62/100 mm |
| Parois | Panneaux W-IN 62 mm | Panneaux W-OUT 165 mm + bardage ventilé | W-IN 62 mm |
| Toiture | Panneau R-IN 62 mm + faux-plafond | Cassette R-OUT 200 mm, pente 2 %, arrêts de neige / ombrière | R-IN + plénum |
| Porte | Battante vers l'extérieur, vantail 820 mm | Battante vers l'extérieur, vantail 830 mm à rupture de pont thermique | Vantail 930 mm, barre de sortie ; issue arrière RECOVERY |
| Technique | Plénum arrière 900 × 876 × 180 mm, trappe latérale extérieure | Colonne arrière-gauche 450 × 620 mm, porte de service extérieure | Plénum (ACCESS : arrière ; RECOVERY : central au-dessus de l'allée) |
| Poste de repos | Fauteuil zéro gravité à retour manuel | Couchette 1900 × 800 | ACCESS : lit 2000 × 900 ; RECOVERY : 6 fauteuils |

# Tableau des décisions techniques

| N° | Sujet | Options comparées | Choix proposé | Justification | Statut |
|:--|:--|:--|:--|:--|:--|
| DT-01 | Format ONE | 2,00 m² fauteuil / 2,00 m² couchage / 2,42 m² XL / technique déportée | ONE fauteuil (référence) + XL en alternative | Seule configuration 2 m² sans conflit bloquant (PDF 03) | À valider par BEC |
| DT-02 | Châssis intérieur | Acier galva / alu / hybride / bois | Alu 6060-T6 | Écart de score non significatif avec l'acier (80,4 contre 80,8) ; alu retenu pour la masse (passage en bâtiment, charge au sol) et l'assemblage vissé | À valider par BEC |
| DT-03 | Châssis extérieur | idem | Acier S235 galvanisé à chaud | Meilleur score pondéré extérieur (85,4/100) : résistance, coût, réparabilité, soudabilité, ancrages | À valider par un spécialiste |
| DT-04 | Paroi intérieure | Sandwich HPL/laine de roche / composite / bois | HPL compact + laine de roche + membrane lourde (W-IN) | Nettoyabilité, masse acoustique, laine de roche classée A1 typiquement (à vérifier) | Hypothèse |
| DT-05 | Paroi extérieure | PIR / laine de roche / fibre de bois / liège | PIR 100 mm + bardage ventilé alu à âme minérale | U ≈ 0,25 W/m²K pour 165 mm ; **réaction au feu du PIR à faire valider** (laine de roche en alternative : +60 mm environ pour le même U) | À valider par un spécialiste |
| DT-06 | Porte | Battante / coulissante | Battante, ouverture vers l'extérieur | Sortie immédiate, étanchéité et acoustique supérieures, pas d'emprise latérale (§ Porte) | À valider par un spécialiste |
| DT-07 | Emplacement de la technique | Plafond / colonne / local déporté | ONE : plénum plafond arrière ; extérieurs : colonne ; ONE-T : local mutualisé | Accès de maintenance sans entrer dans l'espace occupé (extérieurs), hauteur libre préservée à la porte (ONE) | Hypothèse |
| DT-08 | Plancher ACCESS/RECOVERY | Sur châssis / plancher bas sur vérins | Plancher bas 30 mm (sol fini +50) | Ressaut limité à 50 mm + rampe à 10 % de 500 mm ; nécessite une dalle support plane | À valider par un spécialiste |
| DT-09 | Assemblage inter-modules | Soudé / collé / vissé-boulonné | Vissé-boulonné + joints EPDM ; collage limité aux panneaux (dans le module) | Démontabilité, réparation, transport démonté | Hypothèse |
| DT-10 | Fauteuil ONE | Électrique / manuel | Mécanisme manuel (retour sans énergie) | La sortie ne doit dépendre d'aucune énergie | Définie |
| DT-11 | Hauteur hors tout extérieurs | 2500 mm strict / 2540–2560 avec équipements de toiture | À arbitrer | Arrêts de neige (+40 mm) et ombrière (+60 mm) dépassent l'enveloppe | Non résolue |
| DT-12 | Ressaut extérieurs (235 mm) | Marche amovible / rampe / châssis encastré | Marche à 2 hauteurs en standard ; rampe sur site si accessibilité exigée | Le châssis isolé impose cette hauteur | Non résolue |

# Châssis porteur

## Comparaison des solutions

Notation de 1 (défavorable) à 5 (favorable), à dire d'expert, à confirmer par les devis et calculs de BEC. Le score pondéré vaut Σ (poids × note) / 5 et s'exprime sur 100. Deux pondérations sont appliquées, car les enjeux diffèrent entre intérieur et extérieur.

| Critère | Poids ext. | Poids int. | Acier galvanisé | Alu structurel 6060/6082 | Hybride acier-alu | Bois technique (LVL/lamellé) |
|:--|--:|--:|:--|:--|:--|:--|
| Masse | 10 | 15 | 2 — ρ 7850 kg/m³ ; ≈ 12 kg/m en 160 × 80 | 5 — ρ 2700 kg/m³ ; ≈ 4 kg/m en 80 × 40 | 4 | 4 — ρ ≈ 500 kg/m³ mais sections plus fortes |
| Résistance mécanique | 15 | 10 | 5 — E 210 GPa, soudable | 3 — E 70 GPa (flèche ×3 à section égale), résistance réduite en zone soudée | 4 | 3 — sensible à l'humidité, fluage |
| Corrosion | 15 | 5 | 4 — galvanisation à chaud requise, retouches | 5 — couche passive ; attention aux sels de déneigement | 3 — couple galvanique à isoler | 3 — pourriture plutôt que corrosion ; classe d'emploi |
| Durabilité | 10 | 10 | 4 | 4 | 4 | 3 |
| Coût | 15 | 15 | 5 — ≈ 4–5 €/kg galvanisé (hyp.) | 2 — ≈ 8–10 €/kg profilé (hyp.) | 3 | 4 |
| Réparabilité | 8 | 8 | 5 — soudable/réparable partout | 3 — soudure alu spécialisée | 3 | 4 |
| Disponibilité | 7 | 7 | 5 | 4 | 4 | 4 |
| Transport | 5 | 12 | 3 | 5 | 4 | 4 |
| Assemblage | 8 | 12 | 4 — soudé ou boulonné | 5 — profilés à rainures, vissage | 3 — interfaces multiples | 4 |
| Recyclabilité | 7 | 6 | 5 | 5 | 4 — tri nécessaire | 4 — valorisation |
| **Score extérieur /100** | | | **85,4** | 78,4 | 70,8 | 72,0 |
| **Score intérieur /100** | | | 80,8 | **80,4** | 72,0 | 75,0 |

Lecture :

- **En extérieur**, l'acier galvanisé s'impose : résistance aux charges de neige et de vent, ancrages soudés, coût.
- **En intérieur**, l'acier et l'aluminium sont à égalité dans la précision de la méthode. Le choix de l'**aluminium** pour la ONE repose sur sa masse (passage en bâtiment, charge au sol) et sur sa compatibilité avec un assemblage vissé démontable. **BEC est invité à confirmer selon ses moyens** : un atelier orienté mécano-soudure acier peut rendre l'acier plus économique.
- Le **bois technique** n'est pas retenu pour le châssis porteur : sensibilité à l'humidité (neige fondue, nettoyage humide) et comportement au feu à justifier. Il reste envisageable pour l'agencement intérieur.

## Architecture de référence par environnement

| Environnement | Châssis | Ossature | Ancrage | Remarques |
|:--|:--|:--|:--|:--|
| Intérieur ERP (ONE) | Cadre alu 80 × 40 × 4 (hyp.), 2 longerons + 4 traverses, assemblage par équerres et vis inox | Poteaux d'angle alu 62 × 62, ceinture haute alu | Vérins + patins EPDM ; fixation au sol si exigée par l'exploitant (anti-renversement) | Masse estimée ≈ {{V:f0(calc.mass_cog(M['ONE'])[0])}} kg |
| Intérieur plancher bas (ACCESS, RECOVERY) | Pas de châssis porteur ; lisse périphérique alu | Poteaux alu + ceinture haute raidie | Vérins sur dalle plane (tolérance de dalle à exiger) | Monocoque : panneaux participant à la stabilité — à justifier |
| Extérieur froid / montagne (SNOW, MOUNTAIN) | Cadre acier 160 × 80 (hyp.) galvanisé, 2 longerons + 5 traverses, fourreaux de fourches | Poteaux acier 165 mm à rupteurs thermiques | Platines sur massifs / longrines ou vis de fondation — selon étude de sol | Charge de neige de site ; masse ≈ {{V:f0(calc.mass_cog(M['SNOW'])[0])}} kg |
| Extérieur chaud (COOL) | Identique SNOW | Identique | Identique, vent de site | Dilatations à +70 °C de surface : jeux de dilatation des bardages |

## Profilés, assemblages, interfaces (hypothèses à dimensionner)

| Élément | Hypothèse de préconception | Fonction | À vérifier |
|:--|:--|:--|:--|
| Longerons (RIP-STR-010/011) | Alu 80 × 40 × 4 (ONE) ; RHS acier 160 × 80 × 5 (extérieur) | Reprise des charges de plancher vers les pieds | Flèche ≤ L/300 sous 3,0 kN/m² + poids propre ; flambement local |
| Traverses (RIP-STR-012) | Même section, entraxe ≈ 650 mm | Appui du plancher, raidissement | Entraxe compatible avec le plancher (poinçonnement 3 kN) |
| Poteaux d'angle (RIP-STR-020) | Alu 62 × 62 (int.) ; acier 165 × 165 + rupteur (ext.) | Liaison châssis-toiture, réception des panneaux (rainure + joint) | Contreventement : panneaux travaillant ou croix de Saint-André |
| Ceinture haute (RIP-STR-030) | Cadre périphérique 60 mm | Reprise toiture (neige), liaison poteaux | Charge de neige de site |
| Assemblages châssis | Équerres boulonnées M10 classe 8.8 (acier) / vis inox A4 + inserts (alu) | Démontabilité | Calcul des boulons, couple de serrage, freinage |
| Assemblage panneaux | Rainure dans poteau + joint EPDM + vis de serrage tous les 400 mm | Étanchéité et démontage | Étanchéité à l'air/eau, acoustique |
| Pieds (RIP-STR-001) | Vérin M20 réglable ± 20 mm (int.) ; platine 200 × 200 ancrable (ext.) | Mise à niveau, ancrage | Pression au sol, ancrage au vent |
| Fourreaux de fourches (RIP-STR-015) | 2 fourreaux 200 × 80 traversants (ext.) | Manutention chariot | Capacité, marquage, essai de levage |
| Anneaux de levage | Sur ceinture haute (4 points) — **option à dimensionner** | Levage grue | Essai et certificat obligatoires avant usage ; aucune utilisation avant validation |

# Parois multicouches

## Paroi intérieure W-IN (ONE, ACCESS, RECOVERY)
{{T:layers_W-IN}}

## Paroi extérieure W-OUT (SNOW, COOL, MOUNTAIN)
{{T:layers_W-OUT}}

## Toiture extérieure R-OUT
{{T:layers_R-OUT}}

## Plancher extérieur F-OUT
{{T:layers_F-OUT}}

## Synthèse des coefficients U et masses surfaciques
{{T:uvalues}}

## Comparaison des matériaux candidats

{{T:materials}}

Commentaires de conception :

- **Isolant extérieur.** Le PIR offre la meilleure performance par épaisseur (λ ≈ 0,022). C'est décisif pour tenir l'enveloppe de 1800 mm. En contrepartie, son **comportement au feu est le point critique du dossier** et doit être validé en premier. À U égal, la laine de roche (λ ≈ 0,035) demande environ 160 mm d'isolant au lieu de 100, soit environ +120 mm de largeur hors tout ou −120 mm de largeur intérieure. La fibre de bois et le liège sont pénalisés par l'épaisseur et la réaction au feu, mais intéressants pour le bilan carbone.
- **Parement intérieur.** Le stratifié compact HPL est retenu pour son caractère non poreux et sa résistance aux détergents. Il est lourd (≈ 11 kg/m² en 8 mm) : la ONE pèse environ 630 kg, dont ≈ 60 % de parois. **Piste d'allègement** : HPL 4 mm sur âme légère, ou tôle alu laquée en extérieur de la W-IN (gain estimé de 100 à 150 kg, avec perte acoustique à évaluer).
- **Vapeur d'eau.** Le pare-vapeur côté chaud est obligatoire en extérieur : sur la coupe thermique à −25 °C, le plan de rosée se situe dans l'isolant (voir PDF 05).
- **Vitrage.** Verre feuilleté 44.2 pour l'oculus de porte ; triple vitrage feuilleté pour la fenêtre des modèles extérieurs.

{{IMG:renders/R09_coupe_thermique.png|Coupe thermique de la paroi W-OUT (−25 °C / +20 °C)|90%}}

# Plancher

## Exigences

- Antidérapant : **R10 minimum**, R11 en zone d'entrée des modèles montagne (méthode d'essai à confirmer).
- Résistant à l'humidité, facilement nettoyable : sol PVC homogène ou caoutchouc, joints soudés, remontée en plinthe à gorge de 100 mm.
- Résistant aux passages répétés et aux **chaussures de ski** : caoutchouc ou PVC haute densité ; contreplaqué CTB-X 22 mm en extérieur.
- **Sans obstacle** sur le cheminement d'évacuation ; seuil de porte ≤ 20 mm.

## Charges d'exploitation à retenir (hypothèses à confirmer)

| Cas | Valeur proposée | Référence de principe | Statut |
|:--|:--|:--|:--|
| Charge répartie | 3,0 kN/m² | NF EN 1991-1-1, catégorie C1 (lieux de réunion avec tables) — choix conservatif ; cabine individuelle éventuellement en A (1,5 kN/m²) | À valider par un spécialiste |
| Charge concentrée | 3 kN sur 50 × 50 mm | Idem | À valider par un spécialiste |
| Charge du mobilier | Fauteuil 38 kg + occupant 150 kg sur 4 appuis M8 | Hypothèse RIPOSE | Hypothèse |
| Choc | Chute d'un objet de 5 kg de 1 m (bagage, skis) | Hypothèse d'essai | À tester |
| Manutention | Poids propre + accélérations de transport (coefficients à fixer) | À définir | Non résolue |

## Essais à prévoir

Glissance (méthode à confirmer), poinçonnement 3 kN, flèche sous charge répartie, choc, tenue des inserts de mobilier à l'arrachement, étanchéité des joints de sol au nettoyage humide. Les identifiants d'essais sont donnés au PDF 12.

## Neige fondue, infiltrations, condensats (versions extérieures)

| Phénomène | Disposition | Composant |
|:--|:--|:--|
| Neige apportée par les chaussures | Grille gratte-pieds extérieure + bac inox affleurant 350 × 440 mm à caillebotis, côté porte | RIP-PLN-010, RIP-MOB-021 |
| Eau de fonte | Bac relié à une évacuation (si réseau EU) ou bac d'évaporation ventilé ; pente vers le bac | RIP-MOB-021 |
| Infiltration en pied de paroi | Remontée en plinthe, joint de pied de paroi, rejet d'eau extérieur, sous-face tôle étanche | RIP-PLN-001/002 |
| Condensats de la PAC | Siphon + cordon chauffant hors gel ; rejet hors cheminement | RIP-THM-002 |
| Condensation en sous-face | Lame d'air ventilée sous le châssis (pieds de 50 mm, à vérifier selon l'enneigement) ; protection contre la neige soufflée | RIP-STR-001 |

# Toiture

## Exigences et dispositions

| Thème | Disposition proposée | Statut |
|:--|:--|:--|
| Étanchéité | Membrane EPDM/TPO soudée, relevés ≥ 100 mm, manchettes de traversée préfabriquées | Hypothèse |
| Évacuation des eaux | Pente ≥ 2 % vers l'arrière, larmier périphérique, rejet loin de la porte | Hypothèse |
| Résistance au vent | Fixation de la cassette sur la ceinture haute ; soulèvement calculé ci-dessous | À valider par un spécialiste |
| Neige | Charge de site ; arrêts de neige ; bavette au-dessus de la porte | À valider par un spécialiste |
| Ponts thermiques | Rupteurs sur poteaux acier, isolant continu en 2 couches croisées | Calcul préliminaire |
| Protection solaire | COOL : ombrière ventilée (lame d'air 60 mm) ; teintes claires | Hypothèse |
| Accès maintenance | ONE : trappe latérale du plénum (pas d'accès en toiture) ; extérieurs : toiture non accessible au public ; intervention avec protection antichute uniquement | Définie |
| Chute de neige / glace | Arrêts de neige, bavette au-dessus de la porte, zone d'exclusion signalée en façade arrière | À valider par un spécialiste |
| Photovoltaïque (facultatif) | Possible sur ombrière COOL ; **aucune autonomie revendiquée** sans bilan (PDF 10) | Hypothèse |

## Charges de neige (illustration — calcul de site obligatoire)

{{T:snow}}

La charge de neige varie d'un facteur supérieur à 10 entre une station de basse altitude et un site à 2000 m en région E. **Aucune toiture n'est déclarée valable pour toutes les altitudes** : la cassette R-OUT doit être dimensionnée site par site, ou une classe de charge doit être définie (ex. classe 3 kN/m², classe 6 kN/m²), avec interdiction d'implantation au-delà.

## Vent — renversement et soulèvement (ordre de grandeur)

{{T:wind}}

À 26 m/s de vitesse de référence et coefficient d'exposition de 2,0, la cabine extérieure est à peine stable par son poids propre (ratio ≈ 1,2). En site de montagne exposé, les vitesses de référence ne se lisent pas sur une carte et doivent être établies spécifiquement. **L'ancrage est donc exigé pour toutes les implantations extérieures** (EX-STR-002).

# Masses et centres de gravité

{{T:mass}}

Les masses sont calculées composant par composant à partir des masses surfaciques des compositions et des masses estimées des équipements. Le centre de gravité est exprimé dans le référentiel commun. La ONE présente un centre de gravité à ≈ 1,19 m de hauteur pour 1,0 m de largeur. **Risque de basculement en manutention** : déplacement uniquement sur chariot ou transpalette adapté, jamais par basculement sur un côté.

# Interfaces entre modules et démontabilité

{{IMG:plans/png/PLN-03-ONE-10.png|Vue éclatée numérotée — RIPOSE ONE (repères = références internes)|100%}}

| Interface | Modules | Nature | Démontable | Outillage |
|:--|:--|:--|:--|:--|
| I-01 | Pieds ↔ châssis | Platine boulonnée M12 / vérin taraudé | Oui | Clé |
| I-02 | Châssis ↔ cassette plancher | Vis + mastic MS en cordon (non structural) | Oui (découpe du mastic) | Visseuse, cutter |
| I-03 | Châssis ↔ poteaux d'angle | Équerres boulonnées | Oui | Clé |
| I-04 | Poteaux ↔ panneaux de paroi | Rainure + joint EPDM + vis de serrage tous les 400 mm | Oui | Visseuse |
| I-05 | Panneaux ↔ ceinture haute | Rainure + vis | Oui | Visseuse |
| I-06 | Ceinture haute ↔ toiture | Vis + joint ; relevés d'étanchéité (ext.) | Oui (ext. : reprise d'étanchéité) | Visseuse, soudeuse à air chaud |
| I-07 | Huisserie ↔ trumeaux | Vis + calage + joint | Oui | Visseuse |
| I-08 | Vantail ↔ huisserie | 3 paumelles réglables 3D | Oui | Clé Allen |
| I-09 | Mobilier ↔ plancher | 4 inserts M8 sertis | Oui | Clé |
| I-10 | Module technique ↔ plénum / colonne | Rails + connecteurs débrochables (puissance, commande, données) | Oui, sans outil spécial | Tournevis |
| I-11 | Gaines ↔ traversées toiture | Manchettes étanches à colliers | Oui | Tournevis |
| I-12 | Faux-plafond ↔ ossature | Clips | Oui, sans outil | — |

## Démontage pour transport

- **ONE** : transport assemblé (1000 mm de large, ≈ 630 kg). En variante, transport en kit pour les sites à accès difficile (escaliers, monte-charges) : châssis + 6 panneaux + toiture + porte. Le remontage sur site prend environ une journée pour 2 personnes (hypothèse à vérifier sur le prototype).
- **Modèles extérieurs** : transport assemblé sur plateau. Démontage possible de la toiture et des équipements de toiture pour le gabarit routier.
- **RECOVERY / HUB** : transport en modules (panneaux, cassettes) et assemblage sur site.

## Stratégie de remplacement sans destruction des parois

| Élément à remplacer | Accès | Opérations | Pièces neuves |
|:--|:--|:--|:--|
| Unité de ventilation, coffret, contrôleur, batterie | Trappe de plénum (ONE) ou porte de service de la colonne (ext.) | Débrancher les connecteurs, dévisser les rails, sortir le module | Module complet (échange standard) |
| PAC monobloc | Colonne technique, face arrière extérieure | Déconnexion électrique et condensats, dépose du module ; **interventions sur le fluide par personnel certifié uniquement** | Unité |
| Panneau de paroi endommagé | Intérieur + extérieur | Déposer le mobilier voisin, dévisser les serrages de rainure, glisser le panneau hors des poteaux (dépose préalable de la toiture si nécessaire) | Panneau |
| Parement intérieur HPL | Intérieur | Dévissage du parement en version « parement rapporté » (option à étudier) | Parement seul |
| Porte, serrure, ferme-porte | Face avant | Dépose sur paumelles ; serrure par la têtière | Sous-ensemble |
| Revêtement de sol | Intérieur | Mobilier déposé ; décollage/recollage local ou lé complet | Lé |
| Mobilier | Intérieur | 4 vis M8 | Fauteuil / couchette |

# Système de porte : battante ou coulissante

| Critère (§17) | Porte battante vers l'extérieur | Porte coulissante en applique | Porte coulissante à galandage |
|:--|:--|:--|:--|
| Largeur de passage utile (ONE, baie 876 mm) | ≈ 780 mm (vantail 820) | ≈ 780 mm, mais exige ≈ 850 mm de paroi libre à côté de la baie : **impossible sur la face de 1000 mm** | Impossible (pas d'épaisseur de paroi pour la poche) |
| Étanchéité air/eau | Bonne : joint périphérique comprimé, seuil automatique | Médiocre : joints à brosse | Médiocre |
| Isolation thermique / acoustique | Bonne (Rw 30–35 dB visé) | Faible (fuites périphériques) | Faible |
| Effort d'ouverture | ≤ 50 N avec ferme-porte réglé | Faible si bien guidée ; augmente avec l'encrassement et le gel | Idem |
| Durabilité | Paumelles et ferme-porte éprouvés ; endurance à confirmer | Rail et chariots sensibles aux salissures, à la neige et au gel | Idem, maintenance difficile |
| Accessibilité | Poignée à 0,90–1,30 m ; espace de manœuvre côté poussant à prévoir | Bonne pour UFR si motorisée, **mais la motorisation crée une dépendance à l'énergie** | Idem |
| Risque de pincement | Côté paumelles : profil de protection | Bord de fermeture : limitation d'effort si motorisée | Idem |
| Maintenance | Réglage des paumelles, remplacement du joint | Nettoyage des rails, chariots | Difficile |
| Comportement en panne | **Mécanique : la sortie reste toujours possible** | Manuelle possible, mais effort accru en cas de déraillement ou de gel | Risque de blocage |
| Emprise extérieure | Balayage R 820 mm : exige une bande de circulation devant la cabine | Aucune, mais une emprise latérale | Aucune |

**Choix proposé : porte battante ouvrant vers l'extérieur** pour toutes les cabines. Les raisons :

- une sortie immédiate dans le sens de l'évacuation, sans dépendance à l'énergie ;
- la meilleure performance d'étanchéité et d'acoustique ;
- seule solution géométriquement possible sur la ONE.

Contrepartie : le **débattement extérieur** doit être intégré au plan d'implantation, avec une bande ≥ 1800 mm devant les portes (plan PLN-03-ONE-21). Les dispositifs électromécaniques (gâche, serrure motorisée, contacts) et leurs interfaces avec la sortie libre doivent être validés par un spécialiste du contrôle d'accès et de la sécurité incendie.

Vitrage : oculus feuilleté de sécurité 44.2 de 250 × 600 mm, avec film de confidentialité **opalescent en absence d'alimentation** (la vie privée est préservée en cas de panne). La visibilité de l'intérieur par le personnel en situation d'urgence passe par la clé mécanique de secours, pas par une caméra.

# Hypothèses retenues

- Compositions de parois, toitures et planchers telles que décrites (valeurs λ et ρ indicatives, à remplacer par les valeurs déclarées des produits).
- Facteurs de ponts thermiques forfaitaires : +40 % (ossature alu), +25 % (acier à rupteurs), +20 % (toiture), +40 % (plancher extérieur).
- Charges de plancher : catégorie C1 (3,0 kN/m², 3 kN), choix conservatif.
- Neige : formules d'altitude de l'annexe nationale française, telles que connues à la rédaction ; µ1 = 0,8 ; Ce = Ct = 1.
- Vent : c_e = 2,0, c_f = 1,3, soulèvement de toiture c_pe ≈ −0,8 (ordres de grandeur).
- Masses : estimations composant par composant ; mobilier et équipements génériques.
- Notations du comparatif des châssis : à dire d'expert ; prix au kg indicatifs.

# Points à valider

| N° | Point | Responsable | Statut |
|:--|:--|:--|:--|
| P02-01 | Dimensionnement des profilés, assemblages, soudures et ancrages (Eurocodes + AN) | Ingénieur structure | À valider par un spécialiste |
| P02-02 | Choix acier / alu pour le châssis intérieur selon les moyens de BEC | BEC | À valider par BEC |
| P02-03 | Réaction au feu du PIR et des parements ; alternative laine de roche et impact dimensionnel | Contrôleur technique + BEC | À valider par un spécialiste |
| P02-04 | Contreventement : panneaux travaillants ou croix | Ingénieur structure | À valider par un spécialiste |
| P02-05 | Charge de neige et vent de chaque site ; classes de charge de toiture | Ingénieur structure | À valider par un spécialiste |
| P02-06 | Points de levage et fourreaux : capacité, essai, marquage | Ingénieur structure + BEC | À valider par un spécialiste |
| P02-07 | Allègement de la ONE (parement HPL plus mince, tôle alu) et impact acoustique | BEC + acousticien | À valider par BEC |
| P02-08 | Hauteur hors tout des extérieurs (2500 contre 2540/2560 mm) | RIPOSE + BEC | Non résolue |
| P02-09 | Ressaut de 235 mm des extérieurs : marche ou rampe | RIPOSE | Non résolue |
| P02-10 | Validation des dispositifs électromécaniques de porte et de la sortie libre | Spécialiste contrôle d'accès / sécurité incendie | À valider par un spécialiste |
| P02-11 | Calepinage des panneaux (modules de 1000 / 1300 mm) avec le fournisseur | BEC | À valider par BEC |
| P02-12 | Catégorie de charge de plancher (C1 ou A) selon l'usage réel | Ingénieur structure | À valider par un spécialiste |
