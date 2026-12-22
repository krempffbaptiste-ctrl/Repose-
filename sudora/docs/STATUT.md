# Statut des fonctions

| Fonction | Démonstration | Code serveur | Reste à faire |
|---|---|---|---|
| Pages publiques, calendrier, carte, Academy | Fonctionne, données fictives | Tables et droits prêts | Lire les données depuis Supabase |
| Inscription en 6 étapes, découverte de 30 jours, résiliation, factures | Simulé dans le navigateur | Checkout, portail, webhook, remboursement écrits, **jamais exécutés contre un compte Stripe** | Brancher les écrans, tester avec des clés de test |
| Profils, connexions, messagerie | Simulé dans le navigateur | Tables et droits testés sur PostgreSQL 16 | Authentification et lecture Supabase |
| Réservation et liste d’attente | Simulé dans le navigateur | `book_event`, `cancel_booking` testés | Brancher les écrans ; encaisser les suppléments |
| Administration, CRM, villes, annonces, exports | Simulé dans le navigateur | Tables et droits prêts | Brancher les écrans |
| Préinscription, lettre, ambassadeurs, candidature partenaire | Simulé | **Écrans branchés sur l’API** en mode `live` | Tester avec un vrai projet Supabase et Resend |
| Codes promotionnels, parrainage | Simulé | Table et coupon Stripe prévus | Récompense du parrainage à décider |
| Validation des candidatures | Simulé | Droits testés sur PostgreSQL | Résilier l’abonnement Stripe lors d’un refus |
| Projets, opportunités, réponses | Simulé | Tables et droits testés | Brancher les écrans |
| Accompagnements, contrats, commissions | Simulé, la signature n’a **aucune valeur juridique** | Tables, droits et calcul testés | Signature électronique, modèles de contrat validés par un avocat, facturation |
| SUDORA Media | Contenus fictifs, sans enregistrement audio ni vidéo | Table et droits testés | Contenus réels avec accord écrit des personnes |
| Témoignages | Aucun inventé ; écrits par les membres, relus avant publication | Table et droits testés | Brancher les écrans |
| Espace partenaire | Simulé | Droits testés | Brancher les écrans |
| Carte | Contours officiels, sans fond de rue | Sans objet | Mapbox ou Google Maps si un plan détaillé est souhaité |
| Réseaux sociaux | Signalé « à venir » | Sans objet | Créer les comptes |

## Les deux modes

- `demo` (défaut) : tout est fictif, reste dans le navigateur et n’est pas indexé par les moteurs.
- `live` : les contenus fictifs disparaissent, les formulaires de préinscription et de candidature écrivent dans Supabase. Adhésion, connexion, espaces membre et partenaire, et administration affichent « bientôt » : ils sont fermés tant qu’ils ne sont pas branchés.

## Hypothèses à confirmer

49 € TTC (régime de TVA), période découverte de 30 jours limitée à la première adhésion, CRM en cinq étapes (« en discussion » regroupe rendez-vous et négociation), durées de conservation, remise d’exemple de 20 % du code MARSEILLE50.
