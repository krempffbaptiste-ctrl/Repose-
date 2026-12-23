# RIPOSE · Univers de marque et identité d'entreprise

> RIPOSE : un lieu où l'on prend soin des personnes, où l'on respecte celles qui travaillent et où chacun contribue à quelque chose de plus grand.

RIPOSE est un projet : aucun lieu n'est ouvert, aucun partenaire n'est signé, aucun avantage n'est acquis. Chaque mesure porte un statut : **obligation légale**, **engagement contractuel** (aucun à ce jour), **règle de conduite**, **projet pilote** ou **intention**.

## Livrables

| N° | Demande | Fichier |
|---|---|---|
| 1 | Brand book | `01_Brand_book.pdf` |
| 2 | Manifeste de marque | `02_Manifeste_de_marque.pdf` |
| 3 | Charte morale | `03_Charte_morale.docx` |
| 4 | Charte technique | `04_Charte_technique.docx` |
| 5 | Livret d'accueil et guide d'intégration | `05_Livret_accueil_salarie.docx` |
| 6 | Dossier de recrutement, 12 fiches métiers | `06_Dossier_recrutement.docx` |
| 7 | Présentation aux futurs directeurs | `07_Presentation_directeurs.pptx` |
| 8 | Présentation aux agents de sécurité | `08_Presentation_agents_securite.pptx` |
| 9 | Organigramme évolutif | `09_Organigramme_evolutif.pptx` |
| 10 | Guide de management et charte managériale | `10_Guide_management.docx` |
| 11 | Présentation institutionnelle | `11_Presentation_institutionnelle.pptx` |
| 12 | Modèles de communication interne pour Canva | `12_Modeles_Canva_A4.pptx`, `12_Modeles_Canva_ecran.pptx` |
| 13 | Affiches des magasins, A2 | `13_Affiches_magasins_A2.pdf` |
| 14 | Maquette architecturale RIPOSE STORE | `14_Maquette_architecturale_A3.pdf`, `14_Maquette_3D_interactive.html` |
| 15 | Programme annuel d'événements et de séminaires | `15_Programme_annuel.docx` |
| + | Politique de sécurité | `16_Politique_securite.docx` |
| + | Les 8 programmes internes | `17_Programmes_internes.docx` |

Logos, pictogrammes et images : `assets/`.

Modèles Canva : les 8 modèles A4 ont été recréés dans le Canva du fondateur. Les 5 modèles écran restent à importer depuis `12_Modeles_Canva_ecran.pptx`.

## À valider avant usage

- **Droit du travail** : relecture par un avocat de tous les documents RH. Des règles disciplinaires ou de sécurité ne s'imposent qu'après la procédure du règlement intérieur.
- **Sécurité privée** : surveillance confiée uniquement à des personnes et entreprises autorisées. Vérifier les textes en vigueur.
- **Architecture** : la maquette est une intention. Architecte, bureau de contrôle, accessibilité et sécurité incendie restent à consulter.
- **Marque** : aucune recherche d'antériorité n'a été faite sur RIPOSE et les noms dérivés (INPI, EUIPO, OMPI).
- **Impression** : épreuve CMJN avant tout tirage. L'affiche de sécurité s'adapte à chaque site.
- **Plateforme** : l'application utilise la palette de ce brand book depuis décembre 2026 (`src/app/globals.css`).

## Régénérer

Sources dans `_source/`. Textes : `content/*.md` puis `build_docx.js`. Présentations : `decks.js`, `canva.js`. PDF : `html/*.py` puis `shot.js`. Magasin 3D : `store3d.py` (Blender `bpy`), `covers.js`, `crops.py`, `build_viewer.py`. Site vitrine : `site/` (à ouvrir avec un petit serveur local), images et vidéos par `film.py` puis `film_interp.py`. Les récits du site sont des personnages fictifs, pas des avis clients.
