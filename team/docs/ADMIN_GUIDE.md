# Guide administrateur

## Mise en route

1. **Structure du groupe** : créez filiales, établissements et équipes. Pays, devise et fuseau sont repris de l’unité parente.
2. **Réglages → Règles de travail** : faites valider les valeurs par un juriste, puis cochez la case. Tant que ce n’est pas fait, un avertissement reste affiché.
3. **Réglages → Circuits de congés** : par unité et par type, responsable seul ou responsable puis RH. L’unité la plus proche l’emporte.
4. **Réglages → Automatisations** : activez, désactivez et réglez les délais des étapes.
5. **Collaborateurs → Nouvelle embauche** : créez d’abord les RH et les responsables.
6. **Comptes et rôles** : quand la personne a activé son compte, donnez-lui son rôle sur la bonne unité.

## Tâches courantes

| Besoin | Où et comment |
|---|---|
| Donner un accès temporaire | **Comptes et rôles** → *Gérer* → rôle avec date de fin |
| Suspendre un compte | **Comptes et rôles** → *Gérer*. Les sessions se ferment immédiatement. |
| Téléphone perdu | **Comptes et rôles** → réinitialiser la double vérification, après avoir vérifié l’identité de la personne |
| Départ d’un salarié | **Collaborateurs** → fiche → *Départ*. L’accès est fermé le lendemain du dernier jour par la tâche périodique. |
| Changement d’équipe | Fiche → *Poste, mobilité et rattachement*. Les rôles d’encadrement ne suivent pas : retirez-les à la main. |
| Ajouter un terminal | **Réglages → Terminaux de pointage**. La clé n’est affichée qu’une fois. Ouvrez `/kiosk` sur l’appareil. |
| Ajuster un solde de congés | Fiche → *Congés et absences*, avec un motif |
| Transmettre les heures à la paie | **Feuilles de temps** → export CSV. La colonne de validation distingue les semaines validées. |
| Savoir qui a fait quoi | **Journal d’audit**, non modifiable |

## À savoir

- Sans service d’e-mail, le lien d’activation s’affiche à l’écran de la RH. Remettez-le en main propre : son détenteur peut activer le compte.
- Les jours fériés sont fournis pour 2026 et 2027 (France, Angleterre et pays de Galles à partir de décembre 2026). Les années suivantes s’ajoutent par migration.
- Les droits à congés ne s’acquièrent pas automatiquement : les RH ajustent les soldes.
- Une automatisation annulée ferme les tâches restantes. Elle ne supprime ni le dossier ni le contrat.
- Les vérifications ne couvrent ni la moyenne sur 12 semaines, ni le travail de nuit, ni les mineurs.

## Importer des salariés

**Ressources humaines > Importer des salariés.** Téléchargez le modèle, remplissez-le, vérifiez le fichier puis importez. Une seule erreur bloque tout l’import : corrigez et renvoyez le même fichier.
L’import crée des dossiers, il ne met pas à jour ceux qui existent. Le parcours d’arrivée ne démarre que pour les embauches à venir. Les comptes ne sont créés que si un service d’e-mail est connecté.

## Acquisition automatique des congés

**Réglages > Circuits de congés.** Choisissez une unité, un nombre de jours par mois et le premier mois à créditer. La tâche quotidienne crédite chaque mois terminé une seule fois, au prorata des arrivées et des départs. Changer le taux ne modifie pas le passé.
**À valider :** le taux, la convention collective et les absences qui réduisent les droits (non déduites automatiquement).

## E-mails

**Réglages > E-mails** indique si un fournisseur est connecté et permet de s’envoyer un essai. Pour connecter Resend : créez un compte, vérifiez le domaine d’expédition, puis renseignez `RESEND_API_KEY` et `EMAIL_FROM` sur le serveur.

## Variables de paie, frais, formations, recrutement, ventes

- **Variables de paie** : corrigez les pointages incomplets et validez les semaines avant l’export. Aucun salaire n’est calculé.
- **Notes de frais** : le responsable valide, la paie ou la comptabilité rembourse hors de la plateforme puis marque la dépense.
- **Formations** : la bonne réponse d’un questionnaire est marquée `*`. Les habilitations alertent 60 jours avant leur expiration.
- **Recrutement** : un refus exige une raison écrite. Chaque candidature est effacée à la date affichée.
- **Clients et affaires** : visible des directeurs, modifiable par le responsable commercial et le fondateur.
