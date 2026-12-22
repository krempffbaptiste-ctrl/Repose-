# RIPOSE Airport Kiosk

Maquette interactive d'un kiosque de 20 m² (5 × 4 m) pour l'aéroport Nice Côte d'Azur. Page autonome, sans lien avec la plateforme RIPOSE : elle n'utilise ni sa base de données, ni son système de traduction (français uniquement).

## Où modifier quoi

| Fichier | Contenu |
|---|---|
| `js/model.js` | Géométrie en millimètres. Source unique de la 3D, des plans et des nomenclatures |
| `js/data.js` | Produits, matériaux, équipements, budget, scénarios, points à valider |
| `js/scene.js`, `js/products3d.js`, `js/textures.js` | Rendu 3D |
| `js/plans.js` | 22 feuilles, en SVG, PDF et DXF |
| `js/export.js` | PDF, ZIP, STL, GLB |
| `js/app.js` | Interface |

## Commandes

- `npm run check` : surface, collisions, dégagements, emplacements des produits.
- `npm run build` : fabrique les livrables dans `out/` (demande Playwright et un accès aux CDN). STL, GLB et PNG 4K ne sont pas versionnés.
- Aperçu : servir ce dossier avec un serveur statique, puis ouvrir `index.html`.

## Limites

- Concept : aucun plan n'est validé pour fabrication, aucun partenaire n'est engagé.
- Prix, coûts, stocks, budget et rentabilité sont des hypothèses.
- Les cotes d'accessibilité viennent de sources secondaires, à vérifier sur Légifrance.
- « Publier pour tous » (prix) demande la page publiée sur Claude et un droit d'écriture ; ailleurs, le bouton est désactivé et les prix restent dans le navigateur.
