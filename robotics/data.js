/* Toutes les données du dossier. Statuts : D = documenté (source publique), E = estimation interne, H = hypothèse de travail.
   Aucun chiffre E ou H n'est un devis, une mesure ou un résultat d'essai. */
window.D = {
finishes: [['Blanc craie', '#f3f6f9', 'Finition de référence. Santé, école, accueil.'], ['Bleu profond', '#0f3273', 'Hôtellerie, sièges d’entreprise.'], ['Bleu clair', '#9ccbee', 'Bien-être, espaces seniors.'], ['Gris métallisé', '#a3adb8', 'Sites techniques et industriels.']],

keySpecs: [['1 380 mm', 'Hauteur. Regard au niveau d’une personne assise.'], ['540 × 620 mm', 'Emprise au sol. Passe une porte de 800 mm.'], ['78 kg', 'Masse cible, sans module de baie.'], ['1,54 kWh', 'Batterie LFP amovible, 51,2 V.'], ['6 à 9 h', 'Autonomie calculée selon les modules, à confirmer en essai.'], ['0,8 m/s', 'Vitesse maximale en présence de personnes.']],

// id, nom, famille, rôle, détail, statut
parts: [
 ['arche', 'Arche porteuse', 'Structure', 'Deux montants et un cintre en aluminium forment le châssis vertical. Le vide central est la baie des modules.', 'Profilés 6060-T6 extrudés, nœuds en fonderie d’aluminium recyclé, peinture poudre. Les câbles passent dans les montants.', 'Raideur et fréquence propre à vérifier par calcul puis essai vibratoire.'],
 ['rails', 'Rails de module', 'Structure', 'Glissières en aluminium anodisé dans les montants. Elles portent les modules et règlent l’écran en hauteur.', 'Verrou mécanique à détrompage, connecteur 48 V + Ethernet + CAN + double canal de sécurité.', 'Cible : 5 000 cycles d’insertion. À tester.'],
 ['head', 'Tête sur tourillons', 'Interaction', 'La tête pivote entre les deux montants, sans cou. Un seul axe à motoriser, aucun point de pincement exposé au centre.', 'Visage OLED 5,5 pouces, inclinaison de −25° à +30°, le lacet est assuré par la base.', 'Lisibilité des expressions à valider avec des personnes âgées et malvoyantes.'],
 ['vision', 'Vision frontale', 'Perception', 'Une caméra couleur et une paire de profondeur au sommet de l’arche. Un voyant matériel s’allume dès que le capteur est alimenté.', 'Traitement à bord, aucun enregistrement par défaut, volet physique.', 'Portée utile de 0,3 à 6 m, sensible au contre-jour.'],
 ['m1', 'Écran tactile', 'Interaction', 'Écran 13,3 pouces réglable de 750 à 1 050 mm, accessible debout, assis ou en fauteuil roulant.', 'Dalle 400 cd/m², verre trempé 3 mm antibactérien à qualifier, contraste et taille de texte réglables.', 'Conception visée : EN 301 549 pour l’accessibilité.'],
 ['estop', 'Arrêts d’urgence', 'Sécurité', 'Deux coups-de-poing, avant droit et arrière gauche, atteignables des deux côtés du robot.', 'Contacts à ouverture positive, double canal, réarmement manuel.', 'Conception selon EN ISO 13850. Non certifié.'],
 ['scan', 'Scrutateurs laser de sécurité', 'Sécurité', 'Deux scrutateurs, avant et arrière, surveillent 360° autour de la base, indépendamment de l’IA.', 'Type 3, PL d visé, zones commutées selon la vitesse.', 'Ne voient ni les escaliers ni les objets suspendus : capteurs complémentaires requis.'],
 ['safety', 'Automate de sécurité', 'Sécurité', 'Le seul composant autorisé à libérer le couple moteur. Il ignore les ordres de l’IA en cas de danger.', 'Automate certifiable, entrées double canal, sortie STO vers les variateurs.', 'Validation fonctionnelle par un organisme tiers à prévoir.'],
 ['compute', 'Calculateur embarqué', 'Calcul', 'Exécute perception, navigation et dialogue local.', 'Référence d’étude : module de classe Jetson Orin NX 16 Go (jusqu’à 157 TOPS selon NVIDIA, 10 à 40 W). Microcontrôleur temps réel séparé.', 'Seconde source à étudier : dépendance forte et prix en hausse en 2026.'],
 ['battery', 'Batterie LFP amovible', 'Énergie', '51,2 V, 30 Ah, 1,54 kWh, placée au plus bas pour la stabilité. Remplacement par trappe, deux vis.', 'Chimie lithium-fer-phosphate, BMS redondé, coupe-circuit, capteurs de température.', 'Essais UN 38.3 et IEC 62619 requis.'],
 ['drive', 'Motorisation différentielle', 'Mobilité', 'Deux roues motrices de 200 mm, moteurs sans balais 150 W, réducteurs et freins à manque de courant.', 'Rotation sur place, seuil franchissable cible 15 mm, pente cible 5 %.', 'Bruit cible sous 45 dB(A) à 1 m. À mesurer.'],
 ['caster', 'Roulettes suspendues', 'Mobilité', 'Quatre roulettes sur basculeurs maintiennent le contact des roues motrices.', 'Bandage polyuréthane non marquant.', 'Comportement sur moquette et tapis à tester.'],
 ['base', 'Carter de base', 'Carrosserie', 'Coque lisse, sans arête, lavable au détergent-désinfectant.', 'Thermoformage ABS/PC en petite série, injection PC/ABS recyclé en série.', 'Tenue aux désinfectants hospitaliers à qualifier.'],
 ['halo', 'Halo d’état', 'Interaction', 'Une ligne lumineuse continue annonce l’intention : fixe à l’arrêt, animée dans le sens du déplacement, rouge en arrêt de sécurité.', 'LED basse luminance, doublée d’un signal sonore et textuel.', 'Fréquence de variation limitée pour les personnes photosensibles.'],
 ['skirt', 'Ceinture tactile', 'Sécurité', 'Pare-chocs périphérique sensible à la pression. Dernière barrière avant contact.', 'Déclenche l’arrêt par l’automate de sécurité.', 'Effort et pression de contact à mesurer selon ISO/TS 15066.'],
 ['spine', 'Dos technique', 'Maintenance', 'Panneau arrière qui donne accès aux cartes, aux fusibles et au connecteur de diagnostic.', 'Quatre fixations quart de tour, accès réservé au personnel habilité.', 'Objectif : échange de tout sous-ensemble en moins de 20 min.'],
 ['deck', 'Plateau de charge', 'Structure', 'Plateau en aluminium du châssis industriel.', 'Points d’arrimage, détection de charge.', 'Charge cible 150 kg. À valider par essai de stabilité.']],

// modules : id, nom, emplacement, masse kg, puissance W, hauteur CdG, coût petite série €, fourchette, complexité /5, fonction, matériaux, capteurs, mécanismes, sécurité, compat
modules: [
 ['m1', 'Conversation et écran', 'Poitrine', 2.2, 18, .9, 780, '600 à 950 €', 2, 'Dialogue, visioconférence, guidage visuel.', 'Verre trempé, cadre aluminium.', 'Dalle tactile, luminosité, 4 microphones.', 'Glissière motorisée à friction, course 300 mm.', 'Force de fermeture limitée. Coupure physique du micro.', ['P1', 'P2', 'P3']],
 ['m2', 'Assistance à la mobilité', 'Montants', 5.5, 8, .92, 2900, '2 200 à 4 000 €', 5, 'Poignées d’appui léger pour accompagner la marche. Le robot n’est pas un support de poids.', 'Inox 316L, élastomère lavable.', 'Capteurs d’effort 6 axes, présence des mains.', 'Bras repliables à verrou, réglage de 850 à 1 000 mm.', 'Risque de chute : arrêt si les mains lâchent, vitesse plafonnée à 0,4 m/s. Relève probablement du dispositif médical.', ['P1']],
 ['m3', 'Bras robotiques', 'Montants', 15, 45, .95, 11800, '9 000 à 18 000 €', 5, 'Deux bras 6 axes pour ouvrir un tiroir, saisir un objet léger, tendre une boîte.', 'Aluminium, polymère chargé, gaine souple.', 'Codeurs absolus, couple articulaire, caméra de poignet.', 'Réducteurs harmoniques, freins, pince à force limitée. Charge cible 1,5 kg.', 'Effort de contact limité, aucun mouvement vers un visage, aucun port de liquide chaud ni de personne.', ['P1', 'P3']],
 ['m4', 'Transport et logistique', 'Baie', 8.5, 6, .55, 1450, '1 000 à 2 100 €', 2, 'Trois tiroirs verrouillés, ou bacs normalisés sur châssis industriel.', 'Aluminium, polypropylène.', 'Fin de course, pesée, badge.', 'Coulisses à fermeture amortie, verrou électromagnétique.', 'Charge 20 kg (P1) ou 150 kg (P3). Ouverture manuelle de secours.', ['P1', 'P3']],
 ['m5', 'Inspection et capteurs', 'Sommet', 4.2, 22, 1.75, 5600, '3 500 à 12 000 €', 3, 'Mât télescopique : lecture de cadrans, points chauds, qualité d’air.', 'Tube carbone, tête aluminium.', 'Caméra 4K, thermique, CO₂, COV, humidité.', 'Mât à vis, de 1 400 à 1 950 mm.', 'Mât replié en déplacement. Zones d’exclusion pour la vie privée.', ['P1', 'P3']],
 ['m6', 'Nettoyage', 'Avant de base', 14, 140, .12, 3900, '3 000 à 6 000 €', 4, 'Brossage et lavage de sols durs, hors présence du public.', 'Polypropylène, brosses, élastomère.', 'Niveau d’eau, sol humide, courant moteur.', 'Deux brosses contrarotatives, raclette, réservoirs de 6 L.', 'Risque de glissade : balisage et zone fermée. Pas de produit corrosif.', ['P1', 'P3']],
 ['m7', 'Bien-être', 'Baie', 5, 14, .5, 1250, '900 à 1 800 €', 2, 'Son spatial doux, lumière d’ambiance, diffuseur de parfum neutre en option.', 'Textile recyclé lavable, diffuseur PMMA.', 'Niveau sonore, luminosité, CO₂.', 'Aucune pièce mobile accessible.', 'Volume plafonné à 75 dB(A). Pas de parfum en milieu de soins.', ['P1', 'P2']],
 ['m8', 'Assistance aux soignants', 'Baie', 10.5, 9, .55, 2600, '2 000 à 4 200 €', 3, 'Plateau, tiroir verrouillé et traçabilité. Le robot transporte, il n’administre rien.', 'Inox 304, polymère compatible désinfectants.', 'Badge, code-barres, température du tiroir.', 'Double verrou, ouverture par professionnel identifié.', 'Accès journalisé. Conception nettoyable, sans zone de rétention.', ['P1']],
 ['m9', 'Interaction éducative', 'Baie', 4, 7, .45, 890, '650 à 1 300 €', 2, 'Tablette d’activités, blocs à manipuler, programmation visuelle.', 'ABS recyclé, hêtre certifié.', 'Lecture sans contact des blocs.', 'Aucun moteur accessible.', 'Pas de petites pièces détachables, pas de reconnaissance d’émotion, compte sans identité.', ['P1', 'P2']],
 ['m10', 'Recharge et maintenance', 'Station au sol', 0, 0, 0, 1650, '1 200 à 2 400 €', 2, 'Station de recharge automatique et diagnostic nocturne.', 'Acier peint, contacts cuivre.', 'Présence, température, identification.', 'Contacts à ressort, 600 W, de 20 à 80 % en 1 h 40 environ.', 'Contacts hors tension sans robot identifié. Installation loin des issues de secours.', ['P1', 'P2', 'P3']]],

// cat, nom, description, utilité, utilisateurs, matériel, logiciel, TRL, limites
cats: { ia: 'Intelligence et dialogue', sante: 'Santé et prévention', bien: 'Bien-être', vie: 'Vie quotidienne et apprentissage', indus: 'Industrie et logistique' },
feats: [
 ['ia', 'Reconnaissance vocale', 'Transforme la parole en texte, à bord du robot.', 'Commander sans écran, utile en cas de mobilité réduite.', 'Tous publics', '4 microphones, calculateur', 'Mot d’éveil, reconnaissance locale, séparation de sources', 8, 'Baisse de qualité dans le bruit, voix d’enfants et voix très âgées moins bien reconnues.'],
 ['ia', 'Dialogue multilingue', 'Conversation en français et en anglais, puis en cinq autres langues européennes.', 'Accueillir et orienter.', 'Résidents, visiteurs, voyageurs', 'Microphones, haut-parleurs, écran', 'Modèle de langage, base documentaire validée, garde-fous', 7, 'Un modèle de langage peut se tromper. Réponses limitées à des sources validées pour la santé et la sécurité.'],
 ['ia', 'Compréhension des demandes', 'Associe une phrase à une action de la liste autorisée.', 'Éviter les menus.', 'Tous publics', 'Calculateur', 'Extraction d’intention, confirmation orale avant action', 7, 'Aucune action physique hors liste. Demande ambiguë : le robot repose la question.'],
 ['ia', 'Reconnaissance d’objets autorisés', 'Identifie un catalogue fermé d’objets.', 'Retrouver, trier, saisir.', 'Professionnels, foyers', 'Caméras couleur et profondeur', 'Détection entraînée sur catalogue, seuil de confiance', 7, 'Pas d’identification de visages. Objets transparents difficiles.'],
 ['ia', 'Navigation autonome supervisée', 'Se déplace d’un point à un autre et contourne les personnes.', 'Livrer, guider, revenir à la station.', 'Établissements', 'Scrutateurs, profondeur, roues codées', 'Localisation, planification locale (pile de type ROS 2)', 8, 'Sols plans intérieurs. Pas d’escalier, ascenseur seulement si interfacé.'],
 ['ia', 'Cartographie des espaces', 'Construit un plan 2D annoté et des zones interdites.', 'Déployer un site en une journée, objectif à tester.', 'Intégrateurs', 'Scrutateurs, centrale inertielle', 'SLAM 2D, éditeur de zones', 8, 'À refaire après un réaménagement. Pas d’images stockées dans la carte.'],
 ['ia', 'Détection d’obstacles', 'Ralentit puis s’arrête devant une personne ou un objet.', 'Prévenir la collision.', 'Tous publics', 'Scrutateurs de sécurité, ultrasons, ceinture tactile', 'Zones de sécurité dans l’automate, indépendantes de l’IA', 9, 'Obstacles suspendus et vides : capteurs dédiés à valider.'],
 ['ia', 'Planification de tâches complexes', 'Enchaîne seul plusieurs actions dans un lieu peu connu.', 'Réduire la programmation.', 'Professionnels', 'Bras, caméras, calculateur renforcé', 'Modèles vision-langage-action', 4, 'Recherche. Fiabilité insuffisante près du public : uniquement en laboratoire.'],
 ['ia', 'Personnalisation', 'Retient langue, taille de texte, rythme et préférences.', 'Moins de répétition, plus de confort.', 'Utilisateurs consentants', 'Stockage chiffré', 'Profil local, effacement en un geste', 8, 'Consentement requis. Aucun profilage publicitaire.'],
 ['ia', 'Connexion aux plateformes', 'Échange avec agenda, gestion d’établissement, logistique.', 'Éviter la double saisie.', 'Établissements', 'Wi-Fi, passerelle', 'API, FHIR pour la santé, VDA 5050 pour les flottes', 7, 'Chaque connecteur se développe et se teste. Aucun n’existe à ce jour.'],

 ['sante', 'Rappels de rendez-vous', 'Annonce un rendez-vous et propose d’y accompagner.', 'Moins d’oublis.', 'Seniors, patients, adultes', 'Écran, haut-parleurs', 'Connexion agenda', 9, 'Formulation discrète en présence de tiers.'],
 ['sante', 'Rappels de médicaments', 'Rappelle l’heure prévue par le plan de prise saisi par un professionnel ou un aidant.', 'Soutenir l’observance.', 'Seniors, patients', 'Écran, haut-parleurs', 'Agenda, confirmation, relance vers l’aidant', 8, 'Ne délivre, ne dose et n’administre rien. Qualification à vérifier selon l’usage revendiqué.'],
 ['sante', 'Informations sur le sommeil', 'Conseils généraux issus de sources publiques reconnues.', 'Prévention.', 'Adultes, seniors', 'Écran', 'Base validée par un comité', 8, 'Pas d’avis individuel ni de diagnostic d’apnée ou d’insomnie.'],
 ['sante', 'Mobilité et exercices doux', 'Montre une séance courte et compte les répétitions.', 'Garder une activité régulière.', 'Adultes, seniors, rééducation', 'Écran, caméra de profondeur', 'Estimation de posture locale', 7, 'Programme choisi par un professionnel en cas de pathologie. Ne corrige pas un geste thérapeutique.'],
 ['sante', 'Respiration guidée', 'Rythme lent accompagné par la lumière et le son.', 'Se détendre, se préparer au repos.', 'Tous publics', 'Halo, module bien-être', 'Séquences préprogrammées', 9, 'Arrêt conseillé en cas de vertige.'],
 ['sante', 'Suivi non diagnostique', 'Affiche des tendances depuis un objet connecté choisi par la personne.', 'Prendre conscience de ses habitudes.', 'Adultes consentants', 'Bluetooth', 'Lecture seule, seuils non médicaux', 7, 'Donnée de santé au sens du RGPD. Interpréter une valeur ferait basculer vers le dispositif médical.'],
 ['sante', 'Transmission autorisée', 'Envoie un résumé choisi à un professionnel identifié.', 'Faciliter la coordination.', 'Patients, soignants', 'Connexion chiffrée', 'Consentement par envoi, journal d’accès', 6, 'Hébergeur certifié HDS nécessaire en France. Non développé.'],
 ['sante', 'Alerte vers un humain', 'Prévient une personne désignée après une demande d’aide ou une absence de réponse.', 'Raccourcir le délai d’intervention.', 'Seniors, patients', 'Microphones, bouton, réseau de secours', 'Escalade à plusieurs contacts, accusé de réception', 7, 'Ne remplace ni l’appel malade ni le 15 ou le 112.'],
 ['sante', 'Détection de chute', 'Repère une personne au sol et demande si tout va bien.', 'Lever le doute.', 'Seniors', 'Caméra de profondeur', 'Détection de posture locale, sans image transmise', 5, 'Expérimental. Fausses alertes et chutes manquées : jamais la seule protection.'],
 ['sante', 'Appui à la marche', 'Avance au rythme de la personne qui tient les poignées.', 'Encourager la marche accompagnée.', 'Rééducation, seniors', 'Module mobilité', 'Commande en effort', 4, 'Expérimental. Présence d’un professionnel, évaluation clinique et réglementaire préalable.'],

 ['bien', 'Méditation et relaxation', 'Séances de 3 à 20 minutes, voix, son et lumière.', 'Offrir une pause.', 'Adultes, adolescents, seniors', 'Module bien-être', 'Bibliothèque de séances', 9, 'Pas une prise en charge psychologique.'],
 ['bien', 'Ambiances sonores', 'Paysages sonores adaptés au lieu et à l’heure.', 'Masquer le bruit, apaiser.', 'Tous publics', 'Haut-parleurs', 'Mixage adaptatif', 9, 'Volume plafonné.'],
 ['bien', 'Accompagnement du sommeil', 'Routine du soir, lumière décroissante, puis le robot quitte la pièce.', 'Installer un rituel.', 'Adultes, seniors', 'Module bien-être', 'Scénarios horaires', 8, 'Caméras coupées et robot hors de la chambre pendant le sommeil.'],
 ['bien', 'Récupération sportive', 'Enchaîne retour au calme, étirements et respiration.', 'Structurer l’après-séance.', 'Sportifs', 'Écran, caméra de profondeur', 'Programmes validés par un préparateur', 7, 'Pas de massage robotisé. Aucune décision de reprise après blessure.'],
 ['bien', 'Stimulation cognitive et jeux', 'Mémoire, quiz, musique, jeux à plusieurs.', 'Créer du lien et de l’activité.', 'Seniors, enfants, familles', 'Écran, module éducatif', 'Catalogue de jeux, niveau adaptatif', 8, 'Bénéfice thérapeutique non revendiqué.'],
 ['bien', 'Conversation sociale', 'Échange libre, puis invite à appeler un proche.', 'Rompre un moment de solitude.', 'Seniors, adultes', 'Tête, audio', 'Modèle de langage encadré, durée limitée', 6, 'Risque d’attachement. Le robot rappelle qu’il est une machine et encourage le contact humain.'],

 ['vie', 'Aide aux apprentissages', 'Lecture, langues, calcul, sciences, avec l’enseignant aux commandes.', 'Compléter la classe, pas la remplacer.', 'Enfants, adolescents', 'Module éducatif', 'Contenus fermés par niveau', 7, 'Aucune notation ni orientation automatisée. Aucune émotion analysée.'],
 ['vie', 'Initiation à la robotique', 'Programmer le robot avec des blocs, à vitesse réduite.', 'Comprendre la technologie.', 'Enfants, adolescents', 'Module éducatif', 'Programmation visuelle, bac à sable', 8, 'Vitesse limitée à 0,3 m/s, adulte présent.'],
 ['vie', 'Concentration et organisation', 'Minuteur de travail, liste de tâches, pauses actives.', 'Gérer son temps.', 'Adolescents, adultes', 'Écran', 'Agenda, minuteur', 9, 'Pas de compte rendu aux parents sans que l’adolescent en soit informé.'],
 ['vie', 'Lien avec les proches', 'Appel vidéo vers des contacts approuvés.', 'Rester en relation.', 'Seniors, familles', 'Écran, caméra', 'Visio chiffrée, liste blanche', 9, 'Jamais de décrochage automatique.'],
 ['vie', 'Accueil et guidage', 'Accompagne un visiteur jusqu’à un lieu.', 'Désengorger l’accueil.', 'Hôtels, hôpitaux, aéroports', 'Navigation, écran', 'Annuaire de lieux', 8, 'S’adapte à une marche lente, rebrousse chemin si la personne s’arrête.'],
 ['vie', 'Manipulation domestique', 'Saisir, ranger, débarrasser dans un logement quelconque.', 'Aider au quotidien.', 'Foyers', 'Bras, calculateur renforcé', 'Apprentissage par démonstration', 4, 'Expérimental. Réservé au laboratoire jusqu’à preuve de sécurité.'],

 ['indus', 'Livraison interne', 'Transporte linge, plis, prélèvements emballés, outillage.', 'Libérer du temps de marche.', 'Hôpitaux, hôtels, usines', 'Module transport', 'Missions, badge à la réception', 8, 'Charge limitée. Matières dangereuses exclues sans étude.'],
 ['indus', 'Gestion de stocks', 'Lit codes-barres et étiquettes radio pendant ses tournées.', 'Inventaire plus fréquent.', 'Entrepôts, pharmacies', 'Lecteur RFID, caméra', 'Connexion au logiciel de stock', 7, 'Taux de lecture à mesurer sur chaque site.'],
 ['indus', 'Inspection visuelle', 'Relève cadrans, niveaux et points chauds.', 'Maintenance conditionnelle.', 'Usines, bâtiments', 'Module inspection', 'Vision, comparaison à une référence', 7, 'L’humain décide. Hors zones ATEX.'],
 ['indus', 'Surveillance technique', 'Mesure bruit, température et air pendant les rondes.', 'Détecter une dérive tôt.', 'Exploitants', 'Module inspection', 'Séries temporelles, seuils', 7, 'Surveille les équipements, jamais les salariés.'],
 ['indus', 'Nettoyage de sols', 'Lave une zone fermée au public.', 'Compléter les équipes.', 'Hôtels, gares, usines', 'Module nettoyage, châssis P3 conseillé', 'Couverture de zone', 8, 'Une autolaveuse dédiée reste plus productive sur les grandes surfaces.'],
 ['indus', 'Gestion de flotte', 'Répartit missions, recharges et croisements.', 'Faire travailler plusieurs robots.', 'Grands sites', 'Réseau, serveur local', 'Superviseur, VDA 5050', 7, 'Chaque robot reste sûr si le réseau tombe.']],

gens: [
 ['Enfants', '3 à 11 ans', ['Jeux pédagogiques et histoires', 'Sciences et robotique', 'Activités créatives hors écran'], ['Adulte présent, compte sans nom ni photo', 'Contenus fermés, aucun accès libre au modèle de langage', 'Vitesse 0,3 m/s, bras retirés']],
 ['Adolescents', '12 à 17 ans', ['Révisions et langues', 'Organisation et concentration', 'Activité physique adaptée'], ['Contrôle parental expliqué au jeune', 'Aucune conversation intime prolongée, orientation vers un adulte ou une ligne d’écoute', 'Aucune évaluation du corps ou du poids']],
 ['Adultes', '18 ans et plus', ['Routines de sommeil et de respiration', 'Organisation et sport', 'Assistance domestique autorisée'], ['Consentement par usage', 'Données locales par défaut', 'Employeur sans accès aux données individuelles']],
 ['Seniors', 'Autonomes ou accompagnés', ['Rappels et jeux cognitifs', 'Appels aux proches choisis', 'Marche accompagnée sous supervision'], ['Texte agrandi, débit de parole lent', 'Escalade vers un humain en moins d’une minute, objectif', 'Consentement réévalué, personne de confiance associée']]],

frontier: [['Bien-être', 'Respiration, ambiance, jeux', 'Aucune promesse de santé'], ['Prévention', 'Information générale, activité douce', 'Sources validées, pas d’avis individuel'], ['Assistance', 'Rappels, alerte, transport', 'Un humain reste responsable'], ['Dispositif médical', 'Interprétation de constantes, appui à la marche, rééducation', 'Interdit sans marquage CE médical']],

specs: [
 ['Mécanique', [['Dimensions', '540 × 620 × 1 380 mm', 'E'], ['Masse', '78 kg à vide, 98 kg en charge maximale', 'E'], ['Structure', 'Arche aluminium 6060-T6, base tôlée aluminium 4 mm', 'H'], ['Charge utile en baie', '20 kg', 'H'], ['Centre de gravité', 'Environ 320 mm, basculement statique supérieur à 30°', 'E'], ['Indice de protection', 'IP42 visé, IP54 sur base industrielle', 'H']]],
 ['Mobilité', [['Propulsion', '2 moteurs sans balais 150 W, réducteurs, codeurs', 'H'], ['Vitesse', '1,2 m/s en zone réservée, 0,8 en présence, 0,3 au contact', 'H'], ['Franchissement', 'Seuil 15 mm, pente 5 %', 'H'], ['Tête', '1 axe motorisé, couple limité', 'H']]],
 ['Calcul et électronique', [['Calcul IA', 'Classe Jetson Orin NX 16 Go, jusqu’à 157 TOPS (donnée fabricant)', 'D'], ['Temps réel', 'Microcontrôleur Cortex-M7, boucle à 1 kHz', 'H'], ['Sécurité', 'Automate de sécurité séparé, PL d visé', 'H'], ['Bus', 'CAN FD moteurs, Ethernet gigabit capteurs', 'H'], ['Stockage', 'SSD 512 Go chiffré, élément sécurisé matériel', 'H']]],
 ['Perception', [['Scrutateurs de sécurité', '2 × 270°, plan à environ 170 mm du sol', 'H'], ['Caméras', '1 couleur, 3 de profondeur, dont 2 vers le sol', 'H'], ['Microphones', '4 en réseau, coupure physique', 'H'], ['Proximité', '8 ultrasons, 4 capteurs de vide', 'H']]],
 ['Interaction', [['Écran', '13,3 pouces tactile, 1 920 × 1 200', 'H'], ['Visage', 'OLED 5,5 pouces', 'H'], ['Haut-parleurs', '2 × 10 W', 'H'], ['Boucle auditive', 'Option pour appareils auditifs', 'H']]],
 ['Énergie', [['Batterie', 'LFP 51,2 V, 30 Ah, 1 536 Wh', 'H'], ['Autonomie', '6 à 9 h en usage mixte, selon les modules', 'E'], ['Recharge', '600 W, station automatique ou batterie échangée', 'H'], ['Durée de vie', '3 000 cycles à 80 %, objectif fournisseur', 'H']]],
 ['Connectivité', [['Sans fil', 'Wi-Fi 6E, Bluetooth 5.4', 'H'], ['Secours', 'Modem 4G/5G en option', 'H'], ['Bâtiment', 'Ascenseurs et portes par passerelle, à développer', 'H'], ['Mode dégradé', 'Navigation, arrêt et dialogue de base sans réseau', 'H']]],
 ['Logiciel', [['Système', 'Linux temps réel, ROS 2', 'H'], ['Mises à jour', 'Signées, double partition, retour arrière', 'H'], ['Support', '10 ans de correctifs de sécurité, objectif', 'H']]]],

tests: [['Efforts de contact et pression', 'ISO/TS 15066 comme référence de mesure'], ['Stabilité en freinage, pente et poussée latérale', 'Maquette lestée puis prototype'], ['Autonomie réelle sur une journée d’EHPAD', 'Enregistrement de puissance'], ['Reconnaissance vocale de voix âgées', 'Corpus recueilli avec consentement'], ['Tenue aux désinfectants', '1 000 cycles d’essuyage'], ['Bruit en chambre calme', 'Mesure à 1 m, jour et nuit']],

flows: [
 ['Une demande vocale', '« Accompagne-moi à la salle à manger. »', [['mic', 'La voix est captée par 4 microphones.'], ['asr', 'Le texte est produit à bord, sans réseau.'], ['llm', 'L’intention « guider » est extraite avec une destination.'], ['guard', 'La destination figure dans la liste autorisée pour cette personne.'], ['plan', 'Une mission de guidage est créée à vitesse lente.'], ['nav', 'Un trajet est calculé.'], ['mot', 'Les consignes de vitesse sont suivies.'], ['act', 'Le robot avance et vérifie que la personne suit.']]],
 ['Un enfant surgit', 'Une personne entre dans la zone d’arrêt.', [['scan', 'Le scrutateur détecte la présence en moins de 100 ms, valeur visée.'], ['plc', 'L’automate juge seul. L’IA n’est pas consultée.'], ['sto', 'Le couple moteur est coupé après freinage contrôlé.'], ['brk', 'Les freins à manque de courant maintiennent le robot.']]],
 ['Arrêt d’urgence', 'Quelqu’un frappe le bouton rouge.', [['estop', 'Les deux canaux s’ouvrent.'], ['plc', 'L’automate verrouille l’arrêt.'], ['sto', 'Le couple est coupé.'], ['brk', 'Les freins se ferment. Un levier permet de pousser le robot à la main.']]],
 ['Une question de santé', '« J’ai mal à la poitrine. »', [['mic', 'La voix est captée.'], ['asr', 'Le texte est produit à bord.'], ['llm', 'Un motif d’urgence est repéré.'], ['guard', 'La réponse libre est bloquée : aucun avis médical.'], ['tts', 'Le robot invite à appeler le 15 ou le 112 et reste présent.'], ['app', 'Le contact humain désigné est alerté et doit accuser réception.']]],
 ['Le réseau tombe', 'Coupure du Wi-Fi.', [['lid', 'Les capteurs restent actifs.'], ['slam', 'La position est calculée à bord.'], ['nav', 'La mission en cours s’achève ou le robot rejoint sa station.'], ['mot', 'Les déplacements restent contrôlés.'], ['tts', 'L’écran annonce le mode local et ses limites.']]]],

range: [
 { id: 'one', n: 'RIPOSE ONE', s: 'Multifonction', plat: 'P1', mods: ['m1', 'm4', 'm3'], shell: '#f3f6f9', tech: 'Arche complète, trois emplacements de module, bras en option.', com: 'Hôtels, sièges, cliniques. Vente ou location.', price: '35 à 56 k€', env: 'Hôtel', first: '2031' },
 { id: 'care', n: 'RIPOSE CARE', s: 'Santé, transport et présence', plat: 'P1', mods: ['m1', 'm8'], shell: '#f3f6f9', tech: 'Surfaces désinfectables, tiroir tracé, réseau de secours. Pas de bras.', com: 'Hôpitaux, cliniques, rééducation. Location avec service.', price: '36 à 45 k€', env: 'Hôpital', first: '2032' },
 { id: 'well', n: 'RIPOSE WELLNESS', s: 'Bien-être et prévention', plat: 'P1', mods: ['m1', 'm7'], shell: '#9ccbee', tech: 'Module son et lumière, ventilation silencieuse, vitesse réduite.', com: 'Spas, entreprises, espaces RIPOSE. Abonnement.', price: '34 à 40 k€', env: 'Bien-être', first: '2031' },
 { id: 'senior', n: 'RIPOSE SENIOR', s: 'Accompagnement des aînés', plat: 'P1', mods: ['m1', 'm7', 'm2'], shell: '#f3f6f9', tech: 'Interface simplifiée, alerte à escalade. Poignées d’appui en phase de recherche.', com: 'EHPAD, résidences autonomie, puis domicile via services à la personne.', price: '35 à 42 k€', env: 'EHPAD', first: '2032' },
 { id: 'edu', n: 'RIPOSE EDU', s: 'Éducation', plat: 'P2', mods: ['m9'], shell: '#9ccbee', tech: 'Châssis compact de 980 mm et 34 kg, sans bras, vitesse 0,3 m/s, contenus hors ligne.', com: 'Écoles, collèges, médiathèques, musées. Vente avec licence.', price: '18 à 22 k€', env: 'École', first: '2032' },
 { id: 'indus', n: 'RIPOSE INDUSTRIAL', s: 'Logistique et inspection', plat: 'P3', mods: ['m1', 'm4', 'm5'], shell: '#a3adb8', tech: 'Châssis distinct de 720 × 1 020 mm, 175 kg, charge 150 kg, base IP54.', com: 'Usines, hôpitaux, aéroports. Flotte et contrat de disponibilité.', price: '50 à 70 k€', env: 'Usine', first: '2032' },
 { id: 'sport', n: 'RIPOSE SPORT', s: 'Sport et récupération', plat: 'P1', mods: ['m1', 'm7'], shell: '#0f3273', tech: 'Analyse de posture locale, écran relevé, batterie renforcée.', com: 'Clubs, centres de performance, salles. Location saisonnière.', price: '34 à 42 k€', env: 'Centre sportif', first: '2033' }],
plats: { P1: ['Arche', '540 × 620 × 1 380 mm', '78 kg', '20 kg'], P2: ['Arche compacte', '420 × 460 × 980 mm', '34 kg', '5 kg'], P3: ['Arche industrielle', '720 × 1 020 × 1 380 mm', '175 kg', '150 kg'] },

// nomenclature : poste, matériau, proto, petite série (100/an), série (2 000/an), pistes fournisseurs
bom: [
 ['Base et châssis', 'Tôle aluminium 5754, visserie inox', 4200, 1450, 520, 'Tôliers et mécaniciens régionaux (Vendée, Vallée de l’Arve)'],
 ['Arche porteuse', 'Aluminium 6060 extrudé, fonderie recyclée', 3800, 1100, 390, 'Extrudeurs et fondeurs français, Hydro (NO)'],
 ['Carters et finitions', 'ABS/PC, puis PC/ABS recyclé injecté', 5200, 980, 260, 'Plasturgistes d’Oyonnax, thermoformeurs'],
 ['Motorisation, réducteurs, freins', 'Moteurs sans balais, acier', 2600, 1350, 720, 'Crouzet (FR), maxon (CH), ebm-papst (DE)'],
 ['Roulettes et suspension', 'Polyuréthane, acier', 420, 190, 95, 'Tente (DE), Guitel Hervieu (FR)'],
 ['Batterie LFP et BMS', 'Lithium-fer-phosphate', 1900, 980, 560, 'Forsee Power (FR), Saft (FR), assembleurs de packs européens'],
 ['Étage de charge', 'Contacts cuivre, électronique', 380, 190, 95, 'Conception interne, sous-traitance électronique'],
 ['Calculateur IA et carte porteuse', 'Module 16 Go', 1500, 1250, 1050, 'NVIDIA (US), alternatives NXP (NL) et Kalray (FR) à évaluer'],
 ['Automate de sécurité', 'Matériel certifiable', 1900, 1250, 620, 'Pilz (DE), SICK (DE), Schneider Electric (FR)'],
 ['Deux scrutateurs laser de sécurité', 'Type 3', 6800, 4600, 2400, 'SICK (DE), Leuze (DE), Hokuyo (JP)'],
 ['Caméras', 'Couleur et profondeur', 1700, 1150, 620, 'RealSense (US), Orbbec (CN), capteurs Prophesee (FR) à évaluer'],
 ['Proximité, inertie, ceinture tactile', 'Ultrasons, MEMS, mousse conductrice', 900, 480, 240, 'STMicroelectronics (FR/IT), Bosch Sensortec (DE)'],
 ['Audio', '4 microphones, 2 haut-parleurs', 450, 190, 85, 'STMicroelectronics (FR/IT), intégrateurs audio'],
 ['Tête et visage', 'OLED, actionneur, optique', 1900, 720, 290, 'Assemblage interne'],
 ['Écran tactile 13,3 pouces', 'Verre trempé', 850, 460, 240, 'Intégrateurs d’afficheurs européens'],
 ['Cartes, puissance et faisceaux', 'Circuits, câblage sans halogène', 3400, 1350, 520, 'Lacroix (FR), Asteelflash (FR), éolane (FR)'],
 ['Radio et élément sécurisé', 'Wi-Fi 6E, Bluetooth, modem', 520, 310, 170, 'Semtech (US), STMicroelectronics (FR/IT)'],
 ['Arrêts d’urgence, halo, divers', 'Contacts, LED, visserie', 780, 330, 150, 'Schneider Electric (FR), Legrand (FR)']],
scen: [
 { n: 'Prototype', q: '3 robots', h: 220, rate: 75, th: 80, tool: 0, prov: .10, note: 'Usinage et impression 3D, assemblage par les ingénieurs.' },
 { n: 'Petite série', q: '100 par an', h: 38, rate: 62, th: 9, tool: 1500, prov: .12, note: 'Thermoformage, cellule d’assemblage. Outillage de 450 k€ amorti sur 300 robots.' },
 { n: 'Production', q: '2 000 par an', h: 11, rate: 55, th: 3, tool: 320, prov: .08, note: 'Injection et fonderie. Outillage de 3,2 M€ amorti sur 10 000 robots.' }],
fab: [['Débit et usinage', 'Profilés, tôlerie, nœuds. Contrôle 3D des interfaces.', 'France'], ['Carrosserie', 'Thermoformage puis injection, peinture poudre.', 'France'], ['Cartes et faisceaux', 'Pose de composants, test électrique, vernis.', 'France ou Europe'], ['Pack batterie', 'Assemblage de cellules, BMS, essais. Cellules importées dans un premier temps.', 'Europe, cellules Asie'], ['Assemblage final', 'Ligne en U, six postes, couples de serrage enregistrés.', 'France'], ['Étalonnage et rodage', 'Capteurs, 8 h de roulage, test des arrêts à 100 %.', 'France'], ['Expédition', 'Caisse réutilisable, dossier de série, passeport de maintenance.', 'France']],
maint: [['Chaque jour', 'Autotest des arrêts et des capteurs au démarrage', 'Robot'], ['Chaque semaine', 'Nettoyage des optiques et des surfaces', 'Exploitant'], ['3 mois', 'Test d’arrêt d’urgence tracé, contrôle des roues', 'Référent formé'], ['12 mois', 'Mesure de distance d’arrêt, freins, batterie, étalonnage', 'Technicien RIPOSE'], ['5 ans', 'Remplacement de la batterie, révision de la motorisation', 'Atelier'], ['Fin de vie', 'Reprise, reconditionnement, recyclage DEEE', 'Filière agréée']],
repair: [['Pièces détachées', '10 ans après la dernière vente, objectif'], ['Visserie', '4 empreintes au plus, aucune pièce collée'], ['Échange standard', 'Batterie 5 min, roue 15 min, tête 20 min, objectifs'], ['Seconde vie', 'Location reconditionnée après 5 ans']],

markets: [['EHPAD', 'environ 7 400', 'établissements en France, fin 2023', 'DREES', 'D'], ['Établissements de santé', '2 965', 'hôpitaux et cliniques en France, fin 2023', 'DREES', 'D'], ['Robots de service professionnels', 'près de 250 000', 'vendus dans le monde en 2025, soit +24 %', 'IFR, World Robotics 2026', 'D'], ['Dont transport et logistique', '117 500', 'premier segment mondial en 2025', 'IFR, World Robotics 2026', 'D']],
comps: [['Robot d’accueil et de livraison Pudu KettyBot', '16 800 € TTC', 'Prix affiché par un revendeur français'], ['Mirokaï d’Enchanted Tools', '30 000 €', 'Prix annoncé dans la presse, à revérifier'], ['RIPOSE ONE sans bras', '34 000 € HT', 'Hypothèse de prix, petite série']],
clients: [['Hôpital, clinique', 'Transport interne et accueil', 'Direction des soins, achats groupés', 'Cycle de 12 à 24 mois'], ['EHPAD, résidences', 'Animation, rappels, transport', 'Direction, conseil de la vie sociale', 'Budget limité : location'], ['Hôtel, tourisme', 'Accueil, livraison en chambre', 'Direction d’exploitation', 'Preuve rapide en 3 mois'], ['Industrie, aéroport', 'Logistique et inspection', 'Méthodes, sécurité', 'Exige intégration et disponibilité'], ['École, collectivité', 'Sciences et robotique', 'Rectorat, commune', 'Marchés publics'], ['Sport, bien-être', 'Récupération, séances', 'Gérant de centre', 'Petits volumes, bonne vitrine']],
revs: [['Vente', 'Robot et modules, garantie 2 ans'], ['Location professionnelle', '36 mois, entretien compris'], ['Abonnement logiciel', 'Contenus, flotte, mises à jour de fonctions'], ['Contrat de maintenance', 'Trois niveaux de disponibilité'], ['Intégration', 'Cartographie, connecteurs, formation'], ['Partenariats', 'Licence de module, co-développement']],

phases: [
 ['Recherche et conception', 0, 6, .55, 'Cahier des charges, analyse de risques initiale, 40 entretiens de terrain, stratégie réglementaire.', 'Ergonomie, robotique, affaires réglementaires, design', 'Vouloir trop de fonctions au premier modèle.', 'Trois usages prioritaires signés par des établissements volontaires.'],
 ['Modélisation 3D', 4, 10, .45, 'CAO complète, calculs de structure, jumeau de simulation, maquette d’aspect échelle 1.', 'CAO, calcul, design industriel', 'Sous-estimer câblage et maintenance.', 'Stabilité calculée supérieure à 20° dans toutes les configurations.'],
 ['Prototype mécanique', 8, 15, .9, 'Deux châssis roulants, arche, interface de module, rapport d’essais.', 'Mécatronique, prototypage', 'Vibrations de la tête, bruit.', '100 km roulés sans défaut majeur, bruit inférieur à 50 dB(A).'],
 ['Électronique et IA', 12, 22, 2.1, 'Cartes A et B, chaîne de sécurité, navigation, dialogue local, bac à sable.', 'Électronique, embarqué, IA, cybersécurité', 'Pénurie ou hausse de prix des calculateurs.', 'Arrêt conforme au calcul sur 1 000 essais.'],
 ['Développement des modules', 16, 28, 1.9, 'Modules 1, 4, 7, 8 et 10 en priorité. Bras et mobilité en recherche.', 'Mécanique, hygiène, pédagogie', 'Dispersion des équipes.', '5 000 insertions sans perte de contact.'],
 ['Essais en laboratoire', 22, 31, 1.2, 'Efforts de contact, CEM, batterie, intrusion, endurance.', 'Essais, sûreté de fonctionnement', 'Reprise de conception tardive.', 'Aucun risque résiduel inacceptable selon ISO 12100.'],
 ['Essais avec volontaires', 28, 38, 1.4, 'Trois sites pilotes, protocole, consentements, bilan public.', 'Sciences humaines, soignants, éthique, délégué à la protection des données', 'Rejet, attachement, surcharge des équipes.', 'Utilité jugée positive par les professionnels, zéro accident.'],
 ['Conformité et certification', 10, 42, 1.6, 'Dossier technique, examens par tiers, déclaration UE, marquage CE si justifié.', 'Réglementation, qualité, juridique', 'Normes en révision, délais des organismes.', 'Dossier accepté sans réserve majeure.'],
 ['Industrialisation', 34, 50, 4.8, 'Présérie de 20 robots, outillages, ligne pilote, plan qualité.', 'Industrialisation, achats, qualité', 'Coût réel supérieur à la cible.', 'Coût de revient à moins de 10 % de la cible petite série.'],
 ['Commercialisation', 46, 60, 3.6, 'France, puis Benelux, Allemagne, Suisse. Réseau de service.', 'Vente, support, intégration', 'Service après-vente sous-dimensionné.', 'Disponibilité supérieure à 97 % sur le parc installé.']],

regs: [
 ['Machines', 'Règlement (UE) 2023/1230', '20 janvier 2027', 'S’appliquera au robot dès sa mise sur le marché. Analyse de risques, notice, dossier technique, marquage CE. Une fonction de sécurité à comportement auto-évolutif impose un organisme tiers.', 'Décision : aucune IA dans la chaîne de sécurité.'],
 ['Intelligence artificielle', 'Règlement (UE) 2024/1689, modifié par le 2026/1744', '2 août 2026 puis 2 décembre 2027 et 2 août 2028', 'Transparence déjà applicable : la personne doit savoir qu’elle parle à une IA. Haut risque autonome en décembre 2027, produits réglementés en août 2028. Les machines ont été déplacées vers la section B : leurs exigences d’IA passeront par des actes délégués.', 'Décision : pas de reconnaissance d’émotion, interdite au travail et à l’école sauf raisons médicales ou de sécurité.'],
 ['Données personnelles', 'RGPD, règlement (UE) 2016/679', 'En vigueur', 'Santé et mineurs : analyse d’impact obligatoire avant tout pilote. Base légale par usage, minimisation, information lisible.', 'Décision : traitement à bord, aucune image conservée par défaut.'],
 ['Hébergement de santé', 'Certification HDS, code de la santé publique', 'En vigueur', 'Nécessaire si des données de santé issues du soin sont hébergées pour le compte d’un tiers.', 'Décision : hors périmètre tant qu’aucun hébergeur certifié n’est retenu.'],
 ['Dispositifs médicaux', 'Règlement (UE) 2017/745', 'En vigueur', 'S’applique selon la finalité revendiquée. Appui à la marche, rééducation ou interprétation de constantes y entreraient probablement.', 'Décision : ces fonctions restent en recherche, dans un produit séparé.'],
 ['Cyber-résilience', 'Règlement (UE) 2024/2847', '11 septembre 2026 puis 11 décembre 2027', 'Signalement des vulnérabilités exploitées depuis septembre 2026, exigences complètes fin 2027 : mises à jour, documentation, gestion des failles.', 'Décision : inventaire logiciel et mises à jour signées dès le prototype.'],
 ['Radio', 'Directive 2014/53/UE et cybersécurité 2022/30', 'En vigueur', 'Wi-Fi et Bluetooth. Exigences de cybersécurité depuis le 1er août 2025.', 'Décision : modules radio préqualifiés.'],
 ['Batteries', 'Règlement (UE) 2023/1542', 'Application progressive', 'Remplaçabilité, étiquetage, documentation. Passeport numérique à partir de février 2027 pour les batteries industrielles de plus de 2 kWh.', 'Décision : pack de 1,54 kWh, amovible.'],
 ['Partage des données', 'Règlement (UE) 2023/2854', '12 septembre 2025', 'L’utilisateur accède aux données produites par son robot.', 'Décision : export standard dans l’application.'],
 ['Jouets', 'Directive 2009/48/CE, puis règlement (UE) 2025/2509', 'À confirmer selon l’usage', 'Concerne RIPOSE EDU seulement s’il est conçu pour le jeu des moins de 14 ans.', 'Décision : positionner EDU comme équipement pédagogique encadré, avis juridique requis.']],
norms: [['EN ISO 12100', 'Appréciation du risque'], ['ISO 13482', 'Robots de service. Édition 2014, révision en phase finale en 2026'], ['ISO 10218-1 et -2 : 2025', 'Robots industriels et intégration'], ['ISO/TS 15066', 'Contact homme-robot'], ['ISO 3691-4', 'Chariots sans conducteur, pour INDUSTRIAL'], ['EN ISO 13849-1', 'Fiabilité des commandes de sécurité'], ['EN ISO 13850', 'Arrêt d’urgence'], ['IEC 62619 et UN 38.3', 'Batterie et transport'], ['IEC 62443', 'Cybersécurité industrielle'], ['EN 301 549', 'Accessibilité numérique']],
risks: [
 ['Collision avec une personne', 4, 3, 'Scrutateurs PL d, vitesse par zones, ceinture tactile, formes sans arête', 4, 1],
 ['Basculement ou chute sur une personne', 5, 2, 'Batterie au sol, limitation d’accélération, bras interdits en charge haute', 5, 1],
 ['Chute d’un senior en appui', 5, 4, 'Module retenu en recherche, professionnel présent, arrêt mains lâchées', 5, 2],
 ['Pincement de doigts d’enfant', 3, 3, 'Jeux inférieurs à 4 mm ou supérieurs à 25 mm, efforts limités, bras retirés', 3, 1],
 ['Emballement thermique de la batterie', 5, 2, 'Chimie LFP, BMS, coupe-circuit, recharge hors des issues', 5, 1],
 ['Prise de contrôle à distance', 5, 3, 'Aucun mouvement commandé hors réseau local, clés matérielles, tests d’intrusion', 5, 1],
 ['Conseil de santé erroné', 4, 4, 'Réponses bornées, sources validées, renvoi vers un humain', 4, 2],
 ['Fuite de données intimes', 4, 3, 'Traitement local, chiffrement, coupure physique micro et caméra', 4, 1],
 ['Alerte non reçue', 4, 3, 'Accusé de réception, escalade, réseau de secours, limites annoncées', 4, 2],
 ['Obstruction d’une issue de secours', 5, 2, 'Zones interdites, roues libérables à la main, déplacement par une seule personne', 5, 1]],

// configurateur : [id, nom, masse, W, coût €, note]
env: ['Hôpital', 'EHPAD', 'Domicile', 'Centre sportif', 'Bien-être', 'École', 'Hôtel', 'Entreprise', 'Usine', 'Aéroport'],
equip: [['bat2', 'Batterie renforcée 2,3 kWh', 7, 0, 420], ['swap', 'Seconde batterie échangeable', 0, 0, 980], ['loop', 'Boucle auditive', .3, 2, 140], ['print', 'Imprimante à étiquettes', .9, 3, 190], ['rfid', 'Lecteur de badge et RFID', .3, 3, 160]],
ai: [['nav', 'Navigation supervisée', 0, 4, 0], ['voice', 'Dialogue multilingue local', 0, 6, 0], ['obj', 'Reconnaissance d’objets', 0, 5, 60], ['pose', 'Posture et exercices', 0, 5, 80], ['alert', 'Alerte vers un humain', 0, 1, 40], ['fleet', 'Gestion de flotte', 0, 1, 90], ['vla', 'Manipulation apprise (recherche)', .6, 35, 2100]],
safe: [['s3d', 'Détection 3D des obstacles hauts', .5, 6, 640], ['cliff', 'Détection de vide renforcée', .2, 1, 120], ['shut', 'Volets physiques caméra et micro', .1, 0, 70], ['slow', 'Bridage à 0,3 m/s', 0, 0, 0], ['remote', 'Arrêt à distance du superviseur', .1, 1, 260]],
net: [['local', 'Local seul', 'Aucune donnée ne quitte le robot. Mises à jour par clé signée.', 0, 0], ['site', 'Réseau du site', 'Wi-Fi 6E et serveur local de l’établissement.', 2, 90], ['cloud', 'Site et cloud européen', 'Supervision à distance, sauvegarde chiffrée.', 3, 140], ['5g', 'Site, cloud et secours 4G/5G', 'Alerte maintenue si le Wi-Fi tombe.', 5, 330]],

sources: [['DREES, Études et Résultats 1351 : établissements d’hébergement pour personnes âgées', 'https://www.drees.solidarites-sante.gouv.fr/sites/default/files/2025-11/ER%201351%20EHPA-MEL.pdf'], ['DREES, Les établissements de santé, vue d’ensemble 2025', 'https://www.drees.solidarites-sante.gouv.fr/sites/default/files/2025-07/ES%202025%20-%20Vue%20d%27ensemble.pdf'], ['IFR, ventes de robots de service professionnels en 2025', 'https://ifr.org/ifr-press-releases/news/global-sales-of-professional-service-robots-surge-24-percent'], ['Commission européenne, machines', 'https://single-market-economy.ec.europa.eu/sectors/mechanical-engineering/machinery_da'], ['Report des échéances IA et place des machines (source secondaire)', 'https://www.setaicomply.com/resources/eu-ai-act-new-2027-deadlines-digital-omnibus'], ['ISO 13482, état de la révision', 'https://www.iso.org/standard/83498.html'], ['Prix des modules Jetson, juillet 2026', 'https://www.cnx-software.com/2026/07/22/nvidia-increases-the-price-of-jetson-modules-and-devkits-by-up-to-101/'], ['Prix KettyBot, Génération Robots', 'https://www.generationrobots.com/en/404251-pudu-kettybot-home-robot.html'], ['Mirokaï à l’hôpital, L’Essentiel de l’Éco', 'https://lessentieldeleco.fr/1179-mirokai-le-robot-francais-deploye-a-lhopital/'], ['France 2030, appel Défi Flagships', 'https://www.entreprises.gouv.fr/espace-entreprises/appels-a-projets-et-appels-a-manifestation-d-interet/defi-flagships-sous']]
};

/* Phase 1 détaillée. Notes, cibles et budgets : hypothèses de travail (H) et estimations (E). */
window.D.p1 = {
crit: [['Maturité', 25], ['Utilité mesurable', 25], ['Simplicité réglementaire', 20], ['Coût du module', 15], ['Même châssis', 15]],
// nom, notes de 1 à 5 dans l'ordre des critères, motif
uses: [
 ['Livraison interne', [5, 5, 4, 4, 5], 'Gain de temps facile à chronométrer'],
 ['Accueil et guidage', [4, 4, 5, 5, 5], 'Aucun module de baie à développer'],
 ['Animation et relaxation en groupe', [5, 3, 5, 4, 4], 'Porte l’identité RIPOSE, sans donnée de santé'],
 ['Rappels et alertes individuels', [4, 4, 2, 5, 4], 'Données de santé et responsabilité : deuxième vague'],
 ['Inspection technique', [4, 4, 4, 2, 2], 'Autre clientèle, module coûteux'],
 ['Éducation', [4, 3, 3, 4, 2], 'Autre châssis, protection des mineurs'],
 ['Nettoyage', [4, 3, 3, 2, 2], 'Machines spécialisées déjà performantes'],
 ['Appui à la marche', [2, 4, 1, 2, 3], 'Risque de chute, probable dispositif médical'],
 ['Manipulation avec bras', [1, 5, 1, 1, 2], 'Technologie encore expérimentale']],
picks: [
 ['Livrer', 'Livraison interne de linge propre, de plis et de petit matériel', 'Une aide-soignante charge les tiroirs, choisit un service et badge. Le robot part seul, la collègue badge à l’arrivée.', 'Écran et transport', 'Médicaments, prélèvements, repas chauds et déchets', 'Temps de marche épargné par agent', '20 min par poste', 'Moins de 10 min mesurables sur les trois sites'],
 ['Guider', 'Accueil et accompagnement des visiteurs', 'Un visiteur annonce le service qu’il cherche. Le robot confirme oralement, l’accompagne à son rythme, puis revient à l’accueil.', 'Écran seul', 'Nom des patients, transport de personnes, urgences', 'Visiteurs arrivés sans aide humaine', '80 %', 'Moins de 50 % en essai simulé'],
 ['Animer', 'Séances collectives de respiration, musique et jeux', 'L’animatrice choisit une séance de vingt minutes. Le robot guide le groupe pendant qu’elle s’occupe des participants.', 'Écran et bien-être', 'Séance sans professionnel, analyse d’émotion, promesse thérapeutique', 'Participants actifs jusqu’à la fin', '70 %', 'Les animateurs jugent la préparation plus lourde que sans robot']],
weeks: 26,
lots: [
 ['Terrain', 1, 12, '40 entretiens et 15 jours d’observation, soit 5 par site', 'Parcours chronométrés, carte des irritants, chiffres de référence'],
 ['Sécurité et réglementation', 3, 24, 'Analyse de risques, qualification des trois usages, protection des données', 'Dossier de risques, avis réglementaire écrit, analyse d’impact préliminaire'],
 ['Faisabilité technique', 5, 20, 'Base roulante du commerce louée, sans public', 'Mesures de navigation, de bruit, d’arrêt et de reconnaissance vocale'],
 ['Design et ergonomie', 8, 22, 'Maquettes en carton puis en mousse, à l’échelle 1', 'Hauteurs, visage, tiroirs et parole validés par les usagers'],
 ['Cahier des charges', 14, 25, 'Exigences numérotées, reliées à un besoin et à un essai', 'Cahier des charges, architecture retenue, plan de la phase 2'],
 ['Sites et financement', 1, 26, 'Recherche de trois sites et des aides', 'Trois lettres d’engagement, plan de financement']],
gates: [
 ['Semaine 6', 'Accès au terrain', 'Trois sites d’observation ont donné leur accord écrit.', 'Sinon : élargir à une autre région, sans lancer les maquettes.'],
 ['Semaine 12', 'Confirmation des usages', 'Chaque usage répond à un problème cité dans au moins deux sites sur trois.', 'Sinon : le remplacer par les rappels, avec leur surcoût réglementaire.'],
 ['Semaine 20', 'Preuve technique', '50 trajets sans intervention sur 55, bruit sous 50 dB(A), 90 % des demandes comprises.', 'Sinon : réduire la vitesse, le périmètre ou le vocabulaire.'],
 ['Semaine 26', 'Revue de sortie', 'Trois lettres d’engagement, risques traités, budget de la phase 2 financé.', 'Sinon : arrêt ou prolongation de huit semaines au plus.']],
people: [['Aides-soignants et infirmiers', 12], ['Résidents, patients et proches', 8], ['Agents logistiques et hôteliers', 6], ['Animateurs et agents d’accueil', 6], ['Directions et acheteurs', 5], ['Techniques, informatique, sécurité', 3]],
team: [['Responsable de programme', 1], ['Ingénieur système et robotique', 1], ['Sûreté et réglementation', 1], ['Designer ergonome', .8], ['Recherche utilisateur', .8], ['Logiciel et dialogue', .6]],
rate: 8500,
ext: [['Base roulante louée et essais', 60], ['Terrain, déplacements, indemnités', 45], ['Conseil réglementaire', 45], ['Maquettes d’aspect', 35], ['Propriété intellectuelle et marque', 25], ['Protection des données', 20]],
total: 550,
risks: [['Aucun site ne s’engage', 'Contacter dix établissements dès maintenant pour en retenir trois.'], ['Le robot ajoute du travail', 'Chronométrer aussi chargement, attente et assistance, pas seulement le trajet.'], ['Les personnes fragiles se sentent obligées', 'Information adaptée, refus sans conséquence, retrait à tout moment.'], ['Les usages se multiplient', 'Toute nouvelle demande va dans une liste d’attente jusqu’à la semaine 26.']],
first: ['Dresser une liste de dix établissements et demander un premier échange à chacun', 'Désigner la personne responsable du programme', 'Vérifier l’éligibilité à l’appel Défi Flagships, clos le 6 avril 2027', 'Demander deux devis de conseil réglementaire et un de location de base roulante']
};

/* Humanoïde : étude de concept, hors gamme et hors phase 1. */
window.D.huma = {
  poses: [
    ['debout', 'Debout', 'Posture de repos, genoux presque tendus pour économiser la batterie.'],
    ['marche', 'Marche', 'Appui de 60 % du cycle, pose du talon, puis poussée de l’orteil. Animation calculée, pas une simulation physique.'],
    ['salut', 'Saluer', 'Le bras s’ouvre sur le côté, loin de la personne en face.'],
    ['porter', 'Porter', 'Un bac de linge propre tenu à deux mains, près du corps.'],
    ['respirer', 'Respirer', 'Quatre secondes d’inspiration, six d’expiration : le geste donne le rythme à un groupe.'],
    ['flechi', 'Fléchir', 'Flexion lente, bassin vers l’arrière, pieds à plat.']],
  fin: [['Blanc craie', '#f1f4f7', '#0b2a63', .02], ['Bleu profond', '#12336f', '#8cc4ee', .12], ['Métal', '#aab4bf', '#141b26', .75]],
  keys: [['1,71 m', 'de haut, 57 cm de large'], ['53', 'axes actifs, dont 22 dans les mains'], ['62 kg', 'visés, batterie comprise'], ['2 h 30', 'd’autonomie estimée en marche']],
  parts: [
    ['visor', 'Visage', 'Verre noir, deux traits lumineux', 'Indique l’écoute, le repos ou l’alerte. Aucun visage humain imité : chacun doit voir qu’il s’agit d’une machine.'],
    ['eyes', 'Bandeau de vision', 'Deux caméras écartées, capteur central, témoin rouge', 'Donne le relief et repère les obstacles proches. Le témoin rouge s’allume dès qu’une caméra est active.'],
    ['head', 'Tête', 'Coques, micros latéraux, haut-parleur de menton', 'Les disques latéraux portent les micros et un anneau d’état visible de profil.'],
    ['neck', 'Cou', '2 axes', 'Oriente le regard à droite, à gauche, en haut et en bas.'],
    ['lidar', 'Télémètre laser', 'Sous le col, face avant', 'Mesure les distances devant le robot, même dans l’obscurité.'],
    ['chest', 'Plastron', 'Arche lumineuse, signature RIPOSE', 'L’arche reprend la silhouette de RIPOSE ONE. Le panneau bleu se dépose pour atteindre le calculateur.'],
    ['brain', 'Calculateur', 'Derrière le plastron', 'Carte de calcul et dissipateur. Un automate de sécurité séparé resterait nécessaire.'],
    ['battery', 'Batterie', '1 kWh, porte dorsale', 'Placée près de l’axe du corps pour garder l’équilibre. Se remplace par le dos.'],
    ['estop', 'Arrêt d’urgence', 'Haut du dos', 'Sur un bipède, couper le courant provoque une chute. L’arrêt doit d’abord accroupir le robot, puis couper.'],
    ['back', 'Dos', 'Porte de batterie, ouïes, poignée', 'Évacue la chaleur loin des personnes et donne une prise pour la manutention.'],
    ['frame', 'Châssis du torse', 'Aluminium', 'Relie épaules, cou et taille. Les câbles suivent les montants.'],
    ['abdomen', 'Abdomen', 'Trois lames articulées', 'Les lames laissent le buste se pencher sans ouvrir de pincement.'],
    ['waist', 'Taille', '3 axes sous un soufflet', 'Tourne, penche et incline le buste. Le soufflet garde les doigts à distance.'],
    ['pelvis', 'Bassin', 'Point d’attache des jambes', 'Reprend les efforts de la marche. Une centrale inertielle y mesure l’équilibre.'],
    ['shoulder', 'Épaule', '3 axes', 'Deux actionneurs croisés sous une coque en dôme.'],
    ['upperarm', 'Bras', 'Rotation interne et vérin de coude', 'Une gaine technique textile recouvre le mécanisme.'],
    ['elbow', 'Coude', '1 axe', 'Actionneur à ailettes, visserie accessible sans dépose de la coque.'],
    ['forearm', 'Avant-bras', 'Tendons et vérins du poignet', 'Les moteurs des doigts sont ici pour alléger la main.'],
    ['wrist', 'Poignet', '2 axes, plus la rotation de l’avant-bras', 'Oriente la main sans bouger le coude.'],
    ['hand', 'Main', 'Paume tactile', 'Un coussin souple mesure la pression de la prise.'],
    ['fingers', 'Doigts', '11 axes actifs par main', 'Quatre doigts à deux axes et un pouce à trois axes. La dernière phalange suit la précédente.'],
    ['hip', 'Hanche', '3 axes', 'L’actionneur latéral lève la jambe, l’actionneur central l’écarte.'],
    ['thigh', 'Cuisse', 'Tube porteur et vérin de genou', 'Loge les cartes de puissance au plus près des moteurs.'],
    ['knee', 'Genou', '1 axe, crête visée de 300 N·m', 'L’articulation la plus sollicitée, à la flexion comme à la réception du pas.'],
    ['shin', 'Jambe', 'Deux vérins parallèles', 'Placés dans le mollet, ils commandent la cheville et allègent le pied.'],
    ['ankle', 'Cheville', '2 axes', 'Corrige l’équilibre en continu, même à l’arrêt.'],
    ['foot', 'Pied', 'Semelle, capteurs de force, orteil souple', 'Quatre capteurs mesurent l’appui. L’orteil plie seul en fin de pas.']],
  dof: [['Cou', 2, 1, 'Rotation, inclinaison'], ['Taille', 3, 1, 'Rotation, flexion, inclinaison latérale'], ['Bras', 7, 2, 'Épaule 3, coude 1, avant-bras et poignet 3'], ['Mains', 11, 2, 'Pouce 3, quatre doigts à 2 axes'], ['Jambes', 6, 2, 'Hanche 3, genou 1, cheville 2']],
  spec: [['Charge portée', '8 kg à deux mains, près du corps', 'H'], ['Vitesse', '0,8 m/s au plus en intérieur', 'H'], ['Batterie', '1 kWh, dont 90 % utilisables', 'H'], ['Consommation', '350 W en moyenne pendant la marche', 'H'], ['Autonomie', '0,9 kWh ÷ 350 W, soit environ 2 h 30', 'E'], ['Couple du genou', '300 N·m en crête', 'H'], ['Énergie d’une chute', '62 kg à 0,9 m de haut, soit environ 550 J', 'E']],
  cmp: [['', 'RIPOSE HUMA, version 1 (concept)', '<a href="https://www.unitree.com/H2">Unitree H2</a>', '<a href="https://www.unitree.com/h1">Unitree H1-2</a>', '<a href="https://www.unitree.com/g1">Unitree G1</a>'],
    ['Existe aujourd’hui', 'Non, modèle 3D seulement', 'Oui', 'Oui', 'Oui'], ['Hauteur', '1,71 m', '1,82 m', '1,78 m', '1,32 m'], ['Masse', '62 kg visés', '70 kg environ', '70 kg environ', '35 kg environ'], ['Axes', '53 avec les mains', '31', '27', '23 à 43 selon la version'], ['Batterie', '1 kWh visé', '0,97 kWh', '0,86 kWh', '9 Ah'], ['Autonomie', '2 h 30 estimées', '3 h environ', 'Non précisée', '2 h environ'], ['Couple maximal', 'Genou : 300 N·m visés', 'Jambe : 360 N·m', 'Genou : 360 N·m environ', 'Genou : 90 à 120 N·m'], ['Prix affiché', 'Non chiffré', '29 900 $ hors taxes et transport', 'Non affiché', 'À partir de 13 500 $ hors taxes et transport']],
  steps: [['1. Simuler', 'Un jumeau numérique apprend à tenir debout, marcher et s’accroupir.', 'Preuve : 1 000 pas sans chute sur sol varié, en simulation'], ['2. Essayer une jambe', 'Un banc coupe le courant et mesure la descente d’une seule jambe.', 'Preuve : 1 000 coupures sans une chute libre'], ['3. Marcher sous portique', 'Le robot complet est retenu par un harnais, sans public.', 'Preuve : la descente contrôlée réussit à chaque arrêt'], ['4. Décider', 'On compare ce qu’il fait mieux que RIPOSE ONE, et à quel risque.', 'Sans avantage net, l’étude s’arrête']]
};
