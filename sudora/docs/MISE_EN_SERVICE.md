# Mise en service

## Étape 1 : site et préinscriptions

1. Créer un projet Supabase (région UE) et appliquer, dans l’ordre, `0001_sudora.sql` puis `0002_divisions.sql` (dossier `supabase/migrations/`).
2. Créer un compte Resend et vérifier le domaine d’envoi.
3. Renseigner les variables de `.env.example`, avec `NEXT_PUBLIC_APP_MODE=live`.
4. Compléter et faire valider les mentions légales et la politique de confidentialité.
5. Activer une limitation de débit sur `/api/leads` et `/api/partner-applications`.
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
