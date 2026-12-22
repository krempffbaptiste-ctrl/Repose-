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
| Services : site, douze pôles, demande, candidature prestataire | Fonctionne, sans faux client ni faux prestataire | **Écrans branchés sur l’API** en mode `live` | Tester avec un vrai projet Supabase et Resend |
| Services : espaces client et prestataire, back-office, CRM, devis, missions | **Fonctionne pour de vrai dans un navigateur, sur un seul appareil** ; données jamais partagées | **Comptes et écrans branchés**, testés à trois personnes sur une pile Supabase locale ; fermés par défaut (`NEXT_PUBLIC_SERVICES_ACCOUNTS`) | Créer le projet Supabase et le compte Resend, premier administrateur, essai réel |
| Recherche d’entreprises | Réelle dans la version hébergée (Annuaire des entreprises de l’État), absente de l’artefact | Route `/api/services/companies` | Limitation de débit |
| Accord sur devis, factures de l’agence | Suivi interne, **sans valeur juridique ni comptable** | Fonctions testées | Signature électronique, facturation électronique par plateforme agréée |
| Contrôle des prestataires | Saisie humaine avec preuve et date ; jamais automatique | Fonction réservée à l’équipe | Dépôt sécurisé des attestations |
| Carte | Contours officiels, sans fond de rue | Sans objet | Mapbox ou Google Maps si un plan détaillé est souhaité |
| Réseaux sociaux | Signalé « à venir » | Sans objet | Créer les comptes |

## Les deux modes

- `demo` (défaut) : tout est fictif, reste dans le navigateur et n’est pas indexé par les moteurs.
- `live` : les contenus fictifs disparaissent, les formulaires de préinscription et de candidature écrivent dans Supabase. Adhésion, connexion, espaces membre et partenaire, administration du club affichent « bientôt » : ils ne sont pas branchés. Les espaces client, prestataire et le back-office de l’agence s’ouvrent avec `NEXT_PUBLIC_SERVICES_ACCOUNTS=open`.

## Hypothèses à confirmer

49 € TTC (régime de TVA), période découverte de 30 jours limitée à la première adhésion, CRM en cinq étapes (« en discussion » regroupe rendez-vous et négociation), durées de conservation, marge visée de 30 %, acompte de 30 % et paiement à 30 jours pour l’agence, remise d’exemple de 20 % du code MARSEILLE50.
