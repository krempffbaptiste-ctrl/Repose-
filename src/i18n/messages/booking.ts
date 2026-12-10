import { defineMessages } from "../define";

export default defineMessages({
  en: {
    title: "Book", steps: { location: "Location", service: "Service", slot: "Time", summary: "Summary" },
    chooseLocation: "Choose a location", chooseService: "What would you like to book?", chooseSlot: "Choose your time",
    noLocation: "No bookable location matches your search.", change: "Change", choose: "Choose",
    slot: {
      date: "Date", duration: "Duration", category: "Type", allCategories: "All types", now: "As soon as possible", noSlots: "No free slot for this day. Try another date or duration.",
      freeFrom: "Free slots", capacity: "Capacity {n}", outOfService: "Temporarily unavailable", buffer: "Includes {n} min of cleaning after your session.",
      sessions: "Upcoming sessions", spotsLeft: "{n} spots left", full: "Full", joinWaitlist: "Join the waitlist", waitlisted: "You are on the waitlist. We will notify you if a spot opens.",
      seats: "Number of seats", instant: "Immediate access", instantText: "A single-use code valid for 15 minutes is issued right after confirmation.", accessNow: "Get access now",
      recurring: "Repeat weekly", recurringCount: "Number of weeks", groupSize: "Group size",
      session: "Session", with: "with {name}", level: "Level",
    },
    summary: {
      title: "Summary", promo: "Promo code", apply: "Apply", subtotal: "Subtotal", discount: "Discounts", vat: "of which VAT", total: "Total to pay",
      policy: "Free cancellation up to 2 hours before the start. Later cancellations are not refunded.", hold: "The slot is held for 10 minutes during payment.",
      pay: "Confirm and pay {amount}", confirmFree: "Confirm booking", addToCart: "Add to cart", included: "Included in your RIPOSE PASS",
      loginToBook: "Sign in to book", member: "Member discount applied",
    },
    cart: { title: "Your cart", empty: "Your cart is empty.", remove: "Remove", checkout: "Checkout", oneLocation: "A cart can contain services from a single location. Empty it to book elsewhere.", added: "Added to your cart.", items: "{n} items", clear: "Empty cart", payCorporate: "Pay with company account ({name})" },
    sandbox: {
      title: "Sandbox payment", text: "No real payment provider is connected. This page simulates the payment provider: no card is requested and nothing is charged.",
      amount: "Amount", succeed: "Simulate successful payment", fail: "Simulate failed payment", failed: "Payment failed (simulated). Your slot remains held for a few minutes.", notYours: "This payment does not exist or is not yours.",
    },
    detail: {
      title: "Booking {ref}", items: "Details", paid: "Payment confirmed. Your access codes are ready.", access: "Open my access", cancel: "Cancel booking", cancelConfirm: "Cancel this booking?",
      cancelled: "Booking cancelled.", refunded: "Refund of {amount} issued.", noRefund: "This cancellation is not refundable (less than 2 hours before start).", refundPending: "The refund could not be processed yet; our team will retry it.",
      pay: "Pay now", extend: "Extend", extendText: "Add time if the next slot is free.", extended: "Extension added: pay it to confirm.",
      review: "Rate your experience", reviewThanks: "Thank you for your review.", report: "Report a problem", reportText: "Describe the issue: our team is alerted immediately.", reported: "Problem reported. A team member has been notified.",
      reportKinds: { dirty: "Not clean", broken: "Equipment broken", access_problem: "Access problem", noise: "Noise", other: "Other" },
      cabin: "Open cabin controls", invoices: "Invoices", holdExpires: "Awaiting payment — hold expires at {time}.",
    },
  },
  fr: {
    title: "Réserver", steps: { location: "Établissement", service: "Service", slot: "Horaire", summary: "Récapitulatif" },
    chooseLocation: "Choisissez un établissement", chooseService: "Que souhaitez-vous réserver ?", chooseSlot: "Choisissez votre horaire",
    noLocation: "Aucun établissement réservable ne correspond à votre recherche.", change: "Modifier", choose: "Choisir",
    slot: {
      date: "Date", duration: "Durée", category: "Type", allCategories: "Tous les types", now: "Dès que possible", noSlots: "Aucun créneau libre ce jour-là. Essayez une autre date ou durée.",
      freeFrom: "Créneaux libres", capacity: "Capacité {n}", outOfService: "Temporairement indisponible", buffer: "Inclut {n} min de nettoyage après votre séance.",
      sessions: "Prochaines séances", spotsLeft: "{n} places restantes", full: "Complet", joinWaitlist: "Rejoindre la liste d'attente", waitlisted: "Vous êtes sur liste d'attente. Nous vous préviendrons si une place se libère.",
      seats: "Nombre de places", instant: "Accès immédiat", instantText: "Un code à usage unique valable 15 minutes est délivré dès la confirmation.", accessNow: "Obtenir l'accès",
      recurring: "Répéter chaque semaine", recurringCount: "Nombre de semaines", groupSize: "Nombre de participants",
      session: "Séance", with: "avec {name}", level: "Niveau",
    },
    summary: {
      title: "Récapitulatif", promo: "Code promotionnel", apply: "Appliquer", subtotal: "Sous-total", discount: "Réductions", vat: "dont TVA", total: "Total à payer",
      policy: "Annulation gratuite jusqu'à 2 heures avant le début. Au-delà, l'annulation n'est pas remboursée.", hold: "Le créneau est bloqué 10 minutes pendant le paiement.",
      pay: "Confirmer et payer {amount}", confirmFree: "Confirmer la réservation", addToCart: "Ajouter au panier", included: "Inclus dans votre RIPOSE PASS",
      loginToBook: "Se connecter pour réserver", member: "Réduction abonné appliquée",
    },
    cart: { title: "Votre panier", empty: "Votre panier est vide.", remove: "Retirer", checkout: "Passer au paiement", oneLocation: "Un panier ne peut contenir que des services d'un même établissement. Videz-le pour réserver ailleurs.", added: "Ajouté à votre panier.", items: "{n} éléments", clear: "Vider le panier", payCorporate: "Payer avec le compte entreprise ({name})" },
    sandbox: {
      title: "Paiement sandbox", text: "Aucun prestataire de paiement réel n'est connecté. Cette page simule le prestataire : aucune carte n'est demandée et rien n'est débité.",
      amount: "Montant", succeed: "Simuler un paiement réussi", fail: "Simuler un échec de paiement", failed: "Paiement refusé (simulation). Votre créneau reste bloqué quelques minutes.", notYours: "Ce paiement n'existe pas ou ne vous appartient pas.",
    },
    detail: {
      title: "Réservation {ref}", items: "Détail", paid: "Paiement confirmé. Vos codes d'accès sont prêts.", access: "Ouvrir mon accès", cancel: "Annuler la réservation", cancelConfirm: "Annuler cette réservation ?",
      cancelled: "Réservation annulée.", refunded: "Remboursement de {amount} effectué.", noRefund: "Cette annulation n'est pas remboursable (moins de 2 heures avant le début).", refundPending: "Le remboursement n'a pas encore pu être traité ; notre équipe le relance.",
      pay: "Payer maintenant", extend: "Prolonger", extendText: "Ajoutez du temps si le créneau suivant est libre.", extended: "Prolongation ajoutée : payez-la pour la confirmer.",
      review: "Évaluez votre expérience", reviewThanks: "Merci pour votre avis.", report: "Signaler un problème", reportText: "Décrivez le problème : notre équipe est alertée immédiatement.", reported: "Problème signalé. Un membre de l'équipe a été prévenu.",
      reportKinds: { dirty: "Pas propre", broken: "Équipement défectueux", access_problem: "Problème d'accès", noise: "Bruit", other: "Autre" },
      cabin: "Ouvrir les commandes de la cabine", invoices: "Factures", holdExpires: "En attente de paiement — le créneau est bloqué jusqu'à {time}.",
    },
  },
});
