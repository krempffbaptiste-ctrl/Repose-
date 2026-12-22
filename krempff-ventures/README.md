# KREMPFF VENTURES

**BUILD VALUE. CREATE OPPORTUNITIES.** Agence entrepreneuriale, projet indépendant de RIPOSE hébergé dans ce dépôt.

## Par où commencer
1. [Stratégie et modèle](docs/01-strategie-et-modele.md) : offres, chiffres, risques.
2. [Plan de lancement](docs/05-plan-de-lancement.md) : de 3 pilotes à l'international.
3. [État et limites](docs/06-etat-et-limites.md) : ce qui marche, ce qui reste à faire.

| Dossier | Contenu |
|---|---|
| `docs/` | Stratégie, services, méthode, outils, lancement, état du projet |
| `finances/` | Modèle sur 36 mois, trois scénarios, formules actives |
| `juridique/` | Note de cadrage et sept projets Word, **non validés, ne pas signer** |
| `brand/logo/` | Logos SVG et PNG |
| `brand/supports/` | Charte, présentation PowerPoint, plaquette |
| `brand/templates/` | Signature, modèles de messages, visuels LinkedIn |
| `site/` | Site public, espace entrepreneurs, back-office |

## Lancer le site en local
```bash
cd site
npm install
cp .env.example .env
npm run db:local            # garder ce terminal ouvert (base PostgreSQL embarquée)
# dans un second terminal
npm run db:migrate
npm run admin:create -- vous@exemple.fr "Votre Nom"   # affiche un lien d'activation
npm run dev                 # http://localhost:3000
```

## Vérifier
```bash
npm run typecheck && npm test        # tests unitaires et base de données (DATABASE_URL requise)
npm run build && npm run test:e2e    # parcours complets dans un navigateur
```

## Mettre en ligne
Projet Next.js, racine `krempff-ventures/site`, base PostgreSQL 14 ou plus récente. Appliquer `npm run db:migrate` avant chaque version. Suivre d'abord la liste de [06-etat-et-limites.md](docs/06-etat-et-limites.md).

## Règles
- Aucun client, témoignage, partenaire ou résultat inventé. Un exemple porte la mention « fictif ».
- Aucun résultat financier garanti.
- Les tarifs vivent en base (`/admin/offres`). Après un changement, mettre à jour la plaquette, la présentation et le modèle financier.
