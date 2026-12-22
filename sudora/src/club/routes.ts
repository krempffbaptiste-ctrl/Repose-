import { DEPTS } from "./agency/labels";
/** Table des pages publiques : titres et descriptions pour le référencement. */
export const PAGES: Record<string, [string, string]> = {
  "/": ["SUDORA, le club des entrepreneurs du Sud", "Rencontres, lieux et mises en relation pour entrepreneurs, dirigeants, freelances et porteurs de projet à Marseille et en région PACA."],
  "/le-club": ["Le club", "Vision, mission, valeurs et fonctionnement de SUDORA, un club entrepreneurial ouvert à tous les projets sérieux."],
  "/evenements": ["SUDORA Events", "Afterworks, business dinners, petits-déjeuners, ateliers, coworking et conférences : le calendrier des rencontres SUDORA."],
  "/lieux": ["Nos lieux", "Restaurants, cafés, hôtels et espaces de travail envisagés ou confirmés par SUDORA à Marseille."],
  "/communaute": ["SUDORA Network", "Annuaire et messagerie professionnelle réservés aux membres, avec une visibilité que vous contrôlez."],
  "/academy": ["SUDORA Academy", "Sept parcours d’accompagnement et des masterclass en petit groupe, de la création au développement."],
  "/business": ["SUDORA Business", "Soumettre une idée, trouver des collaborateurs et des partenaires, accéder à des opportunités commerciales."],
  "/accompagnement": ["Se faire accompagner", "Un accompagnement entrepreneurial, compris, au forfait ou rémunéré au succès selon un contrat distinct."],
  "/media": ["SUDORA Media", "Interviews de fondateurs, portraits, podcasts, vidéos et reportages sur les entreprises du Sud."],
  "/partenaires": ["SUDORA Partners", "Restaurants, hôtels, lieux événementiels, sponsors et prestataires : accueillez les entrepreneurs de votre ville."],
  "/tarifs": ["Tarifs", "Premier mois gratuit (30 jours), puis un prix unique, sans engagement et résiliable en ligne."],
  "/fondateurs": ["Les 50 premiers membres", "Marseille entreprend ensemble : préinscrivez-vous pour rejoindre les membres fondateurs de SUDORA."],
  "/ambassadeurs": ["Ambassadeurs", "Accueillez, invitez et faites grandir la communauté SUDORA dans votre ville."],
  "/mentions-legales": ["Mentions légales", "Mentions légales de SUDORA."], "/confidentialite": ["Confidentialité", "Données personnelles, durées et droits."], "/cgu": ["Conditions d’utilisation", "Conditions générales d’utilisation."], "/cgv": ["Conditions de vente", "Conditions générales de vente."], "/cookies": ["Cookies", "Cookies et stockage local."],
};
Object.assign(PAGES, {
  "/services": ["SUDORA Business Services", "Une agence qui qualifie votre besoin, sélectionne les prestataires, négocie le cadre et suit la mission jusqu’à la livraison."],
  "/services/demande": ["Décrire mon besoin", "Présentez votre situation, votre budget et votre échéance. La demande est gratuite et sans engagement."],
  "/services/prestataires": ["Devenir prestataire", "Rejoignez le réseau de prestataires SUDORA et recevez des missions déjà cadrées."],
}, Object.fromEntries(DEPTS.map((d) => [`/services/${d.id}`, [`SUDORA ${d.name}`, d.line]])));
export const CLIENT_TABS = ["demandes", "propositions", "missions", "messages", "factures"], PROVIDER_TABS = ["profil", "controles", "propositions", "missions", "factures"], AGENCY_TABS = ["relances", "simulateur", "pipeline", "entreprises", "prospection", "rendezvous", "devis", "prestataires", "missions", "finances", "reglages"];
export const PRIVATE: Record<string, string> = { "/inscription": "Inscription", "/connexion": "Connexion", "/espace-membre": "Espace membre", "/espace-partenaire": "Espace partenaire", "/admin": "Administration", "/services/connexion": "Connexion", "/espace-client": "Espace client", "/espace-prestataire": "Espace prestataire", "/agence": "Back-office" };
export const MEMBER_TABS = ["reservations", "entreprise", "projets", "accompagnement", "opportunites", "notifications", "temoignage", "connexions", "messages", "avantages", "abonnement", "factures", "parrainage", "profil", "parametres"];
export const ADMIN_TABS = ["revenus", "statistiques", "adhesions", "temoignages", "projets", "accompagnements", "media", "evenements", "inscriptions", "membres", "abonnements", "lieux", "candidatures", "crm", "villes", "annonces", "marketing", "exports"];
export const PARTNER_TABS = ["fiche", "evenements", "propositions"];
export const CITY_IDS = ["marseille", "aix", "toulon", "nice", "cannes", "avignon"];
/** Vrai si le chemin correspond à un écran ; l’existence d’un élément précis est vérifiée dans la page. */
export function known(path: string) {
  if (path in PAGES || path in PRIVATE) return true; const p = path.split("/").filter(Boolean);
  if (p.length === 2 && ["evenements", "lieux", "academy", "communaute", "villes", "business", "media"].includes(p[0]!)) return true;
  if (p[0] === "espace-membre") return MEMBER_TABS.includes(p[1]!) && (p.length === 2 || (p.length === 3 && ["messages", "projets", "accompagnement"].includes(p[1]!)));
  if (p[0] === "admin") return ADMIN_TABS.includes(p[1]!) && (p.length === 2 || (p.length === 3 && ["crm", "accompagnements"].includes(p[1]!)));
  if (p[0] === "espace-partenaire") return p.length === 2 && PARTNER_TABS.includes(p[1]!);
  if (p[0] === "services") return p.length === 3 && p[1] === "demande" && DEPTS.some((d) => d.id === p[2]);
  if (p[0] === "espace-client") return CLIENT_TABS.includes(p[1]!) && (p.length === 2 || (p.length === 3 && ["demandes", "messages"].includes(p[1]!)));
  if (p[0] === "espace-prestataire") return PROVIDER_TABS.includes(p[1]!) && (p.length === 2 || (p.length === 3 && p[1] === "propositions"));
  if (p[0] === "agence") return AGENCY_TABS.includes(p[1]!) && (p.length === 2 || (p.length === 3 && ["pipeline", "entreprises", "devis", "prestataires", "missions"].includes(p[1]!)));
  return false;
}
