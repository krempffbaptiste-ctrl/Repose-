# RIPOSE Robotics — showroom et dossier de conception

Page statique autonome (hors plateforme Next.js). Concept visuel et préconception : aucun prototype, aucune certification, aucun partenaire.

- `data.js` : toutes les données et leur statut (documenté, estimé, hypothèse)
- `robot.js` : modèle 3D paramétrique (Three.js r128 depuis cdnjs)
- `humanoid.js` : étude d'humanoïde RIPOSE HUMA (coques, 53 axes, cinématique inverse, animations)
- `huma/` : page dédiée au concept d'humanoïde, version 2 (objectifs, comparaison sourcée, 3D animée)
- `huma/frein.js`, `calculs/descente_genou.py` : même modèle de descente sans courant (page et vérification)
- `app.js` : pages, configurateur, coûts, simulateur financier
- `index.html`, `style.css` : structure et présentation

Lancer : `npx serve robotics` ou `python3 -m http.server -d robotics`.
