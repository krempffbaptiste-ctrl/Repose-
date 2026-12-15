---
docnum: PDF 01
ref: RIP-BEC-01
slug: Cahier_des_charges_fonctionnel
title: Cahier des charges fonctionnel RIPOSE
rev: A
date: 2026-12-15
status: Préconception — pour revue BEC — NON LIBÉRÉ POUR FABRICATION
---

# Objet du document {.nobreak}

Ce cahier des charges fonctionnel (CdCF) décrit **ce que les cabines RIPOSE doivent faire**, dans quelles conditions et avec quels critères vérifiables. Il ne décrit pas *comment* elles sont construites : c'est l'objet des PDF 02 à 09. Il sert de référence contractuelle de départ pour l'étude de faisabilité et le devis de BEC.

Chaque exigence porte un identifiant unique (`EX-<THÈME>-nnn`). Elle est reliée dans la matrice de traçabilité (PDF 14) à un plan, un composant, un calcul et un essai de réception (PDF 12). Chaque exigence a un statut parmi les sept suivants : *Définie*, *Hypothèse*, *Calcul préliminaire*, *À valider par BEC*, *À valider par un spécialiste*, *À tester*, *Non résolue*.

> **Données d'entrée.** Le brief mentionne des PDF et visuels RIPOSE joints. **Aucun fichier de ce type n'a été reçu** au moment de la rédaction : ni dans le dépôt du projet, ni dans l'espace documentaire consulté. Le présent CdCF repose donc sur le brief écrit et sur des hypothèses explicitement identifiées. Les documents d'origine devront être confrontés à ce CdCF dès leur transmission (point P01-01).

# Contexte et finalité

RIPOSE (*EXPERIENCE YOUR BEST SLEEP* ; gamme climatique : *REST BEYOND EXTREMES*) développe des cabines intelligentes de repos, individuelles ou collectives, pour les lieux de passage et d'attente. La finalité industrielle est une **plateforme modulaire commune** déclinée en plusieurs produits, avec trois objectifs :

- limiter le nombre de références industrielles différentes ;
- garantir une sécurité de l'occupant qui ne dépend ni du réseau, ni du paiement, ni d'une application ;
- permettre une fabrication reproductible chez BEC, de 1 prototype à 1000 unités.

La plateforme numérique RIPOSE (réservation, paiement, codes d'accès signés, back-office) existe déjà en version logicielle. **Aucune cabine physique n'y est raccordée** : les serrures et capteurs fonctionnent aujourd'hui via un adaptateur de simulation. Le présent dossier prépare le premier matériel réel.

# Sites et usages cibles

| Site cible | Environnement | Modèles pressentis | Contraintes dominantes |
|:--|:--|:--|:--|
| Aéroports | Intérieur, ERP, fort trafic | ONE, ACCESS, RECOVERY | Bruit (annonces), sûreté, évacuation, nettoyage à forte rotation |
| Gares | Intérieur, ERP | ONE, ACCESS | Vandalisme, bruit, flux |
| Universités | Intérieur, ERP | ONE, RECOVERY | Coût, robustesse, usage diurne |
| Aires d'autoroute | Intérieur ou extérieur | ONE, COOL, MOUNTAIN | Sécurité nocturne, raccordements |
| Centres commerciaux | Intérieur, ERP | ONE, RECOVERY | Esthétique, horaires |
| Entreprises | Intérieur, code du travail | ONE, RECOVERY | Confidentialité, coût |
| Hôtels | Intérieur | ONE, ACCESS | Confort, image |
| Stations de ski | Extérieur, froid, neige, altitude | SNOW, MOUNTAIN, HUB | Neige, gel, vent, chaussures de ski, accès |
| Événements sportifs | Extérieur temporaire | MOUNTAIN, COOL, RECOVERY | Montage rapide, transport |
| Environnements très chauds | Extérieur, +45/+50 °C | COOL | Rafraîchissement, solaire, poussière |
| Infrastructures olympiques | Intérieur/extérieur | Gamme complète | Volumes, délais, exigences organisateur (non acquises) |

# Gamme et variantes

{{T:dims}}

| Produit | Rôle dans la gamme | Base de plateforme | Statut de conception |
|:--|:--|:--|:--|
| RIPOSE ONE | Cabine individuelle compacte intérieure, emprise ≤ 2 m² | Plateforme intérieure W-IN | Référence (fauteuil inclinable) |
| ONE-C | Variante couchage compact, porte latérale | ONE | Non résolue (longueur de couchage) |
| ONE-XL | Variante agrandie 2,42 m² | ONE | Hypothèse — recommandée si l'emprise le permet |
| ONE-T | Variante sans équipement technique embarqué (local mutualisé) | ONE | Dépend du site |
| RIPOSE SNOW | Stations de ski, froid, neige | Plateforme extérieure W-OUT | Hypothèse |
| RIPOSE COOL | Chaleur extrême +45 °C (variante +50 °C) | Plateforme extérieure W-OUT | Hypothèse |
| RIPOSE MOUNTAIN | Quatre saisons, montagne | Plateforme extérieure W-OUT | Hypothèse |
| RIPOSE ACCESS | Cabine accessible UFR | Plateforme intérieure, plancher bas | À valider par un spécialiste |
| RIPOSE RECOVERY | Salle collective de 6 fauteuils | Plateforme intérieure, plancher bas | Hypothèse |
| RIPOSE MOUNTAIN HUB | Assemblage de 6 MOUNTAIN + module de circulation | Modules MOUNTAIN | Hypothèse |

# Analyse fonctionnelle

## Expression du besoin (« bête à cornes »)

| Question | Réponse |
|:--|:--|
| À qui le produit rend-il service ? | À l'usager en transit, en attente ou en récupération (voyageur, étudiant, salarié, skieur, sportif) ; indirectement à l'exploitant du site. |
| Sur quoi agit-il ? | Sur l'état de fatigue de l'usager, en lui offrant un espace privatif, calme, tempéré, ventilé et sûr pour une durée limitée. |
| Dans quel but ? | Permettre un repos réparateur de courte durée (15 min à quelques heures), réservable, payable et contrôlé, dans un environnement public. |

## Environnement du produit (« pieuvre »)

Éléments du milieu extérieur en interaction avec la cabine : **Usager** · **Exploitant du site** · **Agent de nettoyage** · **Technicien de maintenance** · **Secours / sécurité du site** · **Bâtiment hôte ou sol extérieur** · **Climat** (température, neige, vent, soleil, humidité) · **Bruit ambiant** · **Réseau électrique** · **Réseau de données / plateforme RIPOSE** · **Réglementation** · **Transport et manutention** · **Équipements de l'usager** (bagages, skis, chaussures).

## Fonctions principales (FP) et fonctions contraintes (FC)

Flexibilité : F0 = impérative, F1 = peu négociable, F2 = négociable, F3 = très négociable.

| Code | Fonction | Critère | Niveau | Flex. |
|:--|:--|:--|:--|:--|
| FP1 | Permettre à l'usager de se reposer dans un espace privatif | Poste de repos (fauteuil incliné ou couchage), occultation, isolement acoustique | Fauteuil 1750 mm incliné (ONE) ; couchage ≥ 1950 mm si couchage | F1 |
| FP2 | Permettre à l'exploitant de commercialiser et contrôler l'accès | Réservation, QR signé à usage unique, journal | 100 % des accès tracés ; validation hors réseau ≥ 24 h | F1 |
| FC1 | Garantir la sortie libre de l'occupant | Manœuvre unique mécanique, sans énergie, réseau, clé ni code | Toujours ; effort ≤ 50 N | **F0** |
| FC2 | Assurer une qualité d'air saine | Débit d'air neuf ; CO₂ | ≥ 30 m³/h/occupant ; ≤ 1000 ppm ; alarme à 1400 ppm | **F0** |
| FC3 | Assurer un confort thermique adapté au climat | Température intérieure | 19–22 °C hiver ; 24–27 °C été (selon modèle) | F1 |
| FC4 | Limiter le bruit perçu | Isolement, bruit d'équipement, réverbération | D_nT,A ≥ 35 dB visé ; ≤ 30 dB(A) équipements ; T ≤ 0,4 s | F1 |
| FC5 | Alerter et secourir | SOS, détection fumée, surveillance T/HR/CO₂, éclairage de sécurité | Alarme ≤ 10 s ; fonctions locales sans cloud | **F0** |
| FC6 | Résister à l'environnement d'implantation | Neige, vent, corrosion, chocs, vandalisme | Charges de site calculées ; galvanisation ; inox A4 | **F0** (ext.) |
| FC7 | Permettre un nettoyage rapide et vérifiable | Durée, surfaces non poreuses, validation numérique | 10 min visées (5/15 étudiées) | F1 |
| FC8 | Permettre une maintenance sans démontage lourd | Modules remplaçables sans démonter parois ni toiture | 100 % des modules actifs | F1 |
| FC9 | S'intégrer dans le site | Emprise, hauteur, raccordements, dégagements | ONE ≤ 2,00 m² ; alimentation dédiée | F1 (F2 pour ONE-XL) |
| FC10 | Être transportable et installable | Gabarit, masse, points de levage | ONE ≈ 630 kg assemblée ; levage sur points éprouvés | F1 |
| FC11 | Respecter la vie privée | Absence d'image, minimisation des données | Aucune caméra intérieure ; aucune donnée de santé | **F0** |
| FC12 | Respecter les réglementations applicables | Incendie, électricité, accessibilité, RGPD | Matrice validée par organisme compétent | **F0** |
| FC13 | Être fabricable à coût maîtrisé | Coût de revient | ONE ≤ 13 000 € HT (série) ; prototype 15 000 € HT | F2 |
| FC14 | Limiter l'impact environnemental | Énergie, démontabilité, recyclabilité | ONE ≤ 1,5 kWh/j hors froid ; ≥ 85 % de la masse séparable | F2 |
| FC15 | Être accessible (ACCESS) | Rotation Ø 1500, passages, commandes | Référentiel à confirmer | **F0** (ACCESS) |

# Profils d'utilisateurs

| Profil | Besoins | Exigences induites |
|:--|:--|:--|
| Usager standard (adulte, stature P5 femme à P95 homme) | Se reposer, recharger, se réveiller à l'heure | Poste réglable, prise/USB-C, réveil lumineux, SOS à portée |
| Usager de grande taille | Ne pas être contraint | Hauteur libre ≥ 2000 mm ; longueur de couchage ≥ 1950 mm (non résolu en ONE-C) |
| Usager en fauteuil roulant (UFR) | Accéder, se transférer, appeler à l'aide | Cabine ACCESS dédiée ; la ONE n'est **pas** accessible |
| Usager malvoyant / malentendant | Comprendre l'état de la cabine, recevoir une alerte | Retours sonores et visuels, contrastes, pictogrammes |
| Usager enfant / mineur | Règles d'accès à définir par l'exploitant | Hors périmètre technique ; politique d'accès à fixer (P01-06) |
| Skieur | Ranger casque, gants, chaussures humides | Casier ventilé, bac chaussures, sol R11 et anti-poinçonnement |
| Agent de nettoyage | Nettoyer vite, en sécurité, prouver la prestation | Accès badge, surfaces non poreuses, checklist numérique |
| Technicien de maintenance | Intervenir sans démonter la cabine | Trappes et colonne techniques, modules remplaçables |
| Agent de sécurité / secours | Intervenir sur une cabine occupée | Clé mécanique de secours, signal extérieur, procédure |
| Exploitant | Superviser, facturer, maintenir | Tableau de bord, états, alertes, consommation |

# Scénarios d'usage

1. **Sieste en aéroport (ONE)** : réservation dans l'application → QR temporaire → ouverture au lecteur → fermeture détectée → réglage lumière et ventilation → réveil lumineux → sortie libre → fin de réservation → nettoyage requis.
2. **Pause skieur (SNOW)** : dépôt des skis en consigne extérieure → entrée en chaussures sur grille gratte-pieds → casque et gants au casier ventilé → couchette → sortie.
3. **Récupération après effort (RECOVERY)** : 6 postes à écrans séparatifs, commandes individuelles, allée centrale, deux issues opposées.
4. **Usager UFR (ACCESS)** : rampe de 50 mm à 10 % → porte de 930 mm → rotation au pied du lit → transfert latéral avec barre relevable → SOS à tirette au sol.
5. **Situation dégradée** : coupure réseau (validation locale des codes), coupure électrique (sortie mécanique, éclairage de sécurité, SOS secouru), alarme CO₂ (relance ventilation puis mise hors service), fumée (alarme, déverrouillage, alerte exploitant et SSI selon décision du contrôleur technique).
6. **Rotation de nettoyage** : statut « Nettoyage requis » → notification → badge agent → checklist → validation → « Disponible ».

# Exigences techniques

Le registre complet compte **{{V:len(__import__('reg_requirements').REQS)}} exigences**. Il est maintenu dans `industrial/engine/reg_requirements.py` et exporté dans le fichier Excel « Tableau des exigences ».

## Répartition par thème et par statut

{{T:req_by_theme}}

## Registre des exigences

{{T:req_all}}

# Exclusions explicites du périmètre prototype

| Exclusion | Motif |
|:--|:--|
| Cryothérapie, bains glacés, exposition à un froid extrême | COOL fournit un **rafraîchissement de confort** uniquement (§12 du brief) |
| Équipements médicaux, dispositifs de diagnostic ou de soin | Aucun dossier médical ni dispositif médical dans le MVP ; RIPOSE AI ne diagnostique ni ne prescrit |
| Ozone, UV-C exposés aux usagers, pulvérisation chimique automatique | Risques sanitaires non maîtrisés (§28 du brief) |
| Caméra à l'intérieur d'une cabine | Vie privée (§26) ; seuls des capteurs non intrusifs sont admis |
| Contrôle d'accès capable d'empêcher la sortie | Sécurité des personnes (§18) |
| Revendication d'autonomie énergétique | Interdite sans bilan démontré (§41) |
| Activation de commandes de porte IoT réelles | Requiert une validation humaine explicite, après essais |

# Hypothèses retenues

- Aucun document RIPOSE joint n'a été reçu ; le CdCF repose sur le brief écrit.
- Les enveloppes du §4 du brief sont prises comme hypothèses initiales ; ACCESS est dimensionnée à 3800 × 3000 × 2400 mm (hypothèse de ce dossier).
- Occupation : 1 personne par cabine individuelle, 6 pour RECOVERY ; aucune occupation simultanée de deux adultes en ONE.
- Durée de séjour : de 15 min à 8 h ; usage 24 h/24 possible selon le site.
- Les seuils réglementaires cités (passages de porte, accessibilité, incendie, électricité) sont des **valeurs de travail** à confirmer par un organisme compétent selon l'implantation réelle.
- Le coût cible de 13 000 € HT et le budget prototype de 15 000 € HT sont des objectifs RIPOSE, **pas des devis BEC**.
- Les débits, niveaux sonores, niveaux d'éclairement et durées de nettoyage sont des objectifs à confirmer par essais.

# Points à valider

| N° | Point | Responsable | Statut |
|:--|:--|:--|:--|
| P01-01 | Transmission et analyse des PDF/visuels RIPOSE d'origine ; mise en cohérence du CdCF | RIPOSE | Non résolue |
| P01-02 | Classement réglementaire de chaque type d'implantation (ERP, code du travail, hors ERP, plein air) | Contrôleur technique / bureau de contrôle | À valider par un spécialiste |
| P01-03 | Arbitrage ONE (2,00 m²) / ONE-XL (2,42 m²) / ONE-C (couchage) | RIPOSE + BEC | Non résolue |
| P01-04 | Rafraîchissement actif de la ONE intérieure (option ou standard) | RIPOSE + thermicien | Non résolue |
| P01-05 | Applicabilité du référentiel d'accessibilité (« chambre adaptée » ou autre) à ACCESS | Organisme compétent accessibilité | À valider par un spécialiste |
| P01-06 | Politique d'accès des mineurs et durée maximale de séjour | RIPOSE (exploitation, juridique) | Non résolue |
| P01-07 | Niveaux de flexibilité F0–F3 des fonctions FC9 et FC13 | RIPOSE + BEC | À valider par BEC |
| P01-08 | Valeurs anthropométriques de référence (P5–P95) | Ergonome | À valider par un spécialiste |
| P01-09 | Critères d'acceptation acoustiques par type de site | Acousticien | À valider par un spécialiste |
| P01-10 | Objectifs de coût cible et de budget prototype réalistes au regard du chiffrage (PDF 10) | RIPOSE + BEC | Non résolue |
