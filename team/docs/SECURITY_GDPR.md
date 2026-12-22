# Sécurité et protection des données

Ce document décrit ce qui est en place et ce qui manque. Il ne vaut ni audit ni avis juridique. **Un audit indépendant est nécessaire avant la production.**

## En place

| Risque | Protection |
|---|---|
| Accès au dossier d’un autre | Contrôle dans l’application **et** dans PostgreSQL, tests d’isolation |
| Vol de mot de passe | scrypt, 12 caractères minimum, blocage après 10 échecs en 15 minutes, double vérification obligatoire pour les rôles sensibles |
| Vol de session | Cookie `HttpOnly`, `SameSite` et `Secure` en HTTPS, jeton haché en base, fermeture après 24 h d’inactivité, révocation par appareil |
| Escalade de droits | Attribution par une fonction SQL unique, règles décrites dans [PERMISSIONS](PERMISSIONS.md) |
| Script injecté | Politique de contenu avec jeton par page, aucun script tiers |
| Fichier piégé | Type vérifié sur le contenu, 4 Mo maximum, téléchargement toujours forcé. **Pas d’antivirus.** |
| Copie de la base | Documents et secrets de double vérification chiffrés en AES-256-GCM, clé hors de la base |
| Effacement de traces | Journal non modifiable par l’application |
| Formule dans un export | Cellules neutralisées dans les CSV |

## Choix de protection des salariés

- Aucune géolocalisation, ni caméra, ni micro : ces accès sont désactivés dans le navigateur.
- Aucune notation, aucun classement, aucune mesure d’activité.
- Pas de coordonnées bancaires ni de numéro de sécurité sociale collectés.
- Aucune donnée médicale demandée. Le motif d’un arrêt est caché au responsable.
- Les absences sont masquées dans les statistiques sous 5 personnes. Limite connue : comparer deux périmètres voisins peut permettre une déduction. À traiter avant d’ouvrir le pilotage largement.
- Aucune décision automatique : planning, congés, corrections et embauches sont validés par une personne.
- Chacun peut télécharger ses données depuis son profil.

## À faire avant la production

1. **Audit de sécurité indépendant** et tests d’intrusion.
2. **AIPD** : traitement à grande échelle de données de salariés.
3. **Consultation du CSE** et information individuelle des salariés, avant toute mise en service du pointage.
4. **Registre des traitements**, bases légales, contrats de sous-traitance (article 28 du RGPD), localisation des données.
5. **Durées de conservation** : à fixer avec un juriste, puis à automatiser. Aujourd’hui, seules les données techniques sont purgées : journaux de connexion et notifications après 12 mois.
6. **Procédure de violation de données** : notification à l’autorité sous 72 heures si nécessaire.
7. **Droits des personnes** : l’effacement et l’anonymisation après départ ne sont pas développés.

## Limites connues

- Pas de rotation outillée de `ENCRYPTION_KEY`, pas de coffre matériel.
- Pas de connexion unique d’entreprise ni de clés d’accès (passkeys).
- Un administrateur de la base dispose techniquement de tous les accès aux données non chiffrées.
- Le terminal repose sur un code : il n’empêche pas qu’un collègue pointe pour un autre. La biométrie est écartée volontairement.
- Pour une future IA d’aide au recrutement, le règlement européen sur l’IA classe ces usages à haut risque.
