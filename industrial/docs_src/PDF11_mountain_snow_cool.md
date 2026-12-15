---
docnum: PDF 11
ref: RIP-BEC-11
slug: RIPOSE_MOUNTAIN_SNOW_COOL
title: RIPOSE MOUNTAIN, SNOW et COOL
subtitle: Gamme climatique « REST BEYOND EXTREMES » — spécificités techniques et stratégie de déploiement
rev: A
date: 2026-12-15
status: Préconception — pour revue BEC — NON LIBÉRÉ POUR FABRICATION
---

# Objet {.nobreak}

Ce document décrit la **gamme climatique** RIPOSE : SNOW (froid, stations de ski), COOL (chaleur extrême) et MOUNTAIN (quatre saisons). Il couvre aussi l'assemblage MOUNTAIN HUB et la stratégie de déploiement en montagne française, avec une feuille de route conditionnelle vers les Alpes françaises 2030 et Brisbane 2032.

> **Rappel.** Aucune candidature, aucun partenariat, aucun contrat et aucune relation avec un comité d'organisation, une collectivité ou un exploitant de station n'existe ni n'est présenté comme acquis. Les jalons ci-dessous sont des **objectifs internes conditionnels**. Les références réglementaires sont **à confirmer** par des organismes compétents.

# Plateforme commune et différenciation

Les trois produits partagent la même enveloppe de 2600 × 1800 × 2500 mm, la même structure, la même porte, la même électronique et le même aménagement de base. Ils ne diffèrent que par des modules ciblés.

| Fonction | Commun aux 3 | SNOW | COOL | MOUNTAIN |
|:--|:--|:--|:--|:--|
| Structure | Châssis acier galvanisé 160 mm, 6 pieds à platine d'ancrage, poteaux 165 | — | — | — |
| Enveloppe | W-OUT 165 mm (PIR 100), R-OUT 200 mm (PIR 120), F-OUT isolé | Option PIR 120 en paroi (à étudier) | Teinte claire, film solaire sur vitrages, **ombrière ventilée** (+60 mm) | — |
| Toiture | Pente ≥ 2 %, membrane, traversées en manchettes | **Arrêts de neige + bavette anti-chute de glace au-dessus de la porte** | Ombrière | Arrêts de neige |
| CVC | Colonne technique arrière-gauche 450 × 620 mm, accès extérieur | PAC monobloc réversible + **appoint résistif 1 kW** pour −25 °C | Climatiseur monobloc **classe T3** (ISO 5151, à confirmer) | PAC monobloc réversible + appoint |
| Ventilation | Double flux à récupération, ePM1, CO₂ | Protection antigel de l'échangeur (dégivrage) | Échangeur enthalpique (latent) | Dégivrage + enthalpique |
| Condensats | Siphon + évacuation | **Cordon chauffant hors gel** | Pompe si nécessaire | Cordon chauffant |
| Plancher | Revêtement R11 remonté en plinthe | **Bac chaussures inox affleurant + caillebotis**, grille gratte-pieds extérieure | — | Bac chaussures |
| Rangements | Casier sac sous couchette, patère | **Casier casque/gants ventilé, porte-manteau renforcé**, consigne à skis extérieure (option) | — | Casier ventilé + consigne (option) |
| Accès | Marche/palier 2 marches (sol fini +235) | Grille gratte-pieds (option seuil chauffant) | — | Idem SNOW |

{{T:checks_SNOW}}

# RIPOSE SNOW

## Gestion de la neige, du gel et de l'humidité

- **Neige en toiture** : la charge de calcul dépend du site (voir tableaux ci-dessous). **Aucune toiture n'est présentée comme validée pour toutes les altitudes.** La capacité de la cassette R-OUT et du châssis sera fixée par l'ingénieur structure. Au-delà de cette capacité, un plan de déneigement est imposé à l'exploitant (indicateur visuel ou capteur de charge en option, à étudier).
- **Chute de neige ou de glace** : arrêts de neige en rive et bavette au-dessus de la porte ; la porte n'est jamais placée sous un égout de toiture.
- **Accumulation devant la porte** : la porte s'ouvre vers l'extérieur, ce qui exige une **zone déneigée en permanence** devant elle (cheminement d'évacuation). C'est une consigne d'exploitation bloquante (PDF 07). Une variante de porte coulissante extérieure est à étudier si le déneigement ne peut pas être garanti.
- **Neige fondue** : bac inox affleurant sous caillebotis près de la porte, raccordé à une évacuation ou à un bac d'évaporation ventilé. Revêtement de sol remonté en plinthe à gorge (pas d'infiltration sous parois).
- **Condensation** : pare-vapeur continu côté chaud. Le point de rosée intérieur (≈ 6 °C à 20 °C / 40 % HR) se situe dans l'isolant (coupe thermique ci-dessous) : vérification Glaser/WUFI requise. Ventilation pilotée par l'humidité relative en plus du CO₂ (séchage des vêtements).
- **Gel des équipements** : condensats tracés, échangeur en mode dégivrage, batterie dans le volume chauffé, électronique qualifiée pour la plage de température de la colonne technique (à confirmer).

{{IMG:renders/R09_coupe_thermique.png|Coupe thermique de la paroi W-OUT à −25 °C / +20 °C|90%}}

## Thermique (rappel PDF 05)

{{T:thermal_SNOW}}

La charge de chauffage en régime permanent à −25 °C (≈ 0,5 kW) est nettement inférieure à la puissance prévue (≈ 2,2 kW disponibles à −25 °C, hypothèse). La puissance est dimensionnée par la **relance** après un épisode froid, cabine inoccupée et en consigne réduite, et par les **ouvertures de porte** répétées. Le temps de relance indicatif est de 1,3 h. Les PAC air/air perdent fortement en puissance et en COP vers −20/−25 °C : la sélection doit se faire **sur les courbes du constructeur à −25 °C**, appoint résistif compris, avec un limiteur de température indépendant (RIP-SEC-005).

{{IMG:renders/R03_SNOW_station.png|RIPOSE SNOW en station de ski (rendu schématique)|90%}}

{{IMG:renders/R04_SNOW_fortes_chutes.png|RIPOSE SNOW sous fortes chutes de neige — couche illustrée calculée|90%}}

# RIPOSE COOL

## Principes

- **Rafraîchissement de confort**, pas d'exposition au froid : consigne de 24 à 27 °C, écart limité avec l'extérieur, soufflage non dirigé vers l'occupant. **Aucune cryothérapie, aucun bain glacé, aucun équipement médical** (exclus du prototype).
- **Classe climatique T3** (essais de performance à 46 °C selon ISO 5151, à confirmer avec le fabricant). Au-delà, la puissance décroît et certains appareils se mettent en sécurité haute pression. La **variante +50 °C** exige une sélection d'équipement spécifique et un essai en chambre climatique.
- **Réduction des apports** : ombrière ventilée (lame d'air de 60 mm), teintes claires, film de contrôle solaire, isolation de toiture de 120 mm de PIR.
- **Comportement en défaut** : en cas de panne du climatiseur avec une température intérieure au-dessus du seuil (à définir, par ex. 32 °C), la cabine passe hors service, le client est invité à sortir et l'exploitant est alerté. La sortie reste libre en toutes circonstances.

{{T:thermal_COOL}}

La charge calculée à +45 °C (≈ 0,5 kW) et à +50 °C (≈ 0,54 kW) est faible grâce à l'enveloppe. Mais les plus petits monoblocs du marché affichent environ 2 kW nominaux : un appareil **à compresseur inverter** est indispensable pour éviter les cycles courts et assurer la déshumidification. La puissance à installer tient compte de la dégradation de capacité à haute température (hypothèse : 80 % à 45 °C, 72 % à 50 °C).

## Climat chaud et humide (hypothèse type Brisbane)

En climat subtropical humide, la **charge latente** de l'air neuf devient prépondérante, à l'inverse du désert chaud :

{{T:brisbane_latent}}

Conséquences : échangeur **enthalpique**, régulation de l'humidité intérieure (≤ 60 % HR), drainage des condensats dimensionné, protection anticorrosion (ambiance saline si site côtier), et matériaux résistants à l'humidité et aux moisissures.

{{IMG:renders/R05_COOL_chaleur.png|RIPOSE COOL en environnement très chaud (rendu schématique)|90%}}

{{IMG:plans/png/PLN-03-COOL-01.png|PLN-03-COOL-01 — Vue de face avec ombrière|100%}}

# RIPOSE MOUNTAIN (quatre saisons)

MOUNTAIN combine la protection hivernale de SNOW et un rafraîchissement d'été (+35 °C en altitude). PAC réversible, rangements ski en hiver, sacs/casques de vélo en été (casier ventilé polyvalent), consigne extérieure convertible (skis ou VTT, à étudier).

{{T:thermal_MOUNTAIN}}

| Usage | Saison | Besoin spécifique | Réponse |
|:--|:--|:--|:--|
| Ski alpin / nordique | Hiver | Équipement humide, chaussures, froid | Bac chaussures, casier ventilé, chauffage |
| Randonnée | Été / automne | Sieste, abri en cas d'orage | Réservation courte, sortie libre, éclairage de balisage |
| Trail | Été | Récupération après effort, chaleur | Rafraîchissement, ventilation renforcée |
| VTT | Été | Équipement encombrant, boue | Consigne extérieure, sol lavable |
| Événements sportifs | Toutes | Pics de fréquentation, nuit | MOUNTAIN HUB, rotations rapides (nettoyage PDF 08) |

{{IMG:renders/R06_MOUNTAIN_ete.png|RIPOSE MOUNTAIN en été|90%}}

{{IMG:renders/R07_MOUNTAIN_hiver.png|RIPOSE MOUNTAIN en hiver|90%}}

{{IMG:plans/png/PLN-03-MOUNTAIN-15.png|PLN-03-MOUNTAIN-15 — Mobilier et équipements, cheminement d'évacuation dégagé|100%}}

# RIPOSE MOUNTAIN HUB

Assemblage de **6 cabines MOUNTAIN** dont les portes donnent sur un **module de circulation** de 6000 × 2400 mm (couloir de 1600 mm net, casiers, racks à skis, banc), avec un local technique mutualisé (TGBT, centrale de traitement d'air, réseau) et **deux issues opposées**.

{{T:checks_HUB}}

{{IMG:plans/png/PLN-03-HUB-01.png|PLN-03-HUB-01 — Implantation MOUNTAIN HUB|100%}}

{{IMG:renders/R17_MOUNTAIN_HUB.png|MOUNTAIN HUB (rendu schématique)|90%}}

Points spécifiques : le HUB constitue un ensemble recevant du public, plus grand qu'une cabine isolée. Son classement (type, catégorie), ses dégagements, son désenfumage éventuel et sa détection incendie sont **à déterminer avec un bureau de contrôle** (PDF 07). Le couloir chauffé limite les ouvertures directes des cabines sur l'extérieur : gain thermique, mais aussi besoin de ventilation du couloir.

# Stratégie de déploiement en montagne française (§42)

## Exigences par territoire

Charges de neige : enveloppe calculée avec les formules d'altitude de l'Annexe nationale, entre la région C2 à l'altitude basse et la région E à l'altitude haute. **La région réelle et l'altitude de chaque commune sont à relever** ; ce tableau ne sert qu'à montrer l'amplitude.

{{T:territories}}

Lecture : en haute altitude (région E, > 2000 m), la charge de neige en toiture peut dépasser **8 à 10 kN/m²**, soit 40 à 50 kN sur la toiture d'une SNOW. Ces valeurs imposent soit une toiture renforcée spécifique, soit une limitation d'altitude d'implantation, soit un déneigement garanti. **Une seule toiture pour tous les sites n'est pas réaliste** : il est proposé de définir 2 ou 3 classes de toiture (par ex. ≤ 2,5 / ≤ 5 / ≤ 8 kN/m², à dimensionner).

## Feuille de route conditionnelle

| Horizon | Jalon technique | Jalon commercial (conditionnel) | Condition de passage |
|:--|:--|:--|:--|
| 2027 S1 | Prototype ONE (intérieur), essais FAT | Démonstrations privées | Validation des études critiques (PDF 14) |
| 2027 S2 | Prototype SNOW, essais en chambre climatique (−25 °C) | Recherche d'un site pilote volontaire (aucun identifié à ce jour) | Étude de site, autorisations |
| 2028 hiver | Pilote de 1 à 3 SNOW/MOUNTAIN en station | Retour d'expérience exploitant | SAT, assurance, contrôle réglementaire |
| 2029 | Industrialisation de la gamme climatique (série ≈ 50), classes de toiture | Offres aux stations et organisateurs d'événements | Retour d'expérience pilote positif |
| 2030 | Capacité de déploiement de flottes (HUB) | **Si** des appels d'offres liés aux Jeux d'hiver 2030 dans les Alpes françaises ou à d'autres grands événements sont publiés et accessibles, réponse dans le cadre des procédures officielles | Capacité de production, références d'exploitation, conformité |
| 2031 | Prototype COOL en climat chaud et humide, essais en chambre climatique (32–36 °C, 55–70 % HR) | Étude de marché Australie / Asie-Pacifique | Identification des normes australiennes applicables (électricité, construction, accessibilité) et d'un partenaire local de fabrication ou d'assemblage |
| 2032 | Déploiement éventuel de COOL | **Si** des opportunités liées à Brisbane 2032 existent, réponse dans le cadre des procédures officielles | Conformité aux normes locales, logistique maritime (la COOL de 2500 mm de haut ne passe pas dans un conteneur standard de 20' ou 40' ; un 40' High Cube est envisageable sous réserve de la hauteur d'ouverture de porte, ≈ 2,58 m, à vérifier) |

Logistique export : le transport maritime impose soit une livraison **en modules** (panneaux à plat), soit un conteneur spécial (open-top ou flat-rack). L'assemblage local réduit le coût et l'empreinte du transport.

# Hypothèses retenues

- Enveloppe commune de 2600 × 1800 × 2500 mm ; compositions W-OUT / R-OUT / F-OUT (PDF 04).
- Puissances CVC et dégradations à haute et basse température : hypothèses à remplacer par les courbes des fabricants.
- Altitudes des stations : ordres de grandeur indicatifs ; régions de neige non relevées.
- Scénarios humides de type Brisbane : 32 °C / 70 % HR et 36 °C / 55 % HR (hypothèses, à remplacer par des données climatiques de référence).
- Feuille de route : objectifs internes ; aucune relation avec des organisateurs d'événements.

# Points à valider

| N° | Point | Responsable | Statut |
|:--|:--|:--|:--|
| P11-01 | Classes de toiture (charge de neige admissible) et limite d'altitude | Ingénieur structure | À valider par un spécialiste |
| P11-02 | Sélection CVC sur courbes à −25 °C (SNOW) et +46/+50 °C (COOL) | Ingénieur CVC + fabricant | À valider par un spécialiste |
| P11-03 | Essais en chambre climatique (froid, chaud sec, chaud humide) | RIPOSE + laboratoire | À tester |
| P11-04 | Hauteur hors tout avec arrêts de neige / ombrière | BEC | À valider par BEC |
| P11-05 | Déneigement garanti devant la porte ou porte coulissante extérieure | RIPOSE + exploitant | Non résolue |
| P11-06 | Analyse de condensation (Glaser/WUFI) des parois W-OUT | Thermicien | À valider par un spécialiste |
| P11-07 | Classement réglementaire du MOUNTAIN HUB | Bureau de contrôle | À valider par un spécialiste |
| P11-08 | Normes australiennes applicables (COOL Brisbane) | Conseil local | Non résolue |
| P11-09 | Région de neige, zonage sismique et risques naturels par site pilote | Ingénieur structure + collectivité | Non résolue |
| P11-10 | Transport conteneur / livraison en modules à l'export | BEC + transitaire | Non résolue |
