# État du projet et limites

## Fonctionne et testé
- Dix rubriques publiques, simulateur de part variable, cinq fiches pratiques.
- Candidature et contact enregistrés en base, avec validation serveur, limite de fréquence et piège à robots.
- Espace entrepreneur : étape, missions, rendez-vous, résultats, accord de publication.
- Back-office : tableau de bord, dossiers, rendez-vous, missions, résultats, messages, tarifs, export CSV, effacement.
- Règle en base : aucun résultat publié sans vérification et sans accord.

## Non réalisé
| Sujet | Situation | Conséquence |
|---|---|---|
| Mise en ligne | Non faite, demande votre décision | Le site tourne en local |
| E-mails automatiques | Aucun fournisseur configuré | Candidatures à surveiller dans le back-office, liens d'accès à envoyer soi-même |
| Paiement en ligne | Absent | Facturation manuelle au départ |
| Agenda externe | Pas de synchronisation | Rendez-vous gérés dans le back-office |
| Double authentification administrateur | Absente | À ajouter avant d'avoir plusieurs administrateurs |
| Sécurité au niveau des lignes en base (RLS) | Absente, contrôle dans le code serveur, testé | À étudier avant d'ouvrir la base à d'autres outils |
| Dépôt de fichiers | Absent | Documents échangés par un autre canal sécurisé |
| Version anglaise | Absente | Prévue avec le développement européen |
| Ateliers | En préparation, inscriptions fermées | Affichés comme tels |
| Documents juridiques | Projets non validés | Ne pas signer |
| Mentions légales | Champs vides signalés | À remplir dans `site/src/content/company.ts` |

## Avant la mise en ligne
1. Société immatriculée et mentions légales complètes.
2. CGV, contrats et confidentialité validés par un professionnel.
3. Assurance professionnelle active, médiateur désigné si des clients sont consommateurs.
4. Hébergement et base de données dans l'Union européenne, contrats de sous-traitance signés.
5. `APP_URL` en https, puis `ALLOW_INDEXING=true` à la fin seulement.
6. Compte administrateur créé, purge mensuelle planifiée, restauration d'une sauvegarde testée.
7. Tarifs relus dans `/admin/offres`.
