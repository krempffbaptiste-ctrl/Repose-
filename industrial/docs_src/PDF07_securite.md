---
docnum: PDF 07
ref: RIP-BEC-07
slug: Securite_risques_reglementation
title: Sécurité, risques et réglementation
rev: A
date: 2026-12-15
status: Préconception — pour revue BEC — NON LIBÉRÉ POUR FABRICATION
---

# Objet et portée {.nobreak}

Ce document définit l'architecture de sécurité **RIPOSE SAFE**, commune à toutes les gammes. Il présente aussi l'analyse des modes de défaillance (AMDEC produit), les risques résiduels, les situations qui interdisent toute mise en service, et la matrice des exigences réglementaires potentielles en France (incendie, électricité, accessibilité, marquage).

> **Aucune conformité n'est revendiquée.** Une cabine RIPOSE n'est pas réputée conforme d'office au règlement de sécurité contre l'incendie dans les ERP, au code du travail ou à une directive européenne. Les textes cités sont des **pistes à confirmer** par un bureau de contrôle, la commission de sécurité compétente et, le cas échéant, un organisme notifié. Les cotations AMDEC sont des propositions de préconception, à revoir en groupe de travail BEC / RIPOSE / spécialistes.

# Principes intangibles

Ces principes ne sont pas négociables, quels que soient le coût, le modèle ou le site.

| N° | Principe | Traduction technique | Vérification |
|:--|:--|:--|:--|
| PI-1 | **Sortie libre** depuis l'intérieur, en un geste, sans clé, sans énergie, sans réseau, sans application, sans batterie | Serrure mécanique à fouillot, béquille ou barre intérieure ; le verrouillage électromécanique agit **uniquement côté extérieur** et ne peut pas bloquer le pêne côté intérieur | FAT-20, FAT-21, SAT-06 |
| PI-2 | Le système informatique n'est **jamais le seul** mécanisme de sécurité physique | Sortie mécanique, limiteur de température matériel, détecteur de fumée à alarme locale, éclairage de sécurité autonome, signal extérieur local : tous fonctionnent sans cloud | FAT-25, FAT-27 |
| PI-3 | **Aucune caméra** ni capteur d'image dans un espace occupé | Présence par radar mmWave ou infrarouge passif sans image ; preuve de nettoyage uniquement cabine vide | Revue de conception, SAT-20 |
| PI-4 | Une cabine en défaut critique est **mise hors service automatiquement** | Logique locale du contrôleur EDGE ; plus de réservation ni d'ouverture par QR | FAT-31 |
| PI-5 | Pas d'ouverture au public sans **personnel d'intervention joignable** | Engagement contractuel de l'exploitant | SAT-08 |
| PI-6 | Le confort ne prime jamais sur la sécurité | Ventilation minimale garantie même en mode économie ; COOL limitée au rafraîchissement de confort (consigne bornée 24–27 °C) | FAT-15, FAT-16 |
| PI-7 | Exclusions du prototype | Pas de cryothérapie, de bain glacé, d'ozone, d'UV-C exposés, de pulvérisation chimique automatique, d'équipement médical non validé ; RIPOSE AI ne diagnostique ni ne prescrit | Revue de conception |

{{IMG:renders/R13_systeme_porte.png|Système de porte RIPOSE ONE : ouverture vers l'extérieur, béquille mécanique de sortie libre, lecteur encastré, oculus feuilleté|85%}}

# Architecture RIPOSE SAFE

L'architecture comporte **trois couches indépendantes** :

1. **Barrières physiques passives**, sans énergie : sortie mécanique, matériaux à réaction au feu déclarée, ouverture vers l'extérieur, arêtes arrondies, sol antidérapant.
2. **Sécurités matérielles autonomes**, sans logiciel : détecteur de fumée à alarme intégrée, bloc d'éclairage de sécurité, thermostat limiteur à réarmement manuel, protection différentielle, relais local SOS → flash/buzzer extérieur.
3. **Supervision logicielle**, locale puis cloud : contrôleur EDGE (logique locale, journal), puis plateforme RIPOSE (tableau de bord, alertes, maintenance). Si cette couche disparaît, la sécurité ne se dégrade pas : seul le service se dégrade (réservation, statistiques).

{{T:safe}}

## Chaîne d'alerte SOS (principe)

| Étape | Délai cible | Indépendant du cloud ? |
|:--|:--|:--|
| Appui SOS (bouton ou tirette) → voyant d'acquittement intérieur | ≤ 1 s | Oui (relais local) |
| Flash + buzzer extérieurs | ≤ 2 s | Oui |
| Événement sur le tableau de bord exploitant + notification au personnel | ≤ 10 s | Non (secours 4G) |
| Arrivée du personnel | délai contractuel du site (ex. ≤ 5 min) | — |
| Ouverture de secours par l'extérieur (badge + clé mécanique) | ≤ 30 s | Oui |

# Analyse des risques — AMDEC produit

## Méthode de cotation

Chaque mode de défaillance est coté en **Gravité (G)**, **Occurrence (O)** et **Détectabilité (D)** sur des échelles de 1 à 10 ; seuls les échelons définis ci-dessous sont utilisés. L'indice de priorité vaut RPN = G × O × D. La cotation est faite **avant actions**, puis **après actions** (G', O', D', RPN'), en valeur cible.

{{T:risk_scales}}

Règles complémentaires :

- Une gravité **G ≥ 9** impose une barrière **physique ou matérielle indépendante du logiciel** et une revue par un spécialiste, quel que soit le RPN.
- Les actions **ne réduisent normalement pas la gravité**. Elles réduisent l'occurrence ou améliorent la détection, sauf changement de conception qui supprime le danger.
- Un risque marqué **« Bloquant »** interdit la mise en service tant que l'action n'est pas réalisée **et** vérifiée par l'essai indiqué.

## Tableau AMDEC

{{T:amdec}}

## Matrices gravité × occurrence

{{T:risk_matrix}}

## Lecture des résultats et risques résiduels

- **Risques résiduels majeurs (G = 10)** : incendie (R-001, R-002), porte bloquée (R-006), défaut structurel (R-018), renversement (R-019), risques naturels (R-035). Leur occurrence cible est réduite à 1–2 par des barrières physiques. Ils restent **résiduels par nature** et justifient les validations par spécialiste et les essais bloquants.
- **Risque résiduel le plus préoccupant** : **R-023, l'occupant en malaise non signalé**. Il est **Non résolu**. En l'absence de caméra (principe PI-3), la détection repose sur le SOS, la durée maximale de session et l'intervention du personnel. Une piste à étudier est un capteur radar de micro-mouvements (respiration) sans image, à évaluer avec le DPO : il ne doit jamais être présenté comme une surveillance médicale.
- **R-046, alarme incendie du site non perçue dans la cabine** : c'est la conséquence directe de l'isolement acoustique recherché. Un **report de l'alarme générale dans chaque cabine** est donc nécessaire ; l'interface est propre à chaque site. **Non résolue.**
- **R-007, porte ouvrant vers l'extérieur et obstruée** : c'est le compromis du choix « ouverture vers l'extérieur », retenu pour ne pas consommer de surface intérieure. Il impose une bande de circulation dégagée et une discipline d'exploitation. L'alternative coulissante est **à étudier** (PDF 02).
- **R-045, bruit** : ce n'est pas un risque de sécurité, mais c'est un risque majeur pour la promesse « EXPERIENCE YOUR BEST SLEEP » (isolement estimé ≈ 36 dB, voir PDF 05).

# Situations interdisant toute mise en service

{{T:no_go}}

Ces situations sont reprises dans l'essai **SAT-20** (revue finale avant ouverture au public). Aucune dérogation ne peut être accordée par RIPOSE seule.

# Sécurité incendie — matrice des exigences potentielles (France)

La cabine n'a pas de statut réglementaire unique. Ses exigences dépendent de **l'établissement qui l'accueille** (type et catégorie d'ERP, lieu de travail, construction autonome extérieure), de **l'activité de sommeil**, de l'**effectif cumulé** et de l'**implantation**. Le tableau ci-dessous structure l'analyse à mener **site par site** avec le préventionniste. Il ne vaut pas classement.

{{T:fire_matrix}}

## Dispositions de conception retenues par précaution

En attendant l'avis d'un organisme compétent, la conception retient les dispositions suivantes. Elles visent à ne fermer aucune option réglementaire.

- Matériaux de parois, plafonds et sols : exiger des fournisseurs une **réaction au feu déclarée** (NF EN 13501-1) et viser les classes les plus favorables compatibles avec le coût. Le PIR est toujours protégé par un parement. Le composite aluminium à âme polyéthylène est **interdit**.
- Mobilier rembourré : exiger des justificatifs d'allumabilité ; housses non poreuses lavables.
- Détection automatique de fumée dans chaque cabine ; capacité de **report vers le SSI du site** et de **réception de l'alarme générale**.
- Sortie libre, ouverture dans le sens de la sortie, éclairage de sécurité, balisage.
- Installation électrique en **TBTS 24 V** pour l'essentiel des équipements accessibles ; circuits 230 V limités et protégés par différentiel 30 mA.
- Pas d'appareil de cuisson ni de chauffage à flamme ; chargeurs d'usager limités (USB-C PD) ; prise 230 V à puissance limitée ou supprimée (décision PDF 14).

## Électricité et marquage

- L'installation électrique de la cabine et son raccordement relèvent de la **NF C 15-100**, avec vérification initiale puis périodique selon le statut du site (ERP / lieu de travail). Les modalités sont à confirmer par un électricien qualifié et un organisme de vérification.
- **Marquage CE** : il n'existe pas de marquage CE « cabine de repos » générique. Il faut analyser l'applicabilité des directives Basse tension, CEM, Machines (ou du règlement Machines) en cas de mécanisme motorisé, et RED pour les modules radio. Si aucune ne s'applique au produit assemblé, **aucun marquage CE ne doit être apposé** ; les composants portent leur propre marquage.

# Accessibilité

La ONE ne permet pas le demi-tour d'un fauteuil roulant (Ø 1500 mm) : **elle n'est pas accessible** et ne doit pas être présentée comme telle. L'offre accessible est la cabine **ACCESS**. Ses vérifications dimensionnelles sont rappelées ci-dessous ; elles restent à valider par un spécialiste (applicabilité du référentiel « chambre adaptée » de l'arrêté du 20 avril 2017 à confirmer).

{{T:checks_ACCESS}}

Dispositions de sécurité propres à ACCESS : SOS au chevet, SOS bas (≈ 300 mm) et tirette au sol (R-036) ; ferme-porte à effort réduit, avec option d'ouvre-porte motorisé **à ouverture manuelle prioritaire** ; rampe antidérapante avec chasse-roues ; signal d'alerte visuel en plus du signal sonore.

# Exigences réglementaires restant à confirmer

| Domaine | Question à trancher | Organisme / interlocuteur | Statut |
|:--|:--|:--|:--|
| Incendie ERP | Classement de l'activité (repos assis / sommeil) dans chaque type d'ERP hôte ; exigences « locaux à sommeil » | Préventionniste, commission de sécurité | À valider par un spécialiste |
| Incendie | Réaction au feu exigée par élément (parois, plafond, sol, mobilier) | Bureau de contrôle | À valider par un spécialiste |
| Incendie | Interface SSI (report d'alarme dans / depuis la cabine) | Installateur SSI du site | Non résolue |
| Structure | Charges neige et vent du site (NF EN 1991) ; ancrages | Ingénieur structure | À valider par un spécialiste |
| Urbanisme | Autorisation d'implantation des cabines extérieures (déclaration préalable / permis) | Mairie | Non résolue |
| Électricité | Régime de vérification ; schéma de liaison à la terre du site | Électricien, organisme | À valider par un spécialiste |
| Produit | Applicabilité des directives / règlements UE (CE) | RIPOSE + organisme notifié si besoin | Non résolue |
| Accessibilité | Référentiel applicable à ACCESS et aux modèles extérieurs (ressaut 235 mm) | Bureau de contrôle / accessibilité | À valider par un spécialiste |
| Données | AIPD pour capteurs de présence, journal d'accès et photo de nettoyage | DPO | À valider par un spécialiste |
| Fluides frigorigènes | Obligations d'entretien et de contrôle d'étanchéité selon fluide et charge | Frigoriste | À valider par un spécialiste |

# Hypothèses retenues

- Cotations AMDEC établies par RIPOSE en préconception, sans retour d'expérience terrain : elles doivent être revues en groupe de travail pluridisciplinaire avant le prototype.
- Le personnel d'intervention est présent ou joignable pendant toute la période d'ouverture (hypothèse contractuelle exploitant).
- Le verrouillage électromécanique retenu agit uniquement côté extérieur. La technologie exacte (gâche à rupture, serrure motorisée débrayable) est à choisir par le spécialiste.
- Seuils d'alerte de température (> 30 °C, < 14 °C), de CO₂ (1400 ppm) et durée maximale de session : valeurs provisoires.
- Autonomie de l'éclairage de sécurité ≥ 1 h : valeur à confirmer selon le texte applicable au site.

# Points à valider

| N° | Point | Responsable | Statut |
|:--|:--|:--|:--|
| P07-01 | Revue de l'AMDEC en groupe de travail (BEC, RIPOSE, contrôle d'accès, électricien, thermicien) | RIPOSE + BEC | À valider par BEC |
| P07-02 | Choix technologique du verrouillage extérieur garantissant PI-1 | Spécialiste contrôle d'accès | À valider par un spécialiste |
| P07-03 | Détection de l'occupant en malaise sans image (R-023) | RIPOSE + DPO | Non résolue |
| P07-04 | Report de l'alarme générale du site dans la cabine (R-046) | Bureau de contrôle + sites | Non résolue |
| P07-05 | Porte battante extérieure vs coulissante (R-007) | BEC + RIPOSE | Non résolue |
| P07-06 | Réaction au feu de chaque matériau (DoP / PV) | BEC + fournisseurs | À valider par un spécialiste |
| P07-07 | Analyse de l'applicabilité du marquage CE | RIPOSE | Non résolue |
| P07-08 | Classement réglementaire par type de site (matrice incendie) | Préventionniste | À valider par un spécialiste |
| P07-09 | Exclusion des zones à risques naturels (cabines extérieures) | RIPOSE + collectivités | Non résolue |
| P07-10 | Essais bloquants FAT-20, 22, 23, 27, 31 et SAT-02, 03, 06, 08, 09, 20 | BEC + RIPOSE | À tester |
