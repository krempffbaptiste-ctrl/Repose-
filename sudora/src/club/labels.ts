import type { EventCategory, PipelineStage, ProjectType, SubStatus, VenueType, Visibility, Booking } from "./types";
export const CATEGORIES: Record<EventCategory, string> = { breakfast: "Business breakfast", lunch: "Business lunch", afterwork: "Afterwork sans alcool", masterclass: "Masterclass", conference: "Conférence", networking: "Networking", coworking: "Session coworking", thematique: "Rencontre thématique" };
export const VENUE_TYPES: Record<VenueType, string> = { restaurant: "Restaurant", coffee: "Coffee shop", coworking: "Espace de coworking", hotel: "Hôtel", salle: "Salle de réunion", evenementiel: "Lieu événementiel" };
export const STAGES: Record<PipelineStage, string> = { prospect: "Prospect", contacte: "Contacté", rendezvous: "Rendez-vous", negociation: "Négociation", confirme: "Partenaire confirmé" };
export const SUB_STATUS: Record<SubStatus, string> = { incomplete: "Inscription incomplète", trialing: "Essai gratuit", active: "Abonnement actif", past_due: "Paiement en attente", canceled: "Abonnement résilié" };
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
