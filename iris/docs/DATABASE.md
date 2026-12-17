# IRIS VISION AI — Base de données

Schéma PostgreSQL complet : [`backend/db/schema.sql`](../backend/db/schema.sql), généré depuis les modèles
SQLAlchemy par `python scripts/dump_schema.py`. Les tables sont créées au démarrage de l'API
(`init_db()`) ; SQLite est utilisé par défaut en local, PostgreSQL 16 avec Docker.

| Table | Contenu | Notes |
|---|---|---|
| `users` | e-mail, hash scrypt, nom affiché, offre | |
| `user_settings` | langue, rétention, retrait GPS/EXIF, consentement IA cloud, consentement entraînement | consentements faux par défaut, sauf retrait GPS (vrai) |
| `auth_sessions` | HMAC-SHA256 du jeton, création, expiration, révocation | le jeton en clair n'est jamais stocké |
| `plans` | offres IRIS | `price_cents` NULL et `is_hypothesis = true` |
| `images` | clés de stockage (original, affichage, miniature), dimensions, EXIF filtré, `has_gps`, descripteur, projet, calibration, `expires_at` | |
| `analyses` | mode, statut, moteurs, progression, résultats JSON, options (dont moteurs ignorés), coût, durée | |
| `annotations` | annotation validée (`payload` JSON), lien image/analyse | contrat dans ARCHITECTURE.md |
| `assets` | cartes de chaleur et cartes de différences (PNG) | |
| `chat_messages` | questions/réponses de l'assistant, zone, métadonnées (moteur, coût) | |
| `audit_logs` | inscription, connexion (réussie/échouée), import, analyse, exports, retrait de métadonnées, suppression d'image et de compte, paramètres | identifiants techniques seulement, sans contenu utilisateur |

Toutes les tables liées à un utilisateur ont `ON DELETE CASCADE` : supprimer le compte supprime les
lignes, et l'API supprime aussi les fichiers. L'expiration (`expires_at`) est appliquée par une
tâche de purge horaire (`IRIS_RETENTION_SWEEP_SECONDS`).

Migrations : le MVP crée le schéma au démarrage. Avant toute mise en production avec des données
réelles, introduire Alembic (numérotation des migrations, jamais de modification d'une migration appliquée).
