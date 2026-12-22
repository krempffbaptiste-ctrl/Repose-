# SUDORA, The Entrepreneur Club

*Les rencontres qui font avancer les projets.* Un projet de KREMPF GROUP, fondé par Baptiste Krempff. Lancement à Marseille, puis région PACA.

Sous-projet autonome du dépôt : il ne partage ni code, ni base, ni règles métier avec RIPOSE. L’interface est en français uniquement.

Version 2.0, six divisions : Network, Events, Academy, Business, Media, Partners.

## Démarrer

```bash
cd sudora && npm install
npm run dev              # http://localhost:3000, mode démonstration, aucune clé nécessaire
npm run build:artifact   # version autonome dans dist-artifact/
```

Accès de démonstration : page Connexion, puis « Entrer comme membre », « Entrer comme partenaire » ou « Entrer comme administrateur ».

## Vérifier

```bash
npm run typecheck && npm test                               # règles métier
PGURL=postgres://postgres:postgres@localhost:5432/postgres npm run test:rls   # droits d’accès, sur une base temporaire
BASE=http://localhost:3000 npm run test:e2e                 # parcours complets (Playwright requis)
```

## Documentation

- [SUDORA Business Services : audit, plan et règles](docs/SERVICES.md)
- [docs/STATUT.md](docs/STATUT.md) : ce qui fonctionne, ce qui est simulé, ce qui manque
- [docs/TECHNIQUE.md](docs/TECHNIQUE.md) : architecture, base, sécurité, Stripe
- [docs/MISE_EN_SERVICE.md](docs/MISE_EN_SERVICE.md) : étapes avant l’ouverture
- [docs/PHOTOS.md](docs/PHOTOS.md) : origine des images
