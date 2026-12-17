# IRIS VISION AI — Guide utilisateur

## 1. Premiers pas

1. **Créez un compte** (e-mail + mot de passe de 10 caractères minimum).
2. **Importez une photo** depuis le tableau de bord ou la bibliothèque : glisser-déposer, sélection de
   fichiers (jusqu'à 20) ou, sur mobile, le bouton appareil photo. Formats : JPEG, PNG, WebP.
   Par défaut, **la position GPS est retirée** à l'import (modifiable dans *Paramètres*).
3. Le **studio** s'ouvre sur la photo.

## 2. Le studio

```
┌──────────── barre : zoom · ajuster · pivoter · avant/après · importer JSON · exporter ────────────┐
│ Modes          │                                                    │ Résultats │ Annotations │ │
│ Options        │                 photo + calque d'annotations        │ Assistant │ Infos       │ │
│ Lancer         │                                                    │                           │ │
│ Outils         │                                                    │                           │ │
└────────────────┴────────────────────────────────────────────────────┴───────────────────────────┘
```

### Lancer une analyse

Choisissez un mode (ou *Analyse générale*), réglez les options éventuelles, puis **Lancer l'analyse**.
Les moteurs s'exécutent l'un après l'autre et leurs annotations apparaissent au fur et à mesure.
Si un moteur ne s'exécute pas (pas de clé API, pas d'image de référence, pas de texte détecté…),
la raison est affichée sous *Moteurs non exécutés*.

| Mode | À quoi il sert | Option |
|---|---|---|
| Analyse générale | vue d'ensemble : mesures photo, objets, contours, texte s'il y en a | seuil, traduction |
| Recognition | objets, contours, relations spatiales | seuil |
| Photography | qualité technique et composition, conseils | — |
| Architecture | lignes, perspective, verticales | seuil |
| Sport | squelette et angles articulaires 2D | seuil |
| Business | palette, texte, objets | seuil, traduction |
| Industry | différences avec une photo de référence | **image de référence** |
| Text | lecture du texte, mots incertains | traduction |
| Explorer | indices de lieu (IA cloud), toujours avec un niveau de certitude | — |
| Science | comptage d'objets, aires et diamètres | image de référence (facultative) |

### Outils (raccourcis)

| Outil | Touche | Usage |
|---|---|---|
| Sélection | V | cliquer une annotation, la déplacer ; poignées blanches pour déplacer un sommet |
| Main | H | déplacer la vue (aussi : Maj + glisser, ou glisser dans le vide en mode Sélection) |
| Encadré | B | glisser |
| Point | P | cliquer |
| Flèche, Ligne | A, L | glisser |
| Angle | G | trois clics : bras A, sommet, bras B |
| Polygone | O | cliquer les sommets, double-clic ou Entrée pour fermer, Échap pour annuler |
| Mesure | M | glisser : longueur en pixels, ou en unités réelles après calibration |
| Bulle | T | cliquer puis saisir le texte |
| Calibrer | K | tracer un segment sur un objet de longueur connue, puis saisir « 30 cm » |
| Zone | R | encadrer une zone puis poser une question à l'assistant |

Autres touches : molette = zoom autour du curseur, `+`/`-` = zoom, `0` = ajuster, Suppr = supprimer
l'annotation sélectionnée.

### Annotations

L'onglet **Annotations** liste les catégories (cliquez pour masquer/afficher), puis chaque annotation.
L'annotation sélectionnée montre sa **méthode**, sa **confiance** (et comment la lire), ses **sources**
et ses **limites**. Vous pouvez modifier le titre, la description, la catégorie et la couleur, la
masquer (œil), la supprimer ou vider tout son calque.

> Un « score du modèle » n'est pas une probabilité. Une certitude « verbale » vient du modèle de langage.

### Avant / après

Le bouton avant/après affiche un curseur : à gauche la photo originale, à droite la photo annotée.

### Assistant

Posez une question sur toute la photo ou, après avoir tracé une **zone** (outil R), sur cette zone.
- **Mode local** (par défaut) : réponses calculées à partir des mesures (couleurs, netteté, bruit,
  exposition, composition, texte, objets). Aucun modèle de langage.
- **Mode cloud** (si l'administrateur a configuré une clé et que vous l'avez autorisé dans *Paramètres*) :
  questions libres ; l'assistant peut ajouter des annotations. Il répond « non déterminable » plutôt que d'inventer.

### Exporter

Menu **Exporter** : image annotée (PNG, sans les catégories masquées), annotations (JSON), rapport
d'analyse (ouvrir ou télécharger en HTML ; imprimable en PDF depuis le navigateur), image originale.
**Importer** (icône flèche vers le haut) recharge un export JSON IRIS sur une autre photo.

## 3. Comparateur

*Comparateur* : choisissez une image A (référence) et une image B. IRIS affiche les mesures côte à côte,
la similarité structurelle (SSIM), la surface modifiée et les zones différentes superposées sur A.
Si les deux photos ne montrent pas la même scène, la carte de différences est signalée comme non interprétable.

## 4. Paramètres et confidentialité

- **Langue** de l'interface et des textes générés (FR/EN).
- **Retrait GPS** et **retrait de toutes les métadonnées** à l'import.
- **IA cloud** : désactivée par défaut ; grisée si le serveur n'a pas de clé.
- **Conservation** : nombre de jours après lequel les photos sont supprimées automatiquement.
- **Offres** : hypothèses de travail, aucun paiement n'est activé.
- **Supprimer mon compte** : supprime définitivement le compte, les photos, analyses et annotations.

Dans l'onglet **Infos** du studio, vous pouvez retirer après coup le GPS ou toutes les métadonnées de
l'original stocké.
