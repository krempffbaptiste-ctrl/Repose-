---
docnum: PDF 08
ref: RIP-BEC-08
slug: Nettoyage_hygiene_maintenance
title: Nettoyage, hygiène et maintenance
rev: A
date: 2026-12-15
status: Préconception — pour revue BEC — NON LIBÉRÉ POUR FABRICATION
---

# Objet et portée {.nobreak}

Ce document définit **RIPOSE CLEAN**, c'est-à-dire la conception pour le nettoyage, le protocole entre deux utilisateurs, le parcours de l'agent et le cahier des charges de prestation. Il définit aussi le plan de **maintenance préventive et corrective**, la stratégie de pièces détachées et le remplacement individuel des modules.

Le nettoyage est le **premier poste du coût de possession** d'une cabine (voir §Impact économique). La conception doit donc le rendre rapide, complet et vérifiable. Toutes les durées sont des **hypothèses** à mesurer sur le prototype (essais FAT-38 et SAT-16).

# Conception pour le nettoyage (RIPOSE CLEAN)

| Thème | Exigence de conception | Solution retenue / envisagée | Statut |
|:--|:--|:--|:--|
| Revêtements | Surfaces **non poreuses**, sans texture rétentrice | Stratifié compact HPL (parois), sol PVC homogène ou caoutchouc à joints soudés, simili-cuir enduit PU (fauteuil) | Hypothèse |
| Résistance aux produits | Compatibilité avec détergents-désinfectants professionnels courants (liste à arrêter) | Essai FAT-37 sur échantillons (contact 10 min, 50 cycles) | À tester |
| Mobilier démontable | Fauteuil, tablette, casiers déposables sans outil spécial | Fauteuil sur 4 inserts M8 ; housse de têtière amovible ; tablette sur charnière démontable | Hypothèse |
| Joints | Accessibles, lisses, remplaçables | Joints EPDM clipsés en feuillure ; mastics lisses aux angles ; **pas de joint creux** au sol (plinthe à gorge, rayon ≥ 30 mm) | Hypothèse |
| Zones de rétention | Supprimer recoins, fentes, dessous inaccessibles | Garde au sol du fauteuil ≥ 100 mm ou socle fermé ; corniche fermée ; pas d'étagère ouverte au-dessus de 1,8 m | Hypothèse |
| Déchets | Collecte simple | Corbeille intégrée à sac (10 L) près de la porte ; pas de poubelle sous le fauteuil | Hypothèse |
| Surfaces de contact | Identifiées, peu nombreuses | Poignées, écran, SOS, liseuse, prise/USB, accoudoirs, tablette, patère : liste figée et reprise dans la checklist | Définie |
| Filtres | Changement sans outil, sans entrer dans la cabine occupée | Tiroir filtre accessible par la trappe de service extérieure / colonne technique ; Δp suivi | Hypothèse |
| Humidité | Pas de stagnation ; séchage rapide | Ventilation en relance pendant le nettoyage ; alerte HR > 70 % ; bac à chaussures drainé (SNOW) ; nettoyage humide léger (pas de jet) | Hypothèse |
| Vitrage | Nettoyable des deux faces | Oculus affleurant, sans parclose saillante côté intérieur | Hypothèse |
| Sol | Nettoyage humide, remontée en plinthe | PVC remonté en plinthe à gorge ; seuil sans rainure ; classe de glissance R10/R11 | Hypothèse |
| Textiles | Limiter au strict nécessaire | **Pas de textile fixe**. Option : drap/housse à usage unique ou lavable, changé à chaque usager (logistique blanchisserie à chiffrer) | Non résolue |

**Exclusions dans le prototype** : pas d'ozone, pas d'UV-C exposé aux personnes, pas de pulvérisation chimique automatique, pas de brumisation. Une désinfection par UV-C en cabine vide verrouillée pourrait être étudiée ultérieurement, avec une analyse de risque spécifique. Elle n'est **pas** dans le périmètre.

# Protocole entre deux utilisateurs

## Parcours de l'agent de nettoyage

| Étape | Description | Système / preuve |
|:--|:--|:--|
| 1. Fin de réservation | Heure de fin atteinte, ou sortie anticipée | Plateforme RIPOSE |
| 2. Confirmation de sortie | Porte ouverte puis refermée **et** absence détectée pendant N minutes (valeur à fixer, ex. 2 min) ; aucune ouverture extérieure tant que la sortie n'est pas confirmée | Contrôleur EDGE (contact de porte + présence) |
| 3. Statut « Nettoyage requis » | Cabine non réservable ; voyant extérieur orange | Tableau de bord |
| 4. Notification à l'agent | Notification avec priorité (file d'attente des cabines, prochaine réservation) | Application / terminal agent |
| 5. Accès professionnel | Badge agent ou QR personnel nominatif ; l'agent **frappe et annonce** avant d'ouvrir | Lecteur extérieur, journal |
| 6. Inspection | Objets oubliés, dégradations, fluides biologiques (procédure spécifique), odeurs | Checklist |
| 7. Nettoyage des surfaces | Ordre : du haut vers le bas, du propre vers le sale, du fond vers la porte | Checklist |
| 8. Contrôle de l'état général | Fonctionnement lumière / écran / USB, humidité, porte | Checklist + mesure HR |
| 9. Validation numérique | Checklist complète, horodatée, nominative ; photo facultative de la cabine vide | Application agent |
| 10. Remise en disponibilité | Statut « Disponible » ; si défaut détecté : « Maintenance » | Tableau de bord |

{{IMG:renders/R14_nettoyage.png|Séquence de nettoyage de la cabine ONE et transitions d'états|90%}}

## Checklist professionnelle

{{T:clean_checklist}}

## Scénarios de durée : 5, 10 et 15 minutes

{{T:clean_scenarios}}

Les durées sont des **estimations au poste**. Elles n'incluent pas le déplacement de l'agent entre deux cabines, qui reste à mesurer. Le scénario 5 min n'a **aucune marge** : il n'est envisageable que pour des rotations rapides, avec un nettoyage approfondi régulier. Le standard proposé est **10 min**. Les durées réelles seront mesurées par l'essai FAT-38 (3 agents × 5 cycles, salissure standardisée), puis confirmées sur site (SAT-16) avant tout engagement contractuel.

## Procédures particulières

- **Fluides biologiques** : cabine passée en « Maintenance » ; procédure dédiée du prestataire (EPI, absorbant, désinfectant adapté) ; remplacement de la housse si nécessaire.
- **Objets oubliés** : consignés dans l'application, remis selon la procédure du site.
- **Dégradation** : photo de la cabine vide (zone dégradée uniquement), ticket de maintenance automatique.

## Preuve de nettoyage et vie privée

La preuve de nettoyage repose d'abord sur la **checklist numérique nominative et horodatée**. Une photographie peut la compléter aux conditions suivantes :

- prise **par l'agent**, avec son terminal, **uniquement après confirmation de sortie** (étape 2) et **cabine vide** ;
- **aucun dispositif de prise de vue fixe** dans la cabine (principe PI-3, PDF 07) ;
- cadrage de la cabine seule, sans écran affichant des données d'usager ;
- **conservation limitée**, durée à fixer avec le DPO (proposition : 30 jours, puis suppression automatique), accès restreint aux rôles exploitation et qualité ;
- photo mentionnée au registre des traitements et, le cas échéant, dans l'AIPD.

# Cahier des charges de prestation de nettoyage

Ce cahier des charges peut être soumis à des entreprises de propreté nationales (par exemple ONET ou GSF) ou à des prestataires locaux. **Aucune entreprise n'est à ce jour partenaire ni consultée** ; les noms sont cités à titre d'exemples de prestataires possibles.

| Rubrique | Contenu demandé |
|:--|:--|
| Objet | Nettoyage entre deux usagers, nettoyage approfondi quotidien, entretien des abords immédiats ; cabines ONE / ACCESS / RECOVERY (intérieur), SNOW / MOUNTAIN / COOL (extérieur) |
| Périmètre | Intérieur des cabines, faces extérieures accessibles, seuil, lecteur ; exclus : toiture, interventions techniques, échange des filtres (sauf option) |
| Déclenchement | Notification par la plateforme RIPOSE (statut « Nettoyage requis ») ; accès par badge nominatif |
| Niveaux de service | Délai de prise en charge après notification : à proposer par le prestataire (cible 10 min en pointe, 20 min hors pointe — hypothèse) ; durée d'intervention selon scénario 5 / 10 / 15 min ; plages horaires du site |
| Qualité | 100 % des points de la checklist ; audit contradictoire mensuel sur échantillon (grille à définir) ; mesure ATP facultative en audit |
| Indicateurs | Délai de prise en charge, durée d'intervention, taux de checklists complètes, taux de non-conformités d'audit, réclamations usagers, cabines indisponibles pour cause de nettoyage |
| Traçabilité | Validation numérique dans l'application RIPOSE (agent, heure, durée, anomalies) ; pas de registre papier parallèle |
| Produits | Détergents-désinfectants professionnels conformes à la réglementation biocides, liste soumise à RIPOSE et testée (FAT-37) ; **interdits** : pulvérisation en volume, ozone, produits chlorés non validés, abrasifs |
| Matériel | Microfibres codées couleur, pré-imprégnation, aspirateur compact, chariot adapté à l'environnement (hall, station) |
| Personnel et formation | Formation initiale RIPOSE (≈ 2 h : parcours, sécurité, SOS, sortie libre, vie privée), recyclage annuel ; consignes de sécurité (consignation interdite au nettoyage) |
| Sécurité des agents | Pas d'intervention sur les équipements électriques ou CVC ; signalement des défauts ; EPI selon les FDS |
| Données personnelles | Engagement de confidentialité ; règles de la photo de nettoyage ; sous-traitance au sens du RGPD à contractualiser |
| Pénalités | Barème sur dépassement des délais et taux de non-conformité (à négocier), plafonné |
| Réversibilité | Restitution des badges, données et historique ; période de recouvrement en cas de changement de prestataire |
| Prix | Décomposition : forfait par cabine et par mois + prix unitaire par intervention ; hypothèse RIPOSE pour le TCO : 32 €/h chargé |

# Impact économique du nettoyage

Les sensibilités ci-dessous sont calculées sur 10 ans pour une ONE (PDF 10). La durée et la fréquence de nettoyage pèsent davantage que le prix de l'électricité.

{{T:tco_sens_ONE}}

Conséquence de conception : chaque minute gagnée sur le protocole vaut plusieurs milliers d'euros sur la vie d'une cabine. Cela justifie le choix de surfaces lisses, d'un nombre réduit de surfaces de contact, d'une housse amovible, de l'absence de textile fixe et d'une validation numérique rapide.

# Maintenance préventive et corrective

## Plan de maintenance préventive

{{T:maint}}

Qualifications : les opérations électriques requièrent une **habilitation électrique** adaptée et une **consignation** (sectionneur cadenassable par cabine). Les opérations sur circuit frigorifique requièrent un frigoriste titulaire de l'attestation de capacité. Les durées sont estimatives et seront mesurées (FAT-39).

## Maintenance corrective

| Événement | Détection | Statut cabine | Délai d'intervention cible (hyp.) | Action |
|:--|:--|:--|:--|:--|
| Défaut critique (fumée, ventilation, électricité, sortie) | Automatique | Hors service | Immédiat (personnel sur site) puis technicien < 4 h | Diagnostic, échange du module |
| Défaut non critique (écran, USB, liseuse) | Automatique ou usager | Disponible avec restriction / Maintenance | < 48 h | Échange du module |
| Dégradation (vandalisme) | Nettoyage | Maintenance | < 48 h | Réparation ou échange de panneau |
| Panne CVC (ext.) | Automatique (T, défaut groupe) | Hors service si T hors seuils | < 24 h (hiver / canicule) | Échange standard du groupe |

## Panneaux techniques et accès

- ONE / ACCESS : plénum technique accessible par une **trappe extérieure** (face droite, partie haute arrière) ou par une trappe de faux-plafond, avec cabine hors service. Zone de maintenance extérieure de 800 mm (PDF 03, plan 20).
- SNOW / COOL / MOUNTAIN : **colonne technique arrière-gauche** accessible par une porte de service extérieure verrouillée. Filtres, PAC, coffret et contrôleur sont accessibles **sans entrer dans l'espace occupé**.
- RECOVERY : plénum central avec trappes en sous-face de l'allée (intervention hors exploitation).
- Aucune intervention ne nécessite le démontage d'une paroi. Les panneaux de paroi sont remplaçables individuellement grâce à des fixations mécaniques et des joints (interface à détailler par BEC).

{{IMG:plans/png/PLN-03-ONE-20.png|Plan PLN-03-ONE-20 — zones de maintenance (tireté rouge) et de mouvement (tireté bleu)|100%}}

## Pièces détachées et remplacement des modules

{{T:spares}}

Principes : privilégier des **formats standard** (filtres, bus Modbus/OSDP, rail DIN, connecteurs embrochables) ; exiger des fournisseurs une **disponibilité des pièces d'au moins 7 ans** (électronique) et 10 ans (CVC, structure) ; tenir un stock régional d'échange standard ; assurer la traçabilité par numéro de série dans la GMAO de la plateforme RIPOSE.

# Hypothèses retenues

- Six rotations par jour et par cabine, 10 minutes par nettoyage, 32 €/h chargé : hypothèses du TCO (PDF 10).
- Durées unitaires de la checklist : estimations RIPOSE non mesurées.
- Fréquences de maintenance : indicatives, à ajuster selon les recommandations des fabricants retenus et le retour d'expérience des pilotes.
- Durée de conservation des photos de nettoyage : 30 jours (proposition, à valider par le DPO).
- Délais d'intervention corrective : hypothèses à contractualiser avec l'exploitant et le mainteneur.

# Points à valider

| N° | Point | Responsable | Statut |
|:--|:--|:--|:--|
| P08-01 | Durées réelles de nettoyage (5 / 10 / 15 min) | RIPOSE + prestataire | À tester |
| P08-02 | Liste des produits de nettoyage et compatibilité des matériaux | RIPOSE + BEC | À tester |
| P08-03 | Stratégie textile (aucun / housse jetable / housse lavable) et sa logistique | RIPOSE | Non résolue |
| P08-04 | Règles de conservation de la photo de nettoyage | DPO | À valider par un spécialiste |
| P08-05 | Accès aux filtres sans entrer dans la cabine ONE (trappe extérieure) | BEC | À valider par BEC |
| P08-06 | Fixation des panneaux permettant leur remplacement individuel | BEC | À valider par BEC |
| P08-07 | Engagements de disponibilité des pièces par les fournisseurs | RIPOSE (achats) | Non résolue |
| P08-08 | Consultation de prestataires de nettoyage sur la base du cahier des charges | RIPOSE | Non résolue |
| P08-09 | Fréquences de maintenance des équipements CVC retenus | Frigoriste / constructeur | À valider par un spécialiste |
