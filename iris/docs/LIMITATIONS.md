# IRIS VISION AI — Limites connues

## Ce que les résultats signifient

- **Les scores de détection ne sont pas des probabilités.** `confidence_kind = model_score` : un score
  de 0,8 ne signifie pas « 80 % de chances ». Aucune calibration n'a été mesurée (voir le rapport de performance).
- **Les certitudes du modèle cloud sont verbales** (`confidence_kind = verbal`, aucune valeur numérique) :
  elles reflètent l'expression du modèle, pas une probabilité mesurée.
- **Les mesures photographiques sont des heuristiques** documentées (seuils dans `photography.THRESHOLDS`
  et dans chaque rapport). « Nette », « floue », « équilibrée » sont des catégories calibrées sur des
  images synthétiques, pas un jugement esthétique.
- **Dimensions :** sans calibration, toutes les longueurs sont en pixels. Une calibration n'est valable
  que dans le plan de l'objet de référence : la perspective fausse les mesures ailleurs dans l'image.
- **Angles de pose :** 2D, dans le plan de l'image. L'orientation du corps et la perspective les déforment.
  Ce ne sont jamais des évaluations médicales ou biomécaniques.
- **Architecture :** IRIS ne certifie jamais la sécurité d'une structure.
- **Explorer :** un lieu est toujours présenté comme une hypothèse avec un niveau de certitude.

## Limites techniques

| Domaine | Limite |
|---|---|
| Détection | 80 classes COCO uniquement en local ; petits objets (< ~16 px à 640 px) souvent manqués ; YOLOX-S est un modèle léger |
| Contours | GrabCut est classique (couleur) : échoue sur fond et objet de couleurs proches ; un contour par boîte |
| Pose | une personne par boîte détectée ; personnes très occultées ou très petites non traitées |
| OCR | texte imprimé ; manuscrit, texte fortement incliné ou stylisé mal reconnu (robustesse mesurée seulement jusqu'à 3°) ; langues limitées à celles installées (fra, eng par défaut) |
| Comparaison | suppose la même scène (recalage par homographie) ; échoue si le point de vue change fortement ; les changements d'éclairage locaux (ombres) peuvent créer des zones |
| Comptage | objets contrastés sur fond uniforme ; objets qui se touchent fusionnés |
| Horizon | plage de conception ±10° ; au-delà, la ligne est classée « oblique » |
| Similarité | descripteur couleur/texture : « visuellement proche », pas « même sujet » |
| Performance | CPU uniquement ; une analyse générale prend ~1 à 4 s selon l'image (voir rapport) |
| Exécution | tâches en processus (ThreadPool) : une analyse en cours est perdue si l'API redémarre (elle reste « en cours » ; relancez-la) |
| Débit | limiteur en mémoire : ne protège qu'une instance |
| Formats | JPEG, PNG, WebP (fixes) ; pas de HEIC/RAW/TIFF ; 25 Mo et 60 Mpx par défaut |
| Rapport | HTML autonome (pas de PDF serveur) |

## Limites d'évaluation

Le rapport de performance repose surtout sur des **images générées** : il mesure le comportement des
moteurs dans des conditions contrôlées, pas leur exactitude sur des photos réelles variées. Non mesuré :
exactitude de la détection sur données annotées (harnais COCO fourni), IoU de segmentation, PCK de pose,
taux d'hallucination du modèle cloud à grande échelle.
