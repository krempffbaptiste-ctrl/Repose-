---
docnum: PDF 06
ref: RIP-BEC-06
slug: Architecture_electrique_et_electronique
title: Architecture électrique, électronique et logicielle
rev: A
date: 2026-12-15
status: Préconception — pour revue BEC — NON LIBÉRÉ POUR FABRICATION
---

# Objet et portée {.nobreak}

Ce document définit, pour toutes les gammes :

- l'**architecture électrique** fonctionnelle et le **bilan de puissance** ;
- les **principes de protection** et l'**éclairage** ;
- l'**électronique embarquée**, le **contrôle d'accès** et l'architecture logicielle **RIPOSE OS** (local + cloud) ;
- le **tableau de bord exploitant** et ses états ;
- les exigences de **cybersécurité et de confidentialité**.

> Le dimensionnement définitif est réalisé et vérifié par un **professionnel qualifié** : protections, sections de conducteurs, raccordements, mise à la terre, choix des appareillages. Il suit les règles d'installation applicables en France (NF C 15-100 et textes ERP, **applicabilité et articulation à confirmer** pour un équipement mobile installé dans un bâtiment). Ce document fixe des **intentions**, pas un schéma d'exécution.

> **État actuel du logiciel (honnêteté).** La plateforme RIPOSE du dépôt fonctionne : comptes, réservation transactionnelle, paiement sandbox/Stripe, codes d'accès signés, back-office. En revanche, **aucun matériel n'est connecté**. Serrures, cabines et capteurs passent tous par l'adaptateur **IoT de simulation** (`src/server/adapters/iot.ts`), signalé dans l'interface par le badge de simulation. Le contrôleur EDGE décrit ici est **à développer**.

# Architecture électrique fonctionnelle

## Schéma fonctionnel (principe)

```
ALIMENTATION SITE (fournie par l'exploitant)
230 V mono 16/20/32 A selon modèle — 400 V tri pour HUB / RECOVERY
  │ câble + connecteur industriel verrouillable (IP44 int. / IP67 ext.)
  ▼
COFFRET RIP-ELE-001 (zone technique, accès personnel autorisé)
  ├─ Interrupteur-sectionneur général cadenassable
  ├─ Parafoudre (modèles extérieurs, à évaluer)
  ├─ Compteur d'énergie RIP-IOT-007 (Modbus)
  └─ DDR 30 mA (type A / F selon charges, à confirmer), par groupes
       ├─ C1 CVC (PAC / climatiseur) ........ disjoncteur dédié   [230 V]
       ├─ C2 Appoint résistif + hors gel .... disjoncteur + contacteur
       │                                      + LIMITEUR T INDÉPENDANT
       ├─ C3 Prises usager / chargeurs ...... 16 A, délestage
       ├─ C4 Alimentation 24 V DC ........... chargeur + batterie
       └─ C5 Éclairage de sécurité .......... en amont des commandes
  │ 24 V DC secouru (RIP-ELE-002, batterie ≥ 1 h)
  ▼
BUS TBTS 24 V — COMMANDE               COMMUNICATION
  Contrôleur EDGE RIP-IOT-001  ◄────►  Passerelle RIP-IOT-006
   (watchdog matériel)                  Ethernet VLAN + 4G LTE-M
  Lecteur QR/NFC RIP-IOT-002 (OSDP)    Écran RIP-IOT-003
  Verrouillage RIP-POR-004             Capteurs Modbus RS-485
  Contacts porte RIP-POR-006
  SOS RIP-SEC-001 (entrée supervisée)
  Détecteur fumée RIP-SEC-002
  Ventilation EC RIP-VEN-001 (0-10 V)
  LED RIP-ELE-020/021/022
  Signal extérieur RIP-SEC-004

CHAÎNE DE SÉCURITÉ INDÉPENDANTE DU LOGICIEL
  SOS ─► relais local ─► flash + buzzer extérieur
  Limiteur de température ─► coupure matérielle du chauffage
  Porte ─► sortie mécanique, sans énergie
```

Séparation physique des **trois familles de circuits** dans la corniche et les gaines :

- **puissance** 230 V : goulotte ou compartiment dédié ;
- **commande** TBTS 24 V ;
- **communication** : câbles blindés, séparés de la puissance d'au moins 50 mm ou par une cloison, à confirmer.

{{IMG:plans/png/PLN-03-ONE-18.png|PLN-03-ONE-18 — Cheminements de câbles (principe) de la ONE|100%}}

## Alimentation de secours des fonctions pertinentes

| Fonction | Secourue ? | Moyen | Autonomie visée | Remarque |
|:--|:--|:--|:--|:--|
| Sortie de la cabine | **Sans objet** | Mécanique (poignée / barre) | Illimitée | Ne dépend d'aucune énergie |
| Éclairage de sécurité / balisage | Oui | Bloc autonome (batterie propre) ou source centrale 24 V | ≥ 1 h, à confirmer | Test périodique automatique |
| SOS + signal extérieur | Oui | Batterie 24 V RIP-ELE-002 | ≥ 1 h | Relais local même si le contrôleur est en défaut |
| Détection de fumée | Oui | Pile intégrée (autonome) ou alimentation du SSI site | Selon produit | Liaison au SSI à déterminer (PDF 07) |
| Contrôleur, lecteur, passerelle | Oui | Batterie 24 V | ≥ 1 h | Journalise la coupure, alerte via 4G |
| Verrouillage extérieur | Oui (maintien de l'état) | Batterie 24 V | ≥ 1 h | En coupure, **l'accès extérieur peut rester verrouillé mais la sortie intérieure reste libre** |
| Ventilation | Non (base) | — | — | Coupure secteur → alerte et **mise hors service** ; option : ventilation secourue à étudier |
| CVC, prises, chargeurs | Non | — | — | Délestés |

# Bilans de puissance

Pour chaque équipement : tension nominale, puissance nominale et maximale, durée d'utilisation journalière, consommation, circuit et interface. La colonne « Référence » reste **à sélectionner** : aucune référence commerciale n'est retenue à ce stade.

## RIPOSE ONE
{{T:power_ONE}}

## RIPOSE SNOW
{{T:power_SNOW}}

## RIPOSE COOL
{{T:power_COOL}}

## RIPOSE MOUNTAIN
{{T:power_MOUNTAIN}}

## RIPOSE ACCESS
{{T:power_ACCESS}}

## RIPOSE RECOVERY
{{T:power_RECOVERY}}

## Synthèse et alimentation proposée
{{T:power_summary}}

Lecture :

- La ONE se contente d'un circuit 230 V de 16 A (environ 270 W maximum hors options).
- Les modèles extérieurs atteignent environ 1,7 à 2,5 kW en pointe (compresseur + appoint). Il faut un circuit **dédié 20 A**, ou un délestage logiciel **et** matériel interdisant le fonctionnement simultané de l'appoint et du compresseur au-delà du calibre.
- Pour le MOUNTAIN HUB (6 cabines + couloir), l'alimentation se fait en **400 V tri** avec équilibrage des phases ; c'est un tableau général du HUB à dimensionner.

L'énergie journalière CVC est donnée au PDF 05.

# Principes de protection (intentions)

| Sujet | Intention de préconception | À confirmer par |
|:--|:--|:--|
| Protection des personnes | Dispositifs différentiels 30 mA sur tous les circuits accessibles ; type adapté aux charges électroniques (ventilateurs EC, variateurs, chargeurs) | Électricien qualifié |
| Sélectivité | Différentiel général à retard ou sélectif en amont, si exigé par le site ; sélectivité des disjoncteurs divisionnaires | Électricien |
| Surintensités | Disjoncteurs calibrés selon les sections ; circuit CVC dédié | Électricien |
| Mise à la terre | Conducteur de protection depuis l'alimentation du site ; **liaison équipotentielle** de toutes les masses métalliques (châssis, poteaux, huisserie, bardage, gaines métalliques) ; borne de terre repérée sur le châssis | Électricien + bureau de contrôle |
| Indices de protection | Intérieur : IP2X minimum en zone occupée, IP44 pour les prises ; extérieur : IP65 pour lecteur et signal, IP55 minimum pour manchettes et équipements exposés ; zone technique selon l'environnement | Électricien |
| TBTS | Commandes en 24 V DC (TBTS) dans l'espace occupé ; 230 V limité aux prises et au CVC | Électricien |
| Prises usager | Limitation de puissance (relais de délestage), protection 30 mA, obturateurs | Électricien |
| Surtensions | Parafoudre pour les modèles extérieurs en zone exposée (analyse du risque foudre à mener) | Bureau de contrôle |
| Raccordement | Connecteur industriel verrouillable ; jamais de raccordement par prise domestique | Électricien |
| Vérification | Vérification initiale de l'installation par organisme ou personne qualifiée avant mise en service (FAT/SAT, PDF 12) | Organisme compétent |

# Éclairage (§23)

{{T:light_levels}}

Principes :

- **éclairage indirect** (corniche), sans source vue depuis la position couchée ;
- **gradation** continue sans scintillement (pilotage à fréquence élevée, objectif de papillotement non perceptible, à mesurer) ;
- **ambiance réglable** depuis l'écran : préréglages sommeil, lecture et réveil ;
- **extinction automatique** en cabine vide ;
- l'éclairage de **nettoyage** et de **maintenance** est accessible au personnel via son badge.

L'**éclairage de sécurité** reste indépendant de la gradation et ne peut pas être éteint par l'occupant.

# Électronique embarquée

| Réf. | Fonction | Interface | Exigences clés |
|:--|:--|:--|:--|
| RIP-IOT-001 | Contrôleur local EDGE (automate ou ordinateur industriel avec watchdog matériel) | Ethernet, RS-485 Modbus, E/S TOR, 0-10 V, OSDP | Démarrage < 60 s ; plage −25…+50 °C (ext.) ; mise à jour signée ; état sûr au redémarrage |
| RIP-IOT-002 | Lecteur extérieur QR + NFC + clavier PIN | OSDP v2 sécurisé (canal chiffré) | IP65 en extérieur ; antivandale ; pas de stockage de secret applicatif dans le lecteur |
| RIP-IOT-003 | Écran intérieur 7″ | Ethernet / RS-485 | Commandes : lumière, ventilation, température, réveil, SOS (doublé matériellement) |
| RIP-IOT-004 | Capteurs T / HR / CO₂ / COV | Modbus | Voir PDF 05 |
| RIP-IOT-005 | Détecteur de présence non intrusif (radar mmWave ou infrarouge passif) | TOR / UART | **Aucune image** ; détecte occupation et immobilité prolongée (option) |
| RIP-IOT-006 | Passerelle Ethernet + 4G LTE-M | Ethernet | VLAN dédié ; secours cellulaire pour les alertes |
| RIP-IOT-007 | Compteur d'énergie | Modbus | Suivi de consommation par cabine |
| RIP-POR-006 | Contacts porte et pêne | TOR | Fermeture et verrouillage confirmés |

# Contrôle d'accès intelligent (§18)

## Chaîne fonctionnelle

1. **Réservation** dans l'application RIPOSE (existante) : réservation confirmée, puis droit d'accès (`access_grants`) avec un **nonce aléatoire de 128 bits**, une fenêtre de validité, un nombre maximal d'utilisations et un statut révocable.
2. **QR code temporaire** au format `RPS1.<grant>.<nonce>.<exp>.<signature HMAC>`, à durée de vie courte (60 s par défaut dans le code existant), régénéré à l'affichage. Un **PIN à 6 chiffres** de secours est dérivé du nonce et stocké seulement sous forme de condensat HMAC.
3. **Lecteur extérieur** : il transmet le contenu au contrôleur EDGE via OSDP. Il ne décide de rien.
4. **Contrôleur EDGE** : il transmet au serveur (`POST /api/v1/access/verify`, authentification de l'équipement par clé). Le serveur vérifie la signature, l'expiration, la compatibilité équipement/droit et la révocation, puis consomme l'usage **atomiquement en SQL** (usage unique). Le contrôleur commande ensuite le déverrouillage pour une durée courte.
5. **Détection de fermeture** (contact de porte + pêne) et **détection d'occupation** (radar) : elles mettent à jour l'état de la cabine (Occupée).
6. **Journal des événements** : chaque tentative (acceptée ou refusée, motif) est enregistrée dans `access_events` côté serveur et dans un journal local horodaté côté EDGE, synchronisé au retour du réseau.
7. **Droits du personnel** : rôles existants de la plateforme (`cleaner`, `technician`, `security`, `front_desk`, `location_manager`), badge ou code personnel, actions tracées. Un technicien **n'a pas accès aux données client**.

## Mode dégradé (perte du réseau)

| Situation | Comportement |
|:--|:--|
| Perte Internet, contrôleur en marche | Les fonctions locales continuent : régulation, éclairage, ventilation, SOS (relais local + 4G), journal. **Entrée** : le contrôleur valide uniquement des droits **pré-synchronisés** pour les réservations imminentes, ou le PIN de secours, dans une liste locale signée à durée limitée. La règle d'usage unique est appliquée localement, puis réconciliée au retour du réseau. Option alternative à arbitrer : refus de toute nouvelle entrée et accueil par le personnel. |
| Perte réseau + 4G | Idem ; alertes en file d'attente ; signal extérieur local en cas de SOS |
| Contrôleur en défaut | Porte verrouillée côté extérieur (accès personnel par clé mécanique) ; **sortie intérieure toujours libre** ; SOS via la chaîne matérielle locale |
| Coupure secteur | Batterie : maintien des fonctions de sécurité ≥ 1 h ; cabine mise hors service |

> **Règle absolue.** Aucune application, connexion Internet, batterie, commande à distance ni QR code n'est nécessaire pour **quitter** la cabine. Côté intérieur, le verrouillage électromécanique est **toujours déverrouillé mécaniquement** par la poignée ou la barre (serrure à fouillot à sortie libre, gâche à émission ou ventouse sur bouton de sortie mécanique, à choisir et valider par un spécialiste, PDF 07). Le contrôle d'accès ne commande **que** l'entrée depuis l'extérieur.

# RIPOSE OS (§24)

## Architecture locale + cloud

| Couche | Composants | Responsabilités | Fonctionne sans Internet ? |
|:--|:--|:--|:--|
| Terrain | Capteurs, lecteur, verrou, ventilateurs, CVC, LED, SOS | Mesure et action | Oui |
| EDGE (dans la cabine) | Contrôleur RIP-IOT-001 + logiciel embarqué RIP-LOG-001 | Machine d'états de la cabine, régulation (T, CO₂, HR), éclairage, accès local, journal, file d'alertes, watchdog | **Oui** |
| Passerelle site (option HUB / multi-cabines) | Serveur local ou routeur industriel | Agrégation, cache des droits, supervision locale pour l'accueil | Oui |
| Cloud (plateforme existante) | Next.js + PostgreSQL (RLS), modules `booking`, `access`, `ops`, `payments`, `cabin` | Réservations, paiements, émission et vérification des droits, tableau de bord, nettoyage, maintenance, incidents, statistiques d'énergie | Non |
| Interfaces | Application client (PWA), back-office exploitant, API partenaires | — | — |

Intégration : un **adaptateur IoT réel** devra implémenter l'interface `IoTAdapter` existante (`unlock`, `setState`), à côté de l'adaptateur de simulation. Conformément à la feuille de route du dépôt, ce raccordement exige une analyse de risques matérielle et une **validation humaine explicite** avant d'activer un contrôle réel de porte.

## Fonctions devant rester opérationnelles sans Internet

1. Sortie libre (mécanique : indépendante de tout logiciel).
2. SOS local : relais, signal extérieur, voyant d'acquittement ; transmission dès qu'un lien existe (4G).
3. Détection de fumée et alarme locale.
4. Ventilation à débit d'hygiène, régulation de température et protections (limiteur indépendant).
5. Éclairage normal et de sécurité.
6. Journal local des événements (horodatage, intégrité).
7. Entrée sur droits pré-synchronisés ou PIN de secours (si l'option est retenue), sinon accueil humain.
8. Mise hors service automatique sur défaut critique (verrouillage de l'entrée, message, voyant).

## Fonctions pilotées

| Fonction | Local (EDGE) | Cloud |
|:--|:--|:--|
| Réservations | Cache des réservations du jour | Source de vérité |
| Paiements | — | Uniquement côté serveur (webhook signé / sandbox) |
| Accès QR | Lecture, relais, cache de secours | Vérification signature + usage unique atomique |
| Occupation | Radar + porte → état | Historique, disponibilité |
| Température / ventilation / éclairage | Régulation | Consignes par défaut, historiques |
| Maintenance / nettoyage | États, badge agent | Ordres de travail, validation, preuves |
| Alertes | Détection, signal local | Notification exploitant, escalade, suivi d'incident |
| Énergie | Compteur | Tableaux de bord |
| Disponibilité | État courant | Calendrier, affichage client |

# Tableau de bord exploitant (§25)

## États

| État | Signification | Réservable | Visible client |
|:--|:--|:--|:--|
| Disponible | Propre, contrôlée, sans défaut | Oui | « Disponible » |
| Réservée | Créneau confirmé, en attente d'arrivée | Non (créneau pris) | « Indisponible » |
| Occupée | Client entré (porte + présence) | Non | « Indisponible » |
| Nettoyage requis | Sortie confirmée, en attente d'agent | Non | « Indisponible » |
| Nettoyage en cours | Agent badgé à l'intérieur | Non | « Indisponible » |
| Maintenance | Intervention planifiée ou en cours | Non | « Indisponible » |
| Défaut technique | Défaut non critique détecté (capteur, filtre, réseau dégradé) | Selon gravité | « Indisponible » si bloquant |
| Hors service | Retirée de l'exploitation (manuel ou automatique) | Non | « Indisponible » |
| Alerte de sécurité | SOS, fumée, CO₂ critique, ventilation à l'arrêt occupée, température critique | Non | — |

## Diagramme des transitions

```
DISPONIBLE ──réservation confirmée──► RÉSERVÉE
RÉSERVÉE ──entrée validée (QR/PIN)──► OCCUPÉE
RÉSERVÉE ──annulation / no-show──► DISPONIBLE
OCCUPÉE ──sortie confirmée (porte + absence)──► NETTOYAGE REQUIS
NETTOYAGE REQUIS ──badge agent──► NETTOYAGE EN COURS
NETTOYAGE EN COURS ──checklist OK──► DISPONIBLE
NETTOYAGE EN COURS ──anomalie──► DÉFAUT TECHNIQUE
(tout état) ──défaut non critique──► DÉFAUT TECHNIQUE
DÉFAUT TECHNIQUE ──ordre de travail──► MAINTENANCE
MAINTENANCE ──clôture + essais OK──► (NETTOYAGE REQUIS) ► DISPONIBLE
(tout état) ──décision exploitant / défaut critique──► HORS SERVICE
HORS SERVICE ──remise en service──► MAINTENANCE
(tout état) ──SOS / fumée / CO₂ critique / ventilation arrêtée──► ALERTE
ALERTE DE SÉCURITÉ ──levée de doute humaine──► HORS SERVICE
                   (jamais directement DISPONIBLE)
```

| État courant | Événement | État suivant | Garde / condition |
|:--|:--|:--|:--|
| Disponible | Réservation confirmée (paiement vérifié côté serveur) | Réservée | Créneau libre (contrainte d'exclusion SQL) |
| Réservée | Entrée validée | Occupée | Droit valide, usage unique consommé, porte ouverte puis fermée |
| Réservée | Annulation / non-présentation au-delà du délai | Disponible | Cabine non utilisée (porte jamais ouverte) |
| Occupée | Sortie confirmée | Nettoyage requis | Porte ouverte puis fermée ET absence de présence pendant ≥ 60 s |
| Occupée | Fin de créneau sans sortie | Occupée (alerte « dépassement ») | Notification client puis personnel ; **jamais d'action physique sur l'occupant** |
| Nettoyage requis | Badge agent | Nettoyage en cours | Rôle `cleaner` |
| Nettoyage en cours | Validation de la checklist | Disponible | Tous les points conformes, aucun défaut actif |
| Nettoyage en cours | Anomalie | Défaut technique / Maintenance | Saisie par l'agent |
| Tout état | Défaut non critique | Défaut technique | — |
| Défaut technique | Ordre de travail | Maintenance | Rôle `technician` |
| Maintenance | Clôture + essais de remise en service OK | Disponible (via nettoyage si intervention intérieure) | Essais SOS / porte / ventilation conformes |
| Tout état | Défaut critique (fumée, ventilation arrêtée occupée, défaut électrique, porte non conforme) | Alerte de sécurité puis Hors service | Mise hors service automatique |
| Alerte de sécurité | Levée de doute humaine | Hors service | Cabine vide confirmée par une personne |
| Hors service | Remise en service par responsable | Maintenance → Disponible | Rôle `location_manager` ; trace `audit()` |

**Les fonctions de sécurité ne dépendent pas exclusivement du cloud** : la transition vers Alerte de sécurité et le blocage des nouvelles entrées sont décidés **localement** par le contrôleur EDGE, puis notifiés.

# Cybersécurité et confidentialité (§26)

| Domaine | Exigence | Mise en œuvre envisagée |
|:--|:--|:--|
| Authentification | Utilisateurs : mot de passe haché (scrypt) + MFA TOTP optionnel (existant). Équipements : clé par équipement stockée hachée (existant), rotation, révocation | Certificat client par contrôleur EDGE à étudier (mTLS) |
| Gestion des droits | Rôles et permissions côté serveur + Row Level Security PostgreSQL (existant) ; moindre privilège | Rôle `technician` sans accès aux données client |
| Chiffrement | TLS 1.2+ (1.3 privilégié) entre EDGE et cloud ; OSDP Secure Channel entre lecteur et contrôleur ; secrets applicatifs côté serveur uniquement | Aucun secret de signature dans la cabine, sauf liste locale signée pour le mode dégradé |
| Mises à jour | Micrologiciel et logiciel EDGE **signés**, vérifiés avant installation ; double partition avec retour arrière ; fenêtre de mise à jour hors occupation | Procédure de mise à jour à écrire ; journalisée |
| Journalisation | Journaux horodatés et intègres (EDGE et serveur) ; actions sensibles de l'admin dans `audit_logs` (existant) | Synchronisation et conservation à définir (durées limitées) |
| Protection des données | Minimisation : la cabine ne stocke aucun nom, seulement des identifiants de droit ; présence sans image ; pas de micro | Registre RGPD, analyse d'impact (DPIA) à réaliser avant exploitation |
| Cloisonnement réseau | VLAN dédié aux cabines, sans accès au réseau de l'hôte ; flux sortants uniquement vers les domaines RIPOSE ; ports d'administration fermés | Configuration de la passerelle à spécifier avec le site |
| Continuité de service | Mode dégradé local (§18) ; 4G de secours ; supervision de la présence des équipements | Tests de coupure en FAT/SAT |
| Gestion des incidents | Procédure : détection, isolement (révocation de la clé équipement), analyse, correction, information (notification CNIL si données personnelles concernées, à confirmer) | À formaliser avec l'exploitant |
| Sécurité physique | Coffret et colonne technique verrouillés ; ports de maintenance non accessibles depuis l'espace occupé ; détection d'ouverture du coffret | — |

**Aucune caméra n'est installée à l'intérieur d'une cabine occupée.** La preuve de nettoyage photographique éventuelle (PDF 08) n'est prise qu'en cabine vide, par l'agent, avec des règles de conservation limitées. L'occupation est détectée par radar ou infrarouge passif, sans image ni son.

# Hypothèses retenues

- Alimentation de chaque cabine par l'exploitant du site ; aucune production d'énergie autonome.
- Bilans de puissance établis avec des puissances typiques d'équipements génériques (à remplacer par les fiches des produits retenus).
- Batterie 24 V dimensionnée pour 1 h des charges secourues, avec une profondeur de décharge de 80 % et une marge de vieillissement de 25 %.
- Durée de vie du QR : 60 s (valeur du code existant) ; usage unique appliqué en SQL.
- Plateforme logicielle : celle du dépôt RIPOSE ; l'adaptateur IoT réel reste à développer.

# Points à valider

| N° | Point | Responsable | Statut |
|:--|:--|:--|:--|
| P06-01 | Schéma électrique d'exécution, sections, protections, mise à la terre (règles d'installation applicables à confirmer) | Électricien qualifié | À valider par un spécialiste |
| P06-02 | Choix du dispositif de verrouillage garantissant la sortie mécanique libre (fouillot, gâche, ventouse + bouton) | Spécialiste contrôle d'accès / bureau de contrôle | À valider par un spécialiste |
| P06-03 | Éclairage de sécurité : exigence applicable, autonomie, niveau | Bureau de contrôle | À valider par un spécialiste |
| P06-04 | Détection de fumée : autonome ou reliée au SSI du site | Bureau de contrôle + exploitant | À valider par un spécialiste |
| P06-05 | Mode dégradé d'entrée : droits pré-synchronisés ou accueil humain uniquement | RIPOSE | Non résolue |
| P06-06 | Sélection du contrôleur EDGE (plage de température, pérennité, sécurité des mises à jour) | RIPOSE + intégrateur | Hypothèse |
| P06-07 | Délestage compresseur / appoint (modèles extérieurs) et calibre du circuit | Électricien | À valider par un spécialiste |
| P06-08 | Analyse du risque foudre et parafoudre (extérieur, montagne) | Bureau de contrôle | À valider par un spécialiste |
| P06-09 | DPIA et registre RGPD avant exploitation | RIPOSE (DPO) | Non résolue |
| P06-10 | Tests d'intrusion du contrôleur EDGE et de l'API d'accès | Prestataire sécurité | À tester |
| P06-11 | Raccordement d'un matériel réel via `IoTAdapter` : validation humaine explicite requise | RIPOSE (fondateur) | Non résolue |
