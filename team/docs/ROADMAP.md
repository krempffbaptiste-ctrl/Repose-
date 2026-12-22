# Feuille de route

Les phases 1 (conception) et 2 (MVP) sont livrées, ainsi que les modules de la phase 3 qui ne dépendent d’aucun fournisseur :
import des salariés, acquisition des congés, variables de paie, notes de frais, conversations, formations et habilitations, recrutement, clients et affaires.
Rien de ce qui suit n’est développé.

## Avant tout pilote réel

1. Audit indépendant et validations juridiques
2. Compte chez un fournisseur d’e-mails et domaine d’expédition vérifié (le code est prêt)
3. Taux de congés et règles de la convention collective validés
4. Antivirus, durées de conservation et anonymisation (conversations comprises)

## Phase 3 : modules avancés, dans cet ordre

| Ordre | Module | Pourquoi ici |
|---|---|---|
| 1 | Cycles et modèles de planning, règles conventionnelles, effet des absences sur les droits à congés | Prolonge ce que les équipes utilisent chaque jour |
| 2 | Connecteur vers le logiciel de paie, primes | Dépend du logiciel choisi |
| 3 | Notifications push | Adoption sur le terrain |
| 4 | Signature électronique et modèles de contrats | Dépend d’un contrat fournisseur |
| 5 | Vidéos de formation, dépôt de CV, devis | Compléments des modules livrés |
| 6 | RIPOSE AI : recherche documentaire et rédaction d’abord | Lecture seule, sources citées, droits de l’utilisateur |
| 7 | BENEFITS et CARE | Dépend de partenaires |

## Phase 4 : industrialisation

- Test de charge complet, réplique de lecture, partition des pointages par mois, agrégats précalculés pour le pilotage
- Documents vers un stockage objet européen, rotation des clés
- Connexion unique, clés d’accès, provisionnement automatique
- Applications iOS et Android sur l’API v1
- API de gestion et webhooks pour les logiciels tiers
- Pointage hors connexion, avec contrôle de l’heure
- Nouvelles langues et règles par pays
- Astreinte, objectifs de disponibilité, plan de reprise testé
