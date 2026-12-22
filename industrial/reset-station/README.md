# RIPOSE RESET STATION, First Edition

Dossier de conception d'une station de change textile pliable, à remettre à un atelier pour un premier prototype. Révision A.

**Rien n'a encore été cousu, soudé, pesé ni essayé.** Chaque valeur est un relevé de vendeur, un calcul ou une hypothèse, signalé comme tel. Aucun essai, certificat, partenaire ou prix de vente n'est revendiqué.

## Par où commencer

| Besoin | Fichier |
|:--|:--|
| Tout avoir en un fichier | `out/dossier/RESET-STATION_Dossier-complet.pdf` (dossier, rendus, patrons 1:1, fichiers joints) |
| Tout lire | `out/dossier/RESET-STATION_Dossier-technique.pdf` |
| Envoyer à un atelier, sans budget ni prix | `out/dossier/RESET-STATION_Dossier-atelier.pdf` |
| Couper | `out/dxf/` (1:1, mm) ou `out/plans/RESET-STATION_Patrons_echelle-1-1.pdf` |
| Assembler, contrôler | `out/plans/RESET-STATION_Plans_A3.pdf` |
| Chiffrer | `out/nomenclature/RESET-STATION_Nomenclature.xlsx` (et `.csv`) |
| Vérifier l'encombrement | `out/cad/*.step` ; pièce imprimée et gabarits en STL et 3MF |
| Montrer | `out/renders/*.png`, versions repérées dans `out/renders/reperes/` |

## Écarts avec la demande initiale

- Pochette propre : 270 x 250 mm au lieu de 300 x 250. À 300 mm, la station pliée mesurerait environ 320 mm.
- Sac humide garni : transporté à part. Garni, il fait 90 mm d'épaisseur et n'entre pas dans 80 mm.
- Zip : déperlant, non étanche. Adhérence : à démontrer avant toute mention « antiglisse ».

## Régénérer

```bash
pip install -r requirements.txt      # Python 3.13 ; Node.js + Playwright pour le PDF, LibreOffice conseillé
cd engine
python build_all.py                  # tout sauf les rendus
python build_all.py --rendus         # avec les rendus Cycles, plus d'une heure sur 4 cœurs
```

Toutes les cotes sont dans `engine/params.py`, les textes et tableaux dans `engine/content.py`. `engine/check.py` relit les fichiers produits et signale tout écart.

## Limites

- Les STEP représentent des volumes textiles simplifiés. Pour couper, seuls les DXF et les patrons font foi.
- Équivalences Pantone proposées sans nuancier, normes citées de mémoire : à vérifier.
- `ENV_RS-16` et `ENV_RS-23` sont des enveloppes d'encombrement, pas les pièces du commerce.

## Crédits des rendus

Poly Haven (CC0) : bell_park_pier, weathered_planks. « Materials Variants Shoe », Shopify et Khronos Group, CC BY 4.0, couleurs modifiées. Police Inter (OFL).
