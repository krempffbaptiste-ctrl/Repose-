---
docnum: PDF 04
ref: RIP-BEC-04
slug: Materiaux_et_nomenclature
title: Matériaux et nomenclature
rev: A
date: 2026-12-15
status: Préconception — pour revue BEC — NON LIBÉRÉ POUR FABRICATION
---

# Objet et portée {.nobreak}

Ce document couvre trois sujets. Il définit d'abord les **matériaux** envisagés pour les gammes RIPOSE et les **compositions de parois, toitures et planchers** (couches, épaisseurs cumulées, performances indicatives). Il fournit ensuite la **nomenclature industrielle complète** (BOM) de chaque modèle, avec sa codification. Enfin, il fixe les **critères de sélection des fournisseurs**, avec une première liste de fabricants existants à consulter.

Deux règles s'appliquent à tout le document :

- Les valeurs de matériaux (λ, ρ, comportement au feu, durée de vie, coût) sont **indicatives**. Elles viennent de valeurs génériques de littérature et de fiches de familles de produits. Elles doivent être remplacées par les **valeurs déclarées** (déclaration de performance, fiche technique, procès-verbal de classement) des produits effectivement retenus.
- La nomenclature est **générée depuis le même modèle paramétrique** que les plans (`industrial/engine/geom.py`). Une référence présente sur un plan est donc présente dans la BOM, avec les mêmes dimensions (voir §Cohérence BOM ↔ plans). Les coûts unitaires sont des **hypothèses de préconception**, pas des devis.

> Aucune référence commerciale n'est inventée. La colonne « Fournisseur potentiel » indique une **famille** de fournisseurs. Les fabricants cités au §Fournisseurs sont des entreprises existantes, identifiées par recherche documentaire, **à consulter**. Aucun n'est partenaire ni n'a été contacté.

# Codification industrielle

Chaque pièce ou sous-ensemble reçoit une référence interne `RIP-<famille>-<n°>`. Le numéro est stable d'un modèle à l'autre lorsque la fonction est la même : par exemple, `RIP-POR-003` désigne la poignée de sortie libre sur tous les modèles. C'est le principe de **plateforme commune** : peu de références, déclinées par dimension.

| Code | Famille | Contenu type | Plage de numéros |
|:--|:--|:--|:--|
| RIP-STR | Structure | Pieds, châssis (longerons, traverses), poteaux, ceinture haute, plénum / colonne technique, fourreaux de manutention | 001–099 |
| RIP-PAR | Parois | Panneaux de paroi (avant, arrière, latérales, trumeaux, impostes), protections anti-chocs | 001–099 |
| RIP-PLN | Plancher | Cassette de plancher, revêtement de sol, seuil, marche, rampe, grille | 001–099 |
| RIP-TOI | Toiture | Cassette de toiture, faux-plafond acoustique, arrêts de neige, ombrière | 001–099 |
| RIP-POR | Porte | Vantail, huisserie, poignée de sortie libre, verrouillage électromécanique, ferme-porte, contacts, porte d'issue | 001–099 |
| RIP-VIT | Vitrage | Oculus de porte, fenêtres, films | 001–099 |
| RIP-THM | Thermique | PAC / climatiseur, condensats, options de rafraîchissement | 001–099 |
| RIP-VEN | Ventilation | Unité de ventilation, filtres, diffuseurs, bouches, gaines, silencieux | 001–099 |
| RIP-ELE | Électricité | Coffret, batterie/ASI, éclairage, prises, chargeurs, corniche technique | 001–099 |
| RIP-IOT | Électronique / IoT | Contrôleur EDGE, lecteur, écran, capteurs, détecteur de présence, passerelle, compteur | 001–099 |
| RIP-SEC | Sécurité | SOS, détection de fumée, éclairage de sécurité, signal extérieur, limiteur de température | 001–099 |
| RIP-MOB | Mobilier | Fauteuil, couchette, tablette, patère, rangements, équipements ski, écrans séparatifs | 001–099 |
| RIP-CLN | Nettoyage | Kit de nettoyage, validation numérique | 001–099 |
| RIP-FIX | Fixations | Visserie, inserts, mastics, joints, adhésifs | 001–099 |
| RIP-LOG | Logiciel | RIPOSE OS embarqué (licence interne) | 001–099 |

Suffixes réservés pour les évolutions : `-A/-B` pour une variante dimensionnelle de même fonction (ex. `RIP-POR-001-B` vantail de 930 mm), `-R1` pour un indice de révision de la pièce. Ces suffixes ne sont pas encore utilisés en révision A.

# Comparatif des matériaux (§7)

## Tableau général

{{T:materials}}

## Commentaires par matériau

**Stratifié compact HPL.** Matériau de parement de référence, intérieur et extérieur : non poreux, très résistant aux produits de nettoyage et aux chocs, usinable en commande numérique. Deux points d'attention :

- en **extérieur**, exiger la qualité extérieure définie par la partie de la norme EN 438 consacrée aux compacts extérieurs, ainsi qu'une version ignifugée ;
- sa **masse volumique élevée** (≈ 1 400 kg/m³) en fait le premier contributeur à la masse des parois (voir PDF 02 et §Leviers d'optimisation).

Certains fabricants déclarent des versions ignifugées en Euroclasse B-s1,d0 ou B-s2,d0. Le classement exact doit être exigé par **procès-verbal** pour le produit et l'épaisseur retenus.

**Laine de roche.** Excellent comportement au feu (A1 typiquement déclaré) et bonnes performances acoustiques (absorbant de cavité). Elle reste sensible à l'humidité si elle n'est pas protégée : un pare-vapeur est nécessaire côté chaud dans les versions extérieures. C'est l'isolant retenu en paroi intérieure W-IN, où il remplit surtout une fonction acoustique.

**PIR.** Meilleure conductivité de la liste (λ ≈ 0,022 W/m·K), ce qui permet la paroi W-OUT de 165 mm. Son **comportement au feu est le point critique** : il dépend du parement et du système. Pour un local de repos ou de sommeil recevant du public, l'acceptabilité d'un isolant combustible doit être confirmée par le bureau de contrôle (voir PDF 07). Une variante en laine de roche est chiffrée ci-dessous.

**Fibre de bois et liège expansé.** Bon bilan environnemental, bonne inertie et bon déphasage (atout pour COOL), régulation hygrothermique. En contrepartie : épaisseur nettement plus forte à U égal, réaction au feu généralement défavorable, sensibilité à l'humidité (surtout la fibre de bois). Le liège expansé reste dimensionnellement stable et imputrescible ; il est envisageable en extérieur sous bardage ventilé.

**Panneaux composites sandwich.** Panneaux à âme PET ou PU et peaux en polyester renforcé de verre ou en aluminium. Ils sont légers et monoblocs, mais leur comportement au feu varie beaucoup d'un produit à l'autre. En grande série, ils peuvent nécessiter des outillages (moules). Piste d'optimisation de masse à partir de quelques centaines d'unités.

**Aluminium thermolaqué / composite aluminium.** Bardage extérieur de SNOW, COOL et MOUNTAIN. Un **composite à âme polyéthylène est exclu** ; seule une âme minérale est admise, classement à confirmer. Laquage de qualité façade, avec un label de qualité de thermolaquage à exiger, pour la tenue aux UV et au sel de déneigement.

**Bois traité / contreplaqué.** Support de toiture et de plancher : contreplaqué de qualité extérieure, classe d'emploi adaptée. À éviter en parement intérieur exposé (nettoyabilité moyenne, réaction au feu D-s2,d0 typique sans traitement).

**Verre de sécurité.** Verre feuilleté de sécurité 44.2 pour l'oculus de porte (intérieur) et triple vitrage feuilleté pour les fenêtres (extérieur). La confidentialité est assurée par un film opalescent : la version à cristaux liquides (PDLC) est **opaque hors tension**, ce qui préserve l'intimité en cas de panne. L'intercalaire et le cadre doivent faire l'objet d'une vérification de réaction au feu.

## Choix de l'isolant de la paroi extérieure W-OUT

{{T:insul_compare}}

Pour la même performance thermique, la **laine de roche** porterait la paroi extérieure à environ 224 mm au lieu de 165 mm. La largeur intérieure SNOW/MOUNTAIN/COOL passerait de 1470 à environ 1350 mm, et l'allée le long de la couchette tomberait **sous 600 mm**. Le PIR est donc retenu par défaut, **sous réserve de l'acceptation feu**. En cas de refus, deux voies sont possibles : augmenter l'enveloppe (1920 mm de largeur) ou réduire la couchette à 750 mm. **Statut : À valider par un spécialiste (sécurité incendie).**

# Compositions et nomenclature des couches

Les couches sont listées de l'extérieur vers l'intérieur, avec épaisseurs cumulées. Les U de projet intègrent un facteur forfaitaire de ponts thermiques (ossature), à remplacer par un calcul aux éléments finis ou des valeurs normalisées.

## Paroi intérieure W-IN (ONE, ACCESS, RECOVERY)
{{T:layers_W-IN}}

## Paroi extérieure W-OUT (SNOW, COOL, MOUNTAIN, HUB)
{{T:layers_W-OUT}}

> Pour le parement HPL intérieur de la paroi extérieure, la qualité intérieure (EN 438-4) suffit ; la qualité extérieure (EN 438-6) est réservée aux parements exposés. Le libellé du tableau reprend la désignation générique de la bibliothèque matériaux.

## Toiture intérieure R-IN
{{T:layers_R-IN}}

## Toiture extérieure R-OUT
{{T:layers_R-OUT}}

## Plancher intérieur F-IN (ONE)
{{T:layers_F-IN}}

## Plancher extérieur F-OUT
{{T:layers_F-OUT}}

## Plancher bas F-LOW (ACCESS, RECOVERY)
{{T:layers_F-LOW}}

## Synthèse des compositions
{{T:uvalues}}

# Nomenclatures (BOM) par modèle

## Mode d'emploi

- **Qté** : quantité par cabine.
- **Dimensions** : encombrement ΔX × ΔY × ΔZ en mm, identique au tableau général des coordonnées du PDF 03. « — » signale un élément non géométrique (kit, consommable, logiciel).
- **Masse u.** : masse unitaire estimée. Pour parois, toiture et plancher, elle est calculée à partir de la masse surfacique de la composition.
- **Coût u. / total** : € HT, fourniture seule, hypothèse petite série (10 à 50 unités). Main-d'œuvre, études, outillage, essais et logistique sont chiffrés à part dans le PDF 10. Les éléments marqués « (option) » sont exclus du total.
- **Délai** : « à consulter » tant que les fournisseurs n'ont pas été interrogés. Aucun délai n'est inventé.
- **Validation** : statut de l'exigence (Hypothèse, À valider par BEC, À valider par un spécialiste, À tester…).

## RIPOSE ONE (référence — fauteuil inclinable)
{{T:bom_ONE}}

## RIPOSE ONE-C (couchage compact, porte latérale)
{{T:bom_ONE-C}}

## RIPOSE ONE-XL (variante agrandie)
{{T:bom_ONE-XL}}

## RIPOSE ONE-T (technique déportée)
{{T:bom_ONE-T}}

## RIPOSE SNOW
{{T:bom_SNOW}}

## RIPOSE COOL
{{T:bom_COOL}}

## RIPOSE MOUNTAIN
{{T:bom_MOUNTAIN}}

## RIPOSE ACCESS
{{T:bom_ACCESS}}

## RIPOSE RECOVERY
{{T:bom_RECOVERY}}

## Synthèse des coûts de fourniture
{{T:cost_summary}}

## Synthèse des masses
{{T:mass}}

# Cohérence BOM ↔ plans

| Contrôle | Méthode | Résultat |
|:--|:--|:--|
| Toute référence dessinée figure dans la BOM | BOM et plans générés depuis la même liste de composants (`Model.comps`) | Conforme par construction |
| Dimensions BOM = dimensions plans | Même attribut (ΔX, ΔY, ΔZ) | Conforme par construction |
| Repères de la vue éclatée (PLN-03-xx-10) | Numérotés depuis les références de la BOM | Conforme ; légende sur le plan |
| Éléments non géométriques | Présents en BOM avec « — » en dimension, absents des plans | Attendu (visserie, logiciel, filtres de rechange, kits) |
| Masses BOM = masse du PDF 02 / transport | Même calcul (`calc.fill_masses`) | Conforme |
| Coûts BOM = chiffrage PDF 10 | Même fonction (`calc.unit_cost`) | Conforme |
| Options | Marquées « (option) », exclues des totaux | Consigne à skis, grille chauffante, rafraîchissement ONE, film solaire |

Limite : la BOM décrit les **sous-ensembles** au niveau d'approvisionnement de la préconception. Le niveau pièce élémentaire (profilés débités, visserie unitaire, câbles par longueur) sera produit par BEC après les plans de détail.

# Leviers d'optimisation (sans réduction de sécurité)

| Levier | Gain estimé | Effet sur la sécurité | Statut |
|:--|:--|:--|:--|
| Parement extérieur ONE en HPL 6 mm au lieu de 8 mm, ou tôle alu laquée sur intérieur | −30 à −60 kg par ONE ; coût −3 à −5 % parois | Aucun si le classement feu est maintenu | À valider par BEC |
| Standardisation des largeurs de panneaux (module 1000 / 1300 mm) | Moins de références ; chutes réduites | Aucun | À valider par BEC |
| Châssis acier galvanisé au lieu d'alu pour ONE | Coût matière −30 % sur la structure, masse +40 kg | Aucun ; corrosion faible en intérieur | Hypothèse |
| Fauteuil du catalogue standard adapté au lieu d'un fauteuil sur mesure | Coût mobilier −30 à −50 % | Conserver l'exigence de retour manuel sans énergie | À tester |
| Même contrôleur EDGE et même lecteur pour toutes les gammes | Coût IoT −10 % par effet volume ; un seul logiciel | Aucun | Définie |
| Achats groupés PAC monobloc (SNOW/MOUNTAIN identiques) | −10 à −15 % CVC | Aucun | Hypothèse |

**Non optimisables** (sécurité) : poignée de sortie libre mécanique, verrouillage à sortie mécanique prioritaire, détection de fumée, éclairage de sécurité, batterie des fonctions de sécurité, limiteur de température indépendant, classement feu des matériaux.

# Fournisseurs (§32)

## Critères de sélection par famille
{{T:suppliers}}

## Grille de comparaison des offres

Chaque consultation (au moins **trois offres par famille critique**) sera notée selon la grille ci-dessous. La pondération est une proposition à valider par BEC.

| Critère | Poids | Méthode de notation (0–5) | Pièce justificative demandée |
|:--|--:|:--|:--|
| Prix (coût complet rendu atelier) | 20 % | Écart au moins-disant | Devis à quantités 1 / 10 / 50 / 500 |
| Qualité / conformité | 20 % | Documentation de conformité, retours d'expérience | DoP, PV de classement feu, certificats matière |
| Délais | 10 % | Délai ferme par quantité | Engagement écrit |
| Disponibilité / pérennité | 10 % | Durée de disponibilité garantie de la référence | Engagement de disponibilité (≥ 7 ans visé pour l'électronique) |
| Documentation technique | 10 % | Complétude (fiches, plans, modèles CAO, notices) | Fichiers STEP, notices FR |
| Garantie | 5 % | Durée et conditions en **usage professionnel / collectif** | Conditions de garantie écrites |
| Service après-vente | 10 % | Présence en France, délai d'intervention, pièces détachées | Liste des pièces, délais |
| Origine | 5 % | Fabrication France / UE (empreinte carbone, délais, douanes) | Lieu de fabrication |
| Capacité de production | 10 % | Capacité vs 1 000 unités/an | Capacité déclarée, références industrielles |

## Fabricants existants identifiés (à consulter)

Ces fabricants ont été identifiés par recherche documentaire publique en décembre 2026. Ce sont des **entreprises existantes à consulter**, sans engagement, sans prix ni délai connus et sans relation commerciale. Les gammes sont citées comme **familles de produits**. La compatibilité avec les exigences RIPOSE (dimensions, classement feu, performances à −25 / +46 °C, usage collectif) **n'est pas établie** et doit être vérifiée sur les fiches techniques en vigueur.

| Famille | Fabricants existants à consulter | Ce que la source indique | Source (domaine) |
|:--|:--|:--|:--|
| Stratifié compact HPL (intérieur / extérieur ignifugé) | Fundermax ; Pfleiderer | Compacts extérieurs en qualité ignifugée ; classements Euroclasses déclarés par le fabricant (à vérifier par produit) | thenbs.com (fiche Fundermax), pfleiderer.com |
| Laine de roche | Rockwool France | Panneaux semi-rigides pour murs et façades ; documentation technique publiée | rockwool.com, batiweb.com |
| Panneaux sandwich PIR acier | ArcelorMittal Construction France ; Isocab (groupe Kingspan) | Panneaux à âme PIR, FDES publiée (ArcelorMittal) ; sites de production en France | constructalia.arcelormittal.com, batiproduits.com |
| Liège expansé (ICB) | Amorim Cork Solutions ; Sofalca (Isocor) | Panneaux de liège expansé, norme produit NF EN 13170 | amorimcorksolutions.com, eurabo.be |
| Fermetures anti-panique / issues de secours | dormakaba ; ASSA ABLOY ; HEWI | Dispositifs selon EN 1125 / EN 179 ; l'ensemble barre + serrure est certifié conjointement | dormakaba.com, assaabloy.com, hewi.com |
| Ventilation double flux compacte décentralisée | Zehnder ; Helios ; Aldes | Caissons double flux décentralisés à moteurs EC pour petits locaux tertiaires | batiproduits.com, batiweb.com, xpair.com |
| Climatiseur / PAC monobloc sans unité extérieure | Olimpia Splendid (gamme Unico) | Monoblocs réversibles muraux à deux conduits traversant la paroi, compresseur inverter selon modèles | espace-aubade.fr, quechoisir.org |
| Fauteuils de relaxation « zéro gravité » | Svago ; Human Touch ; Knu (gamme santé) | Fauteuils zéro gravité ; garantie en usage commercial à exiger (une garantie domestique peut être annulée en usage collectif) | askjan.org, wishrockrelaxation.com, getknu.com |
| Lecteurs de contrôle d'accès (OSDP, NFC) | STid (France) ; HID ; CDVI (France) | Lecteurs RFID/NFC/Bluetooth compatibles OSDP ; lecture de QR code à confirmer selon la gamme | stid.com, hidglobal.com, conseils.hellopro.fr |

Familles pour lesquelles aucun fabricant n'est encore proposé (consultations à lancer par BEC dans son panel) : profilés aluminium et métallerie, galvanisation, menuiserie aluminium sur mesure, verre feuilleté et PDLC, sols PVC/caoutchouc pour ERP, coffrets électriques, contrôleurs EDGE industriels, détection de fumée, batteries LiFePO4 24 V, visserie inox.

# Hypothèses retenues

- Propriétés des matériaux : valeurs génériques indicatives (bibliothèque `calc.MAT`), à remplacer par les valeurs déclarées.
- Masses surfaciques : W-IN 30,5 kg/m² ; W-OUT 30 kg/m² ; R-OUT 27 kg/m² ; F-OUT 29 kg/m² ; F-IN 15 kg/m² ; F-LOW 20 kg/m².
- Facteurs forfaitaires de ponts thermiques : +40 % (ossature alu W-IN, plancher F-OUT), +25 % (W-OUT), +20 % (R-OUT).
- Coûts : fourniture seule, petite série, € HT, prix 2026 estimés ; profilés à 9 €/kg (alu) et 4,3 €/kg (acier galvanisé) ; panneaux au m² (W-IN 110, W-OUT 165, R-OUT 145, F-OUT 120, F-IN 60, F-LOW 90 €/m²).
- Le fauteuil, la PAC monobloc et le contrôleur sont chiffrés comme des produits du commerce adaptés, et non comme des développements spécifiques.

# Points à valider

| N° | Point | Responsable | Statut |
|:--|:--|:--|:--|
| P04-01 | Acceptabilité feu du PIR (W-OUT, R-OUT) pour un local de sommeil recevant du public ; sinon variante laine de roche | Bureau de contrôle / préventionniste | À valider par un spécialiste |
| P04-02 | Classement feu des parements HPL, du sol, du faux-plafond, du fauteuil et des textiles : procès-verbaux à exiger | RIPOSE + fournisseurs | À valider par un spécialiste |
| P04-03 | Masses surfaciques réelles des panneaux retenus (impact transport et structure) | BEC | À valider par BEC |
| P04-04 | Coûts unitaires : remplacer les hypothèses par des devis (3 offres / famille critique) | BEC achats | À valider par BEC |
| P04-05 | Délais d'approvisionnement de toutes les familles | BEC achats | Non résolue |
| P04-06 | Choix du fauteuil : dimensions réelles, retour manuel sans énergie, garantie en usage collectif, nettoyabilité | RIPOSE | À tester |
| P04-07 | PAC/climatiseur monobloc : puissance réelle à −25 °C et à +46 °C (classe T3), niveau sonore, déclassement en altitude | Thermicien + fournisseur | À valider par un spécialiste |
| P04-08 | Compatibilité galvanique alu / acier / inox (visserie A4, isolation des contacts) | BEC | À valider par BEC |
| P04-09 | Résistance des parements aux produits de nettoyage du protocole RIPOSE CLEAN (PDF 08) | RIPOSE + fournisseurs | À tester |
| P04-10 | Liste des fabricants : vérifier l'adéquation de chaque gamme et lancer les consultations | BEC + RIPOSE | Non résolue |
