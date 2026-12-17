# RIPOSE — mise en ligne : étapes et prix

> Prix publics constatés en décembre 2026, hors taxes sauf mention, **à revérifier le jour de l'achat** (ils changent). Aucun fournisseur n'a été contacté. Les montants en dollars sont facturés en dollars ou convertis.

## 1. À lire d'abord : ce que les stores accepteront

- **Apple refuse les démos sur l'App Store** (règle 2.2 : « Demos, betas, and trial versions… don't belong on the App Store – use TestFlight »). Tant que les sites sont fictifs et le paiement simulé, l'app peut aller sur **TestFlight** (jusqu'à 10 000 testeurs), pas en public.
- **Google Play** : même logique. Utiliser les pistes de test (interne, fermée, ouverte) jusqu'au lancement. Un compte personnel récent doit d'abord faire un **test fermé avec au moins 12 testeurs pendant 14 jours** avant la production.
- **Apple règle 4.2 (fonctionnalité minimale)** : une app qui n'est qu'un site web emballé peut être refusée. Prévoir au moins une fonction native avant la soumission publique : notifications de rappel, carte dans Apple Wallet, Face ID pour le compte.
- **Commission des stores : 0 %** sur les réservations. Une capsule est un service physique consommé hors de l'app : Apple (règle 3.1.3(e)) et Google imposent dans ce cas un paiement classique (Stripe), pas l'achat intégré. Seuls les frais Stripe s'appliquent.

**Le site web, lui, peut être mis en ligne et indexé par Google dès maintenant**, à condition de garder la mention « Démo ».

## 2. Les prix

### Obligatoire pour publier

| Poste | Prix | Fréquence |
|---|---|---|
| Apple Developer Program (App Store + TestFlight) | 99 $ (affiché environ 99 € en France) | par an |
| Google Play Console | 25 $ | une seule fois |
| Domaine `ripose.ai` | ≈ 80–90 $/an, **2 ans minimum** → ≈ 160–180 $ à l'achat | tous les 2 ans |
| Hébergement Vercel Pro (usage commercial) | 20 $/mois par membre → 240 $/an | par mois |
| Mac pour compiler l'app iOS | 0 € si vous en avez un ; sinon Mac mini ≈ 700 € neuf, ou service de build macOS en ligne (offres gratuites limitées) | une fois |

**Minimum la première année : ≈ 530 $ (≈ 500 €)**, sans le Mac.

### Fortement conseillé

| Poste | Prix | Pourquoi |
|---|---|---|
| Domaines de protection `ripose.fr`, `ripose.com` | ≈ 10–15 €/an chacun s'ils sont libres | éviter qu'un tiers les prenne |
| Marque « RIPOSE » à l'INPI (France) | 190 € pour 1 classe, + 40 € par classe en plus | protéger le nom ; classes 43 (hébergement temporaire) et 9 (app) |
| Marque de l'Union européenne (EUIPO) | 850 € (1 classe), + 50 € la 2ᵉ, + 150 € par classe ensuite | toute l'UE en un dépôt |
| Marque internationale (OMPI, système de Madrid) | 653 CHF de base + une taxe par pays | États-Unis, Royaume-Uni, Émirats… |
| Adresse e-mail pro (contact@ripose.ai) | ≈ 6–8 €/mois par utilisateur | exigée pour le support et les stores |
| CGV, politique de confidentialité, mentions légales relues par un avocat | ≈ 500–3 000 € | obligatoire avant d'encaisser |
| Création de la société (SAS) | ≈ 250–1 500 € selon l'accompagnement | nécessaire pour encaisser et pour un compte Apple « organisation » (numéro D-U-N-S gratuit) |

### Gratuit

Google Search Console, Bing Webmaster Tools, Google Business Profile (dès qu'un vrai site ouvre), TestFlight, pistes de test Google Play, certificat HTTPS (inclus chez Vercel).

### Coûts à l'usage, une fois lancé

| Poste | Prix |
|---|---|
| Paiement par carte (Stripe, cartes standard de l'EEE) | 1,5 % + 0,25 € par paiement ; plus cher pour les cartes hors UE |
| Base de données du backend (Neon, PostgreSQL) | gratuit pour démarrer, puis selon l'usage (voir neon.com/pricing) |
| E-mails transactionnels, SMS, surveillance des erreurs | voir `docs/COST_ESTIMATE.md` (≈ 100–700 €/mois pour un pilote) |

## 3. « Être vu en premier par 9 milliards de personnes »

Il faut le dire franchement :

- La Terre compte environ **8,2 milliards** d'habitants, dont environ **5,5 à 6 milliards** connectés à Internet. Aucune entreprise n'est vue par tout le monde, ni Google ni Apple.
- **La première place sur Google ne s'achète pas** dans les résultats naturels. Elle se gagne avec un site rapide et clair (c'est le cas de celui-ci), des liens d'autres sites (presse, aéroports, blogs voyage) et des avis réels sur la fiche Google. Les **annonces Google Ads**, elles, s'affichent en tête mais chaque clic se paie, mot-clé par mot-clé et pays par pays.
- Ordre de grandeur : montrer une seule publicité à 1 milliard de personnes coûte **plusieurs millions d'euros** (au tarif courant de quelques euros les 1 000 affichages). Ce serait de l'argent perdu : seuls les voyageurs qui passent dans un aéroport équipé de capsules peuvent réserver.

**Le plan réaliste et peu coûteux** : viser les voyageurs de CDG et de Nice, qui cherchent « dormir aéroport CDG », « sieste Roissy » ou « capsule hôtel Nice aéroport ».

1. Mettre le site en ligne sur `ripose.ai` et l'inscrire sur Search Console (gratuit).
2. Ouvrir la fiche Google Business Profile du premier vrai site (gratuit).
3. Lancer Google Ads sur ces mots-clés, limité à la France et aux pays d'origine des vols, avec un budget plafonné, par exemple 10–30 €/jour au départ.
4. Lancer Apple Search Ads le jour de la sortie publique sur l'App Store.
5. Contacter les aéroports, la presse voyage et les blogs pour obtenir des liens vers le site.

## 4. Ordre conseillé

1. **Maintenant** : acheter `ripose.ai`, déployer le site, Search Console, déposer la marque à l'INPI.
2. **Ensuite** : comptes Apple Developer et Google Play, bêta TestFlight et test fermé Google Play avec de vrais testeurs.
3. **Avant l'ouverture du premier site** : brancher le backend du dépôt (réservations réelles, Stripe, codes d'accès signés), compléter les mentions légales et la politique de confidentialité, ajouter une fonction native.
4. **Ouverture** : publication sur les stores, fiche Google Business, publicité ciblée.

Actions qui demandent votre validation explicite (voir `CLAUDE.md`) : achats, mise en production, changements DNS, activation des paiements réels et de l'ouverture réelle des portes.
