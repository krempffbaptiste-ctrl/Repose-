"""Contenu commun au classeur et au dossier : gamme, essais, risques, budget, couleurs, fournisseurs, sources.
Statut des chiffres : R = relevé public fournisseur, C = calcul, H = hypothèse à confirmer."""
from params import *

# ------------------------------------------------------------------ gamme (numéros = étapes du plan RS-PL-15)
# n, opération, pièces, machine / outillage, couture, min prototype, min série (hypothèses), contrôle
OPS = [
 (0, "Couper", "toutes", "Lame rotative, fer à couper, règle", "", 75, 12, "Cotes à ± 1,5 mm, enduction sans rayure"),
 (1, "Préparer la semelle", "RS-01", "Gabarits, stylo effaçable", "", 35, 4, "Plis et positions tracés sur les deux faces"),
 (2, "Sangles, passants, poignée", "RS-22, 24, 25, 26, 05", "Plate double entraînement, zigzag", "S3, S4", 40, 6, "Ouverture utile du passant 26 mm"),
 (3, "Surface de change et bandes", "RS-02, RS-03", "Plate double entraînement", "S1", 30, 5, "Aucun pli sous le tapis"),
 (4, "Barrette", "RS-04", "Plate double entraînement", "S2", 12, 2, "Bord de RS-02 couvert de 10 mm au moins"),
 (5, "Étancher sangles et passants", "RS-29", "Fer ou air chaud, presse", "", 20, 3, "Bande pleine, sans bulle ni bord levé"),
 (6, "Pochette B à plat", "RS-07, 08, 09, 30", "Plate, pied à glissière", "S5, S6", 60, 9, "Zip sans vague, 246 mm d'ouverture"),
 (7, "Caisson B", "RS-06, 28", "Plate, guide bordeur", "", 30, 5, "Dos TPU vers l'intérieur"),
 (8, "Rangement D", "RS-10, 11, 14, 15, 16, 28", "Plate, guide bordeur", "", 50, 8, "Calibre téléphone 165 x 80 x 12 passe dans D1"),
 (9, "Rabat D", "RS-12, 13, 28", "Plate, guide bordeur", "", 20, 4, "Recouvrement de 55 mm"),
 (10, "Poser B, D, rabat, pattes", "RS-07, 11, 12, 21, 16, 29", "Plate double entraînement, fer", "S7", 55, 8, "Piqûre dans le rabat, bande RS-29 sur S7"),
 (11, "Border le pourtour", "RS-27, 31", "Plate, guide bordeur 25 mm", "S10", 35, 6, "Angles R25 sans fronce, bord couvert deux faces"),
 (12, "Sac humide, hors station", "RS-17, 18, 19, 20, 23", "Barre chauffante ou HF, plate", "S8, S9", 65, 10, "Éprouvettes de soudure avant la pièce"),
 (13, "Finir et contrôler", "RS-16, 30, 32", "Presse à transfert, balance, gabarits", "", 25, 5, "Fiche de contrôle remplie"),
]
T_PROTO, T_SERIE = sum(o[5] for o in OPS), sum(o[6] for o in OPS)
RATE_PROTO, RATE_SERIE = 50, 38          # €/h TTC prototype ; €/h HT série (hypothèses)

MACHINES = [
 ("Machine plate à double ou triple entraînement", "Assemblage enduit + microfibre + sangle", "Indispensable"),
 ("Pied téflon et aiguilles pointe fine 80, 90, 100", "Éviter que le TPU colle au pied, limiter la perforation", "Indispensable"),
 ("Machine zigzag ou à points d'arrêt", "Passants RS-25, sangles RS-22 et RS-26", "Indispensable (zigzag suffisant au prototype)"),
 ("Guide bordeur 25 mm plié", "RS-27 et RS-28", "Recommandé, sinon pose en deux temps"),
 ("Barre chauffante, air chaud ou haute fréquence", "Soudure S8 du sac humide, bande RS-29", "Fer domestique possible au prototype après essais"),
 ("Presse à transfert", "Logos RS-30", "Fer et presse manuelle possibles au prototype"),
]

DIFF = [
 ("Le TPU accroche sous le pied et sur la griffe", "Pied téflon, papier de soie à déchirer, double entraînement"),
 ("Chaque trou d'aiguille dans un enduit est définitif", "Pas d'épingles, pinces textiles ; décousage interdit sur RS-06, RS-10 et RS-17"),
 ("Le tapis se décale sur l'enduit", "Bâtir RS-02 au ruban double face soluble de 6 mm, dans la marge"),
 ("Angles R25 bordés", "Gabarit GAB-01, border sans tendre le gros-grain en courbe"),
 ("Angles boxés de RS-07", "Cranter à 2 mm maximum, coudre dans l'ordre fond puis côtés"),
 ("Fenêtre de soudure étroite", "Dix éprouvettes sur chute avant RS-17, noter température, durée et pression"),
]

# ------------------------------------------------------------------ essais
# id, essai, méthode atelier, critère interne (hypothèse), référence pour un essai en laboratoire, étape
TESTS = [
 ("E-01", "Pliage et encombrement", "10 pliages complets à vide, puis 3 avec 2,1 L de vêtements dans B. Mesure au gabarit intérieur.", "Passe dans 300 x 200 x 80 mm à chaque fois", "", "P0, P1"),
 ("E-02", "Volume utile", "Remplir B de billes de calage, C d'eau, sans déformer. Mesurer au verre doseur.", "B : 2,0 L au moins. C : 3,5 L au moins", "", "P1"),
 ("E-03", "Tenue de la soudure", "5 bandes de 25 mm soudées, tirées en pelage au peson.", "40 N par bande au moins, rupture hors du joint", "ISO 13934-1, ISO 13935 (tissu, coutures)", "Avant P1"),
 ("E-04", "Étanchéité du sac humide", "1 L d'eau colorée, 3 tours, boucle fermée. 15 min sur chaque face, sur papier absorbant.", "Aucune goutte", "ISO 811 (tissu, colonne d'eau)", "P1"),
 ("E-05", "Barrière au sol humide", "Poser la station sur une éponge saturée, 75 kg pendant 10 min, papier dans B et D.", "Papier sec dans B et D. Zone A : relevé pour information", "ISO 811 ; ISO 4920 (déperlance)", "P1"),
 ("E-06", "Lavage et retrait", "5 cycles à 30 °C, zip fermé, séchage à l'air. Mesurer avant et après 3 et 5 cycles.", "Retrait de 2 % au plus, aucun décollement", "ISO 6330", "Matières, puis P1"),
 ("E-07", "Tenue des attaches", "Charge statique 1 min : poignée 150 N, chaque patte RS-21 60 N, anneau du sac 150 N.", "Aucun fil rompu ni tissu déchiré", "ISO 13935", "P1"),
 ("E-08", "Cycles des fermetures", "500 cycles sangles, zip et boucle, dont 100 mouillés et sablés.", "Fonctionnent encore, accroche conservée", "", "P2"),
 ("E-09", "Adhérence au sol", "Traction horizontale au peson, lest de 20 kg, sur carrelage, bois et béton, secs et mouillés. Comparer à la même station sans RS-03.", "Gain mesurable sur sol mouillé. Aucune allégation antiglisse avant un essai en laboratoire", "EN 16165 (annexe A pieds nus, annexe C pendule)", "P1, puis laboratoire"),
 ("E-10", "Abrasion de la face sol", "100 poses, avec torsion du pied, sur béton. Photo du logo, des picots et de l'enduit toutes les 25 poses.", "Pas de trou, logo lisible", "ISO 12947 (Martindale), ISO 5470-1 (Taber)", "P1"),
 ("E-11", "Contamination croisée", "Colorant alimentaire sur la face sol et sous le sac humide, 10 pliages, linge blanc dans B.", "Linge intact. Trace admise sur la face supérieure du tapis, à droite seulement", "", "P1"),
 ("E-12", "Prise en main", "8 personnes, mains mouillées puis gantées : ouvrir, clipser le sac, plier, porter.", "Ouverture en 15 s, pliage en 45 s, main gantée dans la poignée", "", "P1"),
 ("E-13", "Séchage", "Mouiller à saturation, égoutter 5 min, suspendre à 20 °C, peser toutes les heures.", "Masse sèche + 5 % en 12 h", "", "P1"),
 ("E-14", "Solidité des couleurs", "Linge blanc mouillé pressé 12 h sur chaque matière.", "Aucun transfert visible", "ISO 105 : E02 eau de mer, E03 eau chlorée, X12 frottement, B02 lumière", "Matières"),
 ("E-15", "Conformité documentaire", "Recueillir fiches techniques, déclarations REACH et absence de PFAS ajoutés, composition fibre.", "Dossier complet avant toute vente", "Règlements (UE) 2023/988, 1007/2011, REACH", "Avant série"),
]

# ------------------------------------------------------------------ AMDEC : zone, défaut, cause, effet, S, O, D (1-5), correction déjà intégrée, risque restant
FMEA = [
 ("Pliage", "Pochette de 300 mm plus large que le panneau central", "Cote du cahier des charges", "Station pliée à 320 mm env.", 4, 5, 1, "Pochette ramenée à 270 mm avec soufflet de 50 mm", "Volume utile à mesurer (E-02)"),
 ("Pliage", "Épaisseur plus forte que prévu", "Foisonnement réel des bordures croisées", "Sangles trop courtes, tenue médiocre", 3, 3, 2, "Sangles réglables de 30 à 105 mm", "Mesurer sur maquette P0 (E-01)"),
 ("Pliage", "Téléphone laissé dans D1", "Pli y = 475 au travers du compartiment", "Écran cassé", 5, 3, 2, "Consigne au pliage et sur l'étiquette", "V2 : déplacer D1 entre deux plis"),
 ("Étanchéité", "Fuite aux piqûres de la semelle", "Trous d'aiguille", "Pochette B humide", 4, 4, 3, "Bande RS-29 sous B et D, caissons à dos séparé", "Zone A non étanche aux coutures, assumé"),
 ("Étanchéité", "Fuite à la soudure du sac", "Réglage, pli dans la marge", "Eau dans le sac de sport", 4, 3, 2, "Marge de 12 mm, aucune piqûre dans le volume", "Éprouvettes E-03, contrôle E-04 à 100 %"),
 ("Étanchéité", "Eau par l'embouchure", "Moins de 3 tours, sac trop plein", "Gouttes en transport", 3, 3, 3, "Hauteur utile et zone d'enroulement distinctes", "Marquer la limite de remplissage en V2"),
 ("Hygiène", "Face sol contre surface propre", "Pliage dans le mauvais ordre", "Tapis sali, vêtements protégés", 3, 3, 3, "Ordre gauche, droite, puis enroulement ; B ne touche que le dessus de D", "Tiers droit du tapis touché par l'envers de D : à essuyer"),
 ("Hygiène", "Sac humide rangé non rincé", "Usage", "Odeurs, moisissure", 3, 4, 3, "Sac amovible et retournable", "Consigne d'entretien, E-13"),
 ("Hygiène", "Capillarité du tapis vers B et D", "Microfibre gorgée d'eau", "Bas des pochettes mouillé", 3, 4, 2, "Barrette RS-04 et 15 mm de TPU nu avant B", "E-05"),
 ("Couture", "Surépaisseur au bord arrière", "Sangle, renfort, dos, rabat et bordure superposés", "Points sautés, aiguille cassée", 3, 4, 2, "Sangles décalées à x = 310 et 490, hors rabats de pochette", "Aiguille 100, passer à la main au volant"),
 ("Couture", "Arrachement des sangles", "Traction sur 1 seule épaisseur", "Perte de la fermeture", 4, 2, 2, "Renfort RS-05 et X-box", "E-07"),
 ("Nettoyage", "Sable dans le zip et les compartiments", "Usage plage et trail", "Blocage du curseur", 3, 4, 2, "Zip inversé enduit, compartiments ouverts en haut", "E-08 avec sable"),
 ("Ergonomie", "Sac humide garni empiète sur le tapis", "Longueur utile de 350 mm couchée", "Surface d'appui réduite à droite (env. 185 x 120 mm)", 2, 5, 1, "Sac décliquable en deux mousquetons", "Accepté : le décrocher pour utiliser toute la surface"),
 ("Sécurité", "Glissade sur sol mouillé", "Bandes insuffisantes ou encrassées", "Chute", 5, 3, 4, "Deux bandes de 760 x 60 mm sous la zone d'appui", "Aucune allégation avant EN 16165 (E-09)"),
 ("Sécurité", "Trébuchement sur sangles ou bord", "Sangles libres de 300 mm à l'arrière", "Chute", 4, 2, 2, "Sangles côté opposé à l'utilisateur, boucles molles", "V2 : les replier sous un passant"),
]

CORR = [  # cahier des charges -> rév. A
 ("Pochette propre", "300 x 250 mm", "270 x 250 mm, soufflet 50 mm", "300 mm ne tient pas dans un panneau de 284 mm. Plié : 320 mm au lieu de 290 mm."),
 ("Hauteur maximale de pochette", "à déterminer", "50 mm", "Au-delà, la station garnie approche la limite de 80 mm."),
 ("Pliage", "non défini", "3 x 4 panneaux inégaux", "La grille 3 x 4 passe avec 10 mm de marge en longueur et 29 mm en largeur."),
 ("Sac humide", "intégré à la station pliée", "plié vide, transporté à part une fois garni", "Garni, il mesure 90 mm d'épaisseur : il ne peut pas entrer dans 80 mm."),
 ("Fermeture", "à définir", "2 sangles auto-agrippantes", "Une boucle rigide serait placée sous le pied quand la station est ouverte."),
 ("Zip", "« étanche »", "zip enduit déperlant", "Le fabricant décrit cette famille comme très déperlante, pas comme étanche."),
]

# ------------------------------------------------------------------ matériaux comparés
# famille, nom exact, ép., g/m², résistance visée, abrasion, eau, nettoyage, durée de vie estimée + validation, prix, fournisseurs, décision
MATCOMP = [
 ("Semelle", "M1. Nylon 210D taffetas, TPU 1 face", "0,28 (H)", "275 (R)", "Traction 800 N / 5 cm (cible)", "Bonne (attendue)", "Barrière tant que non percé", "Éponge, 30 °C", "3 ans à 100 sorties/an. E-10, E-06", "12,60 (R)", "extremtextil (71100)", "Retenu"),
 ("Semelle", "Nylon 420D environ, TPU, 450 g/m²", "0,45 (H)", "450 (R)", "Supérieure (attendue)", "Très bonne (attendue)", "plus de 5 000 mm (vendeur)", "Éponge, 30 °C", "5 ans. E-10", "21,30 (R)", "extremtextil", "Variante renforcée, + 92 g"),
 ("Semelle", "Polyester 300D environ, TPU", "0,40 (H)", "350 (H)", "Comparable au nylon", "Bonne (attendue)", "Barrière", "30 °C", "3 à 5 ans", "à chiffrer", "à consulter", "Alternative série : moins de reprise d'eau"),
 ("Pochettes, sac", "M3. Nylon 70D taffetas, TPU 1 face", "0,17 (H)", "170 (R)", "Traction 400 N / 5 cm (cible)", "Moyenne", "plus de 15 000 mm (vendeur)", "Retournable, 30 °C", "2 à 3 ans. E-03, E-04", "8,78 (R)", "extremtextil", "Retenu"),
 ("Pochettes, sac", "Nylon ripstop 40D, TPU", "0,08 (H)", "70 (R)", "Faible, arrêt de déchirure", "Faible", "10 000 mm (vendeur)", "30 °C", "1 à 2 ans", "à relever", "extremtextil", "Écarté : trop fin au contact du sol"),
 ("Tapis", "M2. Microfibre suédée 80 % PES / 20 % PA", "0,70 (H)", "200 (H)", "Non structurelle", "Moyenne", "Absorbe, sèche vite", "30 °C sans adoucissant", "2 ans. E-06, E-13", "15,00 (H)", "grossistes microfibre, à consulter", "Retenu"),
 ("Tapis", "Mesh polyester 3D respirant", "3,00 (H)", "250 (H)", "Non structurelle", "Moyenne", "Laisse passer l'eau", "30 °C", "2 ans", "8 à 15 (H)", "à consulter", "Écarté : 12 couches de 3 mm = 36 mm au pliage, retient le sable"),
 ("Adhérence", "M4. Toile polyester à picots PVC ou silicone", "0,90 (H)", "300 (H)", "Non structurelle", "À mesurer", "Insensible", "Éponge", "2 ans. E-09, E-10", "22,00 (H)", "Hoffmann, Eastex (exemples)", "Retenu, silicone préféré"),
 ("Adhérence", "Enduction antiglisse directe sur M1", "0,2 à 0,5 (H)", "s. o.", "s. o.", "À mesurer", "Insensible", "Éponge", "inconnue", "minimum de série", "enducteurs, à consulter", "Reporté à la V2"),
 ("Sangles", "T2. Sangle polyester 20 mm", "1,20 (H)", "14 g/m (H)", "Rupture 2 000 N (cible)", "Bonne", "Sèche vite", "30 °C", "5 ans. E-07", "0,95 €/m (H)", "merceries techniques", "Retenu : moins d'allongement humide que le PA"),
 ("Bordures", "T1. Gros-grain polyester 25 mm", "0,50 (H)", "9 g/m (H)", "s. o.", "Moyenne", "Sèche vite", "30 °C", "2 ans. E-10", "0,90 €/m (H)", "Tissens (galon français)", "Retenu"),
 ("Fermeture", "T3 / T4. Auto-agrippant à coudre 20 mm", "1,2 / 1,4 (H)", "7 / 6 g/m (H)", "Cisaillement selon recouvrement", "5 000 cycles à demander", "Accroche réduite mouillé", "Fermer avant lavage", "2 à 3 ans. E-08", "1,40 €/m (H)", "Velcro, Aplix (marques à consulter)", "Retenu"),
 ("Zip", "Z1. Spirale n° 5 inversée, film PU", "1,50 (H)", "26 g/m (R)", "Selon fiche fabricant", "Moyenne", "Très déperlant, pas étanche", "Fermer, ne pas repasser", "3 ans. E-08", "10,90 €/m (R)", "YKK AquaGuard via extremtextil", "Retenu"),
]

PANTONE = [  # rôle, hex, référence proposée
 ("Bleu nuit", "navy", "2767 C (à comparer à 539 C)"), ("Bleu glacier", "ice", "656 C"), ("Blanc", "white", "Blanc optique, sans référence C"), ("Anthracite", "anthracite", "426 C"),
 ("Noir", "black", "Black 6 C"), ("Gris foncé", "darkgrey", "447 C"), ("Gris moyen", "midgrey", "431 C"), ("Gris clair", "lightgrey", "428 C"),
]
FINISH = [("Semelle et sac", "Taffetas mat, brillance à éviter sur la face visible"), ("Tapis", "Suédé court, uni"), ("Pochette", "Taffetas fin mat, TPU côté intérieur"), ("Bordures et sangles", "Gros-grain et sangle mats, ton sur ton"), ("Logo", "Transfert PU mat, mot RIPOSE seul, 110 mm dehors et 70 mm sur la pochette")]

# ------------------------------------------------------------------ budget prototype (€ TTC) : poste, détail, qté, unité, PU, origine, repli
BUDGET_M = [
 ("M1 semelle", "Nylon 210D TPU, laize 1500", 1.5, "m", 18.90, "R", "besoin calculé 0,67 m ; le reste sert aux essais"),
 ("M3 pochettes et sac", "Nylon 70D TPU, laize 1470, 3 coloris", 2.0, "m", 12.90, "R", "besoin calculé 0,55 m ; 1 seul coloris en repli"),
 ("M2 tapis", "Microfibre 200 g/m²", 1.0, "m", 21.90, "R", "besoin calculé 0,41 m"),
 ("M4 adhérence", "Toile à picots, laize 1400", 0.5, "m", 30.80, "H", "sous-tapis antidérapant découpé en repli"),
 ("T1 gros-grain 25", "Noir ou anthracite", 8, "m", 0.90, "H", ""),
 ("T2 sangle 20", "Polyester", 3, "m", 0.95, "H", ""),
 ("T3 + T4 auto-agrippant 20", "1 m de chaque face", 2, "m", 1.40, "H", ""),
 ("T5 bande TPU 20", "Thermocollante", 5, "m", 1.80, "H", ""),
 ("Z1 zip", "Chaîne n° 5 enduite", 0.5, "m", 10.90, "R", ""),
 ("Z1 curseur", "Réversible n° 5", 1, "u", 2.20, "R", ""),
 ("P1 boucle 20", "Dégrafable", 2, "u", 0.80, "R", "1 de rechange"),
 ("P2 mousqueton 20", "Acétal", 4, "u", 1.00, "H", "1 de rechange"),
 ("X1 transferts logo", "Petite planche", 1, "lot", 25.00, "H", "report possible : pas de logo au P1"),
 ("X2 étiquettes", "Petite série", 1, "lot", 15.00, "H", "étiquette imprimée maison au P1"),
 ("X3 impression 3D", "3 tirettes, 2 gabarits", 1, "lot", 8.00, "H", "cordelette à la place de RS-32"),
 ("Fil et aiguilles", "PES tex 75", 1, "lot", 6.00, "H", ""),
 ("Toile à patron P0", "Coton 150 g/m²", 2, "m", 5.00, "H", ""),
]
BUDGET_S = [
 ("Frais de port", "3 à 4 colis", 1, "lot", 25.00, "H", "grouper les achats"),
 ("Atelier, maquette P0", "Pliage en toile, cotes validées", 1.5, "h", RATE_PROTO, "H", "réalisable sans atelier"),
 ("Atelier, prototype P1", f"{T_PROTO} min selon la gamme", round(T_PROTO/60, 2), "h", RATE_PROTO, "H", "coupe faite en amont : - 1,25 h"),
 ("Consommables d'essai", "Peson, papier, colorant", 1, "lot", 40.00, "H", ""),
]
CONTING = .15
B_BASE = sum(b[2]*b[4] for b in BUDGET_M+BUDGET_S); B_TOTAL = B_BASE*(1+CONTING)
B_HOURS = 1.5+round(T_PROTO/60, 2)
B_RATEMAX = (1000/(1+CONTING)-(B_BASE-B_HOURS*RATE_PROTO))/B_HOURS

PHASES = [
 ("P0", "Maquette en toile à patron", "Valider pliage, volumes et cotes. Aucune étanchéité.", "E-01", "Plié dans 300 x 200 x 80. Sinon corriger les plis avant tout achat d'enduit."),
 ("P1", "Prototype fonctionnel, matières réelles", "Un exemplaire complet, coloris en stock les plus proches.", "E-02 à E-07, E-09 à E-14", "Aucun échec sur E-04, E-05, E-07 et E-11."),
 ("P2", "Prototype corrigé", "Corrections de P1, teintes et logo définitifs. Budget distinct.", "E-08, E-09 en laboratoire", "Fiche technique figée, revue avec l'atelier."),
 ("Présérie", "20 à 50 pièces", "Même gamme qu'en série, devis atelier.", "Contrôle à 100 %, E-15", "Dossier de conformité complet."),
]
V2 = [("Grand module humide pour combinaison", "Un volume de 15 à 20 L ne se plie pas dans la station"), ("Semelle 450 g/m²", "+ 92 g, à décider après E-10"), ("Soudure haute fréquence des pochettes", "Supprime les piqûres, demande un outillage"),
      ("Antiglisse déposé directement sur la semelle", "Minimum de série"), ("Compartiment téléphone entre deux plis", "Permet de plier sans le vider"), ("Mousse fine amovible sous les pieds", "Confort, mais + 20 mm au pliage"), ("Ligne « limite de remplissage » sur le sac humide", "Garantit les 3 tours"), ("Passant pour ranger les sangles ouvertes", "Réduit le risque de trébuchement")]

SUPPLIERS = [  # nom, lieu, intérêt, à vérifier
 ("extremtextil", "Allemagne, vente en ligne", "M1, M3, zip, boucles : prix et masses relevés", "Stock et coloris au jour de la commande"),
 ("Tissens", "France", "Galons et sangles de bordage, env. 1 € HT/m relevé", "Minimum par couleur"),
 ("Hoffmann", "vente en ligne", "Matière PVC antiglisse 2 mm, 25,53 €/m² relevé", "Trop épaisse telle quelle : demander une toile fine"),
 ("L'Atelier de la Baleine à Bosse", "Saint-Malo", "Bagagerie et toiles techniques", "Capacité de thermosoudure TPU"),
 ("Atelier Velocidade", "Ariège", "Sacoches et matériel outdoor", "Idem, délai prototype"),
 ("Lapsuss", "Savoie", "Bagagerie outdoor", "Idem"),
 ("RaidLight, atelier France", "Isère", "Trail", "Accepte-t-il un donneur d'ordre extérieur ?"),
 ("Michelin Inflatable Solutions", "France", "Soudure haute fréquence, du prototype à la série", "Taille minimale de projet"),
]
SOURCES = [
 ("extremtextil.de", "Prix, masses, laizes, colonnes d'eau annoncées par le vendeur, guide de thermocollage au fer"),
 ("extremtextil.de, YKK AquaGuard 5C", "Zip : « highly water-repellent », ne pas repasser, laver fermé"),
 ("hellopro.fr, Tissens", "Galons polyester 25 et 30 mm, 0,93 à 1,03 € HT/m"),
 ("ecologie.gouv.fr, economie.gouv.fr", "Loi n° 2025-188 du 27 février 2025 sur les PFAS : textiles d'habillement, chaussures et imperméabilisants au 1er janvier 2026, tous textiles au 1er janvier 2030 sauf exceptions. Champ exact à confirmer pour ce produit"),
 ("iteh.ai, dguv.de", "EN 16165:2021 : rampe pieds nus (A), rampe chaussée (B), pendule (C), tribomètre (D)"),
 ("Normes ISO citées", "Citées de mémoire comme méthodes d'essai : vérifier l'édition en vigueur. Aucun essai n'a été passé"),
]
CREDITS = "Décor : Poly Haven (bell_park_pier, weathered_planks, CC0). Chaussure : MaterialsVariantsShoe, Shopify et Khronos Group, CC BY 4.0, couleurs neutralisées. Police : Inter (OFL)."
