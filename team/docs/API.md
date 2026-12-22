# API REST v1

Contrat complet au format OpenAPI 3.1 : `GET /api/v1/openapi.json`. L’API appelle les mêmes services que l’interface, avec les mêmes droits.

## Connexion

```bash
curl -X POST $URL/api/v1/auth/login -H 'content-type: application/json' \
  -d '{"email":"agent@demo.example","password":"…"}'
# → {"token":"…"}   ou l’erreur mfa_required : renvoyer la requête avec "code"
curl $URL/api/v1/me/shifts?from=2026-12-21 -H "authorization: Bearer $TOKEN"
```

Un jeton dure 7 jours au plus et expire après 24 h sans utilisation. Le changement de mot de passe ou la suspension du compte le révoque.

| Méthode et chemin | Usage |
|---|---|
| `POST /auth/login`, `POST /auth/logout` | obtenir, révoquer un jeton |
| `GET /me` | identité, fiche, droits |
| `GET /me/shifts?from&to` | mes services publiés |
| `GET /me/clock`, `POST /me/clock` | état du pointage, pointer (`in`, `out`, `break_start`, `break_end`) |
| `GET /me/leave`, `POST /me/leave` | soldes et demandes, nouvelle demande |
| `GET /me/notifications`, `POST /me/notifications` | lire, tout marquer comme lu |
| `POST /kiosk/punch` | terminal partagé, en-tête `Authorization: Kiosk <clé>` |

Hors v1 : `GET /api/health` (surveillance), `GET /api/cron/tick` (en-tête `Authorization: Bearer <CRON_SECRET>`), et, avec une session navigateur, `/api/export/{planning.ics, my-data, time, employees}` et `/api/documents/{id}`.

## Erreurs

`{"error":{"code":"…"}}` avec un code stable : 401 non connecté, 403 interdit, 404 introuvable, 422 règle métier ou saisie, 429 trop de tentatives.

Il n’existe pas encore d’API de gestion (RH, planning) pour des logiciels tiers. Voir la [feuille de route](ROADMAP.md).
