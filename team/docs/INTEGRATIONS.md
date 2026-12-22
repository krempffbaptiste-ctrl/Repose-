# Intégrations

| Intégration | État | Ce qu’il faut |
|---|---|---|
| E-mail (Resend) | **Code prêt, non connecté** : envois simulés | Compte, domaine vérifié (DNS), contrat de sous-traitance, puis `RESEND_API_KEY`. Jamais testé avec un vrai envoi. |
| Agenda | Fichier `.ics` à télécharger | Rien. L’abonnement automatique est à développer. |
| Paie | Export CSV des heures | Choix du logiciel, contrat, format d’échange, validation par le cabinet de paie. **Aucun calcul, aucune DSN.** |
| Virements | Non développé | Partenaire bancaire autorisé, contrat, double validation humaine |
| Signature électronique | Non développé | Prestataire de confiance eIDAS, contrat, niveau de signature validé par un juriste |
| Notifications push | Non développé | Clés web, puis comptes Apple et Google pour le natif |
| Applications iOS et Android | Non développé | Compte Apple Developer et Google Play, au nom de la société |
| Connexion unique (SSO) | Non développé | Fournisseur d’identité de l’entreprise |
| RIPOSE AI | Non développé | Fournisseur, contrat de sous-traitance, AIPD, votre accord explicite |
| Avantages, santé, mutuelle | Non développé | Contrats partenaires. Aucune donnée de santé ne doit transiter ici sans hébergement certifié HDS. |
| Antivirus | Non développé | Service d’analyse à choisir |
