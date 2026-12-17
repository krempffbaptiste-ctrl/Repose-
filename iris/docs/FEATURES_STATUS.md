# IRIS VISION AI — État des fonctionnalités

Règle : une fonctionnalité absente de la colonne « Réel » n'apparaît jamais comme un bouton actif.
Les moteurs indisponibles sont affichés comme tels (landing, studio, résultats) avec la raison.

## Réel (implémenté, testé, local, sans clé)

| Domaine | Fonctionnalité |
|---|---|
| Comptes | inscription, connexion, déconnexion, suppression du compte et de toutes les données |
| Import | JPEG/PNG/WebP, multi-fichiers (≤ 20), appareil photo mobile, projet, validation stricte |
| Confidentialité | retrait GPS à l'import (par défaut), retrait EXIF complet, retrait après coup, rétention automatique |
| Bibliothèque | recherche, filtre projet, miniatures, images visuellement similaires (descripteur couleur/texture, non sémantique) |
| Analyse | 10 modes, orchestrateur, progression par moteur, moteurs ignorés expliqués, historique, coût |
| Photographie | exposition, contraste, saturation, balance des blancs, netteté, bruit, PdC apparente, composition, symétrie, horizon, lignes, point de fuite, histogrammes, palette, zones écrêtées, conseils |
| Objets | YOLOX-S (80 classes COCO), contours GrabCut, relations spatiales |
| Pose | BlazePose 33 points, squelette, angles 2D, inclinaison du tronc |
| Texte | Tesseract fra+eng, confiance par mot, mots incertains |
| Industrie / science | différences avec une référence (recalage + SSIM), comptage et aires calibrées |
| Annotations | 12 types, édition, déplacement, poignées, calques, catégories masquables, avant/après, calibration, mesures |
| Assistant | réponses locales calculées sur l'image ou une zone, annotations ajoutées |
| Exports | PNG annoté, JSON, rapport HTML (affichage ou téléchargement), original ; import JSON |
| Comparateur | deux images : métriques côte à côte, SSIM, zones différentes |
| Interface | FR/EN, responsive mobile, raccourcis clavier |

## Nécessite une clé API (IRIS_ANTHROPIC_API_KEY) et le consentement de l'utilisateur

| Fonctionnalité | Sans clé |
|---|---|
| Compréhension de scène, matériaux, observations avec certitude verbale | moteur `vlm` marqué indisponible, ignoré avec raison |
| Assistant en langage naturel | assistant local (calculs) avec mention explicite |
| Traduction du texte détecté (bulles superposées) | sélecteur désactivé, message « nécessite l'IA cloud » |
| Mode Explorer (lieux possibles) | seules les mesures locales et l'EXIF sont produits |

## Bientôt disponible / Coming soon (non implémenté)

- Vidéo, réalité augmentée, application mobile native.
- Rapport PDF généré côté serveur (le rapport HTML s'imprime en PDF depuis le navigateur).
- Recherche sémantique (CLIP/SigLIP + pgvector).
- Segmentation SAM, détection à vocabulaire ouvert, profondeur monoculaire.
- OCR de tableaux, écriture manuscrite.
- Vérification de sources sur le web pour le mode Explorer.
- Projets collaboratifs, partage, commentaires.
- Clés d'API publiques (offre IRIS API).
- Workers Redis, stockage S3, chiffrement des fichiers au repos.
- Paiements : **désactivés**. Les offres et quotas sont des hypothèses (`is_hypothesis = true`).
