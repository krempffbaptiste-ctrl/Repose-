import { defineMessages } from "../define";

export default defineMessages({
  en: {
    universe: {
      eyebrow: "RIPOSE HEALTH", title: "Qualified professionals, by appointment.",
      intro: "Book a consultation with a physiotherapist, psychologist, dietitian, psychomotor or occupational therapist, or an adapted physical activity teacher, in a RIPOSE space. Each profile is published only after its qualifications have been checked.",
      emergencyTitle: "Not for emergencies",
      emergency: "RIPOSE HEALTH does not provide emergency care. In an emergency call 112 (Europe), or the local emergency number: 15 (SAMU) in France, 144 in Switzerland, 999 in the UK.",
      emergencyCountry: {
        FR: "RIPOSE HEALTH does not provide emergency care. In an emergency in France call 15 (SAMU) or 112. Suicidal crisis: 3114, free, 24/7.",
        CH: "RIPOSE HEALTH does not provide emergency care. In an emergency in Switzerland call 144 (ambulance) or 112. Emotional support: 143 (La Main Tendue), 24/7.",
        GB: "RIPOSE HEALTH does not provide emergency care. In an emergency in the UK call 999 or 112. Non-urgent medical help: 111.",
        default: "RIPOSE HEALTH does not provide emergency care. In an emergency call 112 or the local emergency number.",
      },
      principles: "Our commitments", noRecord: "No medical record is stored on RIPOSE: we only keep the date, time and place of your appointment.",
      separation: "Health appointments are visible only to you and your practitioner — never to RIPOSE commercial staff, your employer or partners.",
      noDiagnosis: "RIPOSE (including RIPOSE AI) never gives a diagnosis or a prescription. Only your practitioner can advise you.",
      payOnSite: "Fees are paid directly to the practitioner, who issues your receipt. RIPOSE does not collect health fees.",
      teleconsult: "Teleconsultation is not available: it requires a certified health data host (HDS) and a compliant video provider.",
      find: "Find a practitioner", myAppointments: "My appointments",
    },
    professions: {
      physiotherapist: "Physiotherapist", psychomotor_therapist: "Psychomotor therapist", psychologist: "Psychologist", occupational_therapist: "Occupational therapist",
      dietitian: "Dietitian", adapted_physical_activity: "Adapted physical activity teacher", physician: "Physician", other_verified: "Health professional",
    },
    search: {
      title: "Find a practitioner", profession: "Profession", allProfessions: "All professions", location: "Location", allLocations: "All locations",
      language: "Language", anyLanguage: "Any language", q: "Name or city", submit: "Search", empty: "No practitioner matches your search.",
      results_one: "1 practitioner", results_other: "{n} practitioners", consultation: "{min} min consultation", fee: "Fee: {amount}", demo: "Fictitious demo profile", verified: "Qualification checked", verifiedDemo: "Verification example (demo)", see: "View availability",
    },
    profile: {
      about: "About", where: "Where", languages: "Languages", verifications: "Checks performed", verificationsDemo: "Checks we perform (example — this fictitious profile was not checked)", verifiedOn: "checked on {date}",
      docKinds: { diploma: "Diploma", professional_registry: "Professional registry", insurance: "Professional insurance", identity: "Identity" },
      demoNote: "Fictitious profile used for demonstration. No real consultation can take place.", chooseDate: "Choose a date", slots: "Available times",
      noSlots: "No availability on this day. Try another date.", book: "Book", loginToBook: "Sign in to book", confirmTitle: "Confirm the appointment",
      confirmText: "{date} with {name}. Fee {amount}, paid on site to the practitioner.", confirm: "Confirm appointment", notFound: "Practitioner not found",
      reasonNote: "Do not enter any medical information here: the reason for your visit is discussed only with your practitioner.",
    },
    consent: {
      title: "Before your first health appointment",
      text: "To book, RIPOSE processes your appointment data (date, time, place, practitioner) on the basis of your consent. This data is shared only with the practitioner, never with your employer, partners or RIPOSE commercial teams. No medical information is collected. You can withdraw consent at any time from Privacy & data; existing appointments remain visible to you and the practitioner.",
      accept: "I agree and continue", required: "Please agree to the processing of your appointment data to book.",
    },
    appointments: {
      title: "My health appointments", upcoming: "Upcoming", past: "Past", empty: "No appointment yet.", cancel: "Cancel appointment", cancelConfirm: "Confirm cancellation",
      cancelled: "Appointment cancelled. The practitioner has been notified.", booked: "Appointment confirmed. Fee to pay on site.",
      status: { pending_payment: "Awaiting payment", confirmed: "Confirmed", cancelled: "Cancelled", completed: "Completed", no_show: "Missed" },
    },
    errors: { consent_required: "Please agree to the processing of your appointment data to book.", forbidden: "You are not allowed to do this." },
  },
  fr: {
    universe: {
      eyebrow: "RIPOSE HEALTH", title: "Des professionnels qualifiés, sur rendez-vous.",
      intro: "Réservez une consultation avec un kinésithérapeute, un psychologue, un diététicien, un psychomotricien, un ergothérapeute ou un enseignant en activité physique adaptée, dans un espace RIPOSE. Chaque profil n'est publié qu'après vérification de ses qualifications.",
      emergencyTitle: "Pas pour les urgences",
      emergency: "RIPOSE HEALTH n'assure pas de prise en charge d'urgence. En cas d'urgence, appelez le 112 (Europe) ou le numéro d'urgence local : 15 (SAMU) en France, 144 en Suisse, 999 au Royaume-Uni.",
      emergencyCountry: {
        FR: "RIPOSE HEALTH n'assure pas de prise en charge d'urgence. En cas d'urgence en France, appelez le 15 (SAMU) ou le 112. Crise suicidaire : 3114, gratuit, 24 h/24, 7 j/7.",
        CH: "RIPOSE HEALTH n'assure pas de prise en charge d'urgence. En cas d'urgence en Suisse, appelez le 144 (ambulance) ou le 112. Écoute et soutien : 143 (La Main Tendue), 24 h/24.",
        GB: "RIPOSE HEALTH n'assure pas de prise en charge d'urgence. En cas d'urgence au Royaume-Uni, appelez le 999 ou le 112. Aide médicale non urgente : 111.",
        default: "RIPOSE HEALTH n'assure pas de prise en charge d'urgence. En cas d'urgence, appelez le 112 ou le numéro d'urgence local.",
      },
      principles: "Nos engagements", noRecord: "Aucun dossier médical n'est stocké sur RIPOSE : nous conservons uniquement la date, l'heure et le lieu de votre rendez-vous.",
      separation: "Vos rendez-vous de santé ne sont visibles que par vous et votre praticien — jamais par les équipes commerciales RIPOSE, votre employeur ou nos partenaires.",
      noDiagnosis: "RIPOSE (y compris RIPOSE AI) ne pose jamais de diagnostic et ne prescrit jamais. Seul votre praticien peut vous conseiller.",
      payOnSite: "Les honoraires sont réglés directement au praticien, qui vous remet votre reçu. RIPOSE n'encaisse pas les honoraires de santé.",
      teleconsult: "La téléconsultation n'est pas disponible : elle nécessite un hébergeur de données de santé certifié (HDS) et une solution vidéo conforme.",
      find: "Trouver un praticien", myAppointments: "Mes rendez-vous",
    },
    professions: {
      physiotherapist: "Kinésithérapeute", psychomotor_therapist: "Psychomotricien·ne", psychologist: "Psychologue", occupational_therapist: "Ergothérapeute",
      dietitian: "Diététicien·ne", adapted_physical_activity: "Enseignant·e en activité physique adaptée", physician: "Médecin", other_verified: "Professionnel de santé",
    },
    search: {
      title: "Trouver un praticien", profession: "Profession", allProfessions: "Toutes les professions", location: "Établissement", allLocations: "Tous les établissements",
      language: "Langue", anyLanguage: "Toutes les langues", q: "Nom ou ville", submit: "Rechercher", empty: "Aucun praticien ne correspond à votre recherche.",
      results_one: "1 praticien", results_other: "{n} praticiens", consultation: "Consultation de {min} min", fee: "Honoraires : {amount}", demo: "Profil fictif de démonstration", verified: "Qualification vérifiée", verifiedDemo: "Exemple de vérification (démo)", see: "Voir les disponibilités",
    },
    profile: {
      about: "Présentation", where: "Lieu", languages: "Langues", verifications: "Vérifications effectuées", verificationsDemo: "Vérifications que nous effectuons (exemple — ce profil fictif n'a pas été vérifié)", verifiedOn: "vérifié le {date}",
      docKinds: { diploma: "Diplôme", professional_registry: "Registre professionnel", insurance: "Assurance professionnelle", identity: "Identité" },
      demoNote: "Profil fictif utilisé pour la démonstration. Aucune consultation réelle ne peut avoir lieu.", chooseDate: "Choisissez une date", slots: "Horaires disponibles",
      noSlots: "Aucune disponibilité ce jour-là. Essayez une autre date.", book: "Réserver", loginToBook: "Se connecter pour réserver", confirmTitle: "Confirmer le rendez-vous",
      confirmText: "{date} avec {name}. Honoraires {amount}, réglés sur place au praticien.", confirm: "Confirmer le rendez-vous", notFound: "Praticien introuvable",
      reasonNote: "Ne saisissez aucune information médicale ici : le motif de consultation se discute uniquement avec votre praticien.",
    },
    consent: {
      title: "Avant votre premier rendez-vous de santé",
      text: "Pour réserver, RIPOSE traite les données de votre rendez-vous (date, heure, lieu, praticien) sur la base de votre consentement. Ces données ne sont partagées qu'avec le praticien, jamais avec votre employeur, nos partenaires ou les équipes commerciales RIPOSE. Aucune information médicale n'est collectée. Vous pouvez retirer votre consentement à tout moment depuis Confidentialité & données ; vos rendez-vous existants restent visibles par vous et le praticien.",
      accept: "J'accepte et je continue", required: "Merci d'accepter le traitement des données de votre rendez-vous pour réserver.",
    },
    appointments: {
      title: "Mes rendez-vous de santé", upcoming: "À venir", past: "Passés", empty: "Aucun rendez-vous pour le moment.", cancel: "Annuler le rendez-vous", cancelConfirm: "Confirmer l'annulation",
      cancelled: "Rendez-vous annulé. Le praticien a été prévenu.", booked: "Rendez-vous confirmé. Honoraires à régler sur place.",
      status: { pending_payment: "En attente de paiement", confirmed: "Confirmé", cancelled: "Annulé", completed: "Honoré", no_show: "Manqué" },
    },
    errors: { consent_required: "Merci d'accepter le traitement des données de votre rendez-vous pour réserver.", forbidden: "Vous n'êtes pas autorisé à effectuer cette action." },
  },
});
