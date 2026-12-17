---
docnum: PDF 09
ref: RIP-BEC-09
slug: Gamme_de_fabrication_BEC
title: Gamme de fabrication BEC
rev: A
date: 2026-12-15
status: Préconception — pour revue BEC — NON LIBÉRÉ POUR FABRICATION
---

# Objet et portée {.nobreak}

Ce document propose à BEC une **gamme de fabrication de principe** pour les cabines RIPOSE : flux, postes, étapes, compétences, outillages, contrôles et temps estimatifs. Il traite aussi des interfaces entre modules, de la démontabilité, de la logistique (§36) et de l'implantation extérieure (§37).

Ce n'est **pas une gamme validée** : BEC reste maître de ses méthodes, de ses moyens et de ses temps. Les temps indiqués sont des **hypothèses** cohérentes avec le chiffrage du PDF 10. Ils sont destinés à être remplacés par les temps BEC après chronométrage du prototype et des cabines pilotes.

# Principe d'industrialisation

La gamme repose sur une **plateforme modulaire commune** à toutes les gammes :

| Module | Contenu | Variantes | Interface principale |
|:--|:--|:--|:--|
| M1 Châssis | Pieds, longerons, traverses, fourreaux | Alu 80 mm (intérieur) / acier galvanisé 160 mm (extérieur) / sans châssis (plancher bas) | Platines boulonnées M12 sur pieds ; inserts pour plancher et poteaux |
| M2 Plancher | Cassette + revêtement remonté en plinthe | F-IN, F-OUT (isolé), F-LOW | Vissage + mastic sur châssis ; joint en pied de paroi |
| M3 Parois | 4 faces + poteaux d'angle + ceinture haute | W-IN 62 mm / W-OUT 165 mm | Rainure + joint EPDM dans poteau ; vissage inox |
| M4 Toiture | Cassette + faux-plafond démontable | R-IN / R-OUT (+ arrêts de neige, + ombrière) | Vissage sur ceinture ; manchettes étanches des traversées |
| M5 Bloc-porte | Huisserie, vantail, quincaillerie, oculus, verrouillage | 820 / 930 mm | Vissage dans trumeaux ; connecteur débrochable vers le contrôleur |
| M6 Technique | Plénum (ONE) ou colonne (extérieur) : ventilation, CVC, coffret, batterie, contrôleur | Intérieur / extérieur | Supports antivibratiles ; connecteurs débrochables ; trappe d'accès extérieure |
| M7 Mobilier | Fauteuil ou couchette, tablette, patères, casiers | Par gamme | Inserts M8 dans plancher et parois |

Ce découpage permet de **remplacer un module sans détruire les parois** et de préfabriquer en parallèle (P2, P3 et le kitting P5/P6).

{{IMG:renders/R18_chaine_production.png|Chaîne de production de principe — flux en U, postes P1 à P9|90%}}

{{IMG:renders/R15_modules_assembles.png|Modules assemblés de la plateforme commune|80%}}

# Gamme de fabrication détaillée (§33)

Les 17 étapes demandées sont réparties sur les 9 postes P1 à P9. Les temps correspondent à une fabrication **en série (≈ 50e unité)**. Le prototype demande environ 2,5 fois ces temps (courbe d'apprentissage à 85 %, voir PDF 10).

{{T:routing}}

## Cohérence des temps avec le chiffrage

{{T:routing_times}}

## Opérations à risque exigeant une procédure professionnelle validée

| Opération | Risque | Exigence |
|:--|:--|:--|
| Soudage du châssis acier | Brûlure, fumées, qualité des assemblages porteurs | Soudeurs qualifiés, descriptifs de mode opératoire de soudage ; classe d'exécution EN 1090-2 à définir par l'ingénieur structure (à confirmer) |
| Levage des panneaux, toitures et de la cabine complète | Chute de charge, écrasement | Plan de levage, accessoires vérifiés, points de levage **dimensionnés et validés avant utilisation** |
| Travail en toiture (pose, étanchéité, arrêts de neige) | Chute de hauteur | Plateforme individuelle roulante ou passerelle ; pas d'échelle comme poste de travail |
| Câblage et essais sous tension | Électrisation | Habilitations électriques NF C 18-510 adaptées ; consignation ; zone d'essais balisée |
| Mise en service CVC | Fluide frigorigène, pression | Monobloc scellé en usine privilégié ; toute intervention sur circuit par personnel détenant l'attestation de capacité requise (à confirmer) |
| Colles, mastics, mousses | Inhalation, contact cutané | FDS, ventilation du poste, EPI |
| Découpe HPL / laine minérale | Poussières | Aspiration à la source, EPI respiratoires |
| Chargement des données de sécurité (clés, certificats) | Compromission du parc | Procédure de provisionnement sécurisé (PDF 06) ; pas de secret partagé entre cabines |

# Contrôles qualité en cours de fabrication

| Point de contrôle | Poste | Caractéristique | Méthode | Critère | Enregistrement |
|:--|:--|:--|:--|:--|:--|
| CQ1 Réception | P1 | Conformité matière | Certificats 3.1, visuel | Conforme commande | Fiche réception |
| CQ2 Première pièce | P2 | Cotes de débit/perçage | Pied à coulisse, gabarit | ± 0,5 / ± 0,2 mm | Fiche première pièce |
| CQ3 Châssis | P2 | Équerrage, planéité | Mesure des diagonales, règle/laser | Écart diagonales ≤ 3 mm ; planéité ≤ 3 mm | Fiche châssis (n° de série) |
| CQ4 Panneaux | P3 | Dimensions, réservations | Mètre, gabarit | ± 1 mm ; réservations au plan | Fiche panneau |
| CQ5 Caisson | P4 | Aplomb, baie de porte | Niveau, mètre | Baie + 2 / 0 mm ; aplomb ≤ 2 mm/m | Fiche assemblage |
| CQ6 Isolation et étanchéité | P4/P7 | Continuité pare-vapeur, joints | Visuel, fumigène | Aucune discontinuité | Photos datées |
| CQ7 Câblage | P6 | Repérage, séparation des circuits, serrages | Visuel, check-list | 100 % repéré | Fiche câblage |
| CQ8 Sortie libre | P5/P7 | Ouverture intérieure sans énergie | Essai cabine hors tension, verrouillage actif | Ouverture immédiate, effort ≤ 50 N (à mesurer) | PV FAT |
| CQ9 FAT complète | P8 | Tous essais PDF 12 | Protocole FAT | Critères PDF 12 | PV FAT signé |

**Règle bloquante** : aucune cabine ne quitte l'atelier si CQ8 (sortie libre) ou un essai de sécurité électrique n'est pas conforme.

# Interfaces mécaniques entre modules (§35)

| Interface | Liaison proposée | Démontable | Tolérance | Remarque |
|:--|:--|:--|:--|:--|
| Pied / châssis | Platine + vis M12 classe 8.8 (inox A4 en extérieur) | Oui | ± 1 mm | Réglage de hauteur ± 20 à 50 mm |
| Châssis / plancher | Vis + mastic MS-polymère | Oui (mastic à recouper) | ± 1 mm | Plancher remplaçable |
| Châssis / poteau d'angle | Équerre boulonnée M10 + inserts | Oui | ± 0,5 mm | Équerrage garanti par gabarit |
| Poteau / panneau | Rainure + joint EPDM + vis inox | Oui | jeu 2 ± 1 mm | Remplacement d'un panneau sans toucher aux voisins |
| Ceinture haute / toiture | Vis + joint compressible | Oui | ± 1 mm | Étanchéité par membrane continue en extérieur |
| Huisserie / trumeaux | Vis + cales | Oui | baie + 2 / 0 mm | Bloc-porte remplaçable d'un tenant |
| Modules techniques / structure | Supports antivibratiles + connecteurs débrochables | Oui | — | Échange standard sans recâblage |
| Mobilier / plancher | Inserts M8, 4 points | Oui | ± 1 mm | Interchangeabilité des fauteuils |

## Vues éclatées numérotées

{{IMG:plans/png/PLN-03-ONE-10.png|PLN-03-ONE-10 — Vue éclatée numérotée RIPOSE ONE (légende des repères dans le cartouche)|100%}}

{{IMG:plans/png/PLN-03-SNOW-10.png|PLN-03-SNOW-10 — Vue éclatée numérotée RIPOSE SNOW|100%}}

## Réparabilité et remplacement sans destruction des parois

- **Aucun collage structural** entre les modules M1 à M5. Le collage reste limité à l'intérieur d'un panneau (sandwich) et aux joints d'étanchéité, qui se recoupent et se refont.
- **Panneaux remplaçables individuellement** : on dépose la toiture localement (vis), on dégage le panneau de ses rainures et on le remplace. Le temps est à mesurer sur le prototype (objectif : moins d'une demi-journée à deux personnes).
- **Équipements accessibles depuis l'extérieur ou par trappe** (plénum ONE, colonne technique extérieure). Filtres changeables sans outil ; ventilateurs, contrôleur et batterie montés sur connecteurs débrochables.
- **Revêtements intérieurs** (faux-plafond, plinthes, garnitures du fauteuil) clipsés ou vissés.
- **Références communes** entre gammes (contrôleur, lecteur, capteurs, quincaillerie) pour limiter le stock de pièces détachées.

## Démontage pour le transport

- ONE (2000 × 1000 × 2300 mm, ≈ 631 kg) : transportée **montée**. Elle passe une porte de 1,10 × 2,40 m couchée sur chariot, sous réserve de vérification ; sinon, transport en kit de modules et assemblage sur site en 1 journée à 2 monteurs (à mesurer).
- SNOW / COOL / MOUNTAIN (2600 × 1800 × 2500 mm, ≈ 1,3 t) : transport **monté** sur porteur plateau, avec grue auxiliaire ou chariot. La largeur et la hauteur restent dans un gabarit routier courant, à confirmer avec le transporteur selon la hauteur du plateau.
- RECOVERY (6000 × 3000 × 2700 mm, ≈ 3 t) : largeur de 3,0 m au-delà de 2,55 m, donc **transport exceptionnel** si elle est expédiée montée. Recommandation : **livraison en modules** (châssis en 2 parties, parois et toiture en panneaux) et assemblage sur site.
- ACCESS (3800 × 3000 mm) : même contrainte que RECOVERY, donc livraison en modules.

# Logistique (§36)

## Masses et centres de gravité estimatifs

{{T:mass}}

Les masses sont calculées depuis la nomenclature : masse surfacique des compositions et masse des équipements. L'incertitude est estimée à **± 15 %**, à confirmer par pesée du prototype. Le CdG est quasi centré en plan, à environ 1,1–1,3 m de hauteur, ce qui est favorable au levage. Il doit être vérifié par pesée sur 4 points.

Optimisation à étudier : les parois W-IN (HPL compact 8 + 6 mm) représentent près de la moitié de la masse de la ONE. Un parement extérieur plus mince sur âme légère permettrait de gagner 80 à 120 kg, sous réserve de tenue au choc et de comportement au feu (décision D en PDF 14).

## Dimensions de transport et protection

| Modèle | Colis (mm, hors emballage) | Masse (kg) | Mode | Protection |
|:--|:--|--:|:--|:--|
| ONE | 2000 × 1000 × 2300 (+ palette 150) | {{V:f0(calc.mass_cog(M['ONE'])[0])}} | Camion porteur hayon / chariot | Film, cornières, porte sanglée, housse respirante |
| SNOW / COOL / MOUNTAIN | 2600 × 1800 × 2500 | {{V:f0(calc.mass_cog(M['SNOW'])[0])}} | Plateau + grue auxiliaire | Bâche, protection des angles et du bardage, arrêts de neige déposés |
| ACCESS | modules (≤ 3800 × 1500 × 2400) | {{V:f0(calc.mass_cog(M['ACCESS'])[0])}} | Plateau | Panneaux sur racks |
| RECOVERY | modules (≤ 3000 × 2400 × 2700) | {{V:f0(calc.mass_cog(M['RECOVERY'])[0])}} | Plateau | Panneaux sur racks |

## Manutention

- **Fourreaux de fourches** intégrés au châssis (RIP-STR-015) et **points de levage** (anneaux ou chapes sur ceinture haute) : **ils ne doivent pas être utilisés tant que leur capacité n'a pas été dimensionnée par un ingénieur qualifié et vérifiée** (essai de charge selon la réglementation applicable aux accessoires de levage, à confirmer).
- Levage par **palonnier** (élingues verticales) pour ne pas comprimer la toiture.
- Manutention en bâtiment : transpalette ou chariot sur roulettes, avec vérification préalable de la portance du sol, des portes et des ascenseurs de charge.

## Installation

| Contexte | Étapes | Raccordements | Durée indicative |
|:--|:--|:--|:--|
| Bâtiment (aéroport, gare, université, entreprise) | Repérage, réception de la dalle (portance, planéité), positionnement, réglage des pieds, raccordements, mise en service, SAT | 230 V dédié (16 A), réseau Ethernet/VLAN ou 4G, liaison éventuelle au SSI du site | ONE : 0,5 jour à 2 personnes (à mesurer) |
| Station de ski / extérieur | Étude de site, fondations ou plots, ancrages, grutage, mise à niveau, étanchéité des passages, raccordements, mise en service, SAT | 230 V 32 A ou 400 V tri selon modèle, réseau, évacuation des condensats et de l'eau de fonte | SNOW : 1 jour à 3 personnes + grue (à mesurer) |
| Cabine accessible livrée en modules (ACCESS) | Réception de la dalle (planéité, pente pour la rampe), pose et réglage des 2 demi-modules, jonction et boulonnage, joints et étanchéité, rampe, raccordements, mise en service, SAT avec contrôle des cotes d'accessibilité | 230 V dédié (16 A), réseau, SSI | {{V:f1(calc.SITE_ASSEMBLY['ACCESS']['days'])}} jour à {{V:calc.SITE_ASSEMBLY['ACCESS']['crew']}} monteurs + {{V:f1(calc.SITE_ASSEMBLY['ACCESS']['sat_days'])}} jour de mise en service (à mesurer) |
| Salle collective livrée en modules (RECOVERY) | Réception de la dalle, pose et réglage des 2 demi-châssis, jonction et boulonnage, pose des parois et de la toiture en panneaux, joints et étanchéité, pose du mobilier, raccordements, unité extérieure PAC, mise en service, SAT | 230 V dédié (puissance ≈ {{V:f1(calc.power_budget(M['RECOVERY'])['P_max']/1000)}} kW), réseau, liaisons frigorifiques vers l'unité extérieure, SSI | {{V:f1(calc.SITE_ASSEMBLY['RECOVERY']['days'])}} jours à {{V:calc.SITE_ASSEMBLY['RECOVERY']['crew']}} monteurs + {{V:calc.SITE_ASSEMBLY['RECOVERY']['sat_days']}} jour de mise en service (à mesurer) |

## Stockage et reconditionnement

- Stockage **à l'abri**, sur cales, porte fermée et sanglée, ventilation intérieure laissée ouverte (pas de confinement humide). Batterie déconnectée ou maintenue en charge selon la notice du fabricant. Plage de stockage à définir selon les équipements (électronique, batterie).
- **Reconditionnement** entre deux déploiements (location, événementiel) : nettoyage complet, remplacement des filtres et garnitures, contrôle des joints et de l'étanchéité, essais FAT réduits (sortie libre, électricité, SOS) avant toute remise en service.

# Implantation extérieure (§37)

Chaque station fait l'objet d'une **étude de site spécifique**. Le tableau ci-dessous est la fiche type à renseigner : aucune valeur générique ne vaut validation.

| Rubrique | Données à recueillir | Source / responsable | Critère d'exclusion ou action |
|:--|:--|:--|:--|
| Altitude | Altitude exacte du site | Exploitant, IGN | Calcul neige et densité de l'air (CVC) |
| Neige | Région de la carte de l'Annexe nationale, s_k, accumulations, congères, chute depuis les toitures voisines | Ingénieur structure | Si s > capacité validée de la toiture → déneigement organisé ou renforcement |
| Vent | Vitesse de référence, exposition (crête, col), effet de site | Ingénieur structure / Météo-France | Ancrages dimensionnés ; site exposé → renforcement ou rejet |
| Gel | Profondeur hors gel, cycles gel-dégel | Géotechnicien | Fondations hors gel ou plots adaptés |
| Sol | Portance, pente, nature (remblai, rocher, pergélisol) | Géotechnicien | Étude de sol (mission géotechnique à préciser) |
| Ancrage | Type (plots béton, vis de fondation, lest), efforts de traction | Ingénieur structure | Vérification au renversement et au glissement |
| Risques naturels | Avalanche (CLPA, PPR), chutes de blocs, crues torrentielles, glissement | Mairie / préfecture, RTM | **Toute zone exposée à un risque incompatible avec l'accueil du public est exclue** |
| Accès maintenance | Accès motorisé été/hiver, chemin déneigé, aire de grutage | Exploitant | Accès garanti toute l'année ou plan d'intervention alternatif |
| Électricité | Puissance disponible, distance au point de livraison, protection | Exploitant / électricien | Puissance insuffisante → modèle sans appoint ou renforcement |
| Évacuation | Cheminement depuis la porte vers une zone sûre, éclairage, déneigement | Exploitant / bureau de contrôle | Cheminement dégagé en permanence |
| Accessibilité | Ressaut de 235 mm, nécessité d'une rampe/plateforme | Bureau accessibilité | Rampe ou plateforme si l'accès PMR est requis |
| Autorisations | Déclaration préalable / permis, règlement de domaine skiable, ERP | Mairie, exploitant, conseil juridique | Démarches à confirmer avant toute implantation |

## Données structurelles préliminaires

Charges de neige indicatives (formules de l'Annexe nationale, à vérifier) :

{{T:snow}}

Stabilité au vent (ordre de grandeur, c_e = 2,0, c_f = 1,3 supposés) :

{{T:wind}}

Lecture : la cabine extérieure posée sans ancrage n'a plus de marge au renversement à partir de v_b ≈ 28 m/s, et bascule au-delà. Les sites de montagne peuvent connaître des vitesses très supérieures aux valeurs de référence. **L'ancrage est donc systématique** pour SNOW, COOL et MOUNTAIN, dimensionné site par site.

# Hypothèses retenues

- Temps de gamme série : ONE 45 h, SNOW 78 h (hypothèses identiques au PDF 10) ; prototype environ 2,5 fois ces valeurs.
- Taux horaire atelier chargé : 55 €/h (hypothèse, à remplacer par le taux BEC).
- Panneaux sandwich achetés et usinés par BEC ; châssis acier sous-traité avec galvanisation.
- Masses : modèle de nomenclature à ± 15 %.
- Transport routier France < 500 km, sans convoi exceptionnel pour ONE et SNOW/COOL/MOUNTAIN.
- Équipements CVC monobloc scellés en usine (pas d'intervention sur fluide en atelier BEC).

# Points à valider

| N° | Point | Responsable | Statut |
|:--|:--|:--|:--|
| P09-01 | Temps de gamme réels (chronométrage prototype et pilotes) | BEC | À valider par BEC |
| P09-02 | Classe d'exécution et qualification soudage du châssis acier | Ingénieur structure + BEC | À valider par un spécialiste |
| P09-03 | Dimensionnement et essai des points de levage et fourreaux | Ingénieur structure | À valider par un spécialiste |
| P09-04 | Make-or-buy des panneaux et du châssis (voir PDF 10) | BEC | À valider par BEC |
| P09-05 | Gabarit routier des modèles extérieurs selon le plateau du transporteur | Transporteur + BEC | À valider par BEC |
| P09-06 | Livraison en modules d'ACCESS et RECOVERY : interfaces d'assemblage sur site (ACCESS et RECOVERY chiffrées en hypothèse, PDF 10) | BEC | Non résolue |
| P09-07 | Étude de site type (géotechnique, neige, vent, risques naturels) pour la première station | Exploitant + bureaux d'études | Non résolue |
| P09-08 | Procédures d'essais sous tension et de provisionnement sécurisé | BEC + RIPOSE | À valider par BEC |
| P09-09 | Allègement des parois W-IN (masse ONE) | RIPOSE + BEC | Hypothèse |
| P09-10 | Temps de remplacement d'un panneau et d'un bloc-porte | BEC | À tester |
