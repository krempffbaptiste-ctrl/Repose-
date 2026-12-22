# RIPOSE TEAM

Plateforme interne des collaborateurs de RIPOSE GROUP : planning, pointage, congés, documents, dossiers RH et administration.
Application autonome : **sa base de données est séparée** de la plateforme clients.

> État : MVP fonctionnel (phases 1 et 2) et premiers modules de la phase 3. La liste exacte de ce qui marche, de ce qui est simulé et de ce qui n’existe pas encore est dans [FEATURES_STATUS](docs/FEATURES_STATUS.md). **Pas de mise en production avec de vraies données avant l’audit indépendant et les validations juridiques** décrits dans [SECURITY_GDPR](docs/SECURITY_GDPR.md).

| | |
|---|---|
| ![Accueil](docs/screens/mobile-accueil.jpg) | ![Planning d’équipe](docs/screens/planning-equipe.jpg) |

## Installation

Prérequis : Node.js 22, PostgreSQL 16 (extensions `ltree`, `btree_gist`, `pg_trgm`).

```bash
cd team
npm ci
createdb ripose_team
cp .env.example .env        # renseigner DATABASE_URL, les trois secrets et DEMO_PASSWORD
```

**Essayer avec des données fictives**

```bash
npm run db:migrate && npm run db:seed
npm run dev                 # http://localhost:3100
```

Comptes (mot de passe : votre `DEMO_PASSWORD`) : `agent@`, `chef.equipe@`, `directeur.site@`, `rh@`, `paie@`, `fondateur@demo.example`.

**Vraie installation, sans données fictives**

```bash
npm run db:migrate
npm run admin:create -- vous@entreprise.fr "Prénom" "Nom" "Nom du groupe"
```

La commande affiche un lien d’activation à usage unique. Elle refuse de s’exécuter s’il existe déjà un administrateur principal.

## Commandes

| Commande | Effet |
|---|---|
| `npm run dev` / `build` / `start` | développement / compilation / production (port 3100) |
| `npm run typecheck` | contrôle des types |
| `npm test` | tests unitaires et d’intégration (base locale avec données fictives) |
| `npm run test:e2e` | parcours navigateur (après `npm run build`) |
| `npm run db:reset` | **efface** et recrée la base locale fictive (refusé en production et sur une base distante) |
| `npm run bench -- 50000` | mesure les requêtes avec 50 000 personnes synthétiques |

## Documentation

- Conception : [ARCHITECTURE](docs/ARCHITECTURE.md) · [DATABASE](docs/DATABASE.md) · [PERMISSIONS](docs/PERMISSIONS.md) · [UX et parcours](docs/UX.md) · [API](docs/API.md)
- Utilisation : [Guide utilisateur](docs/USER_GUIDE.md) · [Guide administrateur](docs/ADMIN_GUIDE.md)
- Exploitation : [Déploiement](docs/DEPLOYMENT.md) · [Coûts](docs/COSTS.md) · [Sécurité et RGPD](docs/SECURITY_GDPR.md) · [Intégrations](docs/INTEGRATIONS.md)
- Suite : [État des fonctionnalités](docs/FEATURES_STATUS.md) · [Feuille de route](docs/ROADMAP.md)
