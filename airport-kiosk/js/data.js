// Données du concept RIPOSE Airport Kiosk.
// Tous les prix, coûts, puissances et fournisseurs sont des HYPOTHÈSES de conception, à confirmer par devis.

export const PROJECT = {
  name: 'RIPOSE Airport Kiosk', site: "Aéroport Nice Côte d'Azur", rev: 'A', date: '22/12/2026',
  status: 'CONCEPT — NON VALIDÉ POUR FABRICATION', L: 5000, P: 4000, H: 2900,
};

export const CATS = {
  food: { name: 'Restauration', color: '#c98a3c' },
  drink: { name: 'Café et boissons', color: '#1f6fb2' },
  textile: { name: 'Textile RIPOSE', color: '#0e1f3d' },
  travel: { name: 'Accessoires de voyage', color: '#5f7f95' },
};

const F = 'Traiteur ou boulangerie des Alpes-Maritimes, à consulter';
const T = 'Atelier textile européen avec marquage, à consulter';
const O = "Fabricant d'accessoires personnalisables, à consulter";
// ttc = prix de vente TTC, ht = coût d'achat HT, vat = taux de TVA supposé, el = meuble d'exposition
export const PRODUCTS = [
  { id: 'sandwich', cat: 'food', name: 'Sandwich classique', ttc: 7.9, ht: 2.35, vat: 10, dim: '210 × 75 × 70 mm', mat: 'Pain de tradition, jambon ou poulet, crudités ; étui kraft à fenêtre', variants: ['Jambon-beurre', 'Poulet crudités', 'Thon tomate'], stock: 24, el: 'VIT1', sup: F, desc: 'Demi-baguette garnie du jour, emballée individuellement et étiquetée avec date limite et allergènes.' },
  { id: 'premium', cat: 'food', name: 'Sandwich premium', ttc: 9.9, ht: 3.2, vat: 10, dim: 'Ø 130 × 80 mm', mat: 'Pain rond aux graines, garniture niçoise ; bande kraft', variants: ['Pan bagnat', 'Saumon aneth', 'Burrata pesto'], stock: 16, el: 'VIT1', sup: F, desc: 'Recette méditerranéenne inspirée du pan bagnat, préparée le matin même.' },
  { id: 'salade', cat: 'food', name: 'Salade fraîche', ttc: 9.9, ht: 3.1, vat: 10, dim: 'Ø 165 × 75 mm', mat: 'Bol carton biosourcé, couvercle transparent', variants: ['Niçoise', 'Poulet césar', 'Quinoa végétarien'], stock: 14, el: 'VIT1', sup: F, desc: 'Salade repas de 350 g, sauce à part, couverts en bois inclus.' },
  { id: 'wrap', cat: 'food', name: 'Wrap', ttc: 8.9, ht: 2.6, vat: 10, dim: '190 × 65 × 65 mm', mat: 'Galette de blé, fourreau kraft', variants: ['Poulet curry', 'Falafel houmous', 'Légumes grillés'], stock: 16, el: 'VIT1', sup: F, desc: "Se mange d'une main, en file d'embarquement." },
  { id: 'croissant', cat: 'food', name: 'Croissant', ttc: 2.2, ht: 0.55, vat: 10, dim: '150 × 80 × 55 mm', mat: 'Pâte feuilletée pur beurre', variants: ['Nature', 'Amande'], stock: 40, el: 'VIT2', sup: F, desc: 'Livré prêt à servir ou remis en température au four sur place.' },
  { id: 'painchoc', cat: 'food', name: 'Pain au chocolat', ttc: 2.4, ht: 0.62, vat: 10, dim: '120 × 75 × 50 mm', mat: 'Pâte feuilletée pur beurre, deux barres de chocolat', variants: ['Classique', 'Chocolat-noisette'], stock: 36, el: 'VIT2', sup: F, desc: 'Le deuxième incontournable du petit-déjeuner voyageur.' },
  { id: 'cookie', cat: 'food', name: 'Cookie', ttc: 3, ht: 0.75, vat: 10, dim: 'Ø 90 × 18 mm', mat: 'Beurre, farine de blé, pépites de chocolat', variants: ['Chocolat noir', 'Noix de pécan', 'Sans gluten emballé'], stock: 30, el: 'VIT2', sup: F, desc: 'Cookie moelleux de 80 g, vendu à la pièce.' },
  { id: 'fruits', cat: 'food', name: 'Salade de fruits', ttc: 4.9, ht: 1.6, vat: 10, dim: 'Ø 95 × 110 mm', mat: 'Fruits de saison, gobelet transparent recyclable', variants: ['Agrumes', 'Fruits rouges', 'Exotique'], stock: 18, el: 'VIT1', sup: F, desc: 'Fruits coupés du jour, 200 g, cuillère en bois incluse.' },
  { id: 'snack', cat: 'food', name: 'Snack sain', ttc: 3.9, ht: 1.35, vat: 5.5, dim: '110 × 160 × 45 mm', mat: 'Fruits secs et graines, sachet recyclable', variants: ['Amandes', 'Mix énergie', 'Pois chiches grillés'], stock: 32, el: 'CAI', sup: F, desc: 'Sachet de 60 g refermable, pensé pour le vol.' },

  { id: 'espresso', cat: 'drink', name: 'Espresso', ttc: 2.5, ht: 0.38, vat: 10, dim: 'Ø 62 × 60 mm, 40 ml', mat: 'Café en grains 100 % arabica, gobelet carton', variants: ['Simple', 'Allongé', 'Décaféiné'], stock: 200, el: 'CAF', sup: 'Torréfacteur régional, à consulter', desc: 'Extrait à la demande à la machine deux groupes.' },
  { id: 'cappuccino', cat: 'drink', name: 'Cappuccino', ttc: 4.2, ht: 0.78, vat: 10, dim: 'Ø 80 × 92 mm, 240 ml', mat: 'Espresso et lait texturé, gobelet double paroi', variants: ['Lait entier', 'Avoine', 'Amande'], stock: 150, el: 'CAF', sup: 'Torréfacteur régional, à consulter', desc: 'Mousse de lait dense, cacao en option.' },
  { id: 'latte', cat: 'drink', name: 'Latte', ttc: 4.5, ht: 0.88, vat: 10, dim: 'Ø 88 × 118 mm, 350 ml', mat: 'Espresso et lait chaud, gobelet double paroi', variants: ['Nature', 'Vanille', 'Glacé'], stock: 150, el: 'CAF', sup: 'Torréfacteur régional, à consulter', desc: 'Grand format doux, à emporter avec couvercle.' },
  { id: 'the', cat: 'drink', name: 'Thé', ttc: 3.5, ht: 0.35, vat: 10, dim: 'Ø 88 × 118 mm, 350 ml', mat: 'Sachet biologique, gobelet double paroi', variants: ['Vert', 'Noir', 'Infusion sommeil'], stock: 120, el: 'CAF', sup: 'Maison de thé française, à consulter', desc: 'Dont une infusion sans théine pour les vols de nuit.' },
  { id: 'eau', cat: 'drink', name: 'Eau', ttc: 2.5, ht: 0.32, vat: 5.5, dim: 'Ø 65 × 215 mm, 50 cl', mat: 'Bouteille rPET', variants: ['Plate', 'Gazeuse'], stock: 96, el: 'BOI', sup: 'Grossiste boissons, à consulter', desc: 'Eau minérale fraîche en libre-service.' },
  { id: 'jus', cat: 'drink', name: 'Jus frais', ttc: 5.5, ht: 1.75, vat: 5.5, dim: 'Ø 62 × 170 mm, 33 cl', mat: 'Jus pressé à froid, bouteille recyclable', variants: ['Orange', 'Pomme-gingembre', 'Carotte-citron'], stock: 48, el: 'BOI', sup: 'Producteur de jus régional, à consulter', desc: 'Conservé au froid positif, date courte.' },
  { id: 'soda', cat: 'drink', name: 'Boisson fraîche', ttc: 3.9, ht: 0.85, vat: 5.5, dim: 'Ø 58 × 145 mm, 33 cl', mat: 'Canette aluminium', variants: ['Limonade', 'Thé glacé', 'Cola'], stock: 96, el: 'BOI', sup: 'Grossiste boissons, à consulter', desc: 'Canette fraîche en libre-service.' },

  { id: 'tshirt', cat: 'textile', name: 'T-shirt RIPOSE', ttc: 29.9, ht: 8.2, vat: 20, dim: 'Tailles XS à XXL', mat: 'Coton biologique 180 g/m²', variants: ['Bleu nuit', 'Blanc', 'Bleu méditerranéen'], stock: 45, el: 'TEX', sup: T, desc: 'Coupe droite, logo croissant discret sur la poitrine.' },
  { id: 'hoodie', cat: 'textile', name: 'Hoodie RIPOSE', ttc: 69.9, ht: 21.5, vat: 20, dim: 'Tailles XS à XXL', mat: 'Molleton 320 g/m², coton biologique et polyester recyclé', variants: ['Bleu nuit', 'Bleu méditerranéen', 'Sable'], stock: 30, el: 'TEX', sup: T, desc: 'Capuche profonde doublée, pensée pour dormir en vol.' },
  { id: 'sweat', cat: 'textile', name: 'Sweat-shirt', ttc: 59.9, ht: 17.9, vat: 20, dim: 'Tailles XS à XXL', mat: 'Molleton 300 g/m²', variants: ['Bleu méditerranéen', 'Gris chiné', 'Sable'], stock: 26, el: 'TEX', sup: T, desc: 'Col rond, intérieur gratté, inscription RIPOSE.' },
  { id: 'casquette', cat: 'textile', name: 'Casquette', ttc: 24.9, ht: 6.1, vat: 20, dim: 'Tour 55 à 61 cm, réglable', mat: 'Sergé de coton, broderie', variants: ['Bleu nuit', 'Blanc'], stock: 28, el: 'TEX', sup: T, desc: 'Visière courbe, croissant brodé.' },
  { id: 'tote', cat: 'textile', name: 'Tote bag', ttc: 14.9, ht: 3.2, vat: 20, dim: '380 × 420 mm', mat: 'Toile de coton 280 g/m²', variants: ['Écru', 'Bleu nuit'], stock: 40, el: 'POD', sup: T, desc: 'Sac plat à anses longues, imprimé sur une face.' },

  { id: 'coussin', cat: 'travel', name: 'Coussin de voyage', ttc: 24.9, ht: 7.4, vat: 20, dim: '300 × 290 × 110 mm', mat: 'Mousse à mémoire de forme, housse lavable', variants: ['Bleu nuit', 'Gris'], stock: 30, el: 'ACC', sup: O, desc: 'Maintien cervical en U, housse amovible.' },
  { id: 'masque', cat: 'travel', name: 'Masque de sommeil', ttc: 14.9, ht: 3.1, vat: 20, dim: '210 × 90 × 15 mm', mat: 'Satin et mousse, bande élastique', variants: ['Bleu nuit', 'Bleu méditerranéen'], stock: 50, el: 'ACC', sup: O, desc: 'Occultant, coques préformées sans pression sur les yeux.' },
  { id: 'plaid', cat: 'travel', name: 'Plaid de voyage', ttc: 39.9, ht: 12.2, vat: 20, dim: '1300 × 1700 mm déplié', mat: 'Polaire recyclée 260 g/m²', variants: ['Bleu méditerranéen', 'Sable'], stock: 20, el: 'ACC', sup: O, desc: 'Se roule et se fixe à la poignée de valise.' },
  { id: 'gourde', cat: 'travel', name: 'Gourde RIPOSE', ttc: 19.9, ht: 5.6, vat: 20, dim: 'Ø 70 × 240 mm, 50 cl', mat: 'Acier inoxydable double paroi', variants: ['Bleu nuit', 'Blanc', 'Inox brossé'], stock: 36, el: 'ACC', sup: O, desc: 'Passe vide le contrôle de sûreté, à remplir ensuite.' },
  { id: 'mug', cat: 'travel', name: 'Mug RIPOSE', ttc: 16.9, ht: 4.1, vat: 20, dim: 'Ø 85 × 95 mm, 35 cl', mat: 'Grès émaillé', variants: ['Bleu nuit', 'Blanc'], stock: 32, el: 'ACC', sup: O, desc: 'Compatible lave-vaisselle, emballage cadeau plat.' },
  { id: 'kit', cat: 'travel', name: 'Kit confort voyage', ttc: 34.9, ht: 10.4, vat: 20, dim: '240 × 180 × 80 mm', mat: "Trousse avec masque, bouchons d'oreilles, chaussettes et lingette", variants: ['Court-courrier', 'Long-courrier'], stock: 24, el: 'POD', sup: O, desc: "L'essentiel pour dormir en vol, dans une trousse réutilisable." },
];

export const MATERIALS = [
  { id: 'night', name: 'Stratifié compact bleu nuit', family: 'Panneaux stratifiés', look: 'Uni profond, toucher doux', color: '#0e1f3d', finish: 'Supermat anti-traces', dim: '3050 × 1300 × 10 mm', use: 'Bandeau, parois arrière et latérales', res: 'Usure élevée, chocs modérés', care: 'Eau savonneuse, chiffon microfibre', sup: 'Polyrey, Egger ou Trespa', price: '55 à 95 € HT/m²' },
  { id: 'med', name: 'Stratifié bleu méditerranéen', family: 'Panneaux stratifiés', look: 'Uni lumineux', color: '#1f6fb2', finish: 'Satinée', dim: '3050 × 1300 × 0,8 mm sur support 18 mm', use: 'Fond de boutique, niches', res: 'Usure élevée', care: 'Eau savonneuse', sup: 'Polyrey, Egger ou Formica', price: '35 à 60 € HT/m²' },
  { id: 'oak', name: 'Placage chêne clair sur contreplaqué', family: 'Bois', look: 'Fil droit, nœuds rares', color: '#d8b483', finish: "Vernis mat à l'eau", dim: '2500 × 1220 × 19 mm', use: 'Tasseaux de façade, étagères, plafond ajouré', res: 'Moyenne ; chants massifs aux zones de choc', care: 'Dépoussiérage, retouche au vernis', sup: 'Joubert, Garnica ou Oberflex', price: '70 à 130 € HT/m²' },
  { id: 'alu', name: 'Aluminium brossé anodisé', family: 'Métal', look: 'Brossage fin horizontal', color: '#b9bec4', finish: 'Anodisée 15 µm', dim: 'Tubes 80 × 80 × 4 mm, barres de 6 m', use: 'Ossature, montants, profils LED', res: 'Très bonne à la corrosion', care: 'Détergent neutre', sup: 'Hydro, Bosch Rexroth ou Item', price: '9 à 16 € HT/kg façonné' },
  { id: 'steel', name: 'Acier inoxydable AISI 304', family: 'Métal', look: 'Brossé grain 220', color: '#c9ccd0', finish: 'Brossée', dim: 'Tôle 1,5 mm', use: 'Arrière-bar, éviers, plinthes', res: 'Très élevée, contact alimentaire', care: 'Nettoyant inox alimentaire', sup: 'Aperam ou Tournus Équipement', price: '110 à 190 € HT/m² façonné' },
  { id: 'glass', name: 'Verre feuilleté extra-clair', family: 'Verre de sécurité', look: 'Transparent, chants polis', color: '#cfe4ee', finish: 'Clair, option anti-reflet', dim: '44.2, soit 8,8 mm', use: 'Vitrines, garde-verre', res: 'Sécurité en cas de bris ; classe à confirmer', care: 'Produit vitres sans abrasif', sup: 'Saint-Gobain Glass, AGC ou Guardian', price: '120 à 220 € HT/m²' },
  { id: 'top', name: 'Résine minérale blanche', family: 'Plan de travail professionnel', look: 'Blanc lumineux sans joint visible', color: '#f3f3ef', finish: 'Mate', dim: '3680 × 760 × 12 mm', use: 'Plans du comptoir et tablette accessible', res: 'Rayures réparables par ponçage', care: 'Crème douce, désinfectant alimentaire', sup: 'Corian, Krion ou Hi-Macs', price: '320 à 520 € HT/m² posé' },
  { id: 'floor', name: 'Grès cérame aspect terrazzo', family: 'Revêtement intensif', look: 'Granulats bleus et sable sur fond clair', color: '#e3e0d8', finish: 'Antidérapante', dim: '600 × 600 × 9 mm', use: "Sol de l'emprise sur plaque de répartition", res: 'Trafic intense ; glissance R10 minimum à confirmer', care: 'Autolaveuse, détergent neutre', sup: 'Marazzi, Porcelanosa ou Novoceram', price: '45 à 85 € HT/m² hors pose' },
  { id: 'led', name: 'Ruban LED sous diffuseur opale', family: 'Éclairage LED', look: 'Ligne continue sans points', color: '#ffe9c7', finish: '3000 K, IRC supérieur à 90', dim: '24 V, 14 W/m', use: 'Corniche, dessous de comptoir, étagères', res: 'Durée annoncée 50 000 h, à vérifier sur fiche', care: 'Remplacement par segments', sup: 'Osram, Signify ou iGuzzini', price: '35 à 70 € HT/m avec profil' },
];

// kw = puissance unitaire supposée ; ref = élément 3D ; u = raccordement
export const EQUIP = [
  { no: 'E01', name: 'Vitrine réfrigérée, service arrière', q: 1, dim: '1200 × 700 × 1350', kw: .9, el: 'VIT1', u: '230 V, 16 A, dédié', sup: 'ISA, Oscartielle ou Tecfrigo', note: '+2 à +4 °C, relevé de température' },
  { no: 'E02', name: 'Vitrine à pâtisseries ambiante', q: 1, dim: '500 × 700 × 1350', kw: .15, el: 'VIT2', u: '230 V, 10 A', sup: 'Fabrication sur mesure', note: 'Éclairage LED intégré' },
  { no: 'E03', name: "Caisse tactile et tiroir", q: 1, dim: '380 × 300 × 350', kw: .15, el: 'CAI', u: '230 V ondulé + RJ45', sup: 'Éditeur de caisse conforme NF525, à consulter', note: 'Logiciel de caisse sécurisé' },
  { no: 'E04', name: 'Terminal de paiement', q: 2, dim: '80 × 180 × 60', kw: .02, el: 'PMR', u: 'USB / 4G / Wi-Fi', sup: 'Banque ou prestataire de paiement', note: 'Un poste à hauteur accessible' },
  { no: 'E05', name: 'Écran de menu 32 pouces', q: 3, dim: '680 × 50 × 400', kw: .08, el: 'ECR', u: '230 V + RJ45', sup: 'Samsung, LG ou Philips Professional', note: 'Affichage piloté à distance' },
  { no: 'E06', name: 'Machine à café deux groupes', q: 1, dim: '750 × 540 × 520', kw: 4.5, el: 'CAF', u: '230 V, 32 A ou 400 V, eau, évacuation', sup: 'Rancilio, Astoria ou La Cimbali', note: 'Adoucisseur sous plan' },
  { no: 'E07', name: 'Moulin à café à la demande', q: 1, dim: '200 × 380 × 560', kw: .5, el: 'CAF', u: '230 V, 10 A', sup: 'Mahlkönig, Mazzer ou Eureka', note: '' },
  { no: 'E08', name: 'Four rapide sans raccordement extérieur', q: 1, dim: '400 × 560 × 480', kw: 3.3, el: 'PRE', u: '230 V, 16 A, dédié', sup: 'Merrychef ou TurboChef', note: "Dispense d'extraction à faire valider" },
  { no: 'E09', name: 'Tiroirs réfrigérés sous plan', q: 1, dim: '600 × 620 × 800', kw: .3, el: 'PRE', u: '230 V, 10 A', sup: 'Liebherr Professional ou Gram', note: '+2 à +4 °C' },
  { no: 'E10', name: 'Lave-mains à commande au genou', q: 1, dim: '400 × 400 × 900', kw: 0, el: 'LAV', u: 'Eau froide et mitigée, évacuation', sup: 'Tournus ou Franke', note: 'Savon et essuie-mains' },
  { no: 'E11', name: 'Armoire froide de réserve', q: 1, dim: '600 × 620 × 1900', kw: .35, el: 'FRO', u: '230 V, 10 A, dédié', sup: 'Liebherr Professional ou Foster', note: '+2 à +4 °C, alarme de porte' },
  { no: 'E12', name: 'Plonge un bac avec chauffe-eau 15 L', q: 1, dim: '700 × 600 × 900', kw: 2, el: 'PLO', u: 'Eau, évacuation, 230 V 16 A', sup: 'Tournus ou Franke', note: 'Bac à graisses à étudier' },
  { no: 'E13', name: 'Réfrigérateur à boissons deux portes', q: 1, dim: '1000 × 700 × 2050', kw: .8, el: 'BOI', u: '230 V, 16 A, dédié', sup: 'Frigoglass, Liebherr ou Tefcold', note: 'Portes vitrées, libre-service' },
  { no: 'E14', name: 'Rayonnage inox de réserve', q: 2, dim: '500 × 450 × 2000', kw: 0, el: 'RAY', u: 'Fixation murale', sup: 'Tournus ou Vogel’s', note: 'Premier niveau à 200 mm du sol' },
  { no: 'E15', name: 'Meuble de tri trois flux', q: 1, dim: '320 × 600 × 900', kw: 0, el: 'DEC', u: 'Aucun', sup: 'Rossignol ou Rubbermaid', note: 'Biodéchets, emballages, résiduel' },
  { no: 'E16', name: 'Tableau électrique divisionnaire', q: 1, dim: '340 × 220 × 1400', kw: 0, el: 'TGB', u: '400 V 3P+N+T', sup: 'Schneider, Legrand ou Hager', note: 'Trappe depuis la façade arrière' },
  { no: 'E17', name: 'Éclairage LED, 4 circuits', q: 1, dim: 'Voir plan F', kw: .45, el: 'LUM', u: '230 V / 24 V TBTS', sup: 'Signify, Osram ou iGuzzini', note: 'Enseigne, ambiance, vitrines, spots' },
  { no: 'E18', name: 'Enseigne lumineuse', q: 2, dim: 'Lettres h 240', kw: .12, el: 'ENS', u: '24 V TBTS', sup: "Fabricant d'enseignes régional", note: 'Luminance soumise à la charte du terminal' },
  { no: 'E19', name: 'Prises de service', q: 6, dim: '—', kw: .2, el: 'BB', u: '230 V, 16 A, 30 mA', sup: 'Schneider ou Legrand', note: 'IP44 près des points d’eau' },
];

// Budget : prix unitaire HT [économique, intermédiaire, premium]. r = fiabilité 1 faible, 2 moyenne, 3 bonne
export const BUDGET = [
  ['Structure', [
    ['Ossature aluminium, poteaux et ceinture', 1, 'ens.', [6800, 9800, 13500], 1],
    ['Plancher technique et grès cérame', 20, 'm²', [130, 190, 270], 2],
    ['Cloisons et parois stratifiées', 34, 'm²', [140, 195, 270], 1]]],
  ['Menuiserie', [
    ['Plafond ajouré en tasseaux', 18, 'm²', [90, 165, 240], 1],
    ['Porte de service coulissante et trappe', 1, 'ens.', [900, 1500, 2300], 2]]],
  ['Mobilier', [
    ['Comptoir principal et tablette accessible', 3.02, 'ml', [1500, 2400, 3600], 1],
    ['Arrière-bar inox et résine', 2.12, 'ml', [1100, 1600, 2300], 2],
    ['Présentoir textile, 3 travées', 3, 'u', [650, 1100, 1700], 2],
    ['Présentoir accessoires et podium', 2, 'u', [700, 1200, 1900], 2]]],
  ['Vitrines', [
    ['Vitrine à pâtisseries sur mesure', 1, 'u', [1400, 2400, 3800], 2],
    ['Verres feuilletés et garde-verre', 4, 'm²', [160, 220, 330], 2]]],
  ['Réfrigération', [
    ['Vitrine réfrigérée 1200', 1, 'u', [2600, 4600, 7500], 2],
    ['Réfrigérateur à boissons deux portes', 1, 'u', [1300, 2100, 3400], 2],
    ['Armoire froide de réserve', 1, 'u', [1100, 1900, 2900], 2],
    ['Tiroirs réfrigérés sous plan', 1, 'u', [900, 1500, 2300], 2]]],
  ['Machines à café', [
    ['Machine deux groupes', 1, 'u', [3500, 5800, 9800], 3],
    ['Moulin à la demande', 1, 'u', [650, 1200, 2100], 3],
    ['Adoucisseur et kit barista', 1, 'ens.', [350, 550, 900], 2]]],
  ['Équipements de préparation', [
    ['Four rapide', 1, 'u', [2900, 5200, 7800], 2],
    ['Plonge, lave-mains, chauffe-eau', 1, 'ens.', [1300, 2100, 3000], 2],
    ['Rayonnages, tri et petit matériel', 1, 'ens.', [1100, 1900, 2900], 2],
    ['Caisse, paiement et écrans de menu', 1, 'ens.', [2600, 4300, 6500], 2]]],
  ['Électricité', [
    ['Tableau divisionnaire et protections', 1, 'ens.', [1700, 2500, 3400], 2],
    ['Distribution, prises et réseau', 1, 'ens.', [2300, 3400, 4600], 1]]],
  ['Plomberie', [
    ['Alimentation, évacuation, pompe de relevage', 1, 'ens.', [1900, 3200, 4800], 1]]],
  ['Éclairage', [
    ['Profils LED et diffuseurs', 32, 'ml', [38, 55, 80], 2],
    ['Spots sur rail et pilotage', 10, 'u', [70, 120, 210], 2]]],
  ['Signalétique', [
    ['Lettres RIPOSE rétroéclairées', 2, 'u', [1100, 2100, 3300], 2],
    ['Caisson croissant et décors', 1, 'ens.', [600, 1100, 1900], 2]]],
  ['Transport', [
    ['Livraison atelier vers terminal, créneaux sûreté', 1, 'ens.', [1400, 2200, 3200], 1]]],
  ['Installation', [
    ['Montage de nuit, 4 personnes', 5, 'nuit', [1500, 1900, 2300], 1],
    ['Protection et manutention', 1, 'ens.', [700, 1200, 1700], 1]]],
  ['Mise en service', [
    ['Essais, réglages froid et formation', 1, 'ens.', [900, 1600, 2500], 2]]],
  ['Études, contrôles et aléas (ajout au périmètre demandé)', [
    ["Études d'exécution et contrôle technique", 1, 'ens.', [5500, 8500, 12000], 1],
    ['Provision pour aléas', 1, 'ens.', [5000, 8000, 11000], 1]]],
];
export const RELIAB = { 1: 'Faible', 2: 'Moyenne', 3: 'Bonne' };
export const BUD_SCEN = ['Économique', 'Intermédiaire', 'Premium'];

export const BIZ_FIELDS = [
  ['clients', 'Clients par jour', 20, 800, 5, ''],
  ['basket', 'Panier moyen TTC', 3, 30, .1, '€'],
  ['days', "Jours d'exploitation par an", 200, 366, 1, 'j'],
  ['vat', 'TVA moyenne sur ventes', 5.5, 20, .5, '%'],
  ['cogs', 'Coût des marchandises', 15, 60, 1, '% du CA HT'],
  ['staff', 'Masse salariale chargée', 60000, 600000, 5000, '€/an'],
  ['rentPct', 'Redevance variable', 0, 45, 1, '% du CA HT'],
  ['rentFix', 'Redevance fixe', 0, 120000, 1000, '€/an'],
  ['charges', 'Charges (énergie, assurance, maintenance)', 5000, 100000, 1000, '€/an'],
  ['opex', 'Fonctionnement (paiement, logiciel, nettoyage, divers)', 5000, 100000, 1000, '€/an'],
];
export const BIZ_SCEN = {
  prudent: { name: 'Prudent', clients: 190, basket: 8.6, days: 360, vat: 11.5, cogs: 34, staff: 255000, rentPct: 20, rentFix: 12000, charges: 22000, opex: 24000 },
  central: { name: 'Central', clients: 290, basket: 9.6, days: 363, vat: 11.5, cogs: 32, staff: 295000, rentPct: 22, rentFix: 12000, charges: 25000, opex: 30000 },
  ambitieux: { name: 'Ambitieux', clients: 400, basket: 10.6, days: 365, vat: 12, cogs: 31, staff: 365000, rentPct: 24, rentFix: 12000, charges: 28000, opex: 38000 },
};
export function biz(v) {
  const dayT = v.clients * v.basket, dayH = dayT / (1 + v.vat / 100), ca = dayH * v.days;
  const cogs = ca * v.cogs / 100, gross = ca - cogs, rent = ca * v.rentPct / 100 + v.rentFix;
  const fixed = v.staff + v.rentFix + v.charges + v.opex, varRate = 1 - v.cogs / 100 - v.rentPct / 100;
  const op = ca * varRate - fixed, be = varRate > 0 ? fixed / varRate : Infinity;
  return { dayT, dayH, month: ca / 12, ca, caT: dayT * v.days, cogs, gross, rent, fixed, op, be, beClients: be / v.days / (v.basket / (1 + v.vat / 100)), charges: v.staff + rent + v.charges + v.opex };
}

// who : autorité ou acteur à saisir ; off : validation officielle nécessaire
export const REGS = [
  ["Autorisation d'implantation", "Convention d'occupation du domaine aéroportuaire, emplacement exact, durée et zone d'attente hors emprise.", "Exploitant de l'aéroport", 1],
  ['Contraintes architecturales du terminal', 'Hauteur, visibilité de la signalétique, charte, charge admissible du sol, percements interdits ou non.', "Exploitant de l'aéroport", 1],
  ['Sécurité incendie', "Réaction au feu des matériaux, plafond ajouré compatible avec détection et extinction du terminal, extincteurs, coupure d'urgence.", 'Service de sécurité incendie du terminal, contrôleur technique, commission de sécurité', 1],
  ['Évacuation', "Aucun empiètement sur les dégagements, y compris par la file d'attente. Sortie du personnel sans dépendance à l'alimentation.", 'Exploitant, commission de sécurité', 1],
  ['Accessibilité', 'Tablette à 780 mm, vide de 740 mm, rotation Ø 1500 mm en boutique, seuil chanfreiné. Cotes à contrôler sur le texte consolidé applicable aux ERP.', 'Architecte, commission d’accessibilité', 1],
  ['Hygiène alimentaire', "Déclaration d'activité, formation à l'hygiène, lave-mains dédié, surfaces lisses et lavables.", 'DDPP des Alpes-Maritimes', 1],
  ['HACCP', "Plan de maîtrise sanitaire, traçabilité, allergènes, procédures de nettoyage. À rédiger par l'exploitant du kiosque.", 'Consultant hygiène, DDPP en contrôle', 0],
  ['Chaîne du froid', 'Températures de consigne, enregistrement, réception des livraisons, conduite en cas de coupure.', 'Exploitant du kiosque, frigoriste', 0],
  ['Extraction et ventilation', "Pas de cuisson grasse prévue. Le four rapide sans extraction doit être accepté par l'aéroport. Rejet de chaleur des groupes froids à calculer.", "Bureau d'études CVC, exploitant", 1],
  ['Puissance électrique', 'Puissance disponible au point de livraison, sélectivité, comptage, régime de neutre.', "Service technique de l'aéroport, bureau d'études électricité", 1],
  ['Raccordements', "Présence d'eau et d'évacuation au droit de l'emplacement. À défaut : réservoirs embarqués ou pompe de relevage.", "Service technique de l'aéroport", 1],
  ['Gestion des déchets', 'Tri, local déchets du terminal, fréquence de collecte, biodéchets.', "Exploitant de l'aéroport", 0],
  ['Livraison et stockage', 'Inspection filtrage des marchandises si zone réservée, créneaux, badges, stockage déporté.', "Sûreté aéroportuaire, exploitant", 1],
  ['Sécurité des installations', "Stabilité au renversement, bris de glace, arêtes, fermeture de nuit, vérification électrique initiale.", 'Bureau de contrôle', 1],
  ['Assurance et exploitation', "Responsabilité civile, multirisque, garantie du fabricant, horaires imposés.", 'Assureur, exploitant du kiosque', 0],
];

export const SOURCES = [
  ['Trafic 2025 : 15,23 millions de passagers', 'https://www.nice.aeroport.fr/actualites/objectifs-atteints-en-2025'],
  ['Exemple de redevance fixe au m² et variable, aéroport de Strasbourg', 'https://www.strasbourg.aeroport.fr/wp-content/uploads/2022/07/activites-commerciales.pdf'],
  ['Arrêté du 20 avril 2017, accessibilité des ERP', 'https://www.charente.gouv.fr/contenu/telechargement/41163/248499/file/20220615_Arrêté_20_avril_2017_ERP_IOP_NEUFS.pdf'],
];
