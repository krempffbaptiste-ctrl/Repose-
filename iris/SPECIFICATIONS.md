# IRIS VISION AI — Spécifications (MVP)

Statut de chaque exigence : ✅ implémentée et testée · 🔑 implémentée, nécessite une clé API · ⏳ à venir
(voir [ROADMAP.md](ROADMAP.md)).

## 1. Parcours utilisateur

| # | Exigence | Statut | Vérification |
|---|---|---|---|
| U1 | Importer une ou plusieurs photos (glisser-déposer, sélecteur, appareil photo mobile) | ✅ | `test_upload_validation_and_metadata`, e2e |
| U2 | Choisir un mode d'analyse ou l'analyse générale | ✅ | `test_orchestrator_plans_and_skips`, e2e |
| U3 | Voir les détections apparaître progressivement | ✅ | progression par moteur, polling du studio |
| U4 | Superposer les informations sur la photo | ✅ | calque SVG aligné |
| U5 | Sélectionner un élément, voir méthode/confiance/sources/limites | ✅ | panneau Annotations |
| U6 | Interroger l'IA sur une zone | ✅ local / 🔑 cloud | `test_local_assistant_answers_from_measurements` |
| U7 | Modifier, déplacer, supprimer des annotations | ✅ | `test_annotations_crud_and_validation`, e2e |
| U8 | Comparer deux photos | ✅ | `test_compare_endpoint`, e2e |
| U9 | Exporter une photo enrichie | ✅ | export PNG |
| U10 | Générer un rapport professionnel | ✅ | rapport HTML, `test_report_is_escaped_html` |
| U11 | Conserver l'original et séparer les annotations | ✅ | `test_upload_validation_and_metadata` (original conservé, pixels identiques après retrait du GPS) |

## 2. Moteurs

| Moteur | Exigences couvertes | Statut |
|---|---|---|
| Photography | exposition (EV vs gris moyen), luminosité, contraste RMS, saturation/colorimétrie, balance des blancs (gris quasi neutres en Lab), netteté (Tenengrad par tuiles), bruit (Immerkær), profondeur de champ apparente, composition (saillance, tiers), symétrie, horizon et verticales, lignes directrices, point de fuite, histogrammes RVB/luminance, couleurs dominantes, zones écrêtées, conseils argumentés | ✅ |
| Recognition | 80 classes COCO, boîtes, contours (GrabCut), relations spatiales ; matériaux et scène via le modèle cloud | ✅ / 🔑 |
| Architecture | lignes, perspective, verticales ; **dimensions uniquement après calibration** ; aucune certification structurelle | ✅ / 🔑 |
| Sport | 33 points BlazePose, squelette, angles articulaires 2D, inclinaison du tronc ; observations, jamais de conclusion médicale | ✅ |
| Business | palette, texte, objets, composition ; logos/produits via le cloud | ✅ / 🔑 |
| Industry | comparaison à une référence (recalage ORB + homographie, SSIM), zones de différence, rapport | ✅ |
| Text | OCR multilingue (fra+eng par défaut), confiance par mot, caractères incertains signalés, traduction superposée | ✅ / 🔑 traduction |
| Explorer | lieux et repères possibles, toujours avec un niveau de certitude verbal | 🔑 |
| Science | comptage (Otsu + composantes connexes), aires, diamètres en unités calibrées, paramètres consignés | ✅ |

## 3. Annotation

- Types : boîte, polygone, point, flèche, ligne, angle, mesure, grille, carte de chaleur, zone
  surlignée, bulle, squelette. ✅
- Chaque annotation : identifiant, coordonnées normalisées, catégorie, titre, description,
  confiance interprétable, méthode, sources, limites. ✅
- Calques indépendants, catégories masquables, avant/après, alignement sous zoom/rotation/redimensionnement. ✅
- Import/export JSON (`iris-vision-annotations` v1). ✅

## 4. Assistant

- Portée : image entière ou zone. ✅
- Mode local : réponses calculées (couleurs, netteté, bruit, exposition, composition, texte, objets) sur la zone. ✅
- Mode cloud : image + recadrage de la zone + mesures locales + historique ; réponse structurée,
  annotations éventuelles (boîte/flèche/point) ramenées en coordonnées normalisées. 🔑
- Interdits (prompt système et instructions de mode) : inventer des détails, identifier une personne,
  déduire des caractéristiques sensibles, présenter un lieu incertain comme certain, certifier une
  structure, diagnostiquer. ✅

## 5. Exigences non fonctionnelles

| Exigence | Mise en œuvre |
|---|---|
| Authentification | scrypt, sessions aléatoires 256 bits, hash HMAC côté serveur, cookie HttpOnly/SameSite=Strict/Secure (prod) |
| Isolation | chaque requête filtre par `user_id` ; ressource d'autrui = 404 (`test_user_isolation`) |
| Limitation de débit | auth (IP et compte), import, analyse, assistant (`test_rate_limit_and_origin_check`) |
| CSRF | vérification d'`Origin` sur toute mutation par cookie + SameSite=Strict |
| Validation d'import | format décodé réel, taille, pixels (bombes de décompression), animations refusées |
| Journaux | méthode + gabarit de route + statut ; aucune donnée utilisateur ; actions sensibles dans `audit_logs` |
| Confidentialité | GPS retiré par défaut, suppression EXIF, rétention configurable, suppression du compte, aucun entraînement |
| Performance | voir [docs/PERFORMANCE_REPORT.md](docs/PERFORMANCE_REPORT.md) |
| i18n | FR/EN complets, parité vérifiée par test |

## 6. Critères d'acceptation du MVP

1. `pytest -q` (backend) et `npm run typecheck && npm test && npm run build` (frontend) passent.
2. Un utilisateur peut, sans clé API : créer un compte, importer, analyser en mode général, voir les
   annotations apparaître, en dessiner, mesurer après calibration, poser une question locale sur une
   zone, exporter PNG/JSON/rapport, comparer deux images, supprimer ses données.
3. Sans clé API, aucun écran ne présente un résultat d'IA cloud, et la raison est affichée.
4. Le rapport de performance est généré par `eval/run_benchmarks.py`.
