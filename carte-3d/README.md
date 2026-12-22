# Carte 3D RIPOSE

Page autonome, indépendante de l'application Next.js : un globe, puis des villes en 3D où l'on marche avec un personnage.

- `tuiles.js` fabrique une tuile de ville (zoom 14) à partir de sources ouvertes, dans Node ou dans le navigateur.
- `ville.js` affiche les quartiers en flux autour du personnage : sol, bâtiments, arbres, ponts, collisions.
- `carte.js` contient le globe, la marche, les cabines, les fiches et la sauvegarde. `lieux.js` liste les villes et les cabines d'exemple.

## Lancer
Les tuiles et photos (environ 130 Mo) ne sont pas dans git. Pour les régénérer :

    node outils/villes.mjs            # toutes les villes, ou : node outils/villes.mjs nice paris
    python3 outils/photos.py marseille nice paris bordeaux lyon
    python3 outils/inventaire.py
    python3 -m http.server 8000

Hors de l'artefact claude.ai, qui bloque les requêtes externes, la page charge aussi en direct n'importe quel endroit du monde.

## Honnêteté
- Toutes les cabines de `lieux.js` sont des **démos fictives**, affichées comme telles.
- Emprises, rues, relief : données réelles. Hauteurs : IGN en France, OpenStreetMap ailleurs, estimées quand elles manquent.
- Façades, lampadaires, passages piétons et arbres hors de France sont générés.
- Les emplacements ajoutés vont dans la base de l'artefact ou dans `localStorage`, pas dans la table `locations`.

Sources : © contributeurs OpenStreetMap (ODbL), OpenMapTiles, OpenFreeMap ; IGN, Licence Ouverte 2.0 ; Terrain Tiles (AWS) ; NASA Blue Marble.
