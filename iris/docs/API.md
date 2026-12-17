# IRIS VISION AI — API REST

La spécification OpenAPI complète est servie par l'API : **`/docs`** (Swagger UI) et **`/openapi.json`**.
Toutes les routes sont sous `/api`. Authentification : cookie `iris_session` (navigateur) ou
`Authorization: Bearer <jeton>` (scripts). Les erreurs ont la forme `{"detail": {"code": "...", ...}}`.

## Routes

| Méthode | Route | Description |
|---|---|---|
| GET | `/api/health` | État, moteurs disponibles, IA cloud configurée |
| POST | `/api/auth/register` · `/login` · `/logout` | Compte et session |
| GET | `/api/auth/me` | Utilisateur courant |
| POST | `/api/auth/delete-account` | Supprime le compte et toutes les données (`{"password"}`) |
| POST | `/api/images?project=` | Import multipart (`files`, ≤ 20) |
| GET | `/api/images?q=&project=` | Bibliothèque |
| GET · PATCH · DELETE | `/api/images/{id}` | Détail ; projet, nom, calibration (`{"calibration": {"px_per_unit", "unit"}}` ou `{"clear_calibration": true}`) ; suppression |
| GET | `/api/images/{id}/file?variant=display\|thumb\|original` | Fichiers (l'original en pièce jointe) |
| GET | `/api/images/{id}/assets/{asset}` | Cartes de chaleur / de différences (PNG RGBA) |
| POST | `/api/images/{id}/strip-metadata` | `{"scope": "gps"\|"all"}` sur l'original stocké |
| GET | `/api/images/{id}/similar` | Images visuellement proches (descripteur classique) |
| GET | `/api/modes` · `/api/engines` | Modes et moteurs (licence, version, disponibilité) |
| POST | `/api/analyses` | Lance une analyse (voir ci-dessous) ; 402 `quota_exceeded` |
| GET | `/api/analyses?image_id=` · `/api/analyses/{id}` | Historique ; détail avec progression et résultats |
| DELETE | `/api/analyses/{id}?keep_annotations=` | Supprime une analyse |
| GET · POST | `/api/images/{id}/annotations` | Liste ; création (annotation complète, voir contrat) |
| PATCH · DELETE | `/api/images/{id}/annotations/{aid}` | Modification partielle (points, titre, catégorie, couleur, visibilité, data) ; suppression |
| POST | `/api/images/{id}/annotations/bulk-delete` | `{"layer"}`, `{"category"}` ou `{"all": true}` |
| POST | `/api/images/{id}/annotations/import` | Import d'un export JSON IRIS (`{"annotations": [...]}`) |
| GET · POST · DELETE | `/api/images/{id}/chat` | Historique ; question `{"question", "region": [x1,y1,x2,y2] \| null}` ; effacement |
| GET | `/api/images/{id}/export/png?hidden_categories=a,b` | Image annotée |
| GET | `/api/images/{id}/export/json` | Annotations (`format: iris-vision-annotations`, v1) |
| GET | `/api/images/{id}/export/report?analysis_id=&download=` | Rapport HTML autonome |
| POST | `/api/compare` | `{"a", "b", "sensitivity"}` : métriques des deux images + différences |
| GET · PUT | `/api/settings` | Préférences et consentements |
| GET | `/api/plans` · `/api/dashboard` | Offres (hypothèses, paiements désactivés) ; statistiques |

## Lancer une analyse

```bash
curl -s -X POST http://127.0.0.1:8000/api/analyses \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"image_id": "…", "mode": "industry", "reference_image_id": "…", "detection_threshold": 0.35}'
```

Options : `mode`, `engines` (liste explicite, remplace le mode), `reference_image_id`, `translate_to`
(code ISO 639-1, nécessite l'IA cloud), `detection_threshold` (0,05–0,95), `sensitivity` (comparaison,
0–1), `ocr_languages` (ex. `fra+eng`).

La réponse contient `id`, `status` (`queued` → `running` → `done`/`error`), `engines` (planifiés),
`skipped` (`[{engine, reason}]`) et `progress` (`[{engine, status, ms, count, error}]`). Interrogez
`GET /api/analyses/{id}` jusqu'à `done` ; les annotations sont disponibles moteur par moteur.

## Obtenir un jeton pour un script

`POST /api/auth/login` renvoie le cookie `iris_session` ; sa valeur s'utilise comme jeton Bearer.
Des clés d'API dédiées (offre IRIS API) sont prévues mais pas encore disponibles.
