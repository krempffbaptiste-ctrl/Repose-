import { defineMessages } from "../define";

export default defineMessages({
  en: {
    title: "My access", description: "Your active passes: present the QR code or type the PIN at the door.",
    empty: "No active pass right now.", emptyHint: "Your codes appear here as soon as a booking or an order is confirmed.",
    upcoming: "Active & upcoming", past: "Recently used or expired", validFrom: "Valid from {from}", validUntil: "until {until}",
    open: "Show code", qr: "QR code", pin: "PIN code", pinHint: "Type this PIN on the door keypad if you cannot scan.",
    refresh: "The QR code renews every minute: a screenshot will not work.", uses: "{n} / {max} entries used", status: { active: "Active", used: "Used", revoked: "Revoked", expired: "Expired" },
    kind: { cabin: "Rest cabin", toilet: "Toilets", shower: "Shower", locker_room: "Locker room", locker: "Luggage locker", workspace: "Workspace", gym: "Gym", wellness: "Wellness", pickup: "Food pickup", consultation_room: "Consultation room" },
    offline: "Offline: the last code shown may have expired. Use your PIN at the keypad or ask reception — access is always verified by the door.",
    noPhone: "No smartphone? Reception can issue a printed single-use PIN, including for people with reduced mobility.",
    egress: "Exiting never requires a code: doors always open freely from the inside.",
    wallet: { title: "Wallet passes", text: "Apple Wallet and Google Wallet passes are prepared but require issuer certificates before activation." },
    cabin: {
      title: "Cabin controls", remaining: "Time remaining", ended: "Session ended", light: "Lighting", colorTemp: "Colour", warm: "Warm", neutral: "Neutral", cool: "Cool",
      temperature: "Temperature", ventilation: "Ventilation", sound: "Sound ambience", volume: "Volume", alarm: "Gentle wake-up", alarmAt: "Wake me at", dnd: "Do not disturb",
      sounds: { silence: "Silence", rain: "Rain", ocean: "Ocean", forest: "Forest" }, apply: "Apply", applied: "Settings sent (simulation).",
      assistance: "Request assistance", assistanceSent: "Assistance requested: a team member has been notified.", sos: "SOS emergency", sosConfirm: "Trigger an emergency alert?", sosSent: "Emergency alert sent to the on-site security team. If you are in danger, also call 112.",
      end: "End my session", endConfirm: "End the session now? The cabin will be cleaned for the next guest.", endDone: "Session ended. Thank you!",
      extend: "Extend", notActive: "This cabin session is not active.", safety: "The SOS button inside the cabin works independently of this app.",
    },
  },
  fr: {
    title: "Mon accès", description: "Vos titres d'accès actifs : présentez le QR code ou saisissez le code PIN à la porte.",
    empty: "Aucun titre d'accès actif pour le moment.", emptyHint: "Vos codes apparaissent ici dès qu'une réservation ou une commande est confirmée.",
    upcoming: "Actifs & à venir", past: "Utilisés récemment ou expirés", validFrom: "Valable dès {from}", validUntil: "jusqu'à {until}",
    open: "Afficher le code", qr: "QR code", pin: "Code PIN", pinHint: "Saisissez ce code sur le clavier de la porte si vous ne pouvez pas scanner.",
    refresh: "Le QR code se renouvelle chaque minute : une capture d'écran ne fonctionnera pas.", uses: "{n} / {max} entrées utilisées", status: { active: "Actif", used: "Utilisé", revoked: "Révoqué", expired: "Expiré" },
    kind: { cabin: "Cabine de repos", toilet: "Toilettes", shower: "Douche", locker_room: "Vestiaire", locker: "Consigne à bagages", workspace: "Espace de travail", gym: "Salle de sport", wellness: "Bien-être", pickup: "Retrait de commande", consultation_room: "Salle de consultation" },
    offline: "Hors ligne : le dernier code affiché a peut-être expiré. Utilisez votre PIN au clavier ou adressez-vous à l'accueil — l'accès est toujours vérifié par la porte.",
    noPhone: "Pas de smartphone ? L'accueil peut délivrer un code PIN imprimé à usage unique, y compris pour les personnes à mobilité réduite.",
    egress: "La sortie ne nécessite jamais de code : les portes s'ouvrent toujours librement de l'intérieur.",
    wallet: { title: "Cartes Wallet", text: "Les cartes Apple Wallet et Google Wallet sont préparées mais nécessitent des certificats d'émetteur avant activation." },
    cabin: {
      title: "Commandes de la cabine", remaining: "Temps restant", ended: "Session terminée", light: "Éclairage", colorTemp: "Teinte", warm: "Chaude", neutral: "Neutre", cool: "Froide",
      temperature: "Température", ventilation: "Ventilation", sound: "Ambiance sonore", volume: "Volume", alarm: "Réveil doux", alarmAt: "Me réveiller à", dnd: "Ne pas déranger",
      sounds: { silence: "Silence", rain: "Pluie", ocean: "Océan", forest: "Forêt" }, apply: "Appliquer", applied: "Réglages envoyés (simulation).",
      assistance: "Demander de l'assistance", assistanceSent: "Assistance demandée : un membre de l'équipe a été prévenu.", sos: "SOS urgence", sosConfirm: "Déclencher une alerte d'urgence ?", sosSent: "Alerte d'urgence transmise à l'équipe de sécurité sur place. Si vous êtes en danger, appelez aussi le 112.",
      end: "Terminer ma session", endConfirm: "Terminer la session maintenant ? La cabine sera nettoyée pour le prochain client.", endDone: "Session terminée. Merci !",
      extend: "Prolonger", notActive: "Cette session de cabine n'est pas active.", safety: "Le bouton SOS physique de la cabine fonctionne indépendamment de cette application.",
    },
  },
});
