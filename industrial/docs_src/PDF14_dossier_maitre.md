---
docnum: PDF 14
ref: RIP-BEC-14
slug: Dossier_maitre_consolide_RIPOSE_BEC
title: Dossier maître consolidé RIPOSE × BEC
rev: A
date: 2026-12-15
status: Préconception — pour revue BEC — NON LIBÉRÉ POUR FABRICATION
---

# Synthèse exécutive {.nobreak}

**Objet.** Ce dossier transforme le concept RIPOSE (cabines de repos intelligentes) en une **plateforme industrielle modulaire**. Il est destiné à BEC, qui doit pouvoir : comprendre le produit, vérifier sa faisabilité, identifier les modifications nécessaires, établir un devis industriel et préparer un prototype **après** validation des études.

**Statut.** Préconception, révision A. **Le dossier n'est pas prêt pour la fabrication.** Les validations critiques listées au §Préparation à la fabrication ne sont pas obtenues : structure, électricité, incendie, accessibilité, essais. Tous les montants sont des **objectifs ou des hypothèses**, pas des devis BEC. Aucune certification, aucun résultat d'essai, aucun partenaire et aucune référence fournisseur ne sont revendiqués.

**Données d'entrée.** Le brief demandait d'analyser « les PDF et visuels RIPOSE joints ». **Aucun fichier n'a été reçu**, ni joint à la demande, ni dans le dépôt, ni dans le Google Drive connecté (recherche « RIPOSE » sans résultat). Le dossier avance donc sur les hypothèses du brief ; il faudra le réaligner à réception des visuels (donnée manquante DM-01).

## Ce qu'il faut retenir

| Sujet | Constat | Conséquence / décision |
|:--|:--|:--|
| ONE en 2 m² | **Faisable en version fauteuil inclinable** : chaînes de cotes bouclées sur 2000 × 1000 × 2300 mm, zone debout de 836 mm, hauteur libre de 2078 mm | Retenue comme référence du prototype (D-01) |
| Passage de porte ONE | 780 mm estimés pour un critère envisagé de 770 mm : **10 mm de marge** | Huisserie intégrée aux poteaux ; critère à confirmer par le bureau de contrôle |
| Couchage à plat dans 2 m² | Couchette de 1850 mm : **trop courte pour un utilisateur grand** ; porte latérale obligatoire | ONE-C non résolue ; alternative ONE-XL 2200 × 1100 (2,42 m²) |
| Accessibilité | La ONE n'est pas accessible UFR ; ACCESS demande une enveloppe de 3800 × 3000 mm (11,4 m²) | Offre accessible = ACCESS |
| Thermique ONE en hall | Sans froid actif : **+{{V:f1(30.6-26)}} K au-dessus du hall** à 30 m³/h (hall 26 °C → ≈ 30,6 °C) | Rafraîchissement à décider (D-02) |
| Versions extérieures | U paroi ≈ {{V:f2(calc.u_value('W-OUT'))}} W/m²K ; chauffage à −25 °C ≈ {{V:f0(calc.thermal(M['SNOW'],'HIV')['P'])}} W en régime établi ; froid à +50 °C ≈ {{V:f0(calc.thermal(M['COOL'],'C50')['P_inst'])}} W à installer | PAC monobloc + appoint (SNOW/MOUNTAIN), climatiseur classe T3 (COOL) |
| Acoustique | Isolement composite estimé ≈ {{V:f0(calc.acoustics(M['ONE'])['R_glob'])}} dB → ≈ {{V:f0(calc.acoustics(M['ONE'])['inside_airport'])}} dB(A) intérieur dans un hall à 68 dB(A) | Objectif sommeil ≤ 35 dB(A) **non atteint sans renfort** (D-20) |
| Masse | ONE ≈ {{V:f0(calc.mass_cog(M['ONE'])[0])}} kg ; extérieures ≈ {{V:f0(calc.mass_cog(M['SNOW'])[0])}} kg | Allègement à étudier (D-05) |
| Coût ONE | Standard ≈ {{V:f0(sum(calc.scenarios(M['ONE'])['Standard'].values()))}} € HT, économique ≈ {{V:f0(sum(calc.scenarios(M['ONE'])['Économique'].values()))}} € HT, pour un objectif de 13 000 € HT | Objectif atteignable en série avec des optimisations (PDF 10) |
| Prototype ONE | Fabrication seule ≈ 19 k€ pour un budget de 15 k€ ; programme complet (études, logiciel, essais, aléas) ≈ 48 k€ | Prototype P0 réduit ou budget à réviser (D-14) |
| Coût de possession | Le **nettoyage** représente ≈ 70–80 % du TCO sur 10 ans (6 passages/j × 10 min) | Conception orientée nettoyage rapide ; durée de nettoyage à mesurer |
| Sécurité | Sortie libre **mécanique**, indépendante de l'énergie, du réseau et du logiciel ; aucune caméra intérieure | Principe intangible ; démonstration par essais FAT/SAT |

# Architecture de référence de la plateforme

## Principe

Une **plateforme commune** de huit sous-ensembles interfacés :

1. Châssis.
2. Cassette de plancher.
3. Quatre parois.
4. Toiture.
5. Bloc-porte.
6. Module technique (ventilation, électricité, contrôleur).
7. Mobilier sur inserts normalisés.
8. Électronique RIPOSE EDGE.

Ces sous-ensembles se déclinent en **deux familles d'enveloppe** :

- **Intérieure** (W-IN, 62 mm) : ONE, ACCESS, RECOVERY.
- **Extérieure** (W-OUT, 165 mm) : SNOW, COOL, MOUNTAIN, HUB.

Électronique, sécurité, porte, ventilation, mobilier et logiciel sont **communs**. Seuls l'enveloppe, le CVC et les accessoires climatiques sont spécifiques.

| Sous-ensemble | ONE | ACCESS | RECOVERY | SNOW | COOL | MOUNTAIN | HUB |
|:--|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| Enveloppe W-IN 62 / plancher | ● (châssis alu) | ● (plancher bas) | ● (plancher bas) | | | | |
| Enveloppe W-OUT 165 + châssis acier galva | | | | ● | ● | ● | ● |
| Bloc-porte (même conception, 2 largeurs : 820 / 930 mm) | ● 820 | ● 930 | ● 930 ×2 | ● 830 | ● 830 | ● 830 | ● |
| Ventilation EC simple / double flux à récupération | simple | simple | simple ×1 (180 m³/h) | DF | DF | DF | centralisée (à étudier) |
| CVC | option froid | option | PAC split gainable | PAC + appoint | clim T3 | PAC + appoint | centralisé (à étudier) |
| Électronique EDGE + lecteur + capteurs + SOS | ● | ● (+ tirette) | ● (+ 6 commandes) | ● | ● | ● | ● |
| Mobilier | fauteuil | lit + barre | 6 fauteuils + écrans | couchette + ski | couchette | couchette + ski | casiers |
| Accessoires climatiques | — | — | — | arrêts de neige, seuil | ombrière, film solaire | arrêts de neige | — |

Le nombre de références communes et spécifiques par modèle se lit dans les BOM (PDF 04 et classeur Excel). L'objectif est d'avoir **moins de 25 % de références spécifiques** par modèle hors enveloppe.

## Tableau des décisions techniques (architecture proposée)

| Domaine | Options étudiées | Choix proposé | Justification | Statut |
|:--|:--|:--|:--|:--|
| Enveloppe ONE | 2,00 m² fauteuil / 2,00 m² couchage / 2,42 m² XL / technique déportée | 2,00 m² fauteuil | Seule variante qui respecte 2 m² sans conflit bloquant | Hypothèse |
| Structure intérieure | Alu / acier / hybride / bois | Alu 6060-T6 | Masse, corrosion, usinage | À valider par BEC |
| Structure extérieure | Alu / acier galva / hybride / bois | Acier S235 galvanisé à chaud | Charges de neige, ancrages, réparabilité | À valider par un spécialiste |
| Paroi intérieure | Sandwich HPL / laine de roche | HPL 8 + LR 45 + membrane lourde + HPL 6 | Nettoyabilité, acoustique, feu (laine minérale) | Hypothèse |
| Paroi extérieure | PIR / laine de roche / fibre de bois / liège | Bardage ventilé + PIR 100 + vide technique | Meilleur U pour l'épaisseur ; **réaction au feu à vérifier** | À valider par un spécialiste |
| Porte | Battante / coulissante | Battante, ouvrant vers l'extérieur, affleurante | Façade de 1000 mm, sortie immédiate | Hypothèse |
| Verrouillage | Gâche / serrure motorisée / ventouse | Serrure à sortie mécanique prioritaire | Sortie sans énergie ni réseau | À valider par un spécialiste |
| Ventilation | Naturelle / simple flux / double flux | Double flux EC indépendante du CVC | Qualité de l'air prioritaire, régulation CO₂ | Hypothèse |
| CVC extérieur | PAC monobloc / split / centralisé | Monobloc (unité isolée), split gainable (RECOVERY), centralisé (HUB) | Aucune unité extérieure à protéger de la neige | À valider par un spécialiste |
| Contrôle | Cloud seul / local + cloud | EDGE local + cloud ; sécurité câblée | Fonctionnement sans Internet | Hypothèse |
| Capteurs | Caméra / radar / IR | Radar mmWave ou IR passif sans image | Vie privée, minimisation | Définie |
| Nettoyage | Automatique / manuel professionnel | Manuel professionnel tracé | Pas d'ozone, d'UV-C exposé ni de pulvérisation | Définie |

## Cotes de référence

{{T:dims}}

{{IMG:renders/R15_modules_assembles.png|Plateforme : modules assemblés (rendu schématique)|80%}}

# Contenu du dossier et livrables

| N° | Document | Contenu principal | Fichier |
|:--|:--|:--|:--|
| PDF 01 | Cahier des charges fonctionnel | Usages, analyse fonctionnelle, exigences, exclusions | `out/pdf/RIP-BEC-01_*.pdf` |
| PDF 02 | Conception mécanique | Plateforme, châssis, parois, plancher, toiture, porte, masses, démontabilité | `out/pdf/RIP-BEC-02_*.pdf` |
| PDF 03 | Plans cotés et vues industrielles | Référentiel, chaînes de cotes, coordonnées, tolérances, planches | `out/pdf/RIP-BEC-03_*.pdf` + `out/plans/` |
| PDF 04 | Matériaux et nomenclature | Matériaux, couches, BOM, fournisseurs | `out/pdf/RIP-BEC-04_*.pdf` |
| PDF 05 | Thermique et ventilation | Scénarios, bilans, CVC, ventilation, acoustique | `out/pdf/RIP-BEC-05_*.pdf` |
| PDF 06 | Électrique et électronique | Schéma fonctionnel, bilans de puissance, éclairage, RIPOSE OS, cybersécurité | `out/pdf/RIP-BEC-06_*.pdf` |
| PDF 07 | Sécurité, risques, réglementation | RIPOSE SAFE, AMDEC, incendie, situations bloquantes | `out/pdf/RIP-BEC-07_*.pdf` |
| PDF 08 | Nettoyage, hygiène, maintenance | RIPOSE CLEAN, parcours agent, cahier des charges de prestation, maintenance | `out/pdf/RIP-BEC-08_*.pdf` |
| PDF 09 | Gamme de fabrication BEC | Postes, temps, contrôles, logistique, implantation | `out/pdf/RIP-BEC-09_*.pdf` |
| PDF 10 | Chiffrage et industrialisation | 3 scénarios, prototype, volumes, TCO, écoconception | `out/pdf/RIP-BEC-10_*.pdf` |
| PDF 11 | MOUNTAIN, SNOW et COOL | Spécificités climatiques, territoires, feuille de route 2030 / 2032 | `out/pdf/RIP-BEC-11_*.pdf` |
| PDF 12 | Protocole de réception | FAT / SAT (résultats vierges) | `out/pdf/RIP-BEC-12_*.pdf` |
| PDF 13 | Catalogue et rendus 3D | Fiches produits, 18 rendus schématiques, formats CAO | `out/pdf/RIP-BEC-13_*.pdf` |
| PDF 14 | Dossier maître consolidé | Ce document | `out/pdf/RIP-BEC-14_*.pdf` |
| Excel | Nomenclature | BOM par modèle (formules), codification, coordonnées | `out/excel/RIPOSE_BEC_Nomenclature.xlsx` |
| Excel | Chiffrage | Hypothèses paramétrables, 3 scénarios, prototype, production, TCO (formules) | `out/excel/RIPOSE_BEC_Chiffrage.xlsx` |
| Excel | Exigences techniques et traçabilité | Tableau des exigences, matrice de traçabilité | `out/excel/RIPOSE_BEC_Exigences_et_tracabilite.xlsx` |
| Excel | Registre des risques | AMDEC (RPN en formules), RIPOSE SAFE | `out/excel/RIPOSE_BEC_Registre_des_risques.xlsx` |
| Excel | Planning industriel | Gantt M0–M36 | `out/excel/RIPOSE_BEC_Planning_industriel.xlsx` |
| Excel | Décisions et données manquantes | Décisions BEC, données manquantes | `out/excel/RIPOSE_BEC_Decisions_et_donnees_manquantes.xlsx` |
| Excel | Essais et maintenance | FAT/SAT, plan de maintenance, checklist de nettoyage | `out/excel/RIPOSE_BEC_Essais_et_maintenance.xlsx` |
| Plans | Dossier de plans | 184 planches A3 vectorielles (PDF), SVG, DXF R2010 | `out/plans/` |
| CAO | Maquettes d'encombrement | STEP AP214, STL 1:1 et 1:20, OpenSCAD, macro FreeCAD | `out/cad/` |
| Rendus | 18 rendus schématiques | SVG + PNG | `out/renders/` |
| Sources | Modèle paramétrique et générateurs | Python (géométrie, calculs, plans, CAO, Excel, PDF) | `engine/` |

**Formats non produits.** Fichier natif FreeCAD `.FCStd` : à obtenir en exécutant la macro fournie. Rendus photoréalistes : non produits (rendus schématiques assumés, proportions exactes).

# Synthèse technique par domaine

## Dimensionnement et plans (PDF 03)
{{T:checks_all}}

## Structure et masses (PDF 02)
{{T:mass}}

Les charges de neige varient de 0,7 à plus de 10 kN/m² selon la région et l'altitude (tableau PDF 02). **Aucune toiture n'est déclarée valable pour toutes les altitudes** : chaque site fait l'objet d'un calcul. Au vent, les cabines extérieures non ancrées ont une marge faible au renversement à 26 m/s : **l'ancrage est requis dans tous les cas**, et il est à dimensionner.

## Thermique, ventilation, acoustique (PDF 05)
{{T:thermal_all}}

{{T:teq_ONE}}

{{T:vent}}

{{T:acoustics}}

## Électricité (PDF 06)
{{T:power_summary}}

## Coûts (PDF 10)
{{T:cost_summary}}

{{T:proto_ONE}}

{{T:tco_sens_ONE}}

# Liste des décisions à prendre avec BEC

{{T:decisions}}

# Données techniques encore manquantes

{{T:missing}}

# Planning industriel

M0 = janvier 2027. Les jalons 2030 (Alpes françaises) et 2032 (Brisbane) sont des **objectifs conditionnels**. Aucune candidature, aucun appel d'offres ni aucun partenariat n'est acquis.

{{T:planning}}

# Revue de conception (Partie XXIII)

## Synthèse de la revue
{{T:review}}

## Somme des épaisseurs de parois
{{T:thick}}

## Détection des collisions
{{T:clash}}

Six collisions ont été détectées en cours d'étude sur la ONE et corrigées dans le modèle :

- unité de ventilation et batterie dans le plénum ;
- lecteur extérieur et huisserie : la façade de 1000 mm est entièrement occupée par la porte, le lecteur passe donc en face droite ;
- prises et SOS : le SOS est déplacé près de l'accoudoir.

Trois autres ont été corrigées sur SNOW/MOUNTAIN : tablette et écran, casier casque et SOS, ventilation et coffret dans la colonne technique (empilement vertical). Le contrôle est automatisé : `engine/clash.py`.

## Matrice de traçabilité

Chaque exigence est reliée à un plan, un composant, un calcul et un essai, avec un statut parmi : Définie · Hypothèse · Calcul préliminaire · À valider par BEC · À valider par un spécialiste · À tester · Non résolue.

{{T:req_by_theme}}

{{T:trace_matrix}}

## Situations interdisant toute mise en service
{{T:no_go}}

# Préparation à la fabrication

Le dossier **ne doit pas être considéré comme prêt pour la fabrication**. Le passage au statut « libéré pour fabrication du prototype » (jalon J1, revue de conception détaillée) exige au minimum :

1. Note de calcul structure (châssis, assemblages, points de levage, ancrages) signée par un ingénieur qualifié.
2. Schémas électriques et dimensionnement des protections réalisés par un professionnel qualifié, puis vérification par un organisme.
3. Validation du principe de sortie libre et du verrouillage par un spécialiste du contrôle d'accès et par le bureau de contrôle.
4. Avis préalable sur la sécurité incendie (classement ERP du site, réaction au feu des matériaux, détection) par le bureau de contrôle ou le préventionniste.
5. Validation du référentiel d'accessibilité applicable (ONE : passage de porte ; ACCESS : chambre adaptée).
6. Sélection des équipements réels (fauteuil, ventilation, CVC, contrôleur) avec leurs fiches techniques, puis mise à jour du modèle.
7. Décisions D-01 à D-21 prises et tracées.
8. Visite de l'atelier BEC et ajustement de la gamme, des tolérances et des temps.

# Hypothèses retenues

- Toutes les hypothèses dimensionnelles, thermiques, électriques et économiques sont celles des PDF 02 à 10, issues du même modèle paramétrique.
- Taux horaire atelier de 55 €/h, prix fourniture petite série et prix de l'électricité à 0,20 €/kWh : hypothèses à remplacer par les données BEC et exploitants.
- Aucun site réel n'est identifié : les scénarios climatiques sont génériques.
- Les visuels RIPOSE n'ont pas été reçus : l'identité visuelle se limite au logotype typographique « RIPOSE ».

# Points à valider

| N° | Point | Responsable | Statut |
|:--|:--|:--|:--|
| P14-01 | Décisions D-01 à D-21 | RIPOSE + BEC | Non résolue |
| P14-02 | Notes de calcul structure et électricité | Ingénieurs qualifiés | À valider par un spécialiste |
| P14-03 | Avis réglementaire (ERP, incendie, accessibilité) | Bureau de contrôle | À valider par un spécialiste |
| P14-04 | Devis industriel BEC (prototype et pilotes) | BEC | À valider par BEC |
| P14-05 | Essais du prototype (FAT/SAT) | BEC + RIPOSE + laboratoires | À tester |
| P14-06 | Réception des visuels RIPOSE et réalignement du design | RIPOSE | Non résolue |
