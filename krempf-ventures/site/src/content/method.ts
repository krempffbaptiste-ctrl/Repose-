import type { Stage } from "@/lib/labels";

export type StageContent = {
  id: Stage; name: string; purpose: string; duration: string; program: string; intro: string;
  deliverables: { title: string; detail: string }[];
  indicators: { name: string; target: string }[];
  tools: string[];
  calendar: { when: string; what: string }[];
  gate: string;
};

/** Source unique de la méthode : page publique, missions créées dans le back-office. Synthèse dans docs/03-methode.md. */
export const method: StageContent[] = [
  {
    id: "discover", name: "DISCOVER", purpose: "Comprendre l'entrepreneur", duration: "2 semaines", program: "START",
    intro: "Avant de parler de solution, nous établissons les faits : qui vous êtes, ce que vous voulez, ce que le marché a déjà montré et ce qui reste une supposition.",
    deliverables: [
      { title: "Profil entrepreneur", detail: "Compétences, temps disponible, ressources financières, contraintes personnelles." },
      { title: "Cartographie des hypothèses", detail: "Ce qui est prouvé, ce qui est supposé, classé par niveau de risque." },
      { title: "Synthèse de diagnostic", detail: "Deux pages : constats, trois priorités, et notre avis franc sur la suite." },
    ],
    indicators: [
      { name: "Délai de remise de la synthèse", target: "10 jours ouvrés au plus" },
      { name: "Hypothèses critiques identifiées", target: "3 à 5" },
      { name: "Utilité perçue du diagnostic", target: "8 sur 10 ou plus" },
    ],
    tools: ["Entretien structuré de 45 minutes", "Grille de diagnostic en 8 axes", "Matrice risque et preuve"],
    calendar: [
      { when: "Jour 1", what: "Candidature reçue et lue par une personne" },
      { when: "Semaine 1", what: "Entretien de diagnostic" },
      { when: "Semaine 2", what: "Remise de la synthèse et décision commune" },
    ],
    gate: "On continue si le projet répond à un besoin plausible et si nous pouvons réellement aider. Sinon, nous le disons et nous orientons.",
  },
  {
    id: "build", name: "BUILD", purpose: "Construire l'offre", duration: "8 semaines", program: "GROW",
    intro: "Une offre se construit au contact de ceux qui vont la payer. Cette étape transforme une idée en proposition vendable, avec un prix et des premiers engagements.",
    deliverables: [
      { title: "Synthèse de 15 entretiens clients", detail: "Problèmes exprimés, solutions actuelles, budget existant." },
      { title: "Offre et grille tarifaire", detail: "Promesse, périmètre, prix, conditions, coût de revient." },
      { title: "Prototype ou version pilote", detail: "La plus petite version qui permet de vendre ou de tester." },
      { title: "Prévisionnel sur 12 mois", detail: "Trois scénarios, seuil de rentabilité, besoin de trésorerie." },
      { title: "Socle de marque", detail: "Nom, message, identité visuelle simple, page de présentation." },
    ],
    indicators: [
      { name: "Entretiens clients réalisés", target: "15" },
      { name: "Engagements concrets", target: "3 (commande, acompte ou lettre d'intention)" },
      { name: "Marge brute unitaire", target: "positive au prix testé" },
    ],
    tools: ["Guide d'entretien client", "Canevas d'offre", "Modèle de prévisionnel", "Test de prix"],
    calendar: [
      { when: "Semaines 1 à 3", what: "Entretiens clients et choix du segment" },
      { when: "Semaines 4 et 5", what: "Offre, prix et prévisionnel" },
      { when: "Semaines 6 à 8", what: "Pilote, marque et premières ventes" },
    ],
    gate: "On passe à GROW quand trois personnes extérieures à votre entourage se sont engagées au prix prévu.",
  },
  {
    id: "grow", name: "GROW", purpose: "Développer l'activité", duration: "6 mois", program: "GROW",
    intro: "L'enjeu devient la régularité. Nous cherchons un canal d'acquisition qui fonctionne, nous le mesurons et nous l'installons avant d'en ouvrir un autre.",
    deliverables: [
      { title: "Plan d'acquisition", detail: "Deux canaux testés, budget, message, seuil d'arrêt." },
      { title: "Processus de vente documenté", detail: "Du premier contact à la signature, avec modèles de messages." },
      { title: "Tableau de bord mensuel", detail: "Chiffre d'affaires, marge, trésorerie, coût d'acquisition." },
      { title: "Première automatisation utile", detail: "Une tâche répétitive supprimée, gain de temps mesuré." },
    ],
    indicators: [
      { name: "Chiffre d'affaires encaissé", target: "en progression sur 3 mois glissants" },
      { name: "Coût d'acquisition", target: "inférieur à un tiers de la marge du premier achat ou contrat" },
      { name: "Trésorerie disponible", target: "3 mois de charges ou plus" },
    ],
    tools: ["Suivi commercial (CRM)", "Tableau de bord mensuel", "Journal des tests", "Bibliothèque de messages"],
    calendar: [
      { when: "Mois 1", what: "Mise en place des mesures et choix des canaux" },
      { when: "Mois 2 à 4", what: "Tests, arrêt de ce qui ne marche pas, renforcement du reste" },
      { when: "Mois 5 et 6", what: "Processus écrits, automatisation, bilan" },
    ],
    gate: "On passe à SCALE quand douze mois de comptes permettent d'établir une référence de marge fiable.",
  },
  {
    id: "scale", name: "SCALE", purpose: "Structurer la croissance", duration: "12 mois", program: "SCALE",
    intro: "Une entreprise qui dépend entièrement de son fondateur plafonne. Nous structurons l'équipe, le pilotage et les partenariats, puis nous étudions l'export si le marché le justifie.",
    deliverables: [
      { title: "Référence de marge signée", detail: "Marge brute des 12 derniers mois, attestée par l'expert-comptable du client." },
      { title: "Plan de croissance à 12 mois", detail: "Trois chantiers au plus, chacun avec un responsable et un budget." },
      { title: "Organisation cible", detail: "Rôles, délégations, recrutements, rythme de pilotage." },
      { title: "Étude d'un marché ou partenaire", detail: "Un pays ou un partenaire évalué sur critères, avec recommandation." },
      { title: "Bilan annuel vérifié", detail: "Résultats comparés à la référence, calcul de la part variable." },
    ],
    indicators: [
      { name: "Surcroît de marge brute", target: "mesuré contre la référence signée" },
      { name: "Dépendance au fondateur", target: "part des décisions déléguées en hausse" },
      { name: "Concentration client", target: "aucun client au-delà de 30 % du chiffre d'affaires" },
    ],
    tools: ["Convention de rémunération variable", "Revue trimestrielle", "Matrice de délégation", "Grille d'évaluation pays"],
    calendar: [
      { when: "Mois 1", what: "Référence de marge et convention signées après relecture par votre conseil" },
      { when: "Chaque trimestre", what: "Revue des résultats, pièces à l'appui" },
      { when: "Mois 12", what: "Bilan vérifié, régularisation, décision de poursuivre ou non" },
    ],
    gate: "La mission s'arrête quand l'entreprise n'a plus besoin de nous. C'est le but.",
  },
];
