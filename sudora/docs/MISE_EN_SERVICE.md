# Mise en service

## Étape 1 : site et préinscriptions

1. Créer un projet Supabase (région UE) et appliquer, dans l’ordre, `0001_sudora.sql`, `0002_divisions.sql`, `0003_agency.sql` puis `0004_agency_accounts.sql` (dossier `supabase/migrations/`).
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

Les demandes et les candidatures arrivent en base et par e-mail (`ADMIN_EMAIL`) dès l’étape 1. Les espaces client, prestataire et le back-office s’ouvrent avec les comptes ci-dessous.

### Ouvrir les comptes

1. Dans Supabase, *Authentication* : garder l’e-mail comme seul moyen de connexion, **désactiver l’inscription libre**, code de 6 à 10 chiffres. Le site envoie les codes lui-même, par Resend.
2. Créer le compte du premier administrateur (*Users*, *Add user*), puis le nommer dans l’éditeur SQL en remplaçant l’adresse :
   `insert into admin_users (user_id, role) select id, 'owner' from users where email = 'adresse@du-fondateur';`
3. Mettre `NEXT_PUBLIC_SERVICES_ACCOUNTS=open`, reconstruire et redéployer. La valeur est lue à la construction du site.
4. Refaire un parcours complet avec trois adresses à vous : demande, proposition, devis, mission, facture. Effacer ensuite ces essais avant le premier vrai client.
5. Vérifier que les sauvegardes de la base sont actives dans l’offre Supabase choisie.

Une personne qui dépose une demande ou une candidature peut se connecter avec son adresse. Pour un contact saisi par l’équipe, ouvrir son accès depuis la fiche de l’entreprise.

### Avant le premier contrat

1. Faire rédiger par un avocat les trois contrats : sous-traitance (dont l’agrément du sous-traitant par le client), apport d’affaires, mandat.
2. Faire confirmer par un comptable la TVA selon le client, le pays et le cadre retenu.
3. Souscrire une assurance de responsabilité professionnelle avant le premier contrat de sous-traitance.
4. Choisir un service de signature électronique et une plateforme agréée de facturation électronique.
5. Prévoir un dépôt sécurisé des attestations : le prestataire indique aujourd’hui le document transmis, il ne le téléverse pas.
