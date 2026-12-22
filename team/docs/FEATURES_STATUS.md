# État réel des fonctionnalités

Ce tableau reflète `src/lib/features.ts`, affiché dans l’application sur `/status`. Un test échoue s’ils divergent.

- `real` : développé et couvert par des tests automatisés
- `simulated` : fonctionne sans fournisseur réel, signalé à l’écran
- `planned` : **non développé**, affiché « Bientôt disponible »

| Clé | État | Contenu | Précision |
|---|---|---|---|
| `auth` | real | Connexion, double vérification, appareils et sessions | MFA par application TOTP. Verrouillage après échecs. Pas de SSO. |
| `rbac` | real | 16 rôles limités à un périmètre, délégations temporaires | Appliqué par les actions serveur et par PostgreSQL (RLS). |
| `org` | real | Structure multi-sociétés, multi-pays et organigramme |  |
| `employees` | real | Dossiers, embauche, mobilité, départ | Pas d’import en masse. |
| `contracts` | real | Contrats, avenants et échéances | Données structurées, sans génération de contrat ni signature. |
| `planning` | real | Planning, publication, remplacements, export agenda | Proposition d’affectation par règles déterministes, pas par IA. Validation humaine obligatoire. |
| `rules` | real | Contrôle de règles de travail (à valider juridiquement) | Seuils par défaut inspirés du Code du travail français, **non validés par un juriste**, sans convention collective. |
| `clock` | real | Pointage, corrections, validation, export des heures | Web et terminal. Aucune géolocalisation. Fonctionne uniquement en ligne. |
| `kiosk` | real | Terminal de pointage partagé | Matricule + code. Pas de badge NFC ni de biométrie. |
| `leave` | real | Congés, soldes et circuits de validation | Acquisition automatique des droits non développée : les soldes sont ajustés par les RH. |
| `documents` | real | Documents chiffrés et confirmations de lecture | AES-256-GCM en base, 4 Mo maximum par fichier. Pas d’antivirus (voir plus bas). |
| `announcements` | real | Annonces et centre de notifications |  |
| `workflows` | real | Automatisations d’arrivée, de départ et de fin de contrat | Étapes activables et paramétrables, annulables. Pas d’éditeur visuel. |
| `dashboard` | real | Indicateurs agrégés | Agrégats, masqués sous le seuil d’anonymat. |
| `audit` | real | Journal d’audit |  |
| `api` | real | API REST v1 documentée | Contrat OpenAPI servi par l’application. |
| `i18n` | real | Français et anglais | Prévu pour d’autres langues (dictionnaire à ajouter). |
| `email` | simulated | Envoi d’e-mails (fournisseur à connecter) | Sans clé Resend, les messages restent dans la boîte d’envoi interne et ne partent pas. |
| `demo` | simulated | Données de démonstration fictives | Personnes et sites inventés, adresses en `.example`. |
| `chat` | planned | Messagerie individuelle et de groupe | Les annonces descendantes existent. |
| `push` | planned | Notifications push | Notifications dans l’application seulement. |
| `native` | planned | Applications iOS et Android natives | L’application web s’installe sur l’écran d’accueil. Compte Apple Developer et Google Play requis pour des versions natives. |
| `esign` | planned | Signature électronique (contrat fournisseur requis) | Contrat avec un prestataire qualifié eIDAS requis. |
| `payroll` | planned | Paie et bulletins (logiciel de paie à connecter) | Export CSV des heures validées disponible. Aucun calcul de paie, aucune DSN. |
| `bank` | planned | Coordonnées bancaires | Volontairement non collectées : prévoir chiffrement dédié et accès restreint. |
| `expenses` | planned | Notes de frais et primes |  |
| `recruiting` | planned | Recrutement | Aucune décision automatisée ne sera permise. |
| `academy` | planned | RIPOSE ACADEMY |  |
| `sales` | planned | Gestion commerciale |  |
| `ai` | planned | RIPOSE AI | Aucun modèle connecté. Nécessite un contrat de sous-traitance, une AIPD et l’accord du fondateur. |
| `benefits` | planned | RIPOSE BENEFITS et CARE | Contrats partenaires requis. |
| `sso` | planned | Connexion unique d’entreprise (SSO) | Accès au fournisseur d’identité requis. |
| `retention` | planned | Archivage et anonymisation automatiques | Durées à faire valider par un juriste ou DPO. |
| `antivirus` | planned | Analyse antivirus des fichiers | Service d’analyse à choisir. |
