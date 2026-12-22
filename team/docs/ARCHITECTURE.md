# Architecture technique

## Vue d’ensemble

```mermaid
flowchart LR
  subgraph Clients
    M["Téléphone<br/>application web installable"]
    W["Ordinateur, tablette<br/>interface de gestion"]
    K["Terminal de pointage<br/>/kiosk"]
    A["Future application native<br/>API v1"]
  end
  subgraph App["Next.js (une seule application)"]
    P["Pages et actions serveur"]
    R["API REST v1"]
    D["Services métier<br/>src/server"]
    C["Tâche périodique<br/>/api/cron/tick"]
  end
  DB[("PostgreSQL<br/>règles d’accès par ligne")]
  E["Fournisseur e-mail<br/>(à connecter)"]
  M --> P
  W --> P
  K --> P
  A --> R
  P --> D
  R --> D
  C --> D
  D --> DB
  C -.-> E
```

Pages et API appellent **les mêmes services**. Une règle métier n’existe donc qu’à un seul endroit.

## Modules

```mermaid
flowchart TD
  ORG["Structure<br/>groupe → équipe"] --> RBAC["Rôles et périmètres"]
  RBAC --> EMP["Dossiers et contrats"]
  EMP --> PLAN["Planning et règles de travail"]
  EMP --> LEAVE["Congés"]
  EMP --> DOC["Documents"]
  LEAVE --> PLAN
  PLAN --> CLOCK["Pointage"]
  CLOCK --> EXP["Export des heures"]
  EMP --> WF["Automatisations"]
  WF --> NOTIF["Notifications et tâches"]
  PLAN --> NOTIF
  LEAVE --> NOTIF
  ORG --> DASH["Pilotage agrégé"]
  RBAC --> AUDIT["Journal d’audit"]
```

## Choix et raisons

| Choix | Pourquoi | Écarté, et pourquoi |
|---|---|---|
| **Une application modulaire** | Une équipe réduite livre plus vite. Un pointage, un congé et un planning se mettent à jour dans une même transaction. | Microservices : cohérence et exploitation plus coûteuses, sans gain à cette taille. |
| **PostgreSQL seul** | Contraintes d’exclusion (deux services ne peuvent pas se chevaucher, même en cas de clics simultanés), arbre `ltree` pour la structure, règles d’accès par ligne, transactions. | Base documentaire : ces garanties seraient à réécrire dans l’application. |
| **Droits dans la base (RLS)** | Un oubli de contrôle dans une page ne suffit pas à exposer un dossier. | Contrôle uniquement applicatif : une seule barrière. |
| **Next.js et TypeScript** | Même technologie que la plateforme clients : compétences et outils partagés. Peu de code envoyé aux téléphones. | Interface et serveur séparés : deux projets à synchroniser. |
| **Application web installable d’abord** | Un seul code pour iPhone, Android, tablette et ordinateur, sans validation des magasins. | Natif dès le départ : coût doublé avant d’avoir validé l’usage. L’API v1 le permet ensuite. |
| **Règles de travail déterministes** | Chaque alerte s’explique et se vérifie. | IA pour la conformité : non vérifiable. |
| **Documents chiffrés en base** | Sauvegarde et droits uniques pour le MVP. | Stockage objet : préférable au-delà d’environ 100 Go, voir la feuille de route. |
| **SQL explicite** | Les requêtes et les règles restent lisibles par un auditeur. | ORM : masque les règles d’accès et les contraintes utilisées ici. |

## Déroulé d’une requête

1. `src/proxy.ts` pose une politique de sécurité du contenu avec un jeton unique par page.
2. La page ou l’action vérifie la session, la double vérification et le droit.
3. Le service ouvre une transaction et bascule vers le rôle `ripose_team_app`, sans privilège.
4. PostgreSQL filtre les lignes selon l’utilisateur et son périmètre.
5. Les effets secondaires (notifications, automatisations) s’exécutent dans la même transaction, après l’écriture autorisée.

## Capacité mesurée

`npm run bench` : 50 000 personnes, 250 000 services, 250 000 journées pointées, règles d’accès actives, PostgreSQL 16 local.

| Écran | Temps médian de la base |
|---|---:|
| Mon planning, mon pointage, mes soldes | 1 à 3 ms |
| Planning d’équipe avec contrôle des règles | 17 ms |
| Feuilles de temps d’une équipe | 63 ms |
| Liste ou recherche sur tout le groupe | 74 à 79 ms |
| Tableau de bord de tout le groupe | 740 ms |
| Pointages simultanés | environ 2 300 à 3 000 par seconde |

Ces mesures portent sur **les requêtes seules**, pas sur un test de charge complet avec réseau et serveurs web. Ce test reste à faire avant un déploiement à grande échelle. L’application ne garde aucun état : on ajoute des instances. Les étapes suivantes (réplique de lecture, partition des pointages, agrégats précalculés) sont dans la [feuille de route](ROADMAP.md).
