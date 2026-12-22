# RIPOSE Store : maquette 3D du concept

Source : document « RIPOSE Store — Concept de développement » (version de travail). La page `/store` répond à son §10.
C'est une maquette illustrative : ni plan d'exécution, ni devis, ni validation réglementaire. Aucun magasin n'est ouvert.

## Lancer la visite

- **Dans la plateforme :** installer le projet (voir `README.md`), lancer `npm run dev`, puis ouvrir http://localhost:3000/store.
- **En un seul fichier, sans serveur :** `npm run store:standalone` crée `dist/ripose-store-3d.html`, à ouvrir dans un navigateur.

## Commandes

| Action | Ordinateur | Mobile |
|---|---|---|
| Regarder | Glisser, ou bouton « Regarder librement à la souris » | Glisser |
| Marcher | Z Q S D (W A S D) ou flèches haut / bas ; gauche / droite pour tourner | Flèches à l'écran |
| Fiche d'une zone | Clic sur la zone ou son étiquette | Toucher |
| Visite guidée | 8 étapes : façade, entrée, WELCOME, REST, FOOD, WELLNESS, MIND, sortie | Idem |

Autres fonctions : vues isométrique et plan, étiquettes, éclairage jour / soir, export PNG, plein écran (si le navigateur le permet).

## Implantation (x = largeur, y = profondeur depuis la façade)

| Zone | Position | Maquette | Document |
|---|---|---|---|
| WELCOME | Centre | 12,6 m² | 12–15 m² |
| REST | Mur gauche, 4 cabines | 27,2 m² | 25–30 m² |
| FOOD | Avant droit | 15,2 m² | 14–18 m² |
| WELLNESS | Fond, centre | 15,6 m² | 14–18 m² |
| MIND | Arrière droit | 10,5 m² | 10–12 m² |
| Circulation, réserve, technique | Reste, dont 2,5 m² de réserve | 14,9 m² | 10–15 m² |

- Entrée à gauche, sortie à droite, boucle autour de WELCOME, sans cul-de-sac.
- La réserve sépare FOOD de MIND (tampon acoustique) et s'ouvre côté personnel de FOOD.
- Les tests vérifient les surfaces, un passage d'au moins 1,2 m entre les étapes de la visite et l'accès à chaque cabine. Ce contrôle géométrique ne vaut pas conformité accessibilité.

## Hypothèses prises pour la maquette

Le document ne les fixe pas ; elles sont à confirmer : 4 cabines (2 lits, 2 fauteuils inclinables) de 1,95 × 2,2 m, 3 fauteuils WELLNESS, 2 alcôves et 2 places de bureau MIND, deux ouvertures de 1,8 m, mobilier et matériaux.
Les planches du document montrent FOOD tantôt à droite, tantôt au fond. La maquette suit la planche 1 et le §10 (« FOOD proche de la façade »).

## À faire valider par un architecte / maître d'œuvre et le gestionnaire du site

Accessibilité (aires de rotation, cabine accessible, comptoir), ERP et incendie, évacuation et ventilation des cabines, acoustique, eau et évacuations, hygiène alimentaire, flux bagages / personnel / livraisons / déchets, règles du site.

## Code

| Fichier | Rôle |
|---|---|
| `src/lib/store/plan.ts` | Dimensions, zones, obstacles, étapes : **source unique** du plan 2D et de la 3D |
| `src/lib/store/nav.ts` | Collisions et recherche de chemin |
| `src/components/store/build.ts` | Modèle 3D procédural (Three.js), sans ressource externe |
| `src/components/store/engine.ts` | Caméra, déplacements, visite, lumière |
| `src/components/store/viewer.tsx` | Interface |

Après une modification du plan ou du modèle, relancer `npm run store:capture` (application démarrée) pour régénérer `public/store/*.webp`.
