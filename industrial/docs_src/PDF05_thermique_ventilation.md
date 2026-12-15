---
docnum: PDF 05
ref: RIP-BEC-05
slug: Etude_thermique_et_ventilation
title: Étude thermique, climatisation, ventilation et acoustique
rev: A
date: 2026-12-15
status: Préconception — calculs préliminaires — NON LIBÉRÉ POUR FABRICATION
---

# Objet et portée {.nobreak}

Ce document présente les **calculs thermiques préliminaires** des gammes RIPOSE : déperditions, apports, puissances de chauffage et de froid, énergie journalière, temps de stabilisation. Il compare les systèmes de chauffage et de climatisation, puis définit l'architecture de **ventilation** et de **qualité de l'air** et les **objectifs acoustiques**.

> **Statut : calcul préliminaire.** Les résultats sont des ordres de grandeur pour orienter la conception et le chiffrage. Ce ne sont ni une note de calcul réglementaire ni une garantie de performance. Le dimensionnement définitif (calcul dynamique, ponts thermiques, risques de condensation, sélection des équipements sur leurs courbes réelles) relève d'un **thermicien qualifié**, puis d'**essais sur prototype**. Tous les calculs sont reproductibles : `industrial/engine/calc.py`.

# Scénarios environnementaux (§10)

{{T:scen_list}}

Paramètres pris en compte : altitude (masse volumique de l'air), rayonnement solaire sur toiture et façades, humidité (charges latentes), vent (via le taux d'infiltration et le coefficient d'échange superficiel), ouvertures de porte (forfait inclus dans le taux d'infiltration), occupation humaine, apports électriques internes, condensation (point de rosée, §Condensation) et dégradation des performances des équipements (facteurs de déclassement).

Correspondance modèles ↔ scénarios : ONE, ONE-XL, ACCESS et RECOVERY sont soumis à STD et STDH (hall intérieur) ; SNOW et MOUNTAIN à HIV et ETE ; COOL à C45, C50 et ETE.

## Influence de l'altitude

{{T:rho_alt}}

À 2000 m, un même débit volumique d'air transporte environ 22 % de chaleur en moins. Les échangeurs à air (condenseurs, évaporateurs) perdent de la capacité dans les mêmes proportions. Ce déclassement doit être obtenu auprès du constructeur ; le modèle applique un forfait de 0,92 au-dessus de 1500 m.

# Méthode et équations

Toutes les puissances sont en W, les températures en °C (écarts en K), les surfaces en m², les débits q en m³/s sauf mention contraire.

| Terme | Équation | Hypothèses codées (calc.py) |
|:--|:--|:--|
| Transmission | Φ_tr = Σ (U_i · A_i) · ΔT = H_tr · ΔT | U de projet = U 1D × facteur de ponts thermiques ; plancher intérieur pondéré × 0,6 (local sous plancher partiellement tempéré) ; porte U = 2,0 (int.) / 1,2 (ext.) ; vitrage U = 5,0 (int., simple feuilleté) / 0,9 (ext., triple) |
| U d'une paroi | U = 1 / (R_si + Σ e_j/λ_j + R_air + R_se) × k_ponts | R_si/R_se selon la composition (0,13 en paroi ; 0,10/0,04 en toiture ; 0,17 en plancher) ; lame d'air non ventilée R = 0,18 ; couches extérieures à une lame ventilée non comptées |
| Ventilation | Φ_ve = ρ · c_p · q · ΔT · (1 − η) | c_p = 1006 J/kg·K ; ρ selon altitude et température moyenne ; η = 0,70 (SNOW, MOUNTAIN) / 0,60 (COOL) / 0 (intérieur) |
| Infiltration + ouvertures de porte | Φ_inf = ρ · c_p · (n · V / 3600) · ΔT | n = 0,3 vol/h (intérieur) / 0,5 vol/h (extérieur) |
| Solaire sur parois opaques | Φ_sol,op = U · A · α · I / h_e | α = 0,30 (teinte claire), 0,25 (COOL) ; h_e = 25 W/m²K ; toiture COOL × 0,25 (ombrière) ; un quart des façades insolé |
| Solaire par les vitrages | Φ_sol,v = A_v · g · I · 0,7 | g = 0,50 (0,35 avec film COOL) ; 0,7 = facteur d'ombrage / incidence |
| Charge latente | Φ_lat = ρ · q · L_v · (w_e − w_i) + occupants | L_v = 2,45 MJ/kg ; w = 0,622 · p_v / (p − p_v), p_sat par la formule de Magnus ; récupération latente partielle (η/2) sur l'échangeur |
| Occupants | 70 W sensible + 35 W latent par personne au repos | Crédit de 50 % seulement en chauffage (cabine potentiellement inoccupée) |
| Équipements | 60 W (cabine individuelle) ; 30 + 25 × n W (collectif) | Éclairage, électronique, chargeurs, ventilateurs |
| Puissance chauffage à installer | P = (Φ_tr + Φ_ve + Φ_inf − gains) × 1,20 | Marge de 20 % (relance, vent, vieillissement) |
| Puissance froid à installer | P = Σ charges × 1,15 / f_décl | f_décl = 0,95 (35 °C), 0,80 (45 °C), 0,72 (50 °C), × 0,92 au-delà de 1500 m |
| Énergie journalière | E = [H · (T_moy − T_i) ± apports] · 24 h / COP | COP chauffage 2,0 (< −15 °C), 2,8 (< 5 °C), 1,0 (résistif, intérieur) ; EER 2,8 / 2,0 / 1,8 |
| Stabilisation | τ = C / H ; t = τ · ln[(T_∞ − T_0) / (T_∞ − T_cible)] | C = air + 50 % de la masse des parements intérieurs (HPL 8 mm, c = 1300 J/kg·K) ; T_∞ = T_e + P_disponible / H |

Limites de la méthode : régime quasi permanent, pas de calcul dynamique de l'inertie, apports solaires de pointe simultanés, pas de calcul détaillé des ponts thermiques, pas de modélisation des cycles de porte. Ces limites se compensent partiellement par les marges, mais **ne remplacent pas** une simulation thermique dynamique.

# Surfaces d'échange et coefficients

{{T:areas}}

# Résultats par modèle

## RIPOSE ONE (référence)
{{T:thermal_ONE}}

## RIPOSE SNOW
{{T:thermal_SNOW}}

## RIPOSE COOL
{{T:thermal_COOL}}

## RIPOSE MOUNTAIN
{{T:thermal_MOUNTAIN}}

## RIPOSE ACCESS
{{T:thermal_ACCESS}}

## RIPOSE RECOVERY
{{T:thermal_RECOVERY}}

## Synthèse
{{T:thermal_all}}

### Lecture des résultats

- **SNOW / MOUNTAIN en hiver (−25 °C, 2000 m)** : la charge permanente est faible (environ 0,5 kW) grâce à l'enveloppe W-OUT et à la récupération de chaleur sur l'air neuf. C'est donc la **relance** qui dimensionne l'équipement : remise en température d'une cabine refroidie, ouvertures de porte en tenue de ski. Avec une puissance disponible hypothétique de 2,2 kW (PAC dégradée environ 1,2 kW + appoint 1,0 kW), le temps de relance estimé est d'environ 1,3 h, contre plusieurs heures avec la seule puissance permanente. Préconisation : **maintien hors gel et préchauffage programmé par la réservation** (la cabine n'est jamais laissée à −25 °C).
- **COOL (+45 / +50 °C)** : charge de 0,5 à 0,55 kW ; puissance nominale à exiger, après déclassement, de 0,72 à 0,86 kW. Les plus petits monoblocs du marché ont une puissance nominale de l'ordre de 2 kW, donc **surdimensionnée**. Il faut un compresseur **inverter** à large plage de modulation, sinon les cycles courts dégradent la déshumidification et le confort.
- **ACCESS / RECOVERY** : la charge interne (occupants) domine en hall chaud. RECOVERY doit évacuer environ {{V:f1(calc.thermal(M['RECOVERY'],'STD')['P']/1000)}} kW à 30 °C de hall pour 6 occupants, dont {{V:f1(calc.thermal(M['RECOVERY'],'STD')['Qlat']/1000)}} kW de charge latente. Sans production de froid, elle s'équilibrerait vers {{V:f1(calc.thermal(M['RECOVERY'],'STD')['T_free'])}} °C. Elle reçoit donc une **PAC réversible** (voir ci-dessous).

### RECOVERY : production de froid et de chaud retenue

| Élément | Choix de préconception | Statut |
|:--|:--|:--|
| Charge à couvrir | {{V:f0(calc.thermal(M['RECOVERY'],'STD')['P'])}} W (STD, 30 °C → 24 °C) ; puissance à installer avec marge {{V:f0(calc.thermal(M['RECOVERY'],'STD')['P_inst'])}} W | Calcul préliminaire |
| Équipement | PAC split réversible **gainable extra-plate ≈ 3,5 kW froid** (RIP-THM-001), unité intérieure ≈ 900 × 700 × 250 mm dans le plénum technique central (X = 1462, Z = 2343) | Hypothèse |
| Rejet de chaleur | Unité extérieure **hors du hall** (RIP-THM-003), liaisons ≤ 15 m (RIP-THM-004) ; à défaut, condensation sur boucle d'eau du site. Rejeter la chaleur dans le hall est exclu | À valider par BEC et par le site (D-21) |
| Diffusion | 3 grilles de soufflage en sous-face du plénum + reprise (RIP-THM-005), indépendantes de la ventilation double flux (qualité d'air) | Hypothèse |
| Condensats | Pompe de relevage avec alarme de niveau vers le contrôleur (RIP-THM-002) | Hypothèse |
| Chauffage (STDH) | Même PAC en mode chaud, COP retenu 3,0 ; besoin {{V:f0(calc.thermal(M['RECOVERY'],'STDH')['P_inst'])}} W | Calcul préliminaire |
| Acoustique | Unité intérieure gainable : niveau à vérifier sur fiche constructeur, objectif ≤ 30 dB(A) aux postes (salle de repos) | À tester |
| Fluides frigorigènes | Mise en service par une entreprise titulaire de l'attestation de capacité (manipulation des fluides) ; liaisons réalisées sur site | À valider par un spécialiste |
| Mode dégradé | En panne de PAC, la ventilation reste active et l'alarme de température (> 30 °C) remonte à la supervision. L'usage de la salle est alors suspendu par l'exploitant | Hypothèse |

Coût de l'équipement : environ {{V:f0(calc.THM_PRICE['RECOVERY'])}} € (unités int. + ext.), plus liaisons et grilles, plus {{V:f0(calc.site_costs(M['RECOVERY'])['Pose unité extérieure PAC + mise en service frigorifique (frigoriste)'])}} € de pose de l'unité extérieure et de mise en service sur site (hypothèses, PDF 10).

## Constat clé : RIPOSE ONE sans rafraîchissement actif

La ONE de référence ne contient pas de production de froid. En hall chaud, sa température intérieure d'équilibre s'établit au-dessus de celle du hall : T_i = T_hall + Φ_internes / (H_tr + ρ·c_p·q + H_inf).

{{T:teq_ONE}}

Avec 30 m³/h, la cabine dépasse le hall d'environ **4,6 K**. Même à 120 m³/h, débit acoustiquement difficile dans 3,4 m³ (35 renouvellements par heure), l'écart reste de 2,2 K. Un hall à 24 °C donne donc une cabine à 26–29 °C : **inconfortable pour le sommeil**. Le conflit n'est pas masqué ; **statut : Non résolue**. Options à arbitrer (PDF 14) :

| Option | Principe | Effet attendu | Contraintes | Coût indicatif |
|:--|:--|:--|:--|:--|
| A — Débit renforcé modulé | 30 m³/h au repos, 60–90 m³/h sur détection de dépassement | −1 à −2 K | Bruit (ventilateurs EC grand diamètre, bas régime, silencieux) ; courants d'air | Faible (inclus) |
| B — Module froid compact intégré au plénum | Petit groupe à compresseur, ≈ 400–600 W froid, condenseur rejetant dans le hall | Ti ≤ 24 °C | Rejet de chaleur dans le hall ; bruit ; condensats ; volume ; puissance électrique (≈ 250–350 W) | ≈ 1 200 € + intégration |
| C — ONE-T : air traité mutualisé | Air neuf pré-rafraîchi par une CTA du site (1 pour 4 à 8 cabines) | Ti maîtrisée, cabine silencieuse | Interface avec le site ; réseau de gaines | Selon site |
| D — Sélection des sites | Implantation limitée aux halls climatisés ≤ 22 °C | Ti ≤ 26,6 °C à 30 m³/h | Restreint le marché | Nul |

Recommandation de préconception : **A + D pour le prototype**, avec mesure réelle. **B ou C** pour les sites chauds, décision après essais.

# Scénarios énergétiques

| Scénario | Modèles | Hypothèse | Consommation journalière (élec.) | Commentaire |
|:--|:--|:--|:--|:--|
| E1 — Intérieur tempéré | ONE | Hall 20–22 °C, pas de froid, chauffage nul | ≈ 1 kWh/j (hors CVC : électronique, éclairage, ventilation) | Voir bilan de puissance PDF 06 |
| E2 — Intérieur avec appoint | ONE, ACCESS | Hall 15 °C, appoint résistif | + 1,9 à 5,3 kWh/j | Résistif (COP 1) : pénalisant ; préférer un hall tempéré |
| E3 — Montagne hiver | SNOW, MOUNTAIN | −12 °C moyen, PAC COP 2 | ≈ 4,4 kWh/j CVC + ≈ 7,5 kWh/j autres usages (séchage, hors gel, seuil chauffant) | Postes séchage et seuil à confirmer à l'usage |
| E4 — Chaleur extrême | COOL | 37–41 °C moyen | 4,1 à 5,1 kWh/j CVC | Forte sensibilité à l'EER réel à haute température |
| E5 — Été montagne | SNOW, MOUNTAIN, COOL | 24 °C moyen | ≈ 1,4–1,5 kWh/j CVC | — |

Aucune autonomie énergétique n'est revendiquée. Le photovoltaïque est traité au PDF 11, avec un bilan qui ne permet pas l'autonomie en hiver de montagne.

# Climatisation et chauffage (§12)

## Comparaison des systèmes

| Critère | PAC air/air réversible split | Climatisation compacte (cassette/console) | Système split mural | Monobloc sans unité extérieure (2 conduits Ø ≈ 160 mm) | Centralisé multi-cabines (CTA + PAC du site) |
|:--|:--|:--|:--|:--|:--|
| Chauffage | Oui (COP élevé, chute en grand froid) | Selon modèle | Oui si réversible | Oui si réversible ; capacité faible par grand froid → appoint | Oui (à la centrale) |
| Froid | Oui | Oui | Oui | Oui (EER plus faible) | Oui |
| Unité extérieure | Oui (à protéger de la neige, du vandalisme) | Oui | Oui | **Non** : traversée de paroi uniquement | Déportée (local technique) |
| Fluide frigorigène / liaisons | Liaisons à réaliser sur site (personnel attesté pour la manipulation des fluides) | Idem | Idem | **Circuit scellé en usine** : pas de liaison sur site | À la centrale uniquement |
| Volume réservé dans la cabine | Unité intérieure ≈ 800 × 200 × 300 mm | Variable | Idem split | Appareil ≈ 900 × 550 × 200 mm + 2 manchettes | Bouches seulement |
| Acoustique intérieure | Bonne (compresseur extérieur) | Moyenne | Bonne | **Défavorable** (compresseur dans la cabine) → caisson, plots, sélection | **Excellente** |
| Maintenance | Unité ext. + int. | Idem | Idem | Accès par la colonne technique extérieure | Centralisée |
| Altitude / grand froid | Modèles « grand froid » disponibles | Limité | Idem split | **Capacité très réduite < −10 °C** : appoint obligatoire | Dimensionnement global |
| Transport / modularité | Unité extérieure à poser sur site | Idem | Idem | **Cabine autonome, livrée prête** | Dépend de l'infrastructure |
| Adéquation | MOUNTAIN fixe de longue durée, **RECOVERY (gainable)** | — | — | **SNOW, MOUNTAIN, COOL (référence prototype)** | **HUB, ONE-T** |

**Choix de préconception.** Pour SNOW, MOUNTAIN et COOL, le choix retenu est un **monobloc réversible sans unité extérieure**. Il est logé dans la colonne technique arrière-gauche (RIP-THM-001, zone de 430 × 600 × 900 mm à Z = sol fini + 1100). Les deux manchettes traversent la paroi arrière, avec grilles anti-neige et pare-pluie. SNOW et MOUNTAIN reçoivent en plus un **appoint résistif de 1,0 kW** régulé, protégé par un limiteur de température indépendant (RIP-SEC-005). Pour RECOVERY, le choix retenu est un **split réversible gainable** (unité intérieure dans le plénum, unité extérieure hors du hall). Pour le HUB, le **centralisé** est préférable. **Statut : Hypothèse, à valider par un spécialiste.**

## COOL : classe climatique T3 et sélection

{{T:cool_select}}

Exigence : l'appareil retenu doit être déclaré pour un fonctionnement en **climat T3** selon la norme d'essai des climatiseurs (ISO 5151, à confirmer), c'est-à-dire à environ 46 °C extérieur. Les courbes de puissance doivent couvrir 50 °C pour la variante renforcée. Sans courbe constructeur à 50 °C, la variante +50 °C reste **Non résolue**. Plusieurs appareils standard se mettent en sécurité haute pression au-delà de 43–46 °C.

**Rafraîchissement de confort uniquement.** La consigne minimale est bornée à 22 °C et l'écart maximal intérieur/extérieur visé est d'environ 20 K. Aucune exposition à un froid intense n'est prévue. **Exclus du prototype** : cryothérapie, bains glacés, équipements médicaux, brumisation intérieure.

## Interfaces techniques

| Interface | Spécification de préconception | Statut |
|:--|:--|:--|
| Électrique | Circuit dédié 230 V, 16 A ou 20 A selon le modèle (PDF 06) ; coupure de sécurité par le limiteur indépendant | À valider par un spécialiste |
| Commande | Modbus RTU ou contact sec 0-10 V vers le contrôleur EDGE ; la régulation interne de l'appareil reste maître de ses sécurités | Hypothèse |
| Aéraulique | 2 manchettes Ø ≈ 160 mm (aspiration/rejet) en paroi arrière, distantes ≥ 300 mm (anti-recyclage), grilles inclinées anti-neige, à > 500 mm du sol fini extérieur | Hypothèse |
| Condensats | Pente vers bac + siphon ; cordon chauffant hors gel (SNOW/MOUNTAIN) ; rejet en extérieur hors cheminement piéton (risque de verglas) ou bac d'évaporation | À valider par un spécialiste |
| Fixation | Châssis support découplé (plots élastomère) dans la colonne technique ; démontable par la porte de service | Hypothèse |
| Accès maintenance | Porte de service extérieure arrière (zone de 800 mm à garder libre) ; aucune intervention depuis l'espace occupé | Définie |

## Risques de gel et de condensation

{{IMG:renders/R09_coupe_thermique.png|Coupe thermique W-OUT : profil de température à −25 / +20 °C|90%}}

- **Condensation dans la paroi** : par −25 °C, le point de rosée de l'air intérieur (20 °C, 40 % HR ≈ 6 °C) se situe dans l'épaisseur du PIR, près de la face froide. Un **pare-vapeur continu côté chaud** (joints adhésivés, manchettes étanches autour des traversées) est obligatoire. Une vérification de Glaser, puis une simulation hygrothermique dynamique, est à faire par le thermicien.
- **Condensation superficielle** : surveiller les ponts thermiques (poteaux, huisserie, pieds). Exiger une huisserie à rupture de pont thermique et des rupteurs sur l'ossature acier.
- **Gel des condensats** : cordon chauffant + siphon hors gel ; mode « hors gel » permanent de la cabine (≥ +8 °C) hors exploitation.
- **Bouches gelées / neige** : grilles inclinées protégées, et détection de colmatage par la pression différentielle et la baisse de débit (voir Ventilation).
- **Humidité apportée** : vêtements et chaussures de ski. Prévoir le bac à chaussures avec rigole, un séchage ventilé du casier et une extraction en relance si HR > 70 %.

# Ventilation et qualité de l'air (§13)

## Principe

La ventilation est **indépendante** du chauffage et de la climatisation : unité dédiée RIP-VEN-001, commande dédiée et alimentation secourue de la commande. Elle doit continuer à fonctionner si la PAC est en défaut ou arrêtée.

- **Intérieur (ONE, ACCESS, RECOVERY)** : double flux simple sans échangeur, deux ventilateurs EC (insufflation + extraction). L'air neuf est pris dans le hall au-dessus de la cabine, à au moins 300 mm du rejet.
- **Extérieur (SNOW, COOL, MOUNTAIN)** : double flux avec **échangeur enthalpique** (récupération de chaleur et d'humidité). La récupération d'humidité limite l'air sec en hiver et la charge latente en climat chaud.
- **Distribution** : insufflation basse vitesse par fente linéaire en corniche, côté porte (avant) ; extraction en partie haute arrière (plénum). Le balayage longitudinal évite les zones mortes. La vitesse d'air visée dans la zone occupée est ≤ 0,15 m/s (sommeil), à mesurer.
- **Filtration** : préfiltre + filtre **ePM1 ≥ 50 %** (classement ISO 16890, à confirmer selon l'environnement : gare, aéroport, montagne). Filtres en tiroir, accessibles sans outil depuis la zone technique.

{{IMG:plans/png/PLN-03-ONE-19.png|PLN-03-ONE-19 — Plan de ventilation de la ONE (flux d'air)|100%}}

## Débits

Le débit d'hygiène est calculé sur le CO₂ : q = n · G / (C_int − C_ext), avec G = 0,0045 L/s de CO₂ par personne au repos (hypothèse de littérature, à confirmer), C_ext = 420 ppm, C_int = 1000 ppm (objectif) ou 1400 ppm (seuil d'alarme). Le débit nominal retenu, 30 m³/h par occupant, couvre le critère CO₂ et reste cohérent avec les ordres de grandeur réglementaires pour les locaux à pollution non spécifique. Les exigences réellement applicables (Règlement sanitaire départemental, Code du travail pour le personnel, ERP) sont **à confirmer**.

{{T:vent}}

Le débit de **relance** (2 × nominal) sert à la purge après occupation, à l'évacuation des apports en ONE et à la gestion de l'humidité.

## Pertes de charge et puissance des ventilateurs

{{T:dp}}

La puissance absorbée par les ventilateurs se calcule par P = 2 · q · Δp / η, avec η global = 0,30 et filtre colmaté (Δp du filtre × 2). La puissance spécifique reste faible : moins de 60 W à débit de relance pour une cabine individuelle.

## Bruit des ventilateurs

Objectif : **L_Aeq ≤ 25 dB(A) à la tête en régime nominal, ≤ 30 dB(A) en relance**, à mesurer. Moyens :

- ventilateurs EC surdimensionnés tournant à bas régime ;
- caisson du plénum doublé d'absorbant ;
- plots antivibratoires et manchettes souples ;
- silencieux sur prise et rejet ;
- vitesse d'air dans les gaines ≤ 2,5 m/s et dans les grilles ≤ 1,5 m/s.

## Capteurs

| Capteur | Grandeur | Emplacement | Précision visée | Usage |
|:--|:--|:--|:--|:--|
| RIP-IOT-004 | T, HR, CO₂ (NDIR), COV | Reprise d'air (extraction), hors flux direct d'insufflation | T ± 0,5 K ; HR ± 3 % ; CO₂ ± (50 ppm + 3 %) — à confirmer fournisseur | Régulation, alarmes |
| Tachymétrie ventilateurs | Vitesse de rotation | Ventilateurs EC (sortie tachy) | — | Détection de panne |
| Pressostat différentiel | Δp filtre | Aux bornes du filtre | ± 10 Pa | Colmatage |
| Sonde de soufflage | T air insufflé | Gaine d'insufflation | ± 0,5 K | Protection gel / surchauffe |
| Limiteur indépendant RIP-SEC-005 | T plafond | Plafond | Seuil fixe | Coupure matérielle du chauffage |

## Logique de comportement (priorité à la sécurité de l'occupant)

| État détecté | Seuil (hypothèse) | Action automatique | Information | Hors service ? |
|:--|:--|:--|:--|:--|
| CO₂ élevé | > 1000 ppm pendant 5 min | Passage en débit de relance | Écran : « aération renforcée » | Non |
| CO₂ très élevé | > 1400 ppm ou hausse continue malgré la relance | Relance maximale + alerte exploitant + message à l'occupant invitant à sortir si inconfort | Alerte prioritaire | Après sortie de l'occupant, jusqu'à intervention |
| Ventilateur arrêté (tachy nulle) avec cabine occupée | > 30 s | Alerte exploitant immédiate + message occupant + signal extérieur ; second ventilateur en débit maxi | Alerte sécurité | **Oui** dès la sortie ; pas de nouvelle réservation |
| Filtre colmaté | Δp > 2 × initial | Maintien du débit (montée en vitesse) + ordre de travail | Maintenance | Non (sauf si débit non atteint) |
| Température intérieure haute | > 30 °C (ONE) / > 28 °C (CVC actif) | Relance de ventilation, froid si disponible, alerte | Alerte | Oui si > 32 °C persistant |
| Température basse | < 16 °C occupé / < 5 °C inoccupé | Chauffage, hors gel, alerte | Alerte | Oui si < 12 °C occupé |
| Humidité haute | HR > 70 % | Relance d'extraction, séchage du casier | Info | Non |
| Défaut capteur (valeur figée ou hors plage) | — | Mode sûr : débit de relance fixe, CVC en consigne modérée | Maintenance prioritaire | Réservations suspendues jusqu'à réparation |
| Perte réseau / cloud | — | Le contrôleur local continue la régulation ; journal local | Info | Non |
| Coupure électrique | — | Ventilation arrêtée → la **sortie reste libre mécaniquement** ; éclairage de sécurité ; alerte via batterie si disponible | Alerte | Oui jusqu'au retour secteur et contrôle |

Principes : l'économie d'énergie ne réduit jamais le débit sous le **minimum d'hygiène (30 m³/h par occupant) en présence d'un occupant**. La modulation à la baisse n'est autorisée qu'en cabine vide.

# Acoustique (§14)

## Sources de bruit

Voyageurs et conversations (≈ 60–70 dB(A) dans un hall), annonces sonores (≈ 75–85 dB(A) en crête), remontées mécaniques et vent (extérieur), équipements techniques propres (ventilateurs, compresseur COOL/SNOW). Ces niveaux sont des **ordres de grandeur à mesurer sur chaque site** : aucune donnée de site n'est disponible à ce stade.

## Objectifs mesurables proposés

| Domaine | Indicateur | Objectif proposé | Méthode de mesure (à confirmer) |
|:--|:--|:--|:--|
| Isolement intérieur/extérieur | D_nT,A (ou D_w + C) | ≥ 35 dB (ONE, intérieur) ; ≥ 38 dB (extérieur) | Famille de normes ISO 16283 (mesure in situ), adaptée au petit volume |
| Bruit des équipements | L_Aeq à la tête, cabine fermée | ≤ 25 dB(A) nominal ; ≤ 30 dB(A) relance ; ≤ 33 dB(A) compresseur en marche | Sonomètre classe 1, 3 positions, hall silencieux |
| Réverbération | T (500–2000 Hz) | ≤ 0,3 s | Méthode de la source interrompue / réponse impulsionnelle |
| Vibrations | Accélération au plancher / fauteuil | Imperceptible (seuil à fixer) ; fréquence propre des plots < 1/3 de la fréquence d'excitation | Accéléromètre |
| Confidentialité | Intelligibilité de la parole à l'extérieur | Conversation normale intérieure non intelligible à 1 m de la porte | Essai subjectif + indice de transmission de la parole (STI) |
| Émergence vers l'extérieur | Bruit des équipements dans le hall à 1 m | ≤ 40 dB(A) (à confirmer selon le site) | Sonomètre |

## Estimations préliminaires

{{T:acoustics}}

{{IMG:renders/R10_coupe_acoustique.png|Coupe acoustique de la ONE : chemins de transmission|90%}}

Lecture :

- L'isolement composite est limité par la **porte**, les **bouches d'air** et l'**oculus**, pas par les parois.
- Avec 68 dB(A) dans le hall, le niveau intérieur estimé reste au-dessus de l'objectif sommeil de 35 dB(A) : **objectif non atteint en configuration de base**. **Statut : Non résolue.**
- Leviers à arbitrer :
  - porte Rw ≥ 35 dB avec double joint et seuil automatique à guillotine ;
  - double ossature découplée en paroi ;
  - silencieux renforcés ;
  - oculus en verre feuilleté acoustique ;
  - option de masquage sonore (bruit rose, sons de la plateforme existante) ;
  - choix de sites moins bruyants.
- La réverbération (≈ 0,2 s) est déjà favorable grâce au faux-plafond absorbant.

## Comparatif des solutions

| Fonction | Solutions comparées | Avantages | Limites | Préconisation |
|:--|:--|:--|:--|:--|
| Absorption intérieure | Panneaux PET recyclé revêtus d'un film lavable ; mousse mélamine revêtue ; HPL perforé + voile acoustique | PET : lavable, léger ; HPL perforé : très résistant au nettoyage | Mousse : fragile ; HPL perforé : pores à nettoyer | Faux-plafond PET revêtu (démontable par clips) ; pas d'absorbant textile nu (hygiène) |
| Joints de porte | Joint périphérique EPDM simple / double ; seuil automatique à guillotine ; joint magnétique | Double joint + seuil auto : gain important | Effort de fermeture accru | Double joint + seuil automatique ; contrôle de l'effort ≤ 50 N |
| Vitrages | Feuilleté 44.2 ; feuilleté acoustique (PVB acoustique) ; double vitrage asymétrique | Acoustique : + quelques dB pour une épaisseur égale | Coût | Feuilleté acoustique pour l'oculus ; triple asymétrique en extérieur |
| Antivibratoire | Plots élastomère sous pieds ; suspension des ventilateurs ; manchettes souples | Simple et peu coûteux | Dimensionnement selon la masse | Plots sous pieds (dalles des halls) + suspension des groupes CVC |
| Masse des parois | Membrane lourde (≈ 5 kg/m²) ; plaque de plâtre haute densité ; double ossature | Gain basse fréquence | Masse transportée | Membrane lourde (base) ; double ossature en option sites bruyants |

## Protocole de mesure sur prototype

1. **Conditions** : prototype assemblé dans un hall ou un atelier au bruit de fond connu (≤ 35 dB(A) souhaité), porte réglée, joints neufs.
2. **Bruit de fond** : mesure L_Aeq 1 min, intérieur et extérieur.
3. **Isolement** : source de bruit rose omnidirectionnelle à l'extérieur, 3 positions × 2 positions micro intérieures ; bandes de tiers d'octave 100–3150 Hz ; calcul D_nT,A. Répéter porte fermée, puis bouches obturées, pour hiérarchiser les fuites.
4. **Bruit propre** : ventilation nominale, relance et CVC (SNOW/COOL) ; micro à la position de la tête du fauteuil incliné et de la couchette.
5. **Réverbération** : 2 positions source × 3 micros.
6. **Vibrations** : accéléromètre au plancher et à l'assise, ventilateurs et compresseur en marche.
7. **Confidentialité** : lecture d'un texte normalisé à l'intérieur ; intelligibilité évaluée à 1 m de la porte par 3 auditeurs.
8. **Livrables** : PV de mesure daté, instrument et étalonnage, écarts aux objectifs, actions. Les résultats sont renseignés dans le protocole FAT (PDF 12) ; **aucun résultat n'est pré-rempli**.

# Données manquantes

| Donnée | Utilité | Source attendue |
|:--|:--|:--|
| Conditions réelles des halls d'implantation (T, HR, bruit, vitesse d'air) | Dimensionnement ONE, choix de l'option froid | Exploitant du site / campagne de mesure |
| Données climatiques de chaque station (températures de base, ensoleillement, vent, altitude) | SNOW/MOUNTAIN/COOL | Données météo de référence + bureau d'études |
| Courbes constructeur des PAC/climatiseurs (−25 °C, +46 °C, +50 °C, altitude) | Sélection, puissance réelle | Fournisseurs consultés |
| Valeurs déclarées λ, ponts thermiques réels (poteaux, huisserie, pieds) | U réels | Fournisseurs + calcul aux éléments finis |
| Taux de rotation, durée des sessions, fréquence d'ouverture de porte | Charges d'infiltration, énergie | Hypothèses d'exploitation RIPOSE |
| Émission de CO₂ et chaleur des occupants (sommeil vs éveil) | Débits | Littérature à confirmer |
| Exigences réglementaires de ventilation applicables | Débit minimal | Bureau de contrôle |
| Fréquences d'excitation des sols des halls | Plots antivibratoires | Mesures sur site |

# Hypothèses retenues

- Scénarios, coefficients et rendements : tels que codés dans `calc.py` (tableaux ci-dessus).
- Une personne par cabine individuelle, 6 pour RECOVERY ; 70 W sensible + 35 W latent par personne.
- Débit nominal de 30 m³/h par occupant (45 m³/h en ACCESS), relance × 2.
- Récupérateur enthalpique : efficacité sensible de 0,70 (SNOW/MOUNTAIN) et 0,60 (COOL), hypothèse générique.
- Puissance de chauffage disponible SNOW/MOUNTAIN : 1,2 kW (PAC dégradée à −25 °C) + 1,0 kW d'appoint.
- Facteurs de déclassement : 0,95 (35 °C), 0,80 (45 °C), 0,72 (50 °C), × 0,92 au-delà de 1500 m.
- Isolements acoustiques : estimations de préconception (loi de masse, valeurs typiques de porte et de vitrage), à mesurer.

# Points à valider

| N° | Point | Responsable | Statut |
|:--|:--|:--|:--|
| P05-01 | ONE sans froid : choix entre options A/B/C/D après mesure prototype | RIPOSE + BEC | Non résolue |
| P05-02 | Note de calcul thermique dynamique et ponts thermiques (SNOW, COOL, MOUNTAIN) | Thermicien | À valider par un spécialiste |
| P05-03 | Risque de condensation dans les parois (Glaser / hygrothermique) et continuité du pare-vapeur | Thermicien + BEC | À valider par un spécialiste |
| P05-04 | Sélection de la PAC monobloc : puissance réelle à −25 °C, appoint, niveau sonore | Thermicien + fournisseur | À valider par un spécialiste |
| P05-05 | COOL : appareil déclaré T3 et courbe à +50 °C ; à défaut, variante +50 °C non tenue | Fournisseur | Non résolue |
| P05-06 | Débits réglementaires de ventilation applicables à un local de repos ERP | Bureau de contrôle | À valider par un spécialiste |
| P05-07 | Objectif sommeil ≤ 35 dB(A) en hall bruyant : renforts acoustiques ou sélection des sites | RIPOSE + acousticien | Non résolue |
| P05-08 | Niveaux de bruit des équipements (≤ 25 dB(A) à la tête) | Acousticien | À tester |
| P05-09 | Vitesse d'air en zone occupée ≤ 0,15 m/s | BEC | À tester |
| P05-10 | Gestion des condensats en grand froid (cordon, rejet hors cheminement) | BEC + thermicien | À valider par un spécialiste |
| P05-11 | Temps de relance réel depuis −25 °C et stratégie de préchauffage par réservation | RIPOSE (logiciel) + essais | À tester |
