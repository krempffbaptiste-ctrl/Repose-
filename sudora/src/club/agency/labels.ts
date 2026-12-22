import type { CheckKind, Control, Deal, DeptId, Invite, Invoice, Mission, Model, Provider, Quote, Stage, Trigger } from "./types";

export interface Dept { id: DeptId; name: string; line: string; photo: string; solves: string[]; delivers: string[]; skills: string[] }
export const DEPTS: Dept[] = [
  { id: "digital", name: "Digital", line: "Sites internet, applications et logiciels.", photo: "cowork", solves: ["Un site qui ne génère aucun contact", "Des outils métiers qui ne se parlent pas", "Une application à lancer sans équipe technique"], delivers: ["Site ou application en ligne", "Code et accès remis à votre nom", "Formation de votre équipe"], skills: ["Site vitrine", "E-commerce", "Application mobile", "Logiciel métier", "Maintenance"] },
  { id: "marketing", name: "Marketing", line: "Publicité, acquisition et stratégie.", photo: "atelier", solves: ["Un budget publicitaire sans mesure claire", "Trop peu de demandes entrantes", "Un lancement à préparer"], delivers: ["Plan d’acquisition chiffré", "Campagnes et suivi des coûts", "Bilan avec décisions à prendre"], skills: ["Publicité en ligne", "Référencement", "Réseaux sociaux", "E-mailing", "Stratégie marketing"] },
  { id: "media", name: "Media", line: "Vidéos, photographie et production audiovisuelle.", photo: "plateau", solves: ["Des images qui ne reflètent pas votre niveau", "Un savoir-faire difficile à montrer", "Un événement à couvrir"], delivers: ["Films et photos montés", "Formats pour chaque canal", "Droits d’utilisation écrits"], skills: ["Film d’entreprise", "Photographie", "Podcast", "Motion design", "Captation"] },
  { id: "ai", name: "AI", line: "Automatisation, intelligence artificielle et intégrations.", photo: "studio", solves: ["Des heures perdues en ressaisie", "Des demandes clients traitées trop lentement", "Des données dispersées"], delivers: ["Processus automatisé et documenté", "Règles de contrôle humain", "Mesure du temps gagné"], skills: ["Automatisation", "Assistants IA", "Intégration d’API", "Analyse de données", "Formation IA"] },
  { id: "sales", name: "Sales", line: "Prospection, développement commercial et CRM.", photo: "salon", solves: ["Une activité portée par une seule personne", "Des devis jamais relancés", "Un nouveau marché à ouvrir"], delivers: ["Fichier et argumentaire", "Méthode de relance", "CRM en place et utilisé"], skills: ["Prospection", "Closing", "Mise en place de CRM", "Formation commerciale", "Appels d’offres"] },
  { id: "branding", name: "Branding", line: "Identité visuelle, design et positionnement.", photo: "discussion", solves: ["Une marque qui ressemble à ses concurrents", "Une offre difficile à expliquer", "Une fusion ou un changement de nom"], delivers: ["Positionnement en une page", "Logo et charte", "Supports prêts à l’emploi"], skills: ["Logo", "Charte graphique", "Naming", "Positionnement", "Packaging"] },
  { id: "hr", name: "HR", line: "Recrutement et ressources humaines.", photo: "echange", solves: ["Un poste vacant depuis trop longtemps", "Des départs mal compris", "Une équipe qui grandit vite"], delivers: ["Fiche de poste et grille d’évaluation", "Candidats présentés", "Parcours d’intégration"], skills: ["Recrutement", "Marque employeur", "Formation", "Organisation RH", "Paie"] },
  { id: "events", name: "Events", line: "Organisation d’événements professionnels.", photo: "conference", solves: ["Un séminaire à organiser en peu de temps", "Un lancement à faire connaître", "Des prestataires à coordonner"], delivers: ["Programme et rétroplanning", "Lieux et prestataires réservés", "Coordination le jour même"], skills: ["Séminaire", "Conférence", "Traiteur", "Lieu", "Régie"] },
  { id: "consulting", name: "Consulting", line: "Conseil en stratégie et en organisation.", photo: "salle", solves: ["Une décision importante à préparer", "Une croissance qui désorganise", "Une rentabilité qui baisse"], delivers: ["Diagnostic court et chiffré", "Scénarios comparés", "Feuille de route"], skills: ["Stratégie", "Organisation", "Finance", "Gestion de projet", "Reprise d’entreprise"] },
  { id: "international", name: "International", line: "Développement commercial à l’étranger.", photo: "marseille-port", solves: ["Un premier pays à choisir", "Des contacts locaux à trouver", "Des règles d’exportation à comprendre"], delivers: ["Étude de pays", "Rendez-vous qualifiés", "Plan d’entrée sur le marché"], skills: ["Étude de marché", "Export", "Traduction", "Distribution", "Implantation"] },
  { id: "operations", name: "Operations", line: "Optimisation des opérations.", photo: "terrasse", solves: ["Des délais qui s’allongent", "Des tâches sans responsable", "Des coûts cachés"], delivers: ["Processus décrits", "Indicateurs de suivi", "Plan d’amélioration"], skills: ["Processus", "Logistique", "Qualité", "Outils internes", "Externalisation"] },
  { id: "procurement", name: "Procurement", line: "Recherche et négociation de fournisseurs.", photo: "restaurant", solves: ["Un fournisseur unique et risqué", "Des achats jamais remis en concurrence", "Un produit difficile à sourcer"], delivers: ["Cahier des charges", "Offres comparées", "Conditions négociées par écrit"], skills: ["Sourcing", "Négociation", "Appel d’offres", "Contrôle qualité", "Import"] },
];
export const dept = (id: string) => DEPTS.find((d) => d.id === id);
export const DEPT_OPTS = DEPTS.map((d): [string, string] => [d.id, `SUDORA ${d.name.toUpperCase()}`]);

export const STAGES: [Stage, string][] = [["new", "New lead"], ["contacted", "Contacted"], ["qualified", "Qualified"], ["meeting", "Meeting"], ["proposal", "Proposal"], ["negotiation", "Negotiation"], ["won", "Won"], ["lost", "Lost"]];
export const STAGE = Object.fromEntries(STAGES) as Record<Stage, string>;
/** Ce que le client lit de l’avancement : jamais le vocabulaire commercial interne. */
export const CLIENT_STAGE: Record<Stage, string> = { new: "Demande reçue", contacted: "Premier échange", qualified: "Besoin confirmé", meeting: "Rendez-vous prévu", proposal: "Proposition reçue", negotiation: "Proposition en discussion", won: "Mission confirmée", lost: "Demande close" };
export const ORIGIN: Record<Deal["origin"], string> = { demande: "Demande du site", prospection: "Prospection", recommandation: "Recommandation", evenement: "Événement" };

export const MODELS: Record<Model, { name: string; short: string; who: string; pay: string; liable: string; fee: string }> = {
  soustraitance: { name: "Contrat de prestation avec sous-traitance", short: "Prestation", who: "Vous signez un seul contrat, avec SUDORA.", pay: "Vous payez SUDORA, qui paie ses prestataires.", liable: "SUDORA répond de la bonne exécution devant vous. Les sous-traitants vous sont présentés pour agrément.", fee: "SUDORA se rémunère sur l’écart entre le prix convenu et le coût des prestataires." },
  apport: { name: "Apport d’affaires avec commission", short: "Apport d’affaires", who: "Vous signez directement avec le prestataire.", pay: "Vous payez le prestataire.", liable: "Le prestataire répond de l’exécution. SUDORA répond de la mise en relation.", fee: "Le prestataire verse à SUDORA une commission fixée par écrit à l’avance." },
  mandat: { name: "Mandat d’intermédiation", short: "Mandat", who: "Vous mandatez SUDORA par écrit pour chercher et négocier en votre nom.", pay: "Vous payez le prestataire, et des honoraires à SUDORA.", liable: "Le prestataire répond de l’exécution. SUDORA rend compte de son mandat.", fee: "Les honoraires figurent sur le devis. SUDORA ne reçoit rien du prestataire." },
};
export const TRIGGERS: Record<Trigger, string> = { signature: "À la signature du contrat", livraison: "Quand le client valide la livraison", encaissement: "Quand le client a payé le prestataire" };
export const CHECKS: Record<CheckKind, [string, string]> = {
  entreprise: ["Existence de l’entreprise", "Extrait de registre récent, comparé au registre officiel"],
  vigilance: ["Obligations sociales", "Attestation de vigilance de moins de six mois, ou équivalent étranger"],
  references: ["Références", "Au moins un ancien client contacté directement"],
  assurance: ["Assurance professionnelle", "Attestation en cours de validité, activité couverte"],
};
export const CONTROL: Record<Control["status"], string> = { absent: "À fournir", recu: "Reçu, à contrôler", ok: "Contrôlé", nonrequis: "Non requis", refuse: "Refusé" };
export const AVAILABLE: Record<Provider["availability"], string> = { disponible: "Disponible", partiel: "Partiellement disponible", indisponible: "Indisponible" };
export const INVITE: Record<Invite["status"], string> = { envoyee: "En attente de réponse", acceptee: "Acceptée", refusee: "Refusée", retiree: "Retirée" };
export const QUOTE: Record<Quote["status"], string> = { brouillon: "Brouillon", envoye: "Envoyé", accepte: "Accepté", refuse: "Refusé", remplace: "Remplacé" };
export const MISSION: Record<Mission["status"], string> = { preparation: "En préparation", encours: "En cours", livree: "Livrée, à valider", litige: "Livraison contestée", validee: "Validée" };
export const INVOICE: Record<Invoice["status"], string> = { emise: "En attente de paiement", recue: "Reçue, à contrôler", validee: "Validée, à payer", payee: "Payée", refusee: "Refusée" };
export const OFFERS: { name: string; from: string; to: string; depts: DeptId[] }[] = [
  { name: "Digital Transformation", from: "Des outils séparés et des tâches faites deux fois", to: "Un système relié, utilisé par l’équipe", depts: ["digital", "ai", "operations"] },
  { name: "Business Growth", from: "Une croissance qui dépend du dirigeant", to: "Un plan, des responsables et des indicateurs", depts: ["consulting", "sales", "hr"] },
  { name: "Marketing & Acquisition", from: "Des dépenses sans mesure", to: "Un coût par client connu et piloté", depts: ["marketing", "media"] },
  { name: "Corporate Branding", from: "Une image en retard sur l’entreprise", to: "Une marque claire, appliquée partout", depts: ["branding", "media", "digital"] },
  { name: "AI & Automation", from: "Des heures de ressaisie chaque semaine", to: "Un processus automatisé, sous contrôle humain", depts: ["ai", "operations"] },
  { name: "Sales Development", from: "Des prospects sans suite", to: "Une méthode de vente suivie dans un CRM", depts: ["sales", "international"] },
];
export const BUDGETS: [string, string][] = [["0", "Je ne sais pas encore"], ["250000", "Environ 2 500 €"], ["500000", "Environ 5 000 €"], ["1200000", "Environ 12 000 €"], ["2500000", "Environ 25 000 €"], ["5000000", "50 000 € et plus"]];
export const SIZES = ["Non précisée", "1 à 9", "10 à 49", "50 à 249", "250 et plus"];
