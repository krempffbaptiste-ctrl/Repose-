import type { Approval, ArticleKind, FeeMode, OppKind, Opportunity, PartnerProposal, Project, ProjectStage, Result, Seek, SupportStatus, Testimonial, EventCategory, PipelineStage, ProjectType, SubStatus, VenueType, Visibility, Booking } from "./types";
export const CATEGORIES: Record<EventCategory, string> = { breakfast: "Business breakfast", lunch: "Business lunch", dinner: "Business dinner", afterwork: "Afterwork sans alcool", masterclass: "Masterclass", conference: "Conférence", networking: "Networking", coworking: "Session coworking", thematique: "Rencontre thématique", prive: "Événement privé" };
export const VENUE_TYPES: Record<VenueType, string> = { restaurant: "Restaurant", coffee: "Coffee shop", coworking: "Espace de coworking", hotel: "Hôtel", salle: "Salle de réunion", evenementiel: "Lieu événementiel" };
export const STAGES: Record<PipelineStage, string> = { prospect: "Prospect", contacte: "Contacté", rendezvous: "Rendez-vous", negociation: "Négociation", confirme: "Partenaire confirmé" };
export const SUB_STATUS: Record<SubStatus, string> = { incomplete: "Inscription incomplète", trialing: "Période découverte", active: "Abonnement actif", past_due: "Paiement en attente", canceled: "Abonnement résilié" };
export const VISIBILITY: Record<Visibility, string> = { members: "Tous les membres", connections: "Mes connexions uniquement", hidden: "Personne (profil masqué)" };
export const PROJECTS: Record<ProjectType, string> = { creation: "Création en cours", independant: "Freelance / indépendant", entreprise: "Entreprise en activité", investisseur: "Investisseur", etudiant: "Étudiant porteur de projet" };
export const BOOKING: Record<Booking["status"], string> = { confirmed: "Confirmée", waitlist: "Liste d’attente", cancelled: "Annulée", attended: "Présent", noshow: "Absent" };
export const SECTORS = ["Alimentation", "Architecture et design", "Artisanat", "Commerce", "Communication", "Conseil", "Énergie et environnement", "Finance", "Formation", "Immobilier", "Maritime", "Santé et bien-être", "Technologie", "Tourisme"];
export const SKILLS = ["Vente", "Marketing", "Finance", "Juridique", "Développement web", "Design", "Recrutement", "Gestion de projet", "Intelligence artificielle", "Prise de parole", "Logistique", "Levée de fonds"];
export const GOALS = ["Trouver des clients", "Trouver un associé", "Rompre l’isolement", "Lever des fonds", "Apprendre", "Recruter", "Trouver des fournisseurs", "Partager mon expérience"];
export const THEMES = ["Création d’entreprise", "Marketing", "Vente", "Finance", "Gestion", "Management", "Intelligence artificielle", "Innovation", "Développement commercial", "Prise de parole"];
export const REVENUES = ["Sponsoring d’événements", "Partenariat annuel", "Prestation d’organisation", "Visibilité commerciale", "Commission sur réservations", "Événement d’entreprise sur mesure"];
export const VALUES: [string, string][] = [
  ["Entraide", "On vient avec une question et on repart avec un contact. On propose avant de demander."],
  ["Ambition", "Chaque projet mérite d’être pris au sérieux, quelle que soit sa taille aujourd’hui."],
  ["Respect", "Du temps, de la parole, des différences. Les échanges du club restent au club."],
  ["Transparence", "Prix, conditions, statuts des partenaires : tout est écrit et vérifiable."],
  ["Collaboration", "Les membres construisent ensemble, sans obligation d’affaires ni quota de recommandations."],
  ["Excellence", "Peu de promesses, des rencontres bien préparées et un accueil soigné."],
  ["Accessibilité", "Un seul tarif, aucun chiffre d’affaires minimum, aucune sélection par la richesse."],
];

/** Les six divisions : une seule plateforme, six portes d’entrée. */
export const DIVISIONS: { name: string; to: string; line: string; photo: string }[] = [
  { name: "Network", to: "/communaute", line: "Un annuaire de membres validés, des mises en relation acceptées des deux côtés.", photo: "afterwork" },
  { name: "Events", to: "/evenements", line: "Afterworks, business dinners, conférences et événements privés.", photo: "grande-table" },
  { name: "Academy", to: "/academy", line: "Sept parcours pour créer, structurer et vendre, avec des séances en petit groupe.", photo: "mentorat" },
  { name: "Business", to: "/business", line: "Soumettre une idée, trouver des associés, répondre à des opportunités, se faire accompagner.", photo: "salon" },
  { name: "Media", to: "/media", line: "Interviews, portraits, podcasts et reportages sur celles et ceux qui entreprennent.", photo: "plateau" },
  { name: "Partners", to: "/partenaires", line: "L’espace des lieux, sponsors et prestataires qui accueillent et soutiennent le club.", photo: "table-nuit" },
];
export const TRACKS: { id: string; title: string; text: string; output: string }[] = [
  { id: "creation", title: "Création d’entreprise", text: "Choisir un statut, ordonner les démarches, éviter les dépenses prématurées.", output: "Une feuille de route datée" },
  { id: "business-model", title: "Construction de business models", text: "Qui paie, pour quoi, à quel coût. Tester plusieurs scénarios avant d’en retenir un.", output: "Un modèle économique chiffré" },
  { id: "etude-de-marche", title: "Étude de marché", text: "Des entretiens utiles, une lecture honnête de la concurrence, une taille de marché défendable.", output: "Une synthèse d’étude" },
  { id: "offre", title: "Création d’offres", text: "Une promesse claire, un périmètre, un prix assumé.", output: "Une offre en une page" },
  { id: "clients", title: "Acquisition de clients", text: "Un canal à la fois, une liste, un rythme de relance tenable.", output: "Un plan d’acquisition sur 90 jours" },
  { id: "strategie", title: "Stratégie commerciale", text: "Cibles prioritaires, argumentaire, politique de prix, partenariats.", output: "Un plan commercial" },
  { id: "developpement", title: "Développement d’activité", text: "Recruter, déléguer, ouvrir un marché ou une ville.", output: "Un plan de croissance" },
];
export const STAGE: Record<ProjectStage, string> = { idee: "Idée", lancement: "Lancement", activite: "En activité", croissance: "En croissance" };
export const SEEKS: Record<Seek, string> = { collaborateurs: "Des collaborateurs", partenaires: "Des partenaires", clients: "Des clients", financement: "Un financement", conseil: "Un avis" };
export const PROJECT_STATUS: Record<Project["status"], string> = { soumis: "En lecture", valide: "Validé", ajuster: "À préciser", clos: "Clos" };
export const OPP_KIND: Record<OppKind, string> = { collaborateur: "Recherche de collaborateur", partenaire: "Recherche de partenaire", mission: "Mission", commerciale: "Opportunité commerciale" };
export const OPP_STATUS: Record<Opportunity["status"], string> = { attente: "En relecture", publie: "En ligne", refuse: "Refusée", close: "Close" };
export const SUPPORT_STATUS: Record<SupportStatus, string> = { demande: "Demande reçue", etude: "À l’étude", proposition: "Proposition à examiner", encours: "En cours", termine: "Terminé", refuse: "Sans suite" };
export const FEE_MODE: Record<FeeMode, string> = { inclus: "Compris dans l’adhésion", forfait: "Forfait", succes: "Rémunération au succès" };
export const RESULT_STATUS: Record<Result["status"], string> = { declare: "À valider", valide: "Validé", conteste: "Contesté" };
export const ARTICLE_KIND: Record<ArticleKind, string> = { interview: "Interview", portrait: "Portrait", podcast: "Podcast", video: "Vidéo", reportage: "Reportage", actualite: "Actualité" };
export const APPROVAL: Record<Approval, string> = { pending: "Candidature à l’étude", approved: "Membre validé", refused: "Candidature refusée" };
export const TESTIMONIAL: Record<Testimonial["status"], string> = { propose: "En relecture", publie: "Publié", refuse: "Non retenu" };
export const PROPOSAL_KIND: Record<PartnerProposal["kind"], string> = { accueil: "Accueillir un événement", sponsoring: "Sponsoriser un événement", avantage: "Offrir un avantage aux membres", prestation: "Proposer une prestation" };
export const PROPOSAL_STATUS: Record<PartnerProposal["status"], string> = { attente: "À l’étude", acceptee: "Acceptée", refusee: "Non retenue" };
