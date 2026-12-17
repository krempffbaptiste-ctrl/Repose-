# RIPOSE — application mobile (PWA + iOS + Android)

Application de réservation de cabines de repos en aéroport, avec deux modèles :

- **RIPOSE ONE** : 2,00 × 1,00 m (2 m²), 2,30 m de haut, fauteuil inclinable « zéro gravité ». Sieste de 30 min à 3 h. Dimensions reprises du dossier de préconception (`industrial/`, PDF 03).
- **RIPOSE Capsule** : 2,00 × 1,50 m (3 m²), matelas 90 × 180 à plat. De 1 h à une nuit.

Un seul code web (`www/`) sert :

- **le site web**, trouvable sur Google (SEO, sitemap, données structurées) ;
- **l'app installable** (PWA : icône sur l'écran d'accueil, fonctionne hors ligne) ;
- **les apps iOS et Android**, emballées avec Capacitor.

> **Statut : démonstration.** Les aéroports, disponibilités et tarifs sont fictifs ou hypothétiques. Le paiement et l'ouverture des portes sont simulés, et l'interface l'indique (badge « Démo »). Voir `LANCEMENT.md` avant toute publication.

## Contenu

| Chemin | Rôle |
|---|---|
| `www/index.html` | Interface, styles, balises SEO (title, description, Open Graph, hreflang, JSON-LD Organization / WebSite / WebApplication / FAQPage) |
| `www/app.js` | Logique : parcours de réservation en 5 étapes (aéroport, cabine, créneau, place, confirmation), conseil selon l'embarquement, prolongation, réveil lumineux, réservations locales, QR, compte à rebours, export et effacement RGPD, FR / EN. Données et tarifs (hypothèses) en tête de fichier : `CABINS`, `AIRPORTS`, `PRICING` |
| `www/vendor/qrcode.js` | Générateur de QR (Kazuhiko Arase, licence MIT) |
| `www/sw.js` | Service worker : fonctionnement hors ligne |
| `www/manifest.webmanifest` | Manifeste PWA (icônes, raccourcis, captures) |
| `www/privacy.html` | Politique de confidentialité (URL exigée par Apple et Google) |
| `www/robots.txt`, `www/sitemap.xml` | Indexation Google |
| `www/vercel.json` | En-têtes de sécurité (CSP, HSTS…) pour l'hébergement |
| `www/icons/` | Icônes 180 / 192 / 512 / 1024 px, icône maskable, image de partage 1200 × 630 |
| `www/screenshots/` | Captures 1290 × 2796 (format iPhone 6,7"/6,9" demandé par l'App Store) |
| `capacitor.config.json`, `package.json` | Emballage natif (identifiant `ai.ripose.app`) |

## Lancer en local

```bash
cd mobile-app
npm run serve        # http://localhost:8787
```

## Mettre le site en ligne (Vercel)

1. Sur vercel.com : **Add New → Project**, choisir ce dépôt.
2. **Root Directory** : `mobile-app/www`. Framework : *Other*. Pas de commande de build.
3. Déployer, puis **Settings → Domains** : ajouter `ripose.ai` (et `www.ripose.ai`).
4. Le site est déjà configuré pour `https://ripose.ai/` (canonical, sitemap, Open Graph). Si un autre domaine est utilisé, remplacer `ripose.ai` dans `index.html`, `privacy.html`, `robots.txt` et `sitemap.xml`.

Le plan gratuit Hobby de Vercel est réservé à un usage non commercial : passer au plan Pro avant d'encaisser de l'argent.

## Être trouvé sur Google

1. Ouvrir [Google Search Console](https://search.google.com/search-console), ajouter la propriété de domaine `ripose.ai` et valider par un enregistrement DNS TXT.
2. **Sitemaps** : soumettre `https://ripose.ai/sitemap.xml`.
3. **Inspection d'URL** : demander l'indexation de la page d'accueil.
4. Faire la même chose sur Bing Webmaster Tools (alimente aussi DuckDuckGo et Yahoo).
5. Dès l'ouverture d'un vrai site physique : créer sa fiche **Google Business Profile** (gratuit). C'est ce qui place RIPOSE sur Google Maps et dans « sieste aéroport CDG ». Ne jamais créer de fiche pour un lieu fictif.

## Construire les apps iOS et Android

Prérequis : Node.js 24 ou plus. Pour iOS : un Mac avec Xcode, ou un service de build macOS en ligne. Pour Android : Android Studio.

```bash
cd mobile-app
npm install
npm run cap:add:ios        # crée le projet Xcode dans ios/
npm run cap:add:android    # crée le projet Android Studio dans android/
npm run cap:sync           # copie www/ dans les deux projets (à refaire après chaque modification)
npm run cap:open:ios       # Xcode : Signing & Capabilities → équipe Apple, puis Product → Archive
npm run cap:open:android   # Android Studio : Build → Generate Signed App Bundle (.aab)
```

Icône de l'app : `www/icons/icon-1024.png` (Xcode : `Assets.xcassets/AppIcon`). Pour Android, utiliser *Image Asset* d'Android Studio avec la même image.

Autre voie pour Android, sans Android Studio : [PWABuilder](https://www.pwabuilder.com) génère un paquet Play Store (TWA) à partir de l'URL en ligne.

## Ce qui reste à brancher avant une version publique

Voir `docs/FEATURES_STATUS.md` (section « Application mobile ») et `LANCEMENT.md`. En résumé : vrais sites et vraies disponibilités (API du backend Next.js du dépôt), comptes, paiement réel (Stripe), codes d'accès signés côté serveur, notifications push, et coordonnées légales complètes.
