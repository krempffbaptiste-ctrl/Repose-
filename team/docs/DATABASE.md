# Base de données

Source de vérité : `db/migrations/`. Une migration appliquée ne se modifie jamais, on en ajoute une nouvelle.

```mermaid
erDiagram
  org_units ||--o{ org_units : "contient"
  org_units ||--o{ employees : "affecte"
  users |o--o| employees : "se connecte comme"
  employees |o--o{ employees : "encadre"
  employees ||--o| employee_private : "coordonnées"
  employees ||--o{ contracts : ""
  employees ||--o{ employee_events : "historique"
  users ||--o{ role_assignments : ""
  roles ||--o{ role_assignments : ""
  roles ||--o{ role_permissions : ""
  org_units ||--o{ role_assignments : "périmètre"
  employees |o--o{ shifts : ""
  shifts ||--o{ shift_requests : "remplacement"
  shifts ||--o{ shift_log : "historique"
  employees ||--o{ work_sessions : ""
  work_sessions ||--o{ work_breaks : ""
  work_sessions |o--o{ time_corrections : ""
  employees ||--o{ timesheets : "semaine validée"
  employees ||--o{ leave_requests : ""
  leave_requests ||--o{ leave_decisions : ""
  employees ||--o{ leave_ledger : "solde"
  employees |o--o{ documents : ""
  documents ||--|| document_blobs : "contenu chiffré"
  documents ||--o{ document_acks : "lu par"
  announcements ||--o{ announcement_reads : ""
  workflow_definitions ||--o{ workflow_runs : ""
  workflow_runs ||--o{ tasks : ""
```

| Domaine | Tables |
|---|---|
| Structure | `org_units` |
| Comptes | `users`, `sessions`, `devices`, `one_time_tokens`, `auth_events`, `rate_limits` |
| Droits | `roles`, `role_permissions`, `role_assignments`, `audit_logs` |
| Collaborateurs | `employees`, `employee_private`, `contracts`, `employee_events` |
| Planning | `shifts`, `shift_log`, `shift_requests`, `unavailabilities`, `planning_overrides`, `labor_rules`, `public_holidays` |
| Temps | `work_sessions`, `work_breaks`, `clock_events`, `time_corrections`, `timesheets`, `kiosks`, `employee_pins` |
| Congés | `leave_types`, `leave_policies`, `leave_requests`, `leave_decisions`, `leave_ledger` |
| Documents | `documents`, `document_blobs`, `document_acks` |
| Communication | `announcements`, `announcement_reads`, `notifications`, `email_outbox` |
| Automatisations | `workflow_definitions`, `workflow_runs`, `tasks` |

## Garanties portées par la base

- **Structure** : `org_units.path` (`ltree`) donne tous les descendants d’une unité en une lecture d’index.
- **Pas de double affectation** : une contrainte d’exclusion interdit deux services qui se chevauchent pour une même personne.
- **Pointage atomique** : `app.punch` verrouille la personne. Un double clic ne crée pas deux prises de service.
- **Rien n’est réécrit** : une correction acceptée crée une nouvelle session et marque l’ancienne `superseded`. `clock_events` garde chaque geste.
- **Soldes de congés** : somme d’un registre de mouvements, jamais un compteur modifié.
- **Audit** : modifier, supprimer ou vider `audit_logs` est refusé, même au propriétaire de la base, sauf purge de conservation explicite.
- **Accès par ligne** activé sur toutes les tables. Un test le vérifie.
- **Colonnes interdites** au rôle de l’application : mots de passe, secrets de double vérification, sessions.

## Migration 0005

`leave_accrual_rules`, `job_runs`, `expenses`, `courses`, `course_completions`, `certifications`, `jobs`, `candidates`, `candidate_events`, `clients`, `deals`, `conversations`, `conversation_members`, `chat_messages`. RLS sur toutes. Points à connaître :
- `leave_ledger.accrual_month` et son index unique empêchent de créditer deux fois un mois ;
- `courses.answer_key` n’est pas lisible par le rôle applicatif, la correction se fait dans `app.submit_course()` ;
- `candidates` est purgée chaque jour selon `delete_after` ;
- les conversations se créent uniquement par `app.start_conversation()`, qui vérifie chaque destinataire.
