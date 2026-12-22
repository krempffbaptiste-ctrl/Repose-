# Interface et parcours

Les écrans ci-dessous sont des **captures de l’application**, avec des données fictives. Ils remplacent les maquettes.

## Principes

- Bleu nuit pour la structure, bleu pour l’action, blanc et gris clair pour le contenu.
- Le téléphone montre d’abord l’action du moment : pointer, puis le prochain service.
- Le menu ne montre que ce que la personne a le droit d’ouvrir.
- Une alerte dit toujours quoi, pour qui, et ce qui est attendu. La couleur n’est jamais la seule information.
- Contrôles automatiques WCAG 2.2 A et AA sur une trentaine de pages. Un audit manuel d’accessibilité reste à faire.

## Téléphone

| Accueil | Planning | Pointage | Congés |
|---|---|---|---|
| ![](screens/mobile-accueil.jpg) | ![](screens/mobile-planning.jpg) | ![](screens/mobile-pointage.jpg) | ![](screens/mobile-conges.jpg) |

## Ordinateur

![Planning d’équipe](screens/planning-equipe.jpg)
![Feuilles de temps](screens/feuilles-de-temps.jpg)
![Collaborateurs](screens/collaborateurs.jpg)
![Pilotage](screens/pilotage.jpg)
![Structure](screens/structure.jpg)

## Parcours

**Arrivée d’un collaborateur**

```mermaid
flowchart LR
  A["RH : nouvelle embauche"] --> B["Dossier, matricule, contrat,<br/>compte et rôle de base"] --> C["Tâches d’arrivée :<br/>RH, responsable, salarié"]
  B --> D["Lien d’activation"] --> E["Mot de passe"] --> F["Accueil"]
```

**Planning**

```mermaid
flowchart LR
  A["Brouillon"] --> B["Proposition d’affectations<br/>(facultative)"] --> C{"Contrôle des règles"}
  C -->|conforme| D["Publication par un responsable"]
  C -->|alerte bloquante| E["Correction, ou justification<br/>par une personne habilitée"] --> D
  D --> F["Notification et agenda"]
```

**Journée et feuille de temps**

```mermaid
flowchart LR
  A["Prise de service"] --> B["Pause"] --> C["Fin de service"] --> D["Semaine terminée"] --> E["Validation du responsable"] --> F["Export pour la paie"]
  C -.oubli.-> G["Demande de correction"] --> H["Décision du responsable"] --> D
```

**Congés**

```mermaid
flowchart LR
  A["Demande"] --> B{"Type"}
  B -->|"congés, RTT"| C["Responsable, puis RH si prévu"]
  B -->|"arrêt, événement familial"| D["RH uniquement"]
  C --> E["Solde débité, services libérés,<br/>responsable alerté"]
  D --> E
```
