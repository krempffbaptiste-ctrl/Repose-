# Features status — real vs simulated vs planned

This file mirrors `src/lib/features.ts`, which is the single source of truth. The same list is rendered at `/status`. Update both together.

## Real (implemented end to end)

| Key | English | Français |
|---|---|---|
| `auth` | RIPOSE ID: sign-up, sign-in, sessions, two-step verification (TOTP) | RIPOSE ID : inscription, connexion, sessions, validation en deux étapes (TOTP) |
| `booking` | Transactional booking engine (no double booking, cleaning buffer, capacities, waitlist) | Moteur de réservation transactionnel (anti double réservation, nettoyage, capacités, liste d'attente) |
| `invoices` | Numbered invoices and credit notes (seller details to complete) | Factures et avoirs numérotés (mentions vendeur à compléter) |
| `access` | Signed, rotating, single-use, revocable access codes verified server-side | Codes d'accès signés, rotatifs, à usage unique, révocables, vérifiés côté serveur |
| `health` | Health appointment booking (scheduling only, fictitious demo practitioners) | Prise de rendez-vous santé (planification uniquement, praticiens démo fictifs) |
| `food` | Click & collect with stock and pickup QR | Click & collect avec stock et QR de retrait |
| `partners` | Partner API (availability, locations) — no signed partner | API partenaires (disponibilités, établissements) — aucun partenaire signé |
| `business` | Company accounts: allowances, budget, prepaid credit, invitations, anonymous insights (k ≥ 5, health excluded) | Comptes entreprise : enveloppes, budget, crédit prépayé, invitations, statistiques anonymes (k ≥ 5, santé exclue) |
| `command_center` | Command Center, operations (front desk, cleaning, maintenance, incidents, kitchen), audit | Command Center, opérations (accueil, nettoyage, maintenance, incidents, cuisine), audit |

## Simulated (sandbox / simulation adapter, labelled in the UI)

| Key | English | Français |
|---|---|---|
| `payments` | Payments (sandbox; Stripe ready, enabled by keys + signed webhook) | Paiements (sandbox ; Stripe prêt, activé par clés + webhook signé) |
| `iot` | Locks, cabins, sensors (simulation adapter, no hardware connected) | Serrures, cabines, capteurs (adaptateur de simulation, aucun matériel connecté) |
| `email` | Emails (outbox; Resend enabled by key) | Emails (file d'envoi ; Resend activé par clé) |
| `ai` | RIPOSE AI: local parsing + real availability; optional external provider | RIPOSE AI : analyse locale + disponibilités réelles ; fournisseur externe optionnel |
| `subscriptions` | RIPOSE PASS (pricing hypotheses; automatic renewal via Stripe Billing to come) | RIPOSE PASS (hypothèses tarifaires ; renouvellement automatique via Stripe Billing à venir) |
| `locations` | Locations: all fictitious (demonstration) | Établissements : tous fictifs (démonstration) |

## Planned (not implemented; shown as “Coming soon”)

| Key | English | Français |
|---|---|---|
| `oauth` | Sign in with Apple / Google | Connexion Apple / Google |
| `push` | Push notifications (subscription stored, sending needs VAPID keys) | Notifications push (abonnement stocké, envoi nécessite des clés VAPID) |
| `sms` | SMS and phone verification | SMS et vérification du téléphone |
| `telehealth` | Teleconsultation / medical documents (requires certified HDS hosting) | Téléconsultation / documents médicaux (nécessite un hébergeur HDS) |
| `vending` | Connected vending machines | Distributeurs connectés |
| `wallet` | Apple Wallet / Google Wallet | Apple Wallet / Google Wallet |
| `giftcards` | Gift cards | Cartes cadeaux |
| `wearables` | Apple Health, Health Connect, Garmin, Strava | Apple Santé, Health Connect, Garmin, Strava |
| `corporate_topup` | Company credit top-up (bank transfer / invoice) | Rechargement du crédit entreprise (virement / facture) |
| `plan_credits` | Spending the monthly credits included in RIPOSE PASS plans | Utilisation des crédits mensuels inclus dans les formules RIPOSE PASS |

## Definitions

- **Real:** implemented end to end against the database, with server-side authorization. It may still use fictitious demo data.
- **Simulated:** the business logic is real, but the external effect (payment capture, email delivery, door unlock, external AI) goes through a sandbox or simulation adapter. The UI shows a `SimulationBadge`.
- **Planned:** not available. The UI shows it as “Bientôt disponible” / “Coming soon” and never as a working button.

## Application mobile autonome (`mobile-app/`)

PWA de démonstration, séparée de la plateforme Next.js, qui sert de site vitrine indexable et de base pour les apps iOS et Android (Capacitor). Elle ne parle encore à aucun serveur.

| Fonction | Statut |
|---|---|
| Deux cabines : RIPOSE ONE (2 m², fauteuil inclinable, 30 min à 3 h) et RIPOSE Capsule (3 m², matelas, 1 h à la nuit) | Réel côté interface ; cabines en **préconception** (dossier `industrial/`), tarifs **hypothèses** |
| Parcours de réservation en 5 étapes (aéroport, cabine, créneau, place, récapitulatif, prix TTC) | Réel côté interface ; sites et disponibilités **fictifs et simulés** |
| Conseil de durée selon l'heure d'embarquement (marge de 45 min) | Réel |
| Prolongation de 30 min si la cabine est libre ensuite | Réel en local ; supplément **simulé** |
| Réveil lumineux 10 min avant la fin | **Simulé** (aucune cabine connectée) |
| Réservations, compte à rebours, annulation, export et effacement RGPD | Réel, stockage local sur l'appareil uniquement |
| QR code d'accès | **Simulé** : jeton aléatoire de 128 bits, aucune signature serveur, n'ouvre aucune porte |
| Paiement | **Simulé** : aucune carte demandée |
| Ouverture de la capsule | **Simulée**, active seulement pendant le créneau |
| Ajout au calendrier (.ics), partage, installation PWA, hors ligne, FR / EN | Réel |
| Compte et connexion, paiement réel, notifications de rappel | Prévu, affiché « Bientôt disponible » |
