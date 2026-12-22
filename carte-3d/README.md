# Carte 3D RIPOSE

Page autonome, indépendante de l'application Next.js : un globe, puis des villes en 3D où l'on marche avec un personnage.

- `tuiles.js` fabrique une tuile de ville (zoom 14) à partir de sources ouvertes, dans Node ou dans le navigateur.
- `ville.js` affiche les quartiers en flux autour du personnage : sol, bâtiments, arbres, ponts, collisions.
- `carte.js` contient le globe, la marche, les fiches et la sauvegarde. `cabine.js` modélise la cabine RIPOSE ONE et le kiosque, `vitrine.js` les présente, `qualite.js` adapte la résolution à l'appareil, `textes.js` porte le français et l'anglais. `lieux.js` liste les villes et les cabines d'exemple.

## Lancer
Les tuiles et photos (environ 130 Mo) ne sont pas dans git. Pour les régénérer :

    node outils/villes.mjs            # toutes les villes, ou : node outils/villes.mjs nice paris
    python3 outils/photos.py marseille nice paris bordeaux lyon
    python3 outils/compresser.py      # data/t (JSON) -> data/b (gzip), seul dossier lu par la page
    python3 outils/inventaire.py
    node outils/verifier-offres.mjs   # prix identiques à scripts/seed.ts
    python3 -m http.server 8000

Hors de l'artefact claude.ai, qui bloque les requêtes externes, la page charge aussi en direct n'importe quel endroit du monde.

## Adresses utiles
`#kiosque-nice`, `#cabines`, `#marseille` (ou une autre ville) ouvrent directement l'endroit. `?lang=en` force l'anglais. `?gestion` affiche l'ajout d'emplacements, caché aux visiteurs.

## Honnêteté
- Les prix de `data/offres.json` sont des hypothèses reprises de la base et affichés « tarifs envisagés ».
- Le kiosque de Nice est une représentation provisoire : adresse, date et aménagement ne sont pas connus.
- Les atouts de la cabine sont des objectifs du cahier des charges, pas des performances mesurées.
- Toutes les cabines de `lieux.js` sont des **démos fictives**, affichées comme telles.
- Emprises, rues, relief : données réelles. Hauteurs : IGN en France, OpenStreetMap ailleurs, estimées quand elles manquent.
- Façades, lampadaires, passages piétons et arbres hors de France sont générés.
- Les emplacements ajoutés vont dans la base de l'artefact ou dans `localStorage`, pas dans la table `locations`.

Sources : © contributeurs OpenStreetMap (ODbL), OpenMapTiles, OpenFreeMap ; IGN, Licence Ouverte 2.0 ; Terrain Tiles (AWS) ; NASA Blue Marble.

## Vie de rue et relief

- `vie.js` : passants et circulation, générés au hasard autour du marcheur. Ils ne représentent aucune fréquentation réelle.
- Voitures garées, cheminées, intérieurs derrière les vitres, fissures et plaques du bitume : décor généré lui aussi.
- Hors de France, le relief mondial contient les immeubles. `tuiles.js` les retire (point bas sur une soixantaine de mètres, puis lissage) ; les reliefs très fins y sont donc adoucis.

## Personnages et façades

- `corps.js` : un seul maillage de personnage, animé dans le shader. Morphologie, coiffure, vêtements et couleurs changent par instance. Personnes imaginaires, aucun visage réel.
- Façades : moulures, balcons et stores sont de vrais volumes, affichés à moins de 300 m. Les enseignes sont des mots génériques, pas des commerces réels ; l'aspect des immeubles est une reconstitution.
