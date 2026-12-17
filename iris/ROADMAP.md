# IRIS VISION AI — Feuille de route

Les versions sont des intentions, pas des engagements. Une fonctionnalité n'apparaît dans l'interface
comme disponible qu'une fois livrée et testée.

## v0.1 — MVP (ce dépôt)

Studio web, 10 modes, moteurs locaux (OpenCV, YOLOX-S, BlazePose, Tesseract), moteur cloud
optionnel, calque d'annotations complet, assistant, comparateur, exports, confidentialité,
suite d'évaluation reproductible, Docker.

## v0.2 — Fiabilisation et passage à l'échelle

- File de tâches Redis + workers séparés ; limiteur de débit Redis ; stockage S3/MinIO.
- Rapport PDF côté serveur (aujourd'hui : HTML autonome, imprimable en PDF depuis le navigateur).
- Chiffrement au repos des fichiers (clé par utilisateur, enveloppe KMS).
- Évaluation sur jeux annotés : COCO (détection), un jeu de pose (PCK), FUNSD/ICDAR (OCR),
  jeu interne de défauts industriels ; calibration des scores du détecteur (temperature scaling).
- Tests e2e Playwright en CI.

## v0.3 — Vision avancée

- Segmentation SAM 2 (Apache-2.0) sur GPU, à la demande sur une zone.
- Détection à vocabulaire ouvert (Grounding DINO / OWLv2, licences à revalider) pour « trouve-moi… ».
- Estimation de profondeur monoculaire (Depth Anything V2 *small*, Apache-2.0) : profondeur de champ et plans.
- OCR de tableaux et documents structurés ; détection de l'écriture manuscrite.
- Recherche sémantique de la bibliothèque : embeddings CLIP/SigLIP + pgvector.

## v0.4 — Collaboration et intégrations

- Projets partagés, rôles, commentaires sur annotations, historique des versions d'annotations.
- Clés d'API publiques (offre IRIS API), webhooks, quotas par clé.
- Vérification de sources pour le mode Explorer (recherche web citée), toujours avec niveau de certitude.
- Paiements (après validation humaine explicite des offres et des prix, aujourd'hui hypothétiques).

## Au-delà

- Vidéo (analyse image par image, suivi d'objets), réalité augmentée, application mobile native.
- Cas d'usage RIPOSE : inspection visuelle des cabines de repos (comparaison à une photo de référence
  « cabine prête »), sans caméra dans les espaces privés occupés.
