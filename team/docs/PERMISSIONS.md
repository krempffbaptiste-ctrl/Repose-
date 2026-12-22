# Rôles et permissions

## Principe

Un rôle est donné à une personne **sur une unité**. Il vaut pour cette unité et tout ce qui en dépend. « Directeur d’établissement sur Paris Nord » donne accès aux équipes de Paris Nord, à rien d’autre.

- Personne ne peut modifier ses propres rôles.
- On ne peut pas donner un droit que l’on n’a pas soi-même, sauf l’administrateur principal.
- Le dernier administrateur principal ne peut pas être retiré.
- Un rôle sensible ne peut pas être donné à un compte non activé.
- Une délégation dure 60 jours au plus. Les rôles d’administrateur principal, RH et paie ne se délèguent pas.
- Une décision sur sa propre demande est refusée.
- Tous les rôles d’encadrement, RH, paie et comptabilité imposent la double vérification en production.

## Matrice

| Droit | Fondateur, administrateur principal | Directeur général | Directeur de filiale | Directeur de branche | Directeur régional | Directeur d’établissement | Responsable de département | Responsable RH | Gestionnaire de paie | Comptable | Responsable commercial | Responsable opérationnel |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| voir les fiches (`employees.read`) | ● | ● | ● | ● | ● | ● | ● | ● | ● |  | ● | ● |
| gérer les dossiers (`employees.manage`) | ● |  |  |  |  |  |  | ● |  |  |  |  |
| voir les contrats (`contracts.read`) | ● | ● | ● |  |  |  |  | ● | ● |  |  |  |
| gérer les contrats (`contracts.manage`) | ● |  |  |  |  |  |  | ● |  |  |  |  |
| voir les plannings (`planning.read`) | ● | ● | ● | ● | ● | ● | ● | ● |  |  | ● | ● |
| gérer les plannings (`planning.manage`) | ● |  |  |  |  | ● | ● |  |  |  |  | ● |
| publier malgré une alerte (`planning.override`) | ● |  |  |  |  | ● |  |  |  |  |  |  |
| voir les temps (`time.read`) | ● | ● | ● | ● | ● | ● | ● | ● | ● |  |  | ● |
| valider les temps (`time.validate`) | ● |  |  |  |  | ● | ● |  |  |  |  | ● |
| exporter les heures (`time.export`) | ● |  |  |  |  |  |  | ● | ● |  |  |  |
| voir les congés (`leave.read`) | ● | ● | ● | ● | ● | ● | ● | ● | ● |  |  | ● |
| décider des congés (`leave.approve`) | ● | ● | ● | ● | ● | ● | ● |  |  |  |  |  |
| étape RH des congés (`leave.hr`) | ● |  |  |  |  |  |  | ● |  |  |  |  |
| publier des annonces (`announcements.publish`) | ● | ● | ● | ● | ● | ● | ● | ● |  |  | ● |  |
| publier des procédures (`library.publish`) | ● | ● | ● |  |  |  |  | ● |  |  |  |  |
| statistiques agrégées (`analytics.read`) | ● | ● | ● | ● | ● | ● |  | ● |  | ● |  |  |
| comptes et rôles (`users.manage`) | ● |  |  |  |  |  |  |  |  |  |  |  |
| attribuer tout rôle (`roles.any`) | ● |  |  |  |  |  |  |  |  |  |  |  |
| structure du groupe (`org.manage`) | ● |  |  |  |  |  |  |  |  |  |  |  |
| réglages (`settings.manage`) | ● |  |  |  |  |  |  |  |  |  |  |  |
| journal d’audit (`audit.read`) | ● | ● |  |  |  |  |  |  |  |  |  |  |
| coordonnées personnelles (`employees.private`) |  |  |  |  |  |  |  | ● |  |  |  |  |
| documents RH (`documents.read`) |  |  |  |  |  |  |  | ● |  |  |  |  |
| déposer des documents RH (`documents.manage`) |  |  |  |  |  |  |  | ● |  |  |  |  |
| motifs confidentiels d’absence (`leave.confidential`) |  |  |  |  |  |  |  | ● |  |  |  |  |
| bulletins de paie (`payslips.manage`) |  |  |  |  |  |  |  |  | ● |  |  |  |

**Agent de sécurité, vendeur, médiateur et collaborateur** n’ont aucun droit sur les autres. Ils voient et gèrent leurs propres données : planning, pointage, congés, documents, coordonnées.

## Données sensibles

| Donnée | Qui y accède |
|---|---|
| Justificatif d’absence | la personne, les RH habilitées |
| Motif d’un arrêt ou d’un événement familial | la personne, les RH habilitées. Le responsable voit « absent », sans le motif. |
| Coordonnées personnelles | la personne, les RH habilitées |
| Bulletin de paie | la personne, le gestionnaire de paie |
| Coordonnées bancaires | non collectées |

**Le fondateur n’a volontairement pas accès à ces données.** Il pourrait attribuer le rôle RH à quelqu’un, et cette action serait inscrite au journal d’audit. Toute lecture d’un document personnel par un tiers y est aussi inscrite.

## Permissions ajoutées par la migration 0005

| Permission | Rôles |
|---|---|
| `expenses.approve` | founder, ceo, subsidiary_director, branch_director, regional_director, site_director, department_head |
| `expenses.pay` | payroll_manager, accountant |
| `training.read` | founder, ceo, directeurs, department_head, operations_manager, hr_manager |
| `training.manage` | founder, hr_manager |
| `recruiting.manage` | founder, hr_manager, site_director |
| `sales.read` | founder, ceo, subsidiary_director, branch_director, sales_manager |
| `sales.manage` | founder, sales_manager |

Conversations : aucune permission n’y donne accès, seuls les membres lisent. Une personne ayant un accès direct à la base de données pourrait toutefois les lire : elles ne sont pas chiffrées de bout en bout.
