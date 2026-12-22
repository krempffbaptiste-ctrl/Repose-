export type Service = { name: string; text: string; output: string; stages: string; limit?: string };
export const serviceGroups: { title: string; services: Service[] }[] = [
  { title: "Construire", services: [
    { name: "Création d'entreprise", text: "Choix du modèle, prévisionnel, étapes et calendrier de création.", output: "Dossier de création et feuille de route", stages: "Discover, Build", limit: "Les statuts et le conseil juridique ou fiscal sont confiés à un avocat ou à un expert-comptable." },
    { name: "Création de produits et services", text: "De l'entretien client au pilote vendu.", output: "Offre testée et tarifée", stages: "Build" },
    { name: "Innovation", text: "Exploration de nouveaux usages, tests courts, décision d'arrêter ou de poursuivre.", output: "Journal de tests et recommandation", stages: "Build, Scale" },
    { name: "Branding", text: "Positionnement, message, identité visuelle.", output: "Socle de marque prêt à l'emploi", stages: "Build" },
  ] },
  { title: "Développer", services: [
    { name: "Stratégie commerciale", text: "Segments, offres, prix, processus de vente.", output: "Plan commercial à 6 mois", stages: "Build, Grow" },
    { name: "Acquisition de clients", text: "Deux canaux testés à la fois, avec budget et seuil d'arrêt.", output: "Plan d'acquisition mesuré", stages: "Grow" },
    { name: "Marketing digital", text: "Site, contenus, référencement, campagnes.", output: "Calendrier et tableau de suivi", stages: "Grow" },
    { name: "Recherche de partenaires", text: "Fournisseurs, distributeurs, prescripteurs.", output: "Liste qualifiée et prises de contact", stages: "Grow, Scale", limit: "Nous ne plaçons pas de titres et ne levons pas de fonds pour le compte d'autrui : ces activités sont réglementées." },
  ] },
  { title: "Structurer", services: [
    { name: "Automatisation et intelligence artificielle", text: "Repérage des tâches répétitives, outil adapté, contrôle humain.", output: "Automatisation en service et gain de temps mesuré", stages: "Grow, Scale" },
    { name: "Optimisation des organisations", text: "Rôles, délégation, rythme de pilotage.", output: "Organisation cible et plan de transition", stages: "Scale" },
    { name: "Développement international", text: "Évaluation d'un pays à la fois, sur critères.", output: "Étude de marché et recommandation", stages: "Scale" },
    { name: "Formation et accompagnement", text: "Séances individuelles et ateliers pratiques.", output: "Compétence acquise et support réutilisable", stages: "Toutes", limit: "La formation professionnelle finançable n'est pas proposée tant que la déclaration d'activité et la certification Qualiopi ne sont pas obtenues." },
  ] },
];
