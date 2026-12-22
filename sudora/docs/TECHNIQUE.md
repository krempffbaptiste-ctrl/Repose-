# Architecture

- `src/club/` : l’application. `domain.ts` contient les règles métier pures (testées), `store.ts` l’état de démonstration, `screens/` les écrans, `ui.tsx` les composants, `routes.ts` la table des pages et leurs métadonnées.
- `src/club/growth.ts` : projets, contrats, commissions, candidatures. Règles pures, testées.
- `src/app/` : coque Next.js (App Router). Une route générique affiche les écrans, pré-générés pour le référencement. Les API sont dans `src/app/api/`.
- `src/artifact/` : seconde coque, pour la version autonome, avec une navigation par `#`.
- `src/server/` : code serveur seulement (`server-only`).
- `supabase/migrations/` : schéma, index, fonctions et politiques RLS. `0001_sudora.sql` pour le socle, `0002_divisions.sql` pour les six divisions. Toute évolution passe par un nouveau fichier numéroté.

## Base de données

Tables demandées : users, member_profiles, business_profiles, subscriptions, payments, events, event_bookings, venues, venue_partnerships, connections, messages, masterclasses, cities, notifications, admin_users, crm_contacts, crm_interactions. Ajouts : membership_plans, promo_codes, member_private, leads, announcements, consents, audit_logs, stripe_events.

Règles garanties par la base et vérifiées dans `tests/rls.sql` :

- un membre ne lit ni les paiements, ni l’abonnement, ni les messages d’un autre ; les administrateurs ne lisent pas les messages privés ;
- la visibilité du profil (tous, connexions, masqué) est appliquée par RLS ;
- écrire à quelqu’un exige une connexion acceptée par lui ;
- la réservation verrouille l’événement, ce qui empêche la surréservation ; une annulation promeut la première personne en attente ;
- un lieu ne peut être « confirmé » sans date de signature ;
- abonnements et paiements ne sont modifiables que par le serveur.

## Abonnement

1. `POST /api/billing/checkout` : prix lu en base, 30 jours de découverte, pas de second essai.
2. Stripe héberge la saisie de la carte. Aucun numéro ne transite par SUDORA.
3. `POST /api/stripe/webhook` : signature vérifiée, événements dédoublonnés, état relu chez Stripe avant écriture.
4. `POST /api/billing/portal` : carte, factures, résiliation. `POST /api/admin/refund` : remboursement intégral, réservé aux rôles owner et manager, journalisé.

États : inscription incomplète, période découverte, actif, paiement en attente, résilié.

## Accompagnement et commission

Une commission n’est jamais automatique. Elle vaut zéro sauf si toutes ces conditions sont réunies : contrat au succès, deux signatures, résultat daté dans la période, résultat validé par la partie qui ne l’a pas déclaré. Le plafond s’applique au total. Modifier une proposition efface l’accord du membre, et un contrat signé ne se modifie plus. La même règle est écrite dans `growth.ts` et dans la base, et vérifiée dans `tests/growth.test.ts` et `tests/rls-divisions.sql`.

## Validation des membres

Un compte récent a accès aux événements et à ses projets. L’annuaire, la messagerie et les réponses aux annonces demandent la validation par l’équipe. Un partenaire ne voit que son entreprise et le nombre de participants, jamais leurs noms.

## Sécurité

Vérification de l’origine, validation zod, taille des requêtes bornée, en-têtes CSP et HSTS. La CSP autorise les scripts en ligne, nécessaires aux pages pré-générées de Next. **Il n’y a pas de limitation de débit applicative** : à activer chez l’hébergeur avant l’ouverture des formulaires.

## Comptes réels de l’agence

- **Actions** : `src/club/agency/actions.ts` nomme chaque action. En démonstration elle modifie l’état du navigateur ; avec les comptes, `POST /api/agency` la reçoit sous la forme `[nom, arguments]`.
- **Trois barrières** : forme et rôle (`src/server/agency.ts`), règles métier rejouées sur l’état lu en base, puis droits PostgreSQL sous l’identité de la personne. Aucune écriture de l’agence n’utilise la clé de service, sauf les formulaires publics et la connexion.
- **Lecture** : `GET /api/agency` renvoie à chacun son seul périmètre. Le client ne reçoit ni coût, ni marge, ni commission, ni motif de perte ; le prestataire ne reçoit ni nom de client, ni prix de vente. La page se met à jour au retour sur l’onglet et toutes les 45 secondes.
- **Connexion** : code par e-mail, une demande par minute et cinq par heure, dix essais par heure et par adresse. Réponse identique pour une adresse inconnue. Cookies `HttpOnly`. À la première connexion, tout mot de passe antérieur est neutralisé avant de relier le compte aux fiches portant cette adresse.
- **Documents** : 3 par demande, 400 Ko chacun, en base, servis en téléchargement.
- **Limite connue** : l’état complet est relu à chaque action. C’est adapté à quelques milliers de fiches ; au-delà, charger par écran.

`scripts/e2e-accounts.mjs` joue le parcours à trois personnes. Il exige une pile Supabase locale (`supabase start`), un administrateur nommé en SQL et une boîte e-mail de test désignée par `RESEND_API_URL`, qui écrit chaque message sur une ligne JSON du fichier `MAILS`. Il refuse toute adresse autre que `localhost`.
