# Déploiement

Aucun déploiement n’a été effectué. La mise en production demande votre validation explicite.

## Avant d’ouvrir à de vraies personnes

- [ ] Audit de sécurité indépendant, corrections appliquées
- [ ] Analyse d’impact (AIPD), registre, information des salariés, consultation du CSE le cas échéant
- [ ] Règles de travail validées par un juriste pour chaque convention collective
- [ ] Contrats de sous-traitance signés avec l’hébergeur, la base et l’e-mail, données dans l’Union européenne
- [ ] Restauration d’une sauvegarde testée
- [ ] `ALLOW_DEMO_ACCOUNTS` absent ou `false`, base sans données fictives
- [ ] Test de charge complet au-delà de quelques milliers d’utilisateurs

## Variables

Voir `.env.example`. L’application refuse de démarrer en production sans `DATABASE_URL`, `SESSION_SECRET`, `ENCRYPTION_KEY` et `CRON_SECRET`.

**`ENCRYPTION_KEY` protège les documents et la double vérification. Perdue, elle rend ces données illisibles.** Conservez-en une copie hors de la base, dans un coffre de secrets. Sa rotation n’est pas encore outillée.

## Option A : Vercel et PostgreSQL géré

1. Créez un projet **distinct** de la plateforme clients, avec `team` comme répertoire racine et une région européenne.
2. Créez une base PostgreSQL 16 en Europe. Renseignez la connexion mutualisée dans `DATABASE_URL` et la connexion directe dans `DATABASE_URL_UNPOOLED`.
3. Ajoutez les variables, dont `CLIENT_IP_HEADER=x-real-ip`. Le script `vercel-build` applique les migrations à chaque construction et s’arrête si le compte de base n’a pas les droits nécessaires.
   Version de test seulement : `SEED_DEMO=true`, `ALLOW_DEMO_ACCOUNTS=true` et un `DEMO_PASSWORD` long et secret chargent les données fictives.
4. `vercel.json` programme la tâche périodique une fois par jour. Vercel y joint `CRON_SECRET`.
5. `npm run admin:create`, puis activez le compte et la double vérification.

## Option B : votre serveur

```bash
npm ci && npm run build && npm run db:migrate
NODE_ENV=production npm run start      # port 3100, derrière un proxy HTTPS
*/10 * * * * curl -fsS -H "Authorization: Bearer $CRON_SECRET" https://team.exemple.fr/api/cron/tick
```

Indiquez dans `CLIENT_IP_HEADER` l’en-tête que **votre** proxy impose. Un en-tête modifiable par le client permettrait de contourner la limite de tentatives.

## Tâche périodique

Toutes les 10 minutes de préférence, une fois par jour au minimum. Elle ferme les accès des personnes parties, alerte sur les fins de contrat, signale les fins de service oubliées, retire les rôles expirés, envoie les e-mails et purge les données techniques. La relancer est sans effet indésirable.

## Sauvegarde et restauration

```bash
pg_dump --format=custom "$DATABASE_URL_UNPOOLED" > team-$(date +%F).dump
createdb ripose_team_restore
psql -d ripose_team_restore -c 'create role ripose_team_app nologin'   # si le serveur est neuf
pg_restore --no-owner --dbname=ripose_team_restore team-AAAA-MM-JJ.dump
```

Activez aussi la restauration à un instant donné chez l’hébergeur. Les documents sont dans la base : une seule sauvegarde suffit, avec `ENCRYPTION_KEY` conservée ailleurs. Testez la restauration chaque trimestre.

## Mise à jour et retour arrière

Sauvegarder, appliquer les migrations, déployer. Écrivez les migrations pour que la version précédente de l’application continue de fonctionner. Le retour arrière consiste alors à redéployer la version précédente.

## Surveillance

`GET /api/health` vérifie la base. Alertez sur cette adresse, sur le taux d’erreurs 5xx, et si la tâche périodique ne répond plus.
