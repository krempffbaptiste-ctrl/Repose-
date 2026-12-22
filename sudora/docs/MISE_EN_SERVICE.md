# Mise en service

## Étape 1 : site et préinscriptions

1. Créer un projet Supabase (région UE) et appliquer, dans l’ordre, `0001_sudora.sql`, `0002_divisions.sql` puis `0003_agency.sql` (dossier `supabase/migrations/`).
2. Créer un compte Resend et vérifier le domaine d’envoi.
3. Renseigner les variables de `.env.example`, avec `NEXT_PUBLIC_APP_MODE=live`.
4. Compléter et faire valider les mentions légales et la politique de confidentialité.
5. Activer une limitation de débit sur `/api/leads`, `/api/partner-applications` et `/api/services/*`.
6. Tester un envoi réel de chaque formulaire.

## Étape 2 : adhésions

1. Brancher les écrans sur Supabase (authentification, profils, réservations, administration), puis lever la fermeture dans `src/club/app.tsx`.
2. Dans Stripe, en mode test : créer le prix mensuel, le reporter dans `membership_plans.stripe_price_id`, configurer le portail client et le webhook (`checkout.session.completed`, `customer.subscription.*`, `invoice.paid`, `invoice.payment_failed`).
3. Tester avec les horloges Stripe : essai, renouvellement, échec, résiliation, remboursement.
4. Nommer le premier administrateur en SQL : `insert into admin_users (user_id, role) values ('…', 'owner');`
5. Écrire la route serveur qui résilie l’abonnement Stripe quand une candidature est refusée.
6. Faire rédiger et valider les contrats d’accompagnement (rémunération au succès), puis choisir un service de signature électronique.
7. Faire valider les CGV : TVA, rétractation, médiateur, bouton de commande, résiliation en ligne.
8. Passer en clés réelles, sur décision explicite du fondateur.

## Étape 3 : SUDORA Business Services

En mode `live`, les demandes et les candidatures arrivent en base et par e-mail (`ADMIN_EMAIL`). Le back-office reste fermé tant qu’il n’est pas branché.

1. Faire rédiger par un avocat les trois contrats : sous-traitance (dont l’agrément du sous-traitant par le client), apport d’affaires, mandat.
2. Faire confirmer par un comptable la TVA selon le client, le pays et le cadre retenu.
3. Souscrire une assurance de responsabilité professionnelle avant le premier contrat de sous-traitance.
4. Relier les comptes : `agency_contacts.user_id` et `agency_providers.user_id`, après vérification de l’adresse e-mail.
5. Brancher les écrans sur les tables `agency_*` et les fonctions `answer_invite`, `send_quote`, `accept_quote`, `start_mission`, `issue_invoice`, etc.
6. Créer un espace de fichiers privé pour les pièces jointes et les attestations.
7. Choisir un service de signature électronique et une plateforme agréée de facturation électronique.
