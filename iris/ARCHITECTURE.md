# IRIS VISION AI — Architecture

## Vue d'ensemble

```
Navigateur ──HTTPS──▶ Caddy (TLS, X-Forwarded-For) ──▶ Next.js (studio, /api proxifié)
                                                         │  cookie de session HttpOnly SameSite=Strict
                                                         ▼
                                               FastAPI (iris.main)
          ┌──────────────┬───────────────┬──────────────┼──────────────┬───────────────┐
      auth/comptes   images/stockage   analyses       annotations     assistant/exports
          │              │               │ ThreadPool    │               │
          ▼              ▼               ▼               ▼               ▼
     PostgreSQL / SQLite (métadonnées, résultats, annotations)  ·  stockage objet local (fichiers)
                                         │
                         Orchestrateur ─▶ moteurs locaux (OpenCV, ONNX, Tesseract)
                                       └▶ moteur cloud optionnel (Anthropic Claude)
```

- **Le navigateur ne parle qu'à une seule origine.** `/api/*` est réécrit par Next.js vers l'API : le
  cookie de session reste first-party, aucun secret n'atteint le client.
- **L'original est immuable.** À l'import : décodage contrôlé, suppression GPS/EXIF selon les
  préférences, puis génération d'un *dérivé d'affichage* (orientation EXIF appliquée) et d'une
  miniature. Les annotations et les cartes de chaleur sont stockées à part.

## Backend (`backend/iris`)

| Module | Rôle |
|---|---|
| `config.py` | Paramètres `IRIS_*` (pydantic-settings). Aucun secret en dur. |
| `db.py` | Modèles SQLAlchemy : users, user_settings, auth_sessions, plans, images, analyses, annotations, assets, chat_messages, audit_logs. |
| `security.py` | scrypt (mots de passe), jetons de session (HMAC-SHA256 avec le secret serveur), limiteur à fenêtre glissante. |
| `storage.py` | Stockage objet local, clés générées par le serveur (`{user}/{hex}.{ext}`), garde anti-traversée, écriture atomique. Interface prévue pour S3/MinIO. |
| `imaging.py` | Validation d'import (format réel décodé, taille, pixels, animations refusées), EXIF, suppression GPS sans perte (chirurgie de segments JPEG), dérivés, descripteur visuel. |
| `engines/` | Moteurs d'analyse derrière une interface commune (`Engine.run(ctx) -> EngineOutput`). |
| `engines/registry.py` | Orchestrateur : modes → moteurs, planification conditionnelle, raisons de non-exécution. |
| `jobs.py` | Exécution asynchrone (ThreadPoolExecutor) ; résultats et annotations écrits **moteur par moteur** pour l'affichage progressif ; une erreur de moteur est isolée. |
| `render.py` | Rendu PNG des annotations (export). |
| `report.py` | Rapport HTML autonome bilingue (tout le contenu échappé). |
| `assistant.py` | Assistant : réponses locales calculées sur la zone, ou réponses cloud ancrées dans l'image et les mesures. |
| `api/` | Routes REST ; contrôle de propriété systématique (404 si la ressource n'appartient pas à l'utilisateur). |

### Interface des moteurs

```python
class Engine:
    id, name, task, kind ("local" | "cloud"), license, version, description
    def available(self) -> tuple[bool, str]      # modèle présent ? clé configurée ?
    def run(self, ctx: EngineContext) -> EngineOutput

EngineContext(image, work, scale, exif, options, previous, add_asset, language)
EngineOutput(results: dict, annotations: list[Annotation], cost_usd: float)
```

`previous` contient les résultats des moteurs déjà exécutés : la segmentation et la pose
réutilisent la détection, le modèle cloud reçoit les mesures locales comme contexte.
Un moteur indisponible lève `EngineUnavailable` : il est consigné comme *ignoré* avec sa raison,
jamais simulé.

### Orchestrateur

| Mode | Moteurs |
|---|---|
| general | metadata, photography, detection, segmentation, ocr (si du texte est probable), vlm |
| recognition | metadata, photography, detection, segmentation, vlm |
| photography | metadata, photography, vlm |
| architecture | metadata, photography, detection, vlm |
| sport | metadata, detection, pose, vlm |
| business | metadata, photography, detection, ocr, vlm |
| industry | metadata, photography, detection, change (si référence), vlm |
| text | metadata, ocr, vlm |
| explorer | metadata, photography, vlm |
| science | metadata, photography, science, change (si référence), vlm |

Règles : `vlm` seulement si une clé est configurée **et** que l'utilisateur a consenti ; `change`
seulement avec une image de référence ; `ocr?` seulement si l'heuristique morphologique de densité
de texte trouve ≥ 4 lignes candidates. Chaque moteur écarté apparaît dans `analysis.skipped` avec sa raison.

## Contrat d'annotation

Chaque annotation (`schemas.Annotation`) porte :

| Champ | Description |
|---|---|
| `id` | Identifiant unique (hex 32) |
| `type` | box, polygon, point, arrow, line, angle, measure, grid, heatmap, highlight, callout, keypoints |
| `points` | Coordonnées **normalisées [0,1]** dans l'image d'affichage (orientation EXIF appliquée) |
| `category`, `title`, `description` | Classement et texte |
| `confidence` + `confidence_kind` | Valeur seulement si elle est interprétable : `model_score` (score de détecteur, non calibré), `ocr_score`, `heuristic`, `verbal` (certitude exprimée par le modèle de langage, sans valeur numérique), `none` |
| `method`, `sources`, `limitations` | Traçabilité : comment, d'après quoi, avec quelles limites |
| `layer`, `created_by`, `visible`, `color`, `data` | Calque (`auto:detection`, `manual`, `assistant`…), auteur, affichage, données propres au type |

La validation serveur vérifie le nombre de points par type, borne les coordonnées, refuse les NaN et
ordonne les coins des boîtes. Les coordonnées normalisées rendent les annotations indépendantes du
zoom, de la rotation et de la taille d'affichage.

## Frontend (`frontend/`)

- `app/` : landing, auth, tableau de bord, bibliothèque, historique, comparateur, paramètres, studio.
- `components/studio/canvas.tsx` : l'image et un calque SVG partagent un même « plateau » transformé
  (`rotate()` puis `scale()` autour du centre, plus translation). Le `viewBox` du SVG est l'image en
  pixels naturels : un point normalisé `(x,y)` est dessiné en `(x·W, y·H)`, donc il reste aligné quelle
  que soit la transformation. Les traits utilisent `vector-effect: non-scaling-stroke` et les textes
  une taille inversement proportionnelle au zoom. La conversion pointeur → image inverse exactement
  la transformation (translation, rotation, échelle).
- `components/studio/panels.tsx` : résultats (histogramme RVB, palette, recommandations, objets, OCR,
  pose, différences, comptage, IA cloud), annotations (catégories masquables, éditeur, calques),
  assistant, infos (EXIF, GPS, calibration, images similaires).
- `lib/i18n.tsx` : dictionnaires FR/EN ; le type de `en` est dérivé de `fr` et un test vérifie la parité.

## Choix et évolutions prévues

| Aujourd'hui | Pourquoi | Évolution |
|---|---|---|
| ThreadPoolExecutor en processus | Zéro dépendance, simple à exécuter | File Redis + workers (RQ/Celery) ; `jobs.run_analysis` est déjà une fonction pure de `analysis_id` |
| Limiteur de débit en mémoire | Un seul processus | Limiteur Redis pour plusieurs instances |
| Stockage objet sur disque | Démarrage local immédiat | S3/MinIO (interface `LocalStorage` à remplacer) |
| Descripteur visuel classique (64 d) | Sans GPU ni modèle supplémentaire | Embeddings CLIP/SigLIP + pgvector |
| GrabCut pour les contours | Licence permissive, CPU | SAM 2 (Apache-2.0) en worker GPU |
