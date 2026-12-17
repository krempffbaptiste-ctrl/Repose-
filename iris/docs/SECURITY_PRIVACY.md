# IRIS VISION AI — Sécurité et confidentialité

## Principes

1. **Les photos appartiennent à l'utilisateur.** Aucune photo n'est utilisée pour entraîner un modèle.
   Le consentement `allow_training_use` est enregistré mais sans effet : aucun programme d'entraînement n'existe.
2. **Local d'abord.** Tous les moteurs par défaut tournent sur le serveur IRIS. L'envoi d'une image à un
   tiers (Anthropic) exige **deux** conditions : une clé configurée par l'administrateur **et** le
   consentement explicite de l'utilisateur (désactivé par défaut).
3. **Pas de biométrie.** Aucune reconnaissance d'identité, aucune déduction d'âge, d'origine, de santé,
   d'orientation, d'opinions ou d'autres caractéristiques sensibles. Les personnes détectées sont des
   « silhouettes ». Le modèle cloud a l'interdiction explicite d'identifier quiconque.
4. **Rien n'est simulé.** Un moteur indisponible est signalé, jamais remplacé par un faux résultat.

## Mesures techniques

| Menace | Mesure |
|---|---|
| Vol de mot de passe | scrypt (n=2¹⁴, r=8, p=1, sel 16 octets), comparaison à temps constant, hash factice pour les e-mails inconnus (pas d'oracle temporel) |
| Vol de session | jeton aléatoire 256 bits, stocké en HMAC-SHA256 avec `IRIS_SECRET_KEY` ; cookie `HttpOnly`, `SameSite=Strict`, `Secure` en production ; expiration 7 jours ; révocation à la déconnexion |
| CSRF | SameSite=Strict + contrôle de l'en-tête `Origin` sur toute requête modifiante authentifiée par cookie |
| Accès aux données d'autrui | chaque requête filtre par propriétaire ; ressource d'un autre utilisateur = 404 (pas de fuite d'existence) |
| Force brute / abus | limites par IP (auth) **et par compte** (connexion), par utilisateur (import, analyse, assistant) |
| Usurpation d'IP | `X-Forwarded-For` ignoré sauf depuis des proxys explicitement approuvés (`IRIS_TRUSTED_PROXIES`) ; le Caddy du `docker-compose` réécrit l'en-tête |
| Fichiers malveillants | format déterminé par décodage réel (pas par l'extension ni le type MIME), JPEG/PNG/WebP seulement, taille max, nombre de pixels max (bombes de décompression), images animées refusées, réencodage des dérivés |
| Traversée de chemin | clés de stockage générées par le serveur ; vérification que le chemin résolu reste dans le dossier de données ; nom de fichier client réduit à son nom de base |
| XSS | React échappe tout ; rapport HTML avec `html.escape` partout et CSP stricte ; CSP globale (`default-src 'self'`, `frame-ancestors 'none'`) |
| Secrets | uniquement en variables d'environnement côté serveur ; aucune variable `NEXT_PUBLIC_` ; `.env` ignoré par git ; l'API refuse de démarrer en production sans secret ni cookies sécurisés |
| Journaux | méthode + gabarit de route + statut + durée ; jamais de corps, de nom de fichier, d'e-mail ou de contenu d'image |
| Traçabilité | `audit_logs` pour les actions sensibles |

## Données personnelles

| Donnée | Traitement |
|---|---|
| Position GPS | **retirée à l'import par défaut** ; si conservée, signalée dans l'interface avec un bouton de suppression |
| Autres EXIF (appareil, réglages, dates) | conservés pour l'analyse sauf si l'utilisateur choisit le retrait complet |
| Photos | stockées sur le serveur IRIS ; suppression immédiate des fichiers à la suppression de l'image ou du compte |
| Rétention | durée configurable par l'utilisateur ; purge automatique des photos expirées et de leurs analyses |
| IA cloud | image (redimensionnée) + mesures locales envoyées à Anthropic seulement avec consentement ; coût et modèle tracés par analyse |

Suppression du compte (`POST /api/auth/delete-account`, mot de passe requis) : toutes les lignes en
cascade et tous les fichiers de l'utilisateur.

## Points à traiter avant une mise en production avec des données réelles

- Chiffrement des fichiers au repos (aujourd'hui : chiffrement du disque/volume à assurer par l'hébergeur).
- Limiteur de débit partagé (Redis) si plusieurs instances.
- Politique de sauvegarde et de restauration de PostgreSQL et du volume `/data`.
- Analyse d'impact (RGPD) si des photos de personnes sont traitées à grande échelle ; registre des traitements ;
  accord de sous-traitance avec Anthropic si l'IA cloud est activée.
- Vérification des conditions de conservation des données côté Anthropic pour votre contrat.
- Revue de sécurité indépendante et test d'intrusion.
