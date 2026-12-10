import { defineMessages } from "../define";

export default defineMessages({
  en: {
    title: "Professional space", intro: "Your agenda, availability and verification status.",
    nav: { practitioner: "Practitioner", coach: "Coach" },
    noProfile: "No professional profile is linked to your account. Contact the RIPOSE team to create one.",
    demo: "Fictitious demo profile.",
    status: { pending: "Verification pending", verified: "Verified", rejected: "Rejected", suspended: "Suspended" },
    statusText: { pending: "Your profile is not public until your qualifications are checked.", verified: "Your profile is public and bookable.", rejected: "Your application was not validated. Contact the RIPOSE team.", suspended: "Your profile is temporarily hidden." },
    agenda: {
      title: "Agenda — next 14 days", past: "Last 14 days", empty: "No appointment.", patient: "Patient", done: "Mark as attended", noShow: "Mark as missed", cancel: "Cancel",
      privacy: "RIPOSE stores scheduling data only. Never record clinical notes or a reason for consultation on RIPOSE.",
      status: { pending_payment: "Awaiting payment", confirmed: "Confirmed", cancelled: "Cancelled", completed: "Attended", no_show: "Missed" }, saved: "Updated.",
    },
    availability: {
      title: "Weekly availability", empty: "No availability: you cannot be booked.", weekday: "Day", start: "Start", end: "End", add: "Add a slot", remove: "Remove", added: "Availability added.",
      days: { d1: "Monday", d2: "Tuesday", d3: "Wednesday", d4: "Thursday", d5: "Friday", d6: "Saturday", d7: "Sunday" }, noLocation: "No location is assigned to your profile yet.",
      note: "Existing appointments are kept if you remove a slot.",
    },
    profile: {
      title: "Public profile", bioFr: "Presentation (French)", bioEn: "Presentation (English)", languages: "Languages (ISO codes, comma separated)", duration: "Consultation length",
      saved: "Profile updated.", fee: "Fee: {amount}. Fee changes are validated by the RIPOSE team.", noClaims: "No therapeutic promises or medical claims in your presentation.",
    },
    verification: {
      title: "Verification", docs: "Checked documents", empty: "No document recorded yet.", registry: "Registry no.",
      upload: "Secure document upload requires an encrypted storage configuration and is not active yet: send documents to the RIPOSE verification team through the official channel.",
      docKinds: { diploma: "Diploma", professional_registry: "Professional registry (RPPS / ADELI…)", insurance: "Professional insurance", identity: "Identity" },
      docStatus: { pending: "Pending", verified: "Verified", rejected: "Rejected" },
    },
    coach: {
      title: "Coach space", sessions: "My sessions — next 14 days", empty: "No upcoming session.", booked: "{booked} / {capacity} booked", privacy: "You see attendee counts only.",
      create: "Create a session", location: "Location", service: "Activity", sessionTitle: "Title", date: "Date", time: "Start", duration: "Duration (min)", capacity: "Capacity",
      created: "Session created and open for booking.", noLocations: "You are not assigned to a location yet: ask the location manager to schedule your sessions.", notVerified: "Your certifications must be verified before you can create sessions.",
      status: { scheduled: "Scheduled", cancelled: "Cancelled", completed: "Completed" },
    },
  },
  fr: {
    title: "Espace professionnel", intro: "Votre agenda, vos disponibilités et le statut de votre vérification.",
    nav: { practitioner: "Praticien", coach: "Coach" },
    noProfile: "Aucun profil professionnel n'est associé à votre compte. Contactez l'équipe RIPOSE pour en créer un.",
    demo: "Profil fictif de démonstration.",
    status: { pending: "Vérification en cours", verified: "Vérifié", rejected: "Refusé", suspended: "Suspendu" },
    statusText: { pending: "Votre profil n'est pas public tant que vos qualifications ne sont pas vérifiées.", verified: "Votre profil est public et réservable.", rejected: "Votre dossier n'a pas été validé. Contactez l'équipe RIPOSE.", suspended: "Votre profil est temporairement masqué." },
    agenda: {
      title: "Agenda — 14 prochains jours", past: "14 derniers jours", empty: "Aucun rendez-vous.", patient: "Patient", done: "Marquer comme honoré", noShow: "Marquer comme manqué", cancel: "Annuler",
      privacy: "RIPOSE ne stocke que des données de planification. N'enregistrez jamais de notes cliniques ni de motif de consultation sur RIPOSE.",
      status: { pending_payment: "En attente de paiement", confirmed: "Confirmé", cancelled: "Annulé", completed: "Honoré", no_show: "Manqué" }, saved: "Mis à jour.",
    },
    availability: {
      title: "Disponibilités hebdomadaires", empty: "Aucune disponibilité : vous ne pouvez pas être réservé.", weekday: "Jour", start: "Début", end: "Fin", add: "Ajouter un créneau", remove: "Supprimer", added: "Disponibilité ajoutée.",
      days: { d1: "Lundi", d2: "Mardi", d3: "Mercredi", d4: "Jeudi", d5: "Vendredi", d6: "Samedi", d7: "Dimanche" }, noLocation: "Aucun établissement n'est encore associé à votre profil.",
      note: "Les rendez-vous existants sont conservés si vous supprimez un créneau.",
    },
    profile: {
      title: "Profil public", bioFr: "Présentation (français)", bioEn: "Présentation (anglais)", languages: "Langues (codes ISO, séparés par des virgules)", duration: "Durée de consultation",
      saved: "Profil mis à jour.", fee: "Honoraires : {amount}. Toute modification est validée par l'équipe RIPOSE.", noClaims: "Aucune promesse thérapeutique ni allégation médicale dans votre présentation.",
    },
    verification: {
      title: "Vérification", docs: "Documents vérifiés", empty: "Aucun document enregistré.", registry: "N° de registre",
      upload: "Le dépôt sécurisé de documents nécessite un stockage chiffré et n'est pas encore actif : transmettez vos justificatifs à l'équipe de vérification RIPOSE par le canal officiel.",
      docKinds: { diploma: "Diplôme", professional_registry: "Registre professionnel (RPPS / ADELI…)", insurance: "Assurance professionnelle", identity: "Identité" },
      docStatus: { pending: "En attente", verified: "Vérifié", rejected: "Refusé" },
    },
    coach: {
      title: "Espace coach", sessions: "Mes séances — 14 prochains jours", empty: "Aucune séance à venir.", booked: "{booked} / {capacity} réservées", privacy: "Vous voyez uniquement le nombre de participants.",
      create: "Créer une séance", location: "Établissement", service: "Activité", sessionTitle: "Titre", date: "Date", time: "Début", duration: "Durée (min)", capacity: "Capacité",
      created: "Séance créée et ouverte à la réservation.", noLocations: "Vous n'êtes rattaché à aucun établissement : demandez au responsable d'établissement de planifier vos séances.", notVerified: "Vos certifications doivent être vérifiées avant de pouvoir créer des séances.",
      status: { scheduled: "Programmée", cancelled: "Annulée", completed: "Terminée" },
    },
  },
});
