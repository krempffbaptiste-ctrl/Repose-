# IRIS VISION AI — *SEE BEYOND THE IMAGE.*

Plateforme d'analyse photographique : on importe une photo, IRIS **mesure, détecte, lit et
explique**, puis écrit ses résultats directement sur l'image, dans un **calque d'annotations
séparé** qui ne modifie jamais l'original.

Ce dossier est un sous-projet autonome du dépôt RIPOSE. Il ne touche pas au code RIPOSE à la racine.

| | |
|---|---|
| Studio web | Next.js 16 · React 19 · TypeScript · Tailwind v4 (`frontend/`) |
| API | FastAPI · SQLAlchemy 2 · SQLite (local) / PostgreSQL (Docker) (`backend/`) |
| Vision locale | OpenCV 5, ONNX (YOLOX-S, BlazePose), Tesseract 5, NumPy, Pillow |
| IA cloud (optionnelle) | Anthropic Claude (compréhension de scène, assistant, traduction), **désactivée par défaut** |

## État réel (sans enjolivure)

- **Fonctionne et est testé :** comptes, import (téléphone/ordinateur/appareil photo), bibliothèque,
  10 modes d'analyse, affichage progressif, calque d'annotations éditable (12 types), mesures
  calibrées, comparaison avant/après et entre images, assistant local sur une zone, exports PNG / JSON /
  rapport HTML, import JSON, suppression GPS/EXIF, rétention automatique, suppression de compte,
  FR/EN, mobile.
- **Exige une clé API :** compréhension de scène, assistant en langage naturel, traduction du texte
  détecté. Sans clé, ces moteurs sont marqués *indisponibles* et **aucun résultat n'est simulé**.
- **Pas encore implémenté :** voir [`docs/FEATURES_STATUS.md`](docs/FEATURES_STATUS.md) (vidéo, AR,
  application mobile native, recherche sémantique, SAM, profondeur, paiements…).
- **Mesures de performance :** [`docs/PERFORMANCE_REPORT.md`](docs/PERFORMANCE_REPORT.md), généré par
  un script. Aucune affirmation « meilleur du monde » : seuls des chiffres mesurés et leurs conditions.
- **Offres :** IRIS FREE/PRO/BUSINESS/INDUSTRY/ENTERPRISE/API sont des **hypothèses** stockées en base
  (`is_hypothesis = true`, prix non définis). Aucun paiement n'est activé.

## Démarrage local (sans Docker)

Prérequis : Python ≥ 3.12, Node ≥ 20, Tesseract (`apt install tesseract-ocr tesseract-ocr-fra`,
`brew install tesseract tesseract-lang`).

```bash
# 1. API
cd iris/backend
python -m venv .venv && . .venv/bin/activate
pip install -r requirements.txt -r requirements-dev.txt
python scripts/download_models.py          # YOLOX-S + BlazePose (ONNX, Apache-2.0), SHA-256 vérifié
uvicorn iris.main:app --port 8000          # SQLite dans backend/data/ — doc OpenAPI : http://127.0.0.1:8000/docs

# 2. Studio web (autre terminal)
cd iris/frontend
npm install
npm run dev                                # http://localhost:3000  (/api est proxifié vers :8000)
```

Créez un compte sur http://localhost:3000/register, importez une photo, choisissez un mode et lancez l'analyse.

### Activer l'IA cloud (facultatif)

1. Obtenez une clé API Anthropic (console.anthropic.com).
2. Définissez-la **côté serveur uniquement** : `export IRIS_ANTHROPIC_API_KEY=...` avant `uvicorn`
   (ou dans `iris/.env` avec Docker). Ne la mettez jamais dans le frontend ni dans le dépôt.
3. Redémarrez l'API : `/api/health` indique `"cloud_ai_configured": true`.
4. Chaque utilisateur doit ensuite **consentir** dans *Paramètres → Confidentialité* : sans ce
   consentement, aucune photo n'est envoyée.

Le modèle par défaut est `claude-opus-5-5` (`IRIS_ANTHROPIC_MODEL`), effort `medium`
(`IRIS_ANTHROPIC_EFFORT`). Le coût de chaque analyse est calculé à partir de l'usage réel renvoyé
par l'API et affiché dans le studio et l'historique.

## Démarrage avec Docker (PostgreSQL + HTTPS)

```bash
cd iris
cp .env.example .env        # renseignez POSTGRES_PASSWORD et IRIS_SECRET_KEY (≥ 32 caractères)
docker compose up --build   # https://localhost (certificat local de Caddy)
```

Services : `caddy` (seul point d'entrée public, TLS) → `frontend` (Next.js standalone) → `backend`
(FastAPI, modèles téléchargés et vérifiés à la construction) → `db` (PostgreSQL 16).
En production, l'API refuse de démarrer sans `IRIS_SECRET_KEY` ni cookies `Secure`.

> Les images Docker n'ont pas pu être construites dans l'environnement de développement de ce
> projet (pas de démon Docker). La configuration `docker compose config` est validée, et les deux
> composants ont été vérifiés séparément en mode production (API sur PostgreSQL, serveur Next.js
> standalone). Faites une première construction de contrôle avant tout déploiement.

## Tests et mesures

```bash
cd iris/backend && pytest -q              # 46 tests : unités, moteurs réels, API de bout en bout
IRIS_TEST_DATABASE_URL=postgresql+psycopg://user:pass@localhost:5432/iris_test pytest -q tests/test_api.py
ruff check iris tests eval

cd iris/frontend && npm run typecheck && npm test && npm run build

cd iris/backend && python -m eval.run_benchmarks            # régénère docs/PERFORMANCE_REPORT.md
python -m eval.run_benchmarks --images ~/mes-photos          # + robustesse de la détection
python -m eval.run_benchmarks --coco ~/coco                  # + AP@0.5 sur COCO val2017
python -m eval.run_benchmarks --with-cloud                   # + sondes IA cloud (consomme des crédits)
```

## Documentation

| Document | Contenu |
|---|---|
| [ARCHITECTURE.md](ARCHITECTURE.md) | Composants, flux d'analyse, contrat d'annotation, orchestrateur |
| [SPECIFICATIONS.md](SPECIFICATIONS.md) | Exigences fonctionnelles et non fonctionnelles, critères d'acceptation |
| [ROADMAP.md](ROADMAP.md) | Versions futures |
| [docs/USER_GUIDE.md](docs/USER_GUIDE.md) | Guide utilisateur |
| [docs/API.md](docs/API.md) | API REST (OpenAPI complet sur `/docs` et `/openapi.json`) |
| [docs/MODELS.md](docs/MODELS.md) | Modèles, licences, versions, alternatives évaluées |
| [docs/SECURITY_PRIVACY.md](docs/SECURITY_PRIVACY.md) | Sécurité, confidentialité, données personnelles |
| [docs/DATABASE.md](docs/DATABASE.md) | Schéma de données (`backend/db/schema.sql`) |
| [docs/LIMITATIONS.md](docs/LIMITATIONS.md) | Limites connues |
| [docs/FEATURES_STATUS.md](docs/FEATURES_STATUS.md) | Réel / nécessite une clé / à venir |
| [docs/PERFORMANCE_REPORT.md](docs/PERFORMANCE_REPORT.md) | Rapport de performance (généré) |

## Structure

```
iris/
├── backend/            FastAPI
│   ├── iris/           api/ (routes) · engines/ (moteurs) · jobs.py · render.py · report.py · assistant.py
│   ├── eval/           métriques, données synthétiques, run_benchmarks.py
│   ├── tests/          pytest (images synthétiques uniquement)
│   ├── scripts/        download_models.py, dump_schema.py
│   └── db/schema.sql   schéma PostgreSQL généré
├── frontend/           Next.js : app/ (pages), components/studio/ (canevas, panneaux), lib/
├── docs/
├── docker-compose.yml · Caddyfile · .env.example
```
