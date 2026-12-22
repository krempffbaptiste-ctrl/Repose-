/** Table des pages publiques : titres et descriptions pour le référencement. */
export const PAGES: Record<string, [string, string]> = {
  "/": ["SUDORA, le club des entrepreneurs du Sud", "Rencontres, lieux et mises en relation pour entrepreneurs, dirigeants, freelances et porteurs de projet à Marseille et en région PACA."],
  "/le-club": ["Le club", "Vision, mission, valeurs et fonctionnement de SUDORA, un club entrepreneurial ouvert à tous les projets sérieux."],
  "/evenements": ["Événements", "Petits-déjeuners, ateliers, coworking et conférences : le calendrier des rencontres SUDORA."],
  "/lieux": ["Nos lieux", "Restaurants, cafés, hôtels et espaces de travail envisagés ou confirmés par SUDORA à Marseille."],
  "/communaute": ["Communauté", "Annuaire et messagerie professionnelle réservés aux membres, avec une visibilité que vous contrôlez."],
  "/academy": ["SUDORA Academy", "Des masterclass pratiques en petit groupe : vente, finance, marketing, intelligence artificielle."],
  "/partenaires": ["Devenir partenaire", "Restaurants, cafés, hôtels et espaces de travail : accueillez les entrepreneurs de votre ville."],
  "/tarifs": ["Tarifs", "Premier mois gratuit, puis un prix unique, sans engagement et résiliable en ligne."],
  "/fondateurs": ["Les 50 premiers membres", "Marseille entreprend ensemble : préinscrivez-vous pour rejoindre les membres fondateurs de SUDORA."],
  "/ambassadeurs": ["Ambassadeurs", "Accueillez, invitez et faites grandir la communauté SUDORA dans votre ville."],
  "/mentions-legales": ["Mentions légales", "Mentions légales de SUDORA."], "/confidentialite": ["Confidentialité", "Données personnelles, durées et droits."], "/cgu": ["Conditions d’utilisation", "Conditions générales d’utilisation."], "/cgv": ["Conditions de vente", "Conditions générales de vente."], "/cookies": ["Cookies", "Cookies et stockage local."],
};
export const PRIVATE: Record<string, string> = { "/inscription": "Inscription", "/connexion": "Connexion", "/espace-membre": "Espace membre", "/admin": "Administration" };
export const MEMBER_TABS = ["reservations", "connexions", "messages", "avantages", "abonnement", "factures", "parrainage", "profil", "parametres"];
export const ADMIN_TABS = ["evenements", "inscriptions", "membres", "abonnements", "lieux", "candidatures", "crm", "villes", "annonces", "marketing", "exports"];
export const CITY_IDS = ["marseille", "aix", "toulon", "nice", "cannes", "avignon"];
/** Vrai si le chemin correspond à un écran ; l’existence d’un élément précis est vérifiée dans la page. */
export function known(path: string) {
  if (path in PAGES || path in PRIVATE) return true; const p = path.split("/").filter(Boolean);
  if (p.length === 2 && ["evenements", "lieux", "academy", "communaute", "villes"].includes(p[0]!)) return true;
  if (p[0] === "espace-membre") return MEMBER_TABS.includes(p[1]!) && (p.length === 2 || (p.length === 3 && p[1] === "messages"));
  if (p[0] === "admin") return ADMIN_TABS.includes(p[1]!) && (p.length === 2 || (p.length === 3 && p[1] === "crm"));
  return false;
}
