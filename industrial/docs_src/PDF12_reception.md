---
docnum: PDF 12
ref: RIP-BEC-12
slug: Protocole_reception_prototype
title: Protocole de réception du prototype
rev: A
date: 2026-12-15
status: Préconception — pour revue BEC — NON LIBÉRÉ POUR FABRICATION
---

# Objet et portée {.nobreak}

Ce protocole définit les essais de **réception en usine (FAT, Factory Acceptance Test)** chez BEC et de **réception sur site (SAT, Site Acceptance Test)** du prototype RIPOSE, puis des cabines pilotes. Il couvre tous les contrôles listés au cahier des charges : dimensionnel, visuel, structure, assemblages, étanchéité, électricité, ventilation, thermique, acoustique, porte et sortie libre, SOS, alertes, modes dégradés, capteurs, nettoyage, maintenance et logiciel.

> **Aucun essai n'a été réalisé à la date de ce document.** Les colonnes « Résultat » sont **vides par construction**. Elles seront renseignées uniquement par l'opérateur d'essai, sur la fiche d'essai signée. Les critères d'acceptation chiffrés sont des **propositions de préconception**, à confirmer par BEC et par les spécialistes avant le début des essais.

# Organisation

| Rôle | Responsabilité |
|:--|:--|
| Responsable qualité BEC | Planifie et conduit la FAT ; tient les fiches d'essai et les fiches de non-conformité |
| RIPOSE (référent produit) | Témoin des essais ; valide les essais logiciels, IoT et sécurité fonctionnelle |
| Spécialistes (électricien qualifié, contrôle d'accès, ventilation, thermicien, acousticien, ingénieur structure) | Réalisent ou valident les essais de leur domaine |
| Organisme de vérification / bureau de contrôle | Vérification initiale électrique ; avis sur la sécurité (selon le site) |
| Exploitant du site | Participe à la SAT ; valide l'intervention SOS et l'interface SSI |

## Prérequis à la FAT

1. Dossier de plans « tel que construit » et nomenclature du prototype (numéros de série).
2. Notes de calcul validées : structure, électricité ; bilans thermique et ventilation mis à jour.
3. Instruments **étalonnés**, avec certificats valides (liste ci-dessous).
4. Logiciel embarqué figé (version et empreinte enregistrées).
5. Zone d'essais balisée ; consignation électrique possible ; personne d'essai informée pour les essais avec occupant.
6. Revue AMDEC (PDF 07) réalisée : les essais bloquants sont identifiés.

## Instruments nécessaires

| Instrument | Usage | Exigence |
|:--|:--|:--|
| Mètre ruban classe II, télémètre laser, équerre, niveau numérique | Dimensionnel, planéité | Certificat d'étalonnage |
| Dynamomètre de traction/poussée | Effort d'ouverture de porte | Étendue 0–200 N |
| Clé dynamométrique | Couples de serrage | Étalonnée |
| Contrôleur d'installation multifonction, mégohmmètre | Continuité, isolement, différentiels | Conforme aux normes de mesure applicables |
| Caméra thermique | Échauffements, ponts thermiques | — |
| Balomètre / cône débitmétrique, manomètre différentiel | Débits, pertes de charge | Étalonnés |
| Analyseur CO₂ de référence, thermo-hygromètre de référence, enregistreurs T/HR | Qualité d'air, capteurs, thermique | Étalonnés |
| Sonomètre classe 1, source de bruit rose, accéléromètre | Acoustique | Étalonnés |
| Luxmètre classe B | Éclairement | Étalonné |
| Rampe d'arrosage | Étanchéité à l'eau | Débit réglé et mesuré |
| Chronomètres, terminal de test, simulateur de coupure réseau | Fonctionnel, logiciel, nettoyage | — |

# Essais de réception en usine (FAT)

{{T:fat}}

# Essais de réception sur site (SAT)

{{T:sat}}

# Fiche d'essai (modèle vierge)

Une fiche est remplie pour chaque essai et chaque cabine.

{{T:test_sheet}}

# Gestion des non-conformités

| Étape | Règle |
|:--|:--|
| Détection | Tout écart au critère d'acceptation ouvre une **fiche de non-conformité** (n°, essai, écart constaté, gravité) |
| Classement | **Bloquante** : essai marqué BLOQUANT, ou lien avec une situation « no-go » du PDF 07. **Majeure** : fonction dégradée. **Mineure** : aspect, confort |
| Traitement | Analyse de cause ; correction ; mise à jour des plans, de la nomenclature et du modèle paramétrique si la cause vient de la conception |
| Ré-essai | L'essai concerné est **refait entièrement**, ainsi que les essais susceptibles d'être affectés (non-régression) |
| Dérogation | Jamais pour une NC bloquante. Pour une NC majeure : dérogation écrite RIPOSE + BEC, limitée au prototype, avec action datée |
| Clôture | Signature BEC + RIPOSE ; archivage dans le dossier de fabrication |

# Critères de passage prototype → cabines pilotes

Le passage à la fabrication de 5 cabines pilotes ne peut être décidé que si toutes les conditions suivantes sont réunies :

1. Tous les essais FAT réalisés et renseignés, **aucune non-conformité bloquante ou majeure ouverte**.
2. Essais bloquants (FAT-20, 22, 23, 27, 31) conformes et **répétés au moins une fois** après les dernières modifications.
3. Durées de nettoyage mesurées (FAT-38) et prises en compte dans le modèle économique (PDF 10).
4. Isolement acoustique mesuré (FAT-35) et décision prise sur les renforts (PDF 05).
5. Bilan de puissance mesuré (FAT-14) et écart au calcul inférieur ou égal à 15 %.
6. Notes de calcul structure et électricité validées par des professionnels qualifiés ; avis du bureau de contrôle sur la sécurité incendie pour le premier site pilote.
7. Plans de détail et gamme de fabrication mis à jour selon le retour d'expérience du prototype (PDF 09).
8. Revue de conception formelle BEC + RIPOSE, avec un compte rendu signé.

Le passage des pilotes à la série requiert en plus : la SAT complète sur au moins un site par environnement visé (intérieur, neige, chaleur), au moins 3 mois d'exploitation pilote avec suivi des indicateurs (disponibilité, défauts, nettoyage, plaintes), et la levée de toutes les situations « no-go » (SAT-20).

# Hypothèses retenues

- Une chambre climatique n'est peut-être pas disponible chez BEC. Si c'est le cas, les essais thermiques extrêmes (FAT-19) se font sur site (SAT-11), avec un risque de calendrier saisonnier.
- Les critères chiffrés (effort ≤ 50 N, CO₂ ≤ 1000 ppm, délai SOS ≤ 10 s, isolement ≥ 35 dB, etc.) sont des objectifs de préconception.
- Les essais d'étanchéité utilisent une méthode d'arrosage à définir avec BEC, inspirée des méthodes normalisées de menuiserie : à confirmer.
- L'essai d'endurance de porte du prototype est limité à 1 000 cycles. Une endurance plus élevée sera exigée des fournisseurs de quincaillerie (déclarations produits).

# Points à valider

| N° | Point | Responsable | Statut |
|:--|:--|:--|:--|
| P12-01 | Validation des critères d'acceptation chiffrés par domaine | BEC + spécialistes | À valider par BEC |
| P12-02 | Disponibilité d'une chambre climatique ou essais sur site | BEC | À valider par BEC |
| P12-03 | Méthode d'essai d'étanchéité à l'eau | BEC + étancheur | À valider par BEC |
| P12-04 | Organisme pour la vérification initiale électrique | RIPOSE | Non résolue |
| P12-05 | Objectif d'isolement acoustique cible par type de site | RIPOSE + acousticien | Non résolue |
| P12-06 | Protocole d'essai avec usagers représentatifs (ACCESS) | Spécialiste accessibilité | À valider par un spécialiste |
| P12-07 | Liste des instruments disponibles chez BEC et étalonnages | BEC | À valider par BEC |
