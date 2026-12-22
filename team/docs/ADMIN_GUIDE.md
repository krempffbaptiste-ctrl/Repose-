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
