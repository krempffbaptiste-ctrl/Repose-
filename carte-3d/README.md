# Carte 3D RIPOSE

Page autonome, indépendante de l'application Next.js : un globe avec les emplacements et le centre de Marseille en 3D.

- Lancer : `python3 -m http.server 8000` dans ce dossier, puis ouvrir http://localhost:8000
- Données : `outils/preparer.py` les régénère à partir de l'IGN (BD TOPO, RGE ALTI, BD ORTHO, Licence Ouverte 2.0). Globe : NASA Blue Marble, domaine public.
- Les 8 emplacements de démonstration sont recopiés de `scripts/seed.ts`. Ils sont **fictifs** et affichés comme tels.
- Les emplacements ajoutés vont dans la base de l'artefact publié, ou dans `localStorage` ailleurs. Ils ne sont **pas** reliés à la table `locations`.
- Notre-Dame de la Garde : clocher, coupole et statue sont des volumes simplifiés, aux hauteurs approximatives. Fenêtres et couleurs de façades sont générées.
