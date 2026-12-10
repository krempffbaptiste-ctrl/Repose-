import { defineMessages } from "../define";

const faqEn = {
  q1: "What is RIPOSE?", a1: "RIPOSE is a network of spaces to rest, work, take care of yourself and exercise, located in transit hubs, campuses and cities. One RIPOSE ID gives access to every service. The platform currently shows fictitious demonstration locations only.",
  q2: "How do I access my cabin or a shower?", a2: "After payment, a time-limited QR code and a 6-digit PIN appear in “My access”. Present the QR code (refreshed every minute) or type the PIN on the door keypad. Reception can also issue a code if you do not have a smartphone.",
  q3: "Can I leave a space if the network or the app is down?", a3: "Yes. Leaving a space never depends on payment, connectivity or a QR code: doors always open freely from the inside and never prevent an emergency evacuation.",
  q4: "Can I cancel a booking?", a4: "Yes. Cancellations made at least 2 hours before the start are fully refunded. Later cancellations are not refunded; this rule is shown before you pay.",
  q5: "Are there cameras inside the cabins?", a5: "Never. There is no camera inside occupied cabins, toilets, showers or any private space.",
  q6: "Is my health data stored?", a6: "No medical record is stored on RIPOSE. Health appointments only contain scheduling information, which neither RIPOSE commercial staff nor your employer can access.",
  q7: "Do subscriptions include unlimited access?", a7: "No. Every included access is capped by a clear monthly quota. Prices and benefits shown are hypotheses being tested, not final offers.",
  q8: "How is payment secured?", a8: "Card data is handled by our payment provider and never stored by RIPOSE. A booking is confirmed only after server-side verification of the payment. In this demonstration, payments run in sandbox mode and nothing is charged.",
};
const faqFr = {
  q1: "Qu'est-ce que RIPOSE ?", a1: "RIPOSE est un réseau d'espaces pour se reposer, travailler, prendre soin de soi et faire du sport, implantés dans les lieux de transit, les campus et les villes. Un seul RIPOSE ID donne accès à tous les services. La plateforme présente actuellement uniquement des établissements de démonstration fictifs.",
  q2: "Comment accéder à ma cabine ou à une douche ?", a2: "Après paiement, un QR code à durée limitée et un code PIN à 6 chiffres apparaissent dans « Mon accès ». Présentez le QR code (renouvelé chaque minute) ou saisissez le PIN sur le clavier de la porte. L'accueil peut aussi vous délivrer un code si vous n'avez pas de smartphone.",
  q3: "Puis-je sortir d'un espace si le réseau ou l'application est en panne ?", a3: "Oui. La sortie d'un espace ne dépend jamais d'un paiement, d'une connexion ou d'un QR code : les portes s'ouvrent toujours librement de l'intérieur et n'empêchent jamais une évacuation d'urgence.",
  q4: "Puis-je annuler une réservation ?", a4: "Oui. Les annulations effectuées au moins 2 heures avant le début sont intégralement remboursées. Au-delà, elles ne sont pas remboursées ; cette règle est affichée avant le paiement.",
  q5: "Y a-t-il des caméras dans les cabines ?", a5: "Jamais. Aucune caméra n'est installée dans les cabines occupées, les toilettes, les douches ou tout espace privé.",
  q6: "Mes données de santé sont-elles stockées ?", a6: "Aucun dossier médical n'est stocké sur RIPOSE. Les rendez-vous santé contiennent uniquement des informations de planification, inaccessibles aux équipes commerciales de RIPOSE comme à votre employeur.",
  q7: "Les abonnements incluent-ils un accès illimité ?", a7: "Non. Chaque accès inclus est plafonné par un quota mensuel clair. Les prix et avantages affichés sont des hypothèses en cours de test, pas des offres définitives.",
  q8: "Comment le paiement est-il sécurisé ?", a8: "Les données bancaires sont traitées par notre prestataire de paiement et jamais stockées par RIPOSE. Une réservation n'est confirmée qu'après vérification du paiement côté serveur. Dans cette démonstration, les paiements fonctionnent en mode sandbox et rien n'est débité.",
};

export default defineMessages({
  en: {
    faq: faqEn,
    faqPage: { title: "Frequently asked questions", description: "Everything about bookings, access, safety, privacy and plans." },
    page: {
      title: "Help & support", description: "We are here to help. Create a ticket and a human will answer you.",
      newTicket: "New request", category: "Topic", subject: "Subject", message: "Message", booking: "Related booking (optional)", email: "Your email",
      submit: "Send request", emailSimulated: "(Demo: email sending is simulated — your answer will appear under “My requests”.)", sent: "Your request {ref} has been recorded. You will receive an answer by email.", myTickets: "My requests", noTickets: "You have no request yet.",
      loginHint: "Sign in to follow your requests and link a booking.", reply: "Reply", status: { open: "Open", pending_customer: "Waiting for you", resolved: "Resolved", closed: "Closed" },
      ticket: "Request {ref}", staff: "RIPOSE team", you: "You", inbox: "Support inbox", inboxEmpty: "No open request.", resolve: "Mark as resolved", reopen: "Reopen", replied: "Message sent.",
      lostText: "Lost something? Create a “Lost item” request with the location and time: found items are kept 90 days.", refundText: "Refunds follow the cancellation policy; exceptional cases are reviewed by a human.",
      sentAnon: "Your request {ref} has been recorded. We will answer at the email address you provided.", errorRate: "Too many requests. Please try again later.", invalid: "Please check the form.",
      urgent: "Emergency on site? Use the SOS button in your cabin or call local emergency services (112 in Europe). RIPOSE support is not an emergency service.",
      chatTitle: "Quick answers", human: "Talk to a human", humanText: "Choose “Human contact” as the topic: a team member will answer by email (response times will be published at launch).",
    },
    categories: { question: "Question", refund: "Refund request", lost_item: "Lost item", access_problem: "Access problem", technical: "Technical incident", booking: "Booking", billing: "Billing", human_contact: "Human contact", privacy: "Personal data" },
  },
  fr: {
    faq: faqFr,
    faqPage: { title: "Questions fréquentes", description: "Tout sur les réservations, l'accès, la sécurité, la confidentialité et les abonnements." },
    page: {
      title: "Aide & assistance", description: "Nous sommes là pour vous aider. Créez une demande et une personne de l'équipe vous répondra.",
      newTicket: "Nouvelle demande", category: "Sujet", subject: "Objet", message: "Message", booking: "Réservation concernée (facultatif)", email: "Votre email",
      submit: "Envoyer la demande", emailSimulated: "(Démo : l'envoi d'emails est simulé — la réponse apparaîtra dans « Mes demandes ».)", sent: "Votre demande {ref} a bien été enregistrée. Vous recevrez une réponse par email.", myTickets: "Mes demandes", noTickets: "Vous n'avez encore aucune demande.",
      loginHint: "Connectez-vous pour suivre vos demandes et lier une réservation.", reply: "Répondre", status: { open: "Ouverte", pending_customer: "En attente de votre réponse", resolved: "Résolue", closed: "Clôturée" },
      ticket: "Demande {ref}", staff: "Équipe RIPOSE", you: "Vous", inbox: "Boîte de réception support", inboxEmpty: "Aucune demande ouverte.", resolve: "Marquer comme résolue", reopen: "Rouvrir", replied: "Message envoyé.",
      lostText: "Vous avez perdu un objet ? Créez une demande « Objet perdu » en indiquant le lieu et l'heure : les objets trouvés sont conservés 90 jours.", refundText: "Les remboursements suivent la politique d'annulation ; les cas exceptionnels sont étudiés par un humain.",
      sentAnon: "Votre demande {ref} est enregistrée. Nous vous répondrons à l'adresse email indiquée.", errorRate: "Trop de demandes. Merci de réessayer plus tard.", invalid: "Merci de vérifier le formulaire.",
      urgent: "Urgence sur place ? Utilisez le bouton SOS de votre cabine ou appelez les secours (112 en Europe). L'assistance RIPOSE n'est pas un service d'urgence.",
      chatTitle: "Réponses rapides", human: "Parler à un humain", humanText: "Choisissez le sujet « Contact humain » : un membre de l'équipe vous répondra par email (les délais de réponse seront publiés à l'ouverture).",
    },
    categories: { question: "Question", refund: "Demande de remboursement", lost_item: "Objet perdu", access_problem: "Problème d'accès", technical: "Incident technique", booking: "Réservation", billing: "Facturation", human_contact: "Contact humain", privacy: "Données personnelles" },
  },
});
