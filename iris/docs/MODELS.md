# IRIS VISION AI — Modèles, licences et versions

Tous les moteurs implémentent la même interface (`iris/engines/base.py`) ; l'orchestrateur
(`registry.py`) choisit les moteurs selon le mode. `GET /api/engines` renvoie en direct, pour chaque
moteur, sa licence, sa version et sa disponibilité.

## Modèles intégrés

| Moteur | Modèle / bibliothèque | Version | Licence | Exécution | Notes |
|---|---|---|---|---|---|
| detection | YOLOX-S (Megvii), export ONNX du OpenCV Model Zoo `object_detection_yolox_2022nov.onnx` | 2022-11 | Apache-2.0 | local, CPU (OpenCV DNN) | 80 classes COCO. SHA-256 `c5c2d13e…8063`. Score = objectness × classe, non calibré |
| pose | MediaPipe BlazePose *landmark* (Google), ONNX `pose_estimation_mediapipe_2023mar.onnx` | 2023-03 | Apache-2.0 | local | 33 points. Les boîtes de personnes viennent de YOLOX (pas du détecteur BlazePose). SHA-256 `9d89c599…2f3f` |
| ocr | Tesseract (moteur LSTM) + `fra.traineddata`, `eng.traineddata` | 5.3.4 (environnement de dev) | Apache-2.0 | local (processus séparé) | Langues = celles installées ; mots < 60 de confiance marqués incertains |
| photography, segmentation, change, science | OpenCV, NumPy | OpenCV 5.1, NumPy 2.x | Apache-2.0 / BSD | local | Algorithmes classiques documentés (Tenengrad, Immerkær, Hasler-Süsstrunk, Hou & Zhang, GrabCut, ORB+RANSAC, SSIM, Otsu) |
| metadata | Pillow | 13.0 | MIT-CMU (HPND) | local | Lecture EXIF ; suppression GPS sans réencodage JPEG |
| vlm (optionnel) | Anthropic Claude via l'API Messages | `claude-opus-5-5` par défaut (`IRIS_ANTHROPIC_MODEL`) | API commerciale (conditions Anthropic) | cloud | Désactivé sans clé ; consentement utilisateur requis |

Les poids ne sont pas versionnés dans le dépôt : `scripts/download_models.py` les télécharge depuis
Hugging Face (dépôts `opencv/*`) et vérifie leur SHA-256.

### Détails de l'intégration Claude

- Sorties structurées (`output_config.format` = JSON Schema strict) : la réponse est validée,
  jamais extraite d'un texte libre. Arrêts `refusal` et `max_tokens` gérés explicitement.
- Repli serveur en cas de refus (`server-side-fallback-2026-07-01`, `fallbacks: "default"`).
- Image redimensionnée au palier haute résolution (bord ≤ 2576 px, ≤ 4784 jetons visuels) avant envoi ;
  les boîtes renvoyées en pixels de cette image sont reconverties en coordonnées normalisées.
- Contexte : mesures locales (photographie, détections, OCR) fournies au modèle pour ancrer ses réponses.
- Coût calculé à partir de `usage` (tarifs configurables `IRIS_ANTHROPIC_INPUT_USD_PER_MTOK` et `IRIS_ANTHROPIC_OUTPUT_USD_PER_MTOK`).
- Règles du prompt système : ne rien inventer, dire « non déterminable », ne jamais identifier une personne
  ni déduire de caractéristiques sensibles, ne jamais présenter un lieu incertain comme certain, ne jamais
  certifier une structure ni poser de diagnostic.
- Données : selon les conditions commerciales d'Anthropic, les données transmises par l'API ne servent pas
  à entraîner les modèles par défaut ; vérifiez les conditions et la durée de conservation applicables à
  votre contrat avant d'activer la clé en production.

## Alternatives évaluées (non intégrées)

| Candidat | Usage | Licence | Décision |
|---|---|---|---|
| Ultralytics YOLOv8 / YOLO11 | détection, segmentation, pose | **AGPL-3.0** (ou licence entreprise payante) | Écarté : l'AGPL impose la publication du code d'un service en ligne qui l'utilise |
| RT-DETR / D-FINE | détection plus précise | Apache-2.0 | Candidat v0.3 (GPU conseillé) |
| SAM 2 (Meta) | segmentation à la demande | Apache-2.0 | Candidat v0.3 (worker GPU) |
| Grounding DINO, OWLv2 | détection à vocabulaire ouvert | Apache-2.0 | Candidats v0.3 |
| CLIP (OpenAI) / SigLIP (Google) | recherche sémantique | MIT / Apache-2.0 | Candidats v0.3 avec pgvector |
| Depth Anything V2 | profondeur monoculaire | *small* : Apache-2.0 ; *base/large* : CC-BY-NC-4.0 | Seule la version *small* est compatible avec un usage commercial |
| PaddleOCR, EasyOCR | OCR | Apache-2.0 | Candidats pour tableaux / langues asiatiques |
| Florence-2 (Microsoft) | légendes, OCR, ancrage | MIT | Candidat VLM local |
| VLM locaux ouverts (Qwen-VL, etc.) | compréhension de scène hors ligne | variable selon la taille du modèle | Licence à revérifier modèle par modèle |
| Reconnaissance faciale / attributs | — | — | **Exclu par principe** : aucune identification biométrique ni déduction de caractéristiques sensibles |

## Système de coordonnées

Toutes les sorties de moteurs sont converties en coordonnées **normalisées [0,1] de l'image d'affichage**
(orientation EXIF appliquée). Les moteurs travaillent sur une copie réduite (`analysis_max_side`, 2048 px
par défaut) ; le facteur d'échelle est appliqué avant normalisation.
