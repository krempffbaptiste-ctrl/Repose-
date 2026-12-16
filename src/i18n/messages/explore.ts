import { defineMessages } from "../define";

export default defineMessages({
  en: {
    title: "Explore the RIPOSE network", description: "Search by city, station, airport, campus or service. Every location shown today is a fictitious demonstration.",
    filters: { q: "Search", country: "Country", kind: "Type of place", tier: "Range", universe: "Service", status: "Status", accessible: "Step-free access", all: "All", apply: "Apply filters", results: "{n} locations" },
    legend: "Legend", empty: "No location matches these filters.", emptyHint: "Try removing a filter or searching another city.",
    card: { services: "services", fromPrice: "Rest cabin from {price}", view: "View location", notBookable: "Not bookable yet" },
    location: {
      address: "Address", hours: "Opening hours", services: "Services", prices: "Prices", access: "Getting there", amenities: "Equipment", accessibility: "Accessibility",
      availability: "Availability", reviews: "Verified reviews", noReviews: "No verified review yet. Only customers with a completed booking can leave a review.",
      floorPlan: "Floor plan", floorPlanMissing: "The interior floor plan will be published before opening.", photos: "Photos", photosMissing: "Photos will be published once the location is built. The visuals shown are ambient illustrations.",
      support: "Assistance", supportText: "Reception and remote support. In an emergency on site, use the SOS button or call 112.", book: "Book here", favorite: "Add to favourites", unfavorite: "Remove from favourites",
      open24: "Open 24/7", closed: "Closed", stepFree: "Step-free access", accessibleCabins: "Accessible cabins", accessibleToilets: "Accessible toilets", hearingLoop: "Hearing loop", staffAssistance: "Staff assistance on request",
      preparingNotice: "This location is in preparation: it cannot be booked yet.", demoNotice: "Fictitious demonstration location — not a real establishment.",
      days: { mon: "Monday", tue: "Tuesday", wed: "Wednesday", thu: "Thursday", fri: "Friday", sat: "Saturday", sun: "Sunday" },
    },
  },
  fr: {
    title: "Explorer le réseau RIPOSE", description: "Recherchez par ville, gare, aéroport, campus ou service. Tous les établissements affichés aujourd'hui sont des démonstrations fictives.",
    filters: { q: "Recherche", country: "Pays", kind: "Type de lieu", tier: "Gamme", universe: "Service", status: "Statut", accessible: "Accès de plain-pied", all: "Tous", apply: "Appliquer les filtres", results: "{n} établissements" },
    legend: "Légende", empty: "Aucun établissement ne correspond à ces filtres.", emptyHint: "Essayez de retirer un filtre ou de chercher une autre ville.",
    card: { services: "services", fromPrice: "Cabine de repos dès {price}", view: "Voir l'établissement", notBookable: "Pas encore réservable" },
    location: {
      address: "Adresse", hours: "Horaires", services: "Services", prices: "Tarifs", access: "Accès", amenities: "Équipements", accessibility: "Accessibilité",
      availability: "Disponibilités", reviews: "Avis vérifiés", noReviews: "Aucun avis vérifié pour le moment. Seuls les clients ayant terminé une réservation peuvent laisser un avis.",
      floorPlan: "Plan intérieur", floorPlanMissing: "Le plan intérieur sera publié avant l'ouverture.", photos: "Photographies", photosMissing: "Les photographies seront publiées une fois l'établissement construit. Les visuels affichés sont des illustrations d'ambiance.",
      support: "Assistance", supportText: "Accueil et assistance à distance. En cas d'urgence sur place, utilisez le bouton SOS ou appelez le 112.", book: "Réserver ici", favorite: "Ajouter aux favoris", unfavorite: "Retirer des favoris",
      open24: "Ouvert 24 h/24, 7 j/7", closed: "Fermé", stepFree: "Accès de plain-pied", accessibleCabins: "Cabines accessibles", accessibleToilets: "Toilettes accessibles", hearingLoop: "Boucle magnétique", staffAssistance: "Assistance du personnel sur demande",
      preparingNotice: "Cet établissement est en préparation : il n'est pas encore réservable.", demoNotice: "Établissement de démonstration fictif — ce n'est pas un lieu réel.",
      days: { mon: "Lundi", tue: "Mardi", wed: "Mercredi", thu: "Jeudi", fri: "Vendredi", sat: "Samedi", sun: "Dimanche" },
    },
  },
});
