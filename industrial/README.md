# RIPOSE Industrial Engineering — dossier de préconception BEC × RIPOSE

> DOCUMENT CONFIDENTIEL — RIPOSE — DOSSIER DE PRÉCONCEPTION DESTINÉ À BEC — NON LIBÉRÉ POUR FABRICATION

Ce dossier est généré à partir d'**un modèle paramétrique unique**. Plans, CAO, nomenclatures, calculs, coûts et PDF en sont tous dérivés : un seul endroit à modifier pour que tout reste cohérent.

Tout chiffre est une **hypothèse** ou un **calcul préliminaire** tant qu'il n'a pas été validé par BEC ou par un spécialiste. Aucune certification, aucun résultat d'essai et aucun partenariat ne sont revendiqués. Les coûts sont des objectifs internes, pas des devis.

## Régénérer l'ensemble

```bash
pip install ezdxf cadquery openpyxl   # + pandoc, Node.js et Playwright (Chromium)
cd industrial/engine
python3 build_all.py        # plans SVG/DXF, rendus, CAO, Excel, PDF 01–14, jeu de plans A3
```

Une seule partie : `python3 build_docs.py PDF05 PDF10`, `python3 xlsx_out.py`, `python3 cad.py`, `python3 plans_pdf.py`.

## Structure

| Dossier | Contenu |
|:--|:--|
| `engine/geom.py` | Modèle géométrique source (repère, composants, zones de maintenance, contrôles) |
| `engine/calc.py` | Thermique, ventilation CO₂, acoustique, neige, vent, énergie, masses, coûts, TCO |
| `engine/draw.py`, `render.py`, `cad.py` | Plans A3 (SVG + DXF), rendus schématiques, STEP / STL / OpenSCAD / macro FreeCAD |
| `engine/clash.py` | Détection automatique des collisions entre composants |
| `engine/reg_*.py` | Registres : exigences, risques/AMDEC, essais FAT/SAT, maintenance, fabrication, décisions, données manquantes |
| `engine/tables.py`, `build_docs.py` | Tableaux calculés injectés dans les sources Markdown → HTML → PDF |
| `docs_src/` | Sources des PDF 01 à 14 (marqueurs `{{T:table}}`, `{{V:expr}}`, `{{IMG:…}}`) |
| `out/pdf/` | RIP-BEC-01 à RIP-BEC-14 |
| `out/plans/` | Jeu de plans A3 vectoriel (PDF) + SVG + DXF (20 plans par modèle) |
| `out/cad/` | STEP AP214, STL 1:1, maquettes STL 1:20, `.scad`, `.FCMacro` |
| `out/excel/` | Nomenclature, chiffrage, exigences et traçabilité, risques, essais et maintenance, décisions et données manquantes, planning |
| `out/renders/` | 18 rendus schématiques R01–R18 (cohérents avec la géométrie, pas photoréalistes) |

`out/_html/` et `out/plans/png/` sont des fichiers intermédiaires et ne sont pas versionnés.

## Limites connues

- Les PDF et visuels RIPOSE annoncés dans la demande n'ont pas été reçus (donnée manquante DM-01).
- Les rendus sont schématiques. Le fichier natif `.FCStd` n'est pas produit : on obtient le modèle FreeCAD en exécutant la macro `.FCMacro` fournie.
- Les points non résolus, les décisions à prendre avec BEC et les données manquantes sont listés dans le PDF 14 et dans le classeur `Decisions_et_donnees_manquantes.xlsx`.
