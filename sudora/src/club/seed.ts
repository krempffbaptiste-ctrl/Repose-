import { addDays, addMonths, parse } from "./format";
import type { State, Member, ClubEvent, Subscription, Payment, Booking, EventCategory, SubStatus, ProjectType } from "./types";

export const VERSION = 1;
export const ME = "m-demo", ADMIN = "m-admin";
/** Prochain jour ouvré à partir d’un décalage, pour que l’agenda de démonstration reste toujours à venir. */
const work = (today: string, n: number) => { let d = addDays(today, n); while ([0, 6].includes(parse(d).getDay())) d = addDays(d, 1); return d; };

type Row = [string, string, string, string, ProjectType, string, string, string[], string[], string[]];
// Personnages entièrement inventés, affichés avec la mention « profil fictif ».
const PEOPLE: Row[] = [
  ["Inès", "Marchetti", "marseille", "Alimentation", "creation", "Conserverie de légumes (projet)", "Je prépare le lancement d’une conserverie de légumes provençaux et je cherche mes premiers points de vente.", ["Gestion de projet", "Vente"], ["Trouver des clients", "Trouver des fournisseurs"], ["Un avis sur mes coûts de production", "Des épiceries pilotes"]],
  ["Karim", "Belhadj", "marseille", "Technologie", "independant", "Développeur indépendant", "Je conçois des outils de gestion pour les petites entreprises et j’aime vulgariser la technique.", ["Développement web", "Intelligence artificielle"], ["Trouver des clients", "Trouver un associé"], ["Un profil commercial pour m’associer"]],
  ["Léa", "Fontanel", "aix", "Communication", "entreprise", "Studio de communication", "Studio de trois personnes dédié aux marques locales : identité, contenus, relations presse.", ["Marketing", "Design"], ["Recruter", "Partager mon expérience"], ["Un alternant en vidéo"]],
  ["Thomas", "Riquier", "marseille", "Maritime", "entreprise", "Atelier de voilerie", "Je reprends un atelier de voilerie et je développe la réutilisation de voiles usagées.", ["Logistique", "Gestion de projet"], ["Trouver des clients", "Lever des fonds"], ["Un contact bancaire habitué aux reprises"]],
  ["Awa", "Diarra", "marseille", "Santé et bien-être", "independant", "Ergonomie au travail", "J’accompagne les équipes sur l’ergonomie des postes et la prévention des douleurs.", ["Prise de parole", "Recrutement"], ["Trouver des clients", "Rompre l’isolement"], ["Des dirigeants de PME à rencontrer"]],
  ["Paul", "Escoffre", "toulon", "Énergie et environnement", "entreprise", "Bureau d’études solaire", "Études et suivi de chantiers photovoltaïques pour les bâtiments professionnels.", ["Finance", "Gestion de projet"], ["Recruter", "Trouver des clients"], ["Un chargé d’affaires sur Marseille"]],
  ["Sofia", "Renucci", "nice", "Tourisme", "creation", "Séjours hors saison (projet)", "Je construis une offre de séjours hors saison dans l’arrière-pays niçois.", ["Marketing", "Vente"], ["Apprendre", "Trouver un associé"], ["Des hébergeurs partenaires"]],
  ["Hugo", "Lantier", "marseille", "Conseil", "etudiant", "Livraison à vélo (projet étudiant)", "Étudiant en gestion, je teste un service de livraison à vélo pour les commerces de quartier.", ["Logistique", "Marketing"], ["Apprendre", "Trouver des clients"], ["Un mentor", "Trois commerces pour un test"]],
  ["Margaux", "Olive", "aix", "Finance", "investisseur", "Investissement d’amorçage", "J’investis à titre personnel dans des projets régionaux et je relis volontiers un prévisionnel.", ["Finance", "Levée de fonds"], ["Partager mon expérience"], ["Des projets au stade de l’idée validée"]],
  ["Yanis", "Cordier", "marseille", "Artisanat", "independant", "Menuiserie sur mesure", "Menuisier installé depuis deux ans, spécialisé dans l’agencement de boutiques.", ["Gestion de projet", "Design"], ["Trouver des clients", "Trouver des fournisseurs"], ["Des architectes d’intérieur"]],
  ["Claire", "Vidal", "avignon", "Formation", "entreprise", "Organisme de formation", "Nous formons les équipes du spectacle et du tourisme à la gestion de projet.", ["Prise de parole", "Gestion de projet"], ["Trouver des clients", "Partager mon expérience"], ["Des intervenants en gestion"]],
  ["Nora", "Settimo", "cannes", "Immobilier", "entreprise", "Conciergerie immobilière", "Gestion de logements saisonniers et services aux propriétaires.", ["Vente", "Logistique"], ["Recruter", "Trouver des fournisseurs"], ["Un prestataire de blanchisserie"]],
  ["Émile", "Garcin", "marseille", "Architecture et design", "independant", "Architecte d’intérieur", "Je conçois des lieux d’accueil : cafés, cabinets, espaces de travail.", ["Design", "Gestion de projet"], ["Trouver des clients", "Rompre l’isolement"], ["Des artisans fiables"]],
  ["Salomé", "Brunet", "marseille", "Commerce", "creation", "Épicerie sans emballage (projet)", "Ancienne acheteuse, je cherche un local pour une épicerie sans emballage.", ["Vente", "Finance"], ["Lever des fonds", "Trouver des fournisseurs"], ["Un local de 60 m²"]],
];
const STATUSES: SubStatus[] = ["active", "active", "trialing", "active", "active", "past_due", "trialing", "trialing", "active", "active", "canceled", "active", "active", "incomplete"];
const MONTHS_AGO = [6, 5, 0, 4, 3, 3, 0, 0, 5, 2, 4, 2, 1, 0];

export const slug = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export function seed(today: string): State {
  const person = (r: Row, i: number): Member => ({ id: `m-${i + 1}`, firstName: r[0], lastName: r[1], email: `${slug(r[0])}@exemple.invalid`, cityId: r[2], sector: r[3], projectType: r[4], company: r[5], bio: r[6], skills: r[7], goals: r[8], needs: r[9], interests: [], visibility: i === 11 ? "hidden" : i === 9 ? "connections" : "members", showEmail: false, role: "member", suspended: false, joined: addDays(addMonths(today, -MONTHS_AGO[i]!), -8), referralCode: `${slug(r[0]).toUpperCase()}-DEMO`, demo: true });
  const members = PEOPLE.map(person);
  const base = { sector: "Conseil", bio: "", needs: [], interests: [], visibility: "members" as const, showEmail: false, suspended: false, demo: true };
  members.push({ ...base, id: ME, firstName: "Camille", lastName: "Démo", email: "camille@exemple.invalid", cityId: "marseille", company: "Atelier Camille (projet fictif)", projectType: "creation", bio: "Compte de démonstration : modifiez librement ce profil pour essayer l’espace membre.", skills: ["Marketing", "Gestion de projet"], goals: ["Trouver des clients", "Rompre l’isolement"], needs: ["Rencontrer des fournisseurs locaux"], role: "member", joined: addDays(today, -8), referralCode: "CAMILLE-DEMO" });
  members.push({ ...base, id: ADMIN, firstName: "Administrateur", lastName: "Démo", email: "admin@exemple.invalid", cityId: "marseille", company: "KREMPF GROUP", projectType: "entreprise", skills: [], goals: [], visibility: "hidden", role: "admin", joined: addMonths(today, -7), referralCode: "ADMIN-DEMO" });

  const subs: Subscription[] = [], payments: Payment[] = [];
  const addSub = (memberId: string, status: SubStatus, startedAt: string) => {
    const trialEnd = addMonths(startedAt, 1); let end = trialEnd, k = 1;
    if (status !== "trialing" && status !== "incomplete") for (; end <= today; end = addMonths(startedAt, ++k)) {
      const last = addMonths(startedAt, k + 1) > today;
      if (status === "canceled" && last) { subs.push({ memberId, status, startedAt, trialEnd, periodEnd: end, cancelAtPeriodEnd: false, canceledAt: end }); return; }
      const failed = status === "past_due" && last;
      payments.push({ id: `p-${memberId}-${k}`, memberId, amountCents: 4900, date: end, status: failed ? "failed" : "paid", number: "" });
      if (failed) break;
    }
    subs.push({ memberId, status, startedAt, trialEnd, periodEnd: end, cancelAtPeriodEnd: false });
  };
  members.forEach((m, i) => { if (m.role === "member") addSub(m.id, m.id === ME ? "trialing" : STATUSES[i]!, m.joined); });
  payments.sort((a, b) => a.date.localeCompare(b.date)).forEach((p, i) => { p.number = `DEMO-${p.date.slice(0, 4)}-${String(i + 1).padStart(4, "0")}`; });

  const ev = (id: string, title: string, category: EventCategory, cityId: string, venueId: string | null, photo: string, offset: number, start: string, end: string, seats: number, taken: number, priceCents: number, description: string, address: string): ClubEvent => ({ id, title, category, cityId, venueId, photo, description, date: work(today, offset), start, end, address, seats, taken, priceCents, status: "ouvert", demo: true });
  const events = [
    ev("petit-dejeuner-du-vieux-port", "Le petit-déjeuner du Vieux-Port", "breakfast", "marseille", "v-quai", "cafe", 6, "08:15", "09:45", 16, 11, 0, "Un tour de table court, une question par personne, puis des échanges libres. Idéal pour une première venue : l’équipe présente chaque nouveau membre.", "Quartier du Vieux-Port, 13001 Marseille"),
    ev("session-coworking-joliette", "Matinée coworking à la Joliette", "coworking", "marseille", "v-docks", "cowork", 9, "09:00", "13:00", 20, 7, 0, "Chacun avance sur son dossier, au calme. Une pause commune à 11 h permet de demander un avis ou un coup de main.", "Quartier de la Joliette, 13002 Marseille"),
    ev("dejeuner-fournisseurs", "Déjeuner : trouver ses fournisseurs locaux", "lunch", "marseille", "v-table", "restaurant", 13, "12:15", "14:00", 12, 12, 2400, "Une table de douze autour d’un sujet concret. Le repas est une prestation supplémentaire, payable en plus de l’adhésion.", "Quartier du Panier, 13002 Marseille"),
    ev("afterwork-corniche", "Afterwork sans alcool face à la mer", "afterwork", "marseille", "v-corniche", "terrasse", 17, "18:30", "21:00", 40, 23, 0, "Boissons fraîches sans alcool, présentations croisées et rencontres par affinités de projet.", "Corniche Kennedy, 13007 Marseille"),
    ev("financer-sans-lever", "Conférence : financer son projet sans lever de fonds", "conference", "marseille", "v-scene", "conference", 24, "18:00", "20:00", 80, 34, 0, "Prêts d’honneur, crédit bancaire, préventes : panorama des solutions, suivi d’un temps de questions. Intervenants à confirmer.", "Quartier de la Belle de Mai, 13003 Marseille"),
    ev("rencontres-croisees-aix", "Rencontres croisées à Aix", "networking", "aix", null, "groupe", 20, "18:30", "20:30", 24, 9, 0, "Six conversations de dix minutes, préparées selon les besoins indiqués dans les profils.", "Centre-ville, 13100 Aix-en-Provence"),
    ev("femmes-et-entreprise", "Rencontre thématique : entreprendre après une reconversion", "thematique", "marseille", "v-quai", "discussion", 28, "12:30", "14:00", 18, 6, 0, "Échange entre personnes qui ont changé de métier pour créer leur activité. Ouvert à toutes et tous.", "Quartier du Vieux-Port, 13001 Marseille"),
    ev("breakfast-toulon", "Premier petit-déjeuner à Toulon", "breakfast", "toulon", null, "cafe", 34, "08:15", "09:45", 14, 3, 0, "Rencontre de lancement pour constituer le noyau local.", "Centre-ville, 83000 Toulon"),
    ev("atelier-offre", "Atelier : rendre son offre claire en une page", "masterclass", "marseille", "v-docks", "atelier", 38, "14:00", "17:00", 15, 8, 0, "Un atelier pratique : vous arrivez avec votre offre, vous repartez avec une page relue par le groupe.", "Quartier de la Joliette, 13002 Marseille"),
    ev("networking-nice", "Soirée networking à Nice", "networking", "nice", null, "echange", 45, "18:30", "21:00", 30, 5, 0, "Une première soirée pour les membres des Alpes-Maritimes.", "Centre-ville, 06000 Nice"),
    ev("coworking-novembre", "Matinée coworking d’ouverture", "coworking", "marseille", "v-docks", "cowork", -34, "09:00", "13:00", 20, 14, 0, "Session passée, conservée pour l’historique de démonstration.", "Quartier de la Joliette, 13002 Marseille"),
    ev("breakfast-passe", "Petit-déjeuner de présentation", "breakfast", "marseille", "v-quai", "cafe", -5, "08:15", "09:45", 16, 15, 0, "Session passée, conservée pour l’historique de démonstration.", "Quartier du Vieux-Port, 13001 Marseille"),
  ];
  const bookings: Booking[] = [];
  const past = events.filter((e) => e.date < today), upcoming = events.filter((e) => e.date >= today);
  // Les places prises de la démo hors profils listés sont portées par `taken` ; les réservations nominatives s’y ajoutent.
  past.forEach((e, k) => members.slice(0, 9).forEach((m, i) => bookings.push({ id: `b-p${k}${i}`, kind: "event", eventId: e.id, memberId: m.id, status: (i + k) % 5 === 4 ? "noshow" : "attended", at: addDays(e.date, -6) })));
  bookings.push({ id: "b-me0", kind: "event", eventId: "breakfast-passe", memberId: ME, status: "attended", at: addDays(today, -7) });
  bookings.push({ id: "b-me1", kind: "event", eventId: "petit-dejeuner-du-vieux-port", memberId: ME, status: "confirmed", at: addDays(today, -3) });
  [0, 3, 4, 7].forEach((i) => bookings.push({ id: `b-u${i}`, kind: "event", eventId: upcoming[0]!.id, memberId: members[i]!.id, status: "confirmed", at: addDays(today, -4) }));
  bookings.push({ id: "b-w1", kind: "event", eventId: "dejeuner-fournisseurs", memberId: "m-10", status: "waitlist", at: addDays(today, -2) });

  return {
    v: VERSION, today, me: null, plan: { name: "SUDORA Membership", priceCents: 4900, trialMonths: 1 },
    cities: [
      { id: "marseille", name: "Marseille", dept: "Bouches-du-Rhône", lon: 5.3698, lat: 43.2965, photo: "marseille-port", status: "lancement", lead: "Équipe fondatrice", intro: "La ville de lancement. Les premières rencontres se préparent entre le Vieux-Port, la Joliette et la Corniche." },
      { id: "aix", name: "Aix-en-Provence", dept: "Bouches-du-Rhône", lon: 5.4474, lat: 43.5297, photo: "aix", status: "preparation", lead: "Responsable local à désigner", intro: "À trente minutes de Marseille, une communauté dense d’indépendants, d’étudiants et d’entreprises de services." },
      { id: "toulon", name: "Toulon", dept: "Var", lon: 5.928, lat: 43.1242, photo: "toulon", status: "preparation", lead: "Responsable local à désigner", intro: "Une économie tournée vers la mer, l’industrie et les services, avec un centre-ville en renouvellement." },
      { id: "nice", name: "Nice", dept: "Alpes-Maritimes", lon: 7.262, lat: 43.7102, photo: "nice", status: "preparation", lead: "Responsable local à désigner", intro: "Porte de la Côte d’Azur, entre tourisme, technologie et commerce international." },
      { id: "cannes", name: "Cannes", dept: "Alpes-Maritimes", lon: 7.0174, lat: 43.5528, photo: "cannes", status: "preparation", lead: "Responsable local à désigner", intro: "Une ville d’événements professionnels, où l’accueil et l’organisation sont des métiers à part entière." },
      { id: "avignon", name: "Avignon", dept: "Vaucluse", lon: 4.8057, lat: 43.9493, photo: "avignon", status: "preparation", lead: "Responsable local à désigner", intro: "Culture, agroalimentaire et vallée du Rhône : un carrefour naturel pour les porteurs de projets." },
    ],
    events, bookings, members, subs, payments,
    venues: [
      { id: "v-quai", name: "Café du Quai (exemple)", type: "coffee", cityId: "marseille", lon: 5.3725, lat: 43.2952, address: "Quartier du Vieux-Port, 13001 Marseille", photos: ["cafe", "marseille-port"], description: "Exemple de fiche pour un coffee shop : une grande table, une salle calme le matin et un accueil dès 8 h.", services: ["Wi-Fi", "Table de 16 personnes", "Petit-déjeuner"], perks: ["Boisson chaude offerte lors des rencontres (exemple)"], stage: "confirme", demo: true },
      { id: "v-docks", name: "Espace Joliette (exemple)", type: "coworking", cityId: "marseille", lon: 5.3665, lat: 43.3055, address: "Quartier de la Joliette, 13002 Marseille", photos: ["cowork", "atelier"], description: "Exemple de fiche pour un espace de coworking : postes ouverts, deux salles fermées et cabines d’appel.", services: ["Fibre", "Salles fermées", "Imprimante", "Accès PMR"], perks: ["Demi-journée à tarif réduit (exemple)"], stage: "confirme", demo: true },
      { id: "v-table", name: "La Table du Panier (exemple)", type: "restaurant", cityId: "marseille", lon: 5.3689, lat: 43.2995, address: "Quartier du Panier, 13002 Marseille", photos: ["restaurant"], description: "Exemple de fiche pour un restaurant : salle privatisable le midi pour douze personnes.", services: ["Salle privatisable", "Menu végétarien"], perks: ["Menu fixe pour les déjeuners du club (exemple)"], stage: "negociation", demo: true },
      { id: "v-corniche", name: "Terrasse Corniche (exemple)", type: "evenementiel", cityId: "marseille", lon: 5.353, lat: 43.2835, address: "Corniche Kennedy, 13007 Marseille", photos: ["terrasse", "marseille-auffes"], description: "Exemple de fiche pour un lieu événementiel : terrasse face à la mer et repli intérieur.", services: ["Terrasse", "Sonorisation", "Boissons sans alcool"], perks: ["Tarif de groupe (exemple)"], stage: "rendezvous", demo: true },
      { id: "v-scene", name: "Grande Salle Belle de Mai (exemple)", type: "evenementiel", cityId: "marseille", lon: 5.391, lat: 43.3115, address: "Quartier de la Belle de Mai, 13003 Marseille", photos: ["evenementiel", "conference"], description: "Exemple de fiche pour une salle de conférence de 80 à 120 places.", services: ["Scène", "Vidéoprojection", "Accès PMR"], perks: ["À négocier"], stage: "contacte", demo: true },
      { id: "v-prado", name: "Salon Prado (exemple)", type: "salle", cityId: "marseille", lon: 5.387, lat: 43.273, address: "Quartier du Prado, 13008 Marseille", photos: ["salle"], description: "Exemple de fiche pour une salle de réunion de dix places, à la demi-journée.", services: ["Écran", "Visioconférence", "Café"], perks: ["À négocier"], stage: "prospect", demo: true },
      { id: "v-hotel", name: "Hôtel Castellane (exemple)", type: "hotel", cityId: "marseille", lon: 5.3843, lat: 43.2857, address: "Quartier de Castellane, 13006 Marseille", photos: ["evenementiel", "restaurant"], description: "Exemple de fiche pour un hôtel : salon calme en journée et salle de séminaire.", services: ["Séminaires", "Hébergement", "Restauration"], perks: ["À négocier"], stage: "prospect", demo: true },
      { id: "v-aix", name: "Café Mirabeau (exemple)", type: "coffee", cityId: "aix", lon: 5.449, lat: 43.5265, address: "Centre-ville, 13100 Aix-en-Provence", photos: ["cafe", "aix"], description: "Exemple de fiche hors Marseille, pour préparer l’ouverture de la communauté aixoise.", services: ["Wi-Fi", "Terrasse"], perks: ["À négocier"], stage: "prospect", demo: true },
    ],
    connections: [
      { id: "c-1", from: ME, to: "m-1", status: "accepted", note: "Nous avons parlé fournisseurs au petit-déjeuner.", at: addDays(today, -4) },
      { id: "c-2", from: "m-2", to: ME, status: "accepted", note: "Ravi d’échanger sur ton projet.", at: addDays(today, -3) },
      { id: "c-3", from: "m-13", to: ME, status: "pending", note: "Je conçois des lieux d’accueil, votre projet m’intéresse.", at: addDays(today, -1) },
    ],
    messages: [
      { id: "g-1", from: "m-1", to: ME, body: "Bonjour Camille, j’ai retrouvé le contact dont je vous parlais. Je vous l’apporte au prochain petit-déjeuner ?", at: `${addDays(today, -2)}T10:12`, read: false },
      { id: "g-2", from: ME, to: "m-2", body: "Merci pour les conseils sur le site. Je reviens vers vous avec une maquette.", at: `${addDays(today, -2)}T15:40`, read: true },
    ],
    masterclasses: ([
      ["Valider son idée avant d’investir", "Création d’entreprise", "Tous niveaux", 11, "18:00", 120, "formation", ["Formuler l’hypothèse à tester", "Mener cinq entretiens utiles", "Décider : poursuivre, ajuster, arrêter"]],
      ["Se faire connaître avec un petit budget", "Marketing", "Débutant", 18, "12:30", 90, "groupe", ["Choisir un seul public", "Construire un calendrier tenable", "Mesurer ce qui compte"]],
      ["Mener un rendez-vous commercial", "Vente", "Tous niveaux", 25, "18:00", 120, "duo-exterieur", ["Préparer ses questions", "Écouter et reformuler", "Conclure sans forcer"]],
      ["Lire son prévisionnel en une heure", "Finance", "Débutant", 32, "12:30", 60, "salle", ["Trésorerie et résultat", "Le point mort expliqué", "Trois signaux d’alerte"]],
      ["Piloter son activité chaque semaine", "Gestion", "Tous niveaux", 39, "09:00", 90, "atelier", ["Cinq indicateurs suffisent", "Le rituel du lundi", "Tenir dans la durée"]],
      ["Recruter sa première personne", "Management", "Intermédiaire", 46, "18:00", 120, "discussion", ["Définir le poste", "Conduire l’entretien", "Réussir le premier mois"]],
      ["Intelligence artificielle : gagner deux heures par semaine", "Intelligence artificielle", "Débutant", 15, "18:00", 120, "cowork", ["Repérer les tâches adaptées", "Atelier sur vos cas", "Limites et confidentialité"]],
      ["Tester une innovation sans se ruiner", "Innovation", "Intermédiaire", 53, "14:00", 180, "atelier", ["Prototype simple", "Protocole de test", "Aides à connaître"]],
      ["Structurer sa prospection", "Développement commercial", "Intermédiaire", 60, "12:30", 90, "echange", ["Construire sa liste", "Rythme de relance", "Suivi sans outil complexe"]],
      ["Présenter son projet en trois minutes", "Prise de parole", "Tous niveaux", 22, "18:00", 120, "micro", ["Une histoire, une demande", "Voix et posture", "Passage devant le groupe"]],
    ] as const).map(([title, theme, level, off, start, durationMin, photo, programme], i) => ({ id: slug(title), title, theme, level, date: work(today, off), start, durationMin, speaker: "Intervenant à confirmer", summary: `Une séance pratique sur le thème « ${theme} », en petit groupe, avec un support à conserver.`, programme: [...programme], seats: 20, taken: [9, 4, 12, 20, 3, 2, 17, 1, 0, 8][i]!, priceCents: i === 7 ? 3500 : 0, photo, demo: true })),
    notices: [{ id: "n-1", memberId: ME, title: "Bienvenue chez SUDORA", body: "Complétez votre profil pour recevoir des suggestions de rencontres plus justes.", at: addDays(today, -8), read: false }, { id: "n-2", memberId: ME, title: "Nouvelle demande de connexion", body: "Émile Garcin souhaite échanger avec vous.", at: addDays(today, -1), read: false }],
    companies: [
      { id: "co-1", name: "Café du Quai (exemple)", kind: "Coffee shop", contact: "Contact fictif A", email: "quai@exemple.invalid", phone: "04 91 00 00 01", address: "Vieux-Port, Marseille", website: "", firstContact: addDays(today, -62), stage: "confirme", valueCents: 240000, revenue: REV[1]!, nextAction: "Planifier les petits-déjeuners du trimestre", nextDate: addDays(today, 5), origin: "prospection", proposal: "", demo: true },
      { id: "co-2", name: "Espace Joliette (exemple)", kind: "Coworking", contact: "Contact fictif B", email: "joliette@exemple.invalid", phone: "04 91 00 00 02", address: "Joliette, Marseille", website: "", firstContact: addDays(today, -48), stage: "confirme", valueCents: 360000, revenue: REV[1]!, nextAction: "Valider les conditions de réservation", nextDate: addDays(today, 9), origin: "prospection", proposal: "", demo: true },
      { id: "co-3", name: "La Table du Panier (exemple)", kind: "Restaurant", contact: "Contact fictif C", email: "panier@exemple.invalid", phone: "04 91 00 00 03", address: "Panier, Marseille", website: "", firstContact: addDays(today, -30), stage: "negociation", valueCents: 180000, revenue: REV[4]!, nextAction: "Envoyer la proposition de commission", nextDate: addDays(today, 2), origin: "candidature", proposal: "Accueillir un déjeuner du club par mois.", demo: true },
      { id: "co-4", name: "Terrasse Corniche (exemple)", kind: "Lieu événementiel", contact: "Contact fictif D", email: "corniche@exemple.invalid", phone: "04 91 00 00 04", address: "Corniche, Marseille", website: "", firstContact: addDays(today, -21), stage: "rendezvous", valueCents: 420000, revenue: REV[2]!, nextAction: "Visite technique de la terrasse", nextDate: addDays(today, 4), origin: "prospection", proposal: "", demo: true },
      { id: "co-5", name: "Banque régionale (exemple)", kind: "Services financiers", contact: "Contact fictif E", email: "banque@exemple.invalid", phone: "04 91 00 00 05", address: "Prado, Marseille", website: "", firstContact: addDays(today, -12), stage: "contacte", valueCents: 600000, revenue: REV[0]!, nextAction: "Relancer pour un rendez-vous", nextDate: addDays(today, -1), origin: "prospection", proposal: "", demo: true },
      { id: "co-6", name: "Salon Prado (exemple)", kind: "Salle de réunion", contact: "Contact fictif F", email: "prado@exemple.invalid", phone: "04 91 00 00 06", address: "Prado, Marseille", website: "", firstContact: addDays(today, -3), stage: "prospect", valueCents: 90000, revenue: REV[3]!, nextAction: "Premier appel", nextDate: addDays(today, 1), origin: "candidature", proposal: "Mettre à disposition une salle le vendredi.", demo: true },
    ],
    interactions: [
      { id: "i-1", companyId: "co-3", at: addDays(today, -9), kind: "Visite", body: "Visite de la salle, capacité de douze couverts confirmée." },
      { id: "i-2", companyId: "co-3", at: addDays(today, -4), kind: "Appel", body: "Discussion sur une commission par couvert." },
      { id: "i-3", companyId: "co-4", at: addDays(today, -6), kind: "E-mail", body: "Envoi de la présentation du club." },
    ],
    promos: [{ code: "MARSEILLE50", label: "Campagne « Marseille entreprend ensemble »", discountPct: 20, months: 3, active: true, uses: 0 }],
    leads: [{ id: "l-1", kind: "preinscription", email: "contact-1@exemple.invalid", firstName: "Exemple", cityId: "marseille", note: "", at: addDays(today, -2) }],
    announcements: [{ id: "a-1", title: "Le programme de démonstration est en ligne", body: "Explorez les rencontres, réservez une place et essayez la messagerie. Les dates affichées sont fictives.", at: addDays(today, -2), audience: "Tous les membres" }],
    audit: [], webhooks: [], dismissed: [],
  };
}
const REV = ["Sponsoring d’événements", "Partenariat annuel", "Prestation d’organisation", "Visibilité commerciale", "Commission sur réservations"];
