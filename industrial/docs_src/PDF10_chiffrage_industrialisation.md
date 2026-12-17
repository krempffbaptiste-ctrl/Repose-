---
docnum: PDF 10
ref: RIP-BEC-10
slug: Chiffrage_et_industrialisation
title: Chiffrage et industrialisation
rev: A
date: 2026-12-15
status: Préconception — pour revue BEC — NON LIBÉRÉ POUR FABRICATION
---

# Objet et avertissement {.nobreak}

Ce document chiffre de façon préliminaire les cabines RIPOSE (§39), l'organisation de production selon les volumes (§34), le coût total de possession (§40) et les axes d'écoconception (§41).

> **Tous les montants sont des objectifs et des hypothèses de préconception. Ce ne sont en aucun cas des devis BEC.** Ils sont calculés automatiquement à partir de la nomenclature (PDF 04) avec des prix unitaires indicatifs en petite série (10 à 50 unités, fourniture seule), d'un taux horaire atelier hypothétique de **55 €/h** et de temps de gamme hypothétiques (PDF 09). Ils servent à hiérarchiser les postes et à préparer la consultation de BEC et des fournisseurs. Aucune consultation fournisseur n'a été réalisée.

# Méthode de chiffrage

1. **Fournitures** : somme de la nomenclature par référence. Les panneaux sont valorisés au m², les profilés au kg et les équipements au prix unitaire indicatif.
2. **Scénarios** : coefficients par famille. *Économique* : mobilier et finitions simplifiés, équipements d'entrée de gamme compatibles avec les exigences. *Standard* : référence. *Premium* : finitions, mobilier et vitrages haut de gamme. **Les fonctions de sécurité gardent le même coefficient dans les trois scénarios** : elles ne sont pas une variable d'ajustement.
3. **Main-d'œuvre** : temps de gamme série × 55 €/h (0,9 / 1,0 / 1,2 selon le scénario).
4. **Coûts non récurrents amortis** : outillage sur 50 unités, logiciel sur 200 unités, études sur 50 unités.
5. **Garantie** : provision de 3 % du coût de revient.
6. **Livré-installé** : ajout du transport, de l'installation et, en extérieur, des fondations et ancrages.

## Synthèse toutes gammes

{{T:cost_summary}}

# Chiffrage détaillé par modèle (§39)

## RIPOSE ONE
{{T:cost_ONE}}

## RIPOSE SNOW
{{T:cost_SNOW}}

## RIPOSE COOL
{{T:cost_COOL}}

## RIPOSE MOUNTAIN
{{T:cost_MOUNTAIN}}

## RIPOSE ACCESS
{{T:cost_ACCESS}}

ACCESS dépasse elle aussi 2,55 m de large : elle est **livrée en 2 demi-modules et assemblée sur site** (PDF 09). Les frais de site sont détaillés de la même façon que pour RECOVERY, pour un total de {{V:f0(sum(calc.site_costs(M['ACCESS']).values()))}} € HT. Pas de frigoriste : ACCESS n'a pas de production de froid. Les essais sur site incluent la vérification des cotes d'accessibilité (ressaut, rampe, aire de rotation). Durées à mesurer lors du premier montage.

## RIPOSE RECOVERY
{{T:cost_RECOVERY}}

RECOVERY dépasse 2,55 m de large : elle est **livrée en modules et assemblée sur site** (PDF 09). Les frais de site sont donc détaillés poste par poste, pour un total de {{V:f0(sum(calc.site_costs(M['RECOVERY']).values()))}} € HT : démontage après essais usine, transport, assemblage par {{V:calc.SITE_ASSEMBLY['RECOVERY']['crew']}} monteurs, déplacement, levage, raccordement, essais SAT et mise en service frigorifique. Taux monteur en déplacement : {{V:f0(calc.SITE_RATE)}} €/h (hypothèse). Ces durées sont à mesurer lors du premier montage.

## Justification des budgets des versions climatiques

Le coût de revient standard des versions SNOW/COOL/MOUNTAIN (≈ 27 k€) est **près de deux fois** celui de la ONE (≈ 14,4 k€). Cet écart s'explique :

| Poste | ONE | SNOW / MOUNTAIN | COOL | Explication |
|:--|--:|--:|--:|:--|
| Enveloppe (parois, toiture, plancher) | ≈ 1,6 k€ | ≈ 4,7 k€ | ≈ 4,8 k€ | Surface d'enveloppe × 2,2 ; composition isolée W-OUT/R-OUT/F-OUT (165–200 mm) |
| Structure (châssis, poteaux, pieds, colonne technique) | ≈ 0,9 k€ (alu 80) | ≈ 2,1 k€ (acier galvanisé 160) | idem | Portée, charges de neige, ancrages, colonne technique |
| CVC (y c. condensats) | option | ≈ 2,9 k€ (PAC monobloc + appoint) | ≈ 3,3 k€ (classe T3) | Fonctionnement −25 °C / +45 à +50 °C |
| Ventilation | ≈ 0,7 k€ (insufflation + extraction) | ≈ 1,8 k€ (double flux à récupération) | idem | Pertes par renouvellement d'air en climat extrême |
| Équipements spécifiques | — | casier ski, bac chaussures, arrêts de neige, marche | ombrière, film solaire, marche | Usage |
| Main-d'œuvre | 45 h | 78–80 h | 74 h | Taille, étanchéité, CVC |
| Livré-installé | + 1,2 k€ | + 5,4 k€ | + 5,4 k€ | Grutage, fondations/ancrages, raccordement 32 A |

Budget proposé (objectif à tester, standard, série ≈ 50 unités) : **SNOW ≈ 27 k€**, **MOUNTAIN ≈ 27 k€**, **COOL ≈ 27 k€** en coût de revient usine, soit **≈ 32 à 33 k€** livré-installé hors génie civil lourd. Ces montants dépendent fortement du prix des équipements CVC et du coût des fondations de site.

# Objectif ONE : 13 000 € HT de coût de fabrication

## Écart

| Indicateur | Montant (€ HT) |
|:--|--:|
| Objectif de coût de fabrication | 13 000 |
| Estimation standard (coût de revient usine) | {{V:f0(sum(calc.scenarios(M['ONE'])['Standard'].values()))}} |
| Écart | {{V:f0(sum(calc.scenarios(M['ONE'])['Standard'].values()) - 13000)}} (+{{V:f1((sum(calc.scenarios(M['ONE'])['Standard'].values()) / 13000 - 1) * 100)}} %) |
| Estimation économique | {{V:f0(sum(calc.scenarios(M['ONE'])['Économique'].values()))}} |

L'objectif est **atteignable en série** avec la version économique, ou avec la version standard après optimisation. Il n'est **pas atteint** par la version standard telle que préconçue.

## Postes principaux (ONE, standard)

Les dix références les plus coûteuses de la nomenclature sont : fauteuil (900 €), vantail de porte (650 €), coffret électrique (450 €), contrôleur (450 €), unité de ventilation (450 €), parois latérales (2 × 437 €), batterie de secours 24 V (350 €), lecteur extérieur (350 €), huisserie (350 €) et verrouillage électromécanique (350 €). L'électronique et l'électricité (≈ 2,9 k€) pèsent autant que l'enveloppe.

## Leviers d'optimisation sans réduction de la sécurité

| Levier | Gain estimé (€) | Condition | Impact sécurité |
|:--|--:|:--|:--|
| Intégration contrôleur + passerelle 4G + compteur dans un seul boîtier | 300 | Sélection matérielle (PDF 06) | Nul — les fonctions SOS et sortie restent matérielles |
| Commandes intérieures physiques simplifiées au lieu de l'écran 7" (pilotage fin via smartphone, optionnel) | 150 | Validation de l'expérience utilisateur | Nul si le bouton SOS physique est maintenu |
| Alimentation 24 V avec module de secours intégré (au lieu de coffret + batterie séparés) | 200 | Autonomie ≥ 1 h vérifiée | Nul si l'autonomie est vérifiée en FAT |
| Bloc-porte catalogue adapté (au lieu d'une fabrication spéciale) | 250 | Passage utile, Rw et endurance déclarés | Nul — critères inchangés |
| Achat groupé des fauteuils (≥ 50) | 150 | Fournisseur unique qualifié | Nul — exigence de retour manuel maintenue |
| Parement extérieur HPL de 6 mm au lieu de 8 mm | 120 | Essai au choc, comportement au feu équivalent | À vérifier — pas de dégradation du classement feu acceptée |
| Ventilation intégrée au plénum (2 ventilateurs EC + caisson BEC) | 150 | Débit, bruit et filtration vérifiés | Nul si les critères sont tenus |
| Conception pour l'assemblage (kitting, gabarits, inserts préposés) : 45 h → 38 h | 385 | Gabarits amortis | Nul |
| **Total** | **≈ 1 700** | | |

Avec ces leviers, la version standard passerait à environ **12,6–12,8 k€**, sous l'objectif de 13 k€. **Ne sont pas des leviers** : la sortie libre mécanique, le bouton SOS physique, la détection de fumée, l'éclairage de sécurité, la protection différentielle 30 mA, le secours des fonctions de sécurité, le classement feu des matériaux et le verre feuilleté.

# Budget prototype : 15 000 € HT

{{T:proto_ONE}}

## Analyse

La fabrication seule du prototype est estimée à **≈ 19 k€**, soit environ **4 k€ au-dessus** de l'objectif. Cet écart vient de la prime « quantité 1 » sur les achats et des heures du premier exemplaire (≈ 113 h contre 45 h en série). Le **programme prototype complet** (études de détail, logiciel v0, essais, aléas) est estimé à **≈ 48 k€** : il ne tient pas dans 15 k€.

## Proposition : prototype « P0 » ramené au plus près de 15 k€

| Mesure | Économie (€) | Statut |
|:--|--:|:--|
| Écran intérieur remplacé par des commandes physiques (lumière, ventilation) | ≈ 290 | Différé |
| Passerelle 4G différée (Ethernet seul pour les essais en atelier) | ≈ 290 | Différé |
| Compteur d'énergie différé (mesure par pince en essai) | ≈ 100 | Différé |
| Intégration IoT réalisée par RIPOSE (≈ 10 h retirées de la gamme BEC) | ≈ 550 | Hypothèse |
| Gabarits simplifiés (prototype unique) | ≈ 500 | Hypothèse |
| **Total des économies** | **≈ 1 730** | |
| **P0 estimé (fabrication)** | **≈ 17,3 k€** | Calcul préliminaire |

**Ce qui ne peut pas être exclu du P0** : structure et enveloppe représentatives, porte avec sortie libre mécanique, verrouillage électromécanique côté extérieur, SOS, détecteur de fumée, éclairage de sécurité, protection électrique complète, ventilation avec mesure de CO₂ et alarme, secours 24 V, matériaux au classement feu cible. Ces éléments sont précisément ceux que le prototype doit **tester**.

**Conclusion** : même optimisé, le P0 reste à ≈ 17 k€. Il ne tiendrait dans 15 k€ qu'avec environ 60 h de main-d'œuvre prototype, ce qui est peu réaliste pour un premier exemplaire. Il est recommandé de **porter le budget de fabrication du prototype à ≈ 18–19 k€** et de **budgéter séparément** études, logiciel et essais (≈ 26 k€ + aléas). Ce point figure dans la liste des décisions (PDF 14).

# Organisation de la production (§34)

## Besoins indicatifs par volume

Hypothèses : courbe d'apprentissage à 85 % calée sur 45 h (ONE) et 78 h (SNOW) à la 50e unité ; 1450 h productives par ETP et par an ; 6 postes de 25 m² (ONE) ou 40 m² (extérieur) plus stockage.

### ONE
{{T:prod_ONE}}

### SNOW / MOUNTAIN / COOL
{{T:prod_SNOW}}

### ACCESS
{{T:prod_ACCESS}}

### RECOVERY
{{T:prod_RECOVERY}}

## Lecture par palier de volume

| Volume | Organisation | Approvisionnement et stock | Outillage | Contrôle qualité | Logistique |
|:--|:--|:--|:--|:--|:--|
| 1 prototype | Îlot unique, équipe projet (BEC + RIPOSE) | Achats unitaires ; délais longs (CVC, porte) en chemin critique | Gabarits provisoires | FAT complète + essais de développement | Transport dédié |
| 5 pilotes | Îlot, 1 équipe | Petits lots ; premiers contrats cadres | Gabarit de châssis, gabarits de perçage | FAT complète par cabine | Livraisons groupées |
| 10 | Îlot + préfabrication des panneaux en parallèle | Kits par cabine | Gabarits définitifs | FAT complète ; plan de surveillance | Transporteur référencé |
| 50 | Ligne de 4–6 postes, flux en U | Contrats cadres, stock de sécurité (CVC, électronique) | Marbre de châssis, outillage de levage validé | FAT standardisée, échantillonnage des contrôles en cours | Planification hebdomadaire |
| 100 | Ligne cadencée (≈ 8 u./mois ONE) | Approvisionnement en flux tiré | Postes outillés, visseuses à contrôle de couple | Indicateurs (taux de premier passage) | Stock produits finis tampon |
| 500 | 2 lignes ou 2 équipes ; sous-traitance des panneaux et des châssis | Fournisseurs multiples qualifiés ; double source électronique | Outillages dupliqués, éventuel moule composite | Laboratoire d'essais interne | Plateformes régionales |
| 1000 | Industrialisation complète (≈ 80 u./mois) ; site dédié à étudier | Gestion d'achats industrielle, achats sur prévisions | Automatisation partielle (débit, perçage, CN) | Contrôle statistique, audits fournisseurs | Logistique multi-sites, export |

## Standardisation et sous-traitance

{{T:make_or_buy}}

# Coût total de possession (§40)

Hypothèses de base : électricité à 0,20 €/kWh ; **6 nettoyages par jour de 10 minutes à 32 €/h** (prestation) ; maintenance de 2 visites par an ; connectivité de 15 €/mois ; assurance de 1 %/an ; remplacements périodiques (garnitures tous les 3 ans, fauteuil/literie tous les 5 ans, électronique à 7 ans, CVC à 10 ans). Ce sont toutes des hypothèses d'exploitant.

## ONE
{{T:tco_ONE}}

## SNOW
{{T:tco_SNOW}}

## COOL
{{T:tco_COOL}}

## MOUNTAIN
{{T:tco_MOUNTAIN}}

## ACCESS
{{T:tco_ACCESS}}

## RECOVERY
{{T:tco_RECOVERY}}

## Analyse de sensibilité (ONE, 10 ans)

{{T:tco_sens_ONE}}

> **Constat majeur : le nettoyage domine le coût total de possession.** Sur la ONE, il représente environ **79 % du TCO à 10 ans** (≈ 117 k€ sur ≈ 148 k€), soit **7 à 8 fois l'investissement initial**. L'électricité est négligeable en intérieur (≈ 0,35 MWh/an). La durée unitaire du nettoyage et le nombre de rotations par jour sont donc les premiers leviers économiques. Cela justifie l'effort de conception RIPOSE CLEAN (surfaces non poreuses, absence de recoins, mobilier démontable, PDF 08) et l'essai chronométré des durées de 5, 10 et 15 minutes sur prototype. Le prix de fabrication, lui, a un effet de second ordre sur l'économie de l'exploitant.

# Écoconception (§41)

## Axes et dispositions retenues

| Axe | Disposition | Statut |
|:--|:--|:--|
| Réduction des consommations | Ventilation EC à vitesse variable pilotée par le CO₂ ; mise en veille de la cabine libre (consigne réduite, éclairage éteint) ; double flux à récupération en extérieur | Hypothèse |
| Isolation performante | U ≈ 0,25 W/m²K en paroi extérieure, 0,21 en toiture (PDF 05) | Calcul préliminaire |
| Réparabilité | Modules démontables, connecteurs débrochables, pièces communes (PDF 09) | Hypothèse |
| Démontabilité / réemploi | Assemblages vissés, pas de collage structural entre modules ; cabine reconditionnable | Hypothèse |
| Recyclabilité | Aluminium et acier séparables ; PIR et HPL difficiles à recycler → étudier fibre de bois ou liège en intérieur (sous réserve du comportement au feu) | À valider par un spécialiste |
| Durabilité des matériaux | HPL compact, inox A4 en extérieur, galvanisation à chaud | Hypothèse |
| Approvisionnement local | Fournisseurs européens privilégiés pour les panneaux, l'acier et la menuiserie alu (à consulter) | Hypothèse |
| Réduction des déchets | Calepinage des panneaux, chutes HPL réutilisées (tablettes, casiers), emballages réutilisables consignés | Hypothèse |

## Empreinte carbone — ordre de grandeur

Facteurs d'émission retenus **à titre d'hypothèse, à sourcer** (Base Empreinte de l'ADEME, FDES/EPD des produits retenus) : aluminium 9 kgCO₂e/kg (mix primaire/recyclé), acier galvanisé 2,3 kgCO₂e/kg, panneaux composites 3 kgCO₂e/kg, plancher 2 kgCO₂e/kg, porte 5 kgCO₂e/kg, verre 1,5 kgCO₂e/kg, mobilier 4 kgCO₂e/kg, équipements électriques et électroniques 20 kgCO₂e/kg, électricité 0,06 kgCO₂e/kWh (mix français, à confirmer).

{{T:carbon}}

Ces valeurs ne constituent **pas une analyse de cycle de vie**. Elles indiquent seulement que la fabrication (matières et équipements) domine en intérieur. En extérieur, l'usage sur 10 ans représente un tiers du total environ. Une ACV conforme aux normes applicables reste à réaliser si une communication environnementale est envisagée.

## Photovoltaïque ou alimentation réseau

Bilan énergétique d'un jour type. Hypothèses : surface de toiture utilisable 80 %, modules à 200 Wc/m², rendement système 0,80. Productibles indicatifs **à remplacer par une simulation PVGIS du site** : 1300 kWh/kWc/an en station alpine, 1700 kWh/kWc/an en site chaud et ensoleillé. Jour d'hiver défavorable : 1,2 kWh/kWc/j ; jour d'été : 5,0 à 5,5 kWh/kWc/j.

{{T:pv_balance}}

Conclusions :

- **SNOW en hiver** : le photovoltaïque de toiture couvre environ **13 %** du besoin journalier, et **0 % si les panneaux sont enneigés**. Il est en outre incompatible avec les arrêts de neige sans étude spécifique. **La cabine ne peut pas être autonome** : alimentation réseau indispensable.
- **MOUNTAIN en été** : la production d'un jour ensoleillé (≈ 3 kWh) couvre le besoin journalier (≈ 2,8 kWh). Mais l'occupation de nuit impose un stockage (≈ 3 kWh utiles), et la moindre série de jours couverts rompt l'équilibre. **L'autonomie n'est pas démontrée.**
- **COOL à +45 °C** : couverture d'environ **62 %** d'un jour type. La pointe de froid coïncide avec l'ensoleillement, ce qui est favorable à l'autoconsommation, mais pas à l'autonomie.
- Recommandation : **raccordement réseau dans tous les cas**. Le photovoltaïque reste une option d'autoconsommation partielle (COOL, MOUNTAIN été), à justifier par une simulation de site. **Aucune communication « cabine autonome en énergie » n'est autorisée** sans un bilan horaire annuel démontrant cette autonomie.

# Hypothèses retenues

- Prix unitaires indicatifs de petite série (10–50 u.), sans consultation fournisseur ; taux horaire de 55 €/h.
- Temps de gamme série : ONE 45 h, SNOW 78 h, COOL 74 h, MOUNTAIN 80 h, ACCESS 85 h, RECOVERY {{V:calc.LAB_H['RECOVERY']}} h (dont 6 h d'intégration de la PAC gainable ; montage d'essai complet en usine, l'assemblage sur site étant compté à part dans les frais de site).
- Amortissements : outillage 50 u., logiciel (60 k€) 200 u., études (40 k€) 50 u.
- TCO : nettoyage 6 × 10 min/j à 32 €/h ; électricité 0,20 €/kWh ; exploitation 365 j/an.
- Courbe d'apprentissage à 85 %.
- Facteurs d'émission et productibles photovoltaïques : hypothèses à sourcer.

# Points à valider

| N° | Point | Responsable | Statut |
|:--|:--|:--|:--|
| P10-01 | Devis BEC sur la base des plans et de la nomenclature (remplace toutes les estimations) | BEC | À valider par BEC |
| P10-02 | Taux horaire et temps de gamme BEC | BEC | À valider par BEC |
| P10-03 | Consultation des fournisseurs (CVC, porte, fauteuil, électronique) | RIPOSE | Non résolue |
| P10-04 | Révision du budget prototype (≈ 18–19 k€ de fabrication + études/essais séparés) | RIPOSE | Non résolue |
| P10-05 | Validation des leviers d'optimisation ONE (≈ 1,7 k€) sans régression de sécurité | RIPOSE + BEC + spécialistes | À valider par un spécialiste |
| P10-06 | Durée réelle de nettoyage (5 / 10 / 15 min) et nombre de rotations | RIPOSE + prestataire | À tester |
| P10-07 | Hypothèses d'exploitation du TCO (prix, assurance, connectivité) | Exploitant | Hypothèse |
| P10-08 | Simulation photovoltaïque par site (PVGIS) et bilan horaire | Bureau d'études énergie | Non résolue |
| P10-09 | ACV conforme si communication environnementale | Spécialiste ACV | Non résolue |
| P10-10 | Make-or-buy des panneaux et châssis selon les volumes | BEC | À valider par BEC |
