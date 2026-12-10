import { defineMessages } from "../define";

export default defineMessages({
  en: {
    eyebrow: "RIPOSE PASS", title: "One pass for rest, work and movement", lead: "Member discounts and bounded access quotas (monthly credits coming soon). No commitment, cancel at any time from your account.",
    hypothesis: "These plans and prices are commercial hypotheses under study. They may change before launch and are shown here to test the offer.",
    perMonth: "/ month", free: "Free", subscribe: "Choose {plan}", current: "Your current plan", loginToSubscribe: "Sign in to subscribe", manage: "Manage my subscription",
    compare: "Compare plans", feature: "Feature", price: "Monthly price", credits: "Monthly credits", discount: "Member discount", priority: "Priority booking", included: "Included access per month",
    none: "—", yes: "Yes", no: "No", audience: { general: "Everyone", student: "Students", sport: "Athletes", business: "Companies", traveler: "Travelers" },
    studentNote: "Student plan: proof of student status will be requested by our team. Automatic verification is not available yet.",
    businessNote: "For companies, the BUSINESS plan is best set up through a company account.", seeBusiness: "RIPOSE BUSINESS",
    quotasNote: "Included access is always limited by a monthly quota. RIPOSE never promises unlimited access.",
    activated: "Your free plan is active.", errors: { already_subscribed: "You already have an active subscription. Cancel it from your account before choosing another plan.", invalid_items: "This plan is not available.", generic: "Something went wrong. Please try again." },
    faqTitle: "Questions about RIPOSE PASS",
    faq: {
      q1: "Is there a commitment?", a1: "No. You can cancel at any time from your account; your benefits remain until the end of the paid month, then the subscription stops.",
      q2: "How are monthly credits used?", a2: "Credits are reset at each new period and do not roll over. Spending credits at checkout is being finalised: in this demo, member discounts and access quotas apply, credits are not yet deducted.",
      q3: "Is access unlimited?", a3: "No. Each plan includes a bounded number of accesses per month (toilets, showers, locker rooms), shown in the table.",
      q4: "Is renewal automatic?", a4: "Automatic monthly billing requires Stripe Billing, which is not connected in this demo: renewal must be confirmed manually from your account.",
    },
  },
  fr: {
    eyebrow: "RIPOSE PASS", title: "Un seul pass pour se reposer, travailler et bouger", lead: "Réductions membres et quotas d'accès plafonnés (crédits mensuels bientôt disponibles). Sans engagement, résiliable à tout moment depuis votre compte.",
    hypothesis: "Ces formules et ces prix sont des hypothèses commerciales à l'étude. Ils peuvent évoluer avant le lancement et sont présentés ici pour tester l'offre.",
    perMonth: "/ mois", free: "Gratuit", subscribe: "Choisir {plan}", current: "Votre formule actuelle", loginToSubscribe: "Se connecter pour s'abonner", manage: "Gérer mon abonnement",
    compare: "Comparer les formules", feature: "Caractéristique", price: "Prix mensuel", credits: "Crédits mensuels", discount: "Réduction membre", priority: "Réservation prioritaire", included: "Accès inclus par mois",
    none: "—", yes: "Oui", no: "Non", audience: { general: "Tout public", student: "Étudiants", sport: "Sportifs", business: "Entreprises", traveler: "Voyageurs" },
    studentNote: "Formule étudiante : un justificatif de statut étudiant sera demandé par notre équipe. La vérification automatique n'est pas encore disponible.",
    businessNote: "Pour les entreprises, la formule BUSINESS se met en place de préférence via un compte entreprise.", seeBusiness: "RIPOSE BUSINESS",
    quotasNote: "Les accès inclus sont toujours limités par un quota mensuel. RIPOSE ne promet jamais d'accès illimité.",
    activated: "Votre formule gratuite est active.", errors: { already_subscribed: "Vous avez déjà un abonnement actif. Résiliez-le depuis votre compte avant de choisir une autre formule.", invalid_items: "Cette formule n'est pas disponible.", generic: "Une erreur est survenue. Merci de réessayer." },
    faqTitle: "Questions sur RIPOSE PASS",
    faq: {
      q1: "Y a-t-il un engagement ?", a1: "Non. Vous pouvez résilier à tout moment depuis votre compte ; vos avantages restent actifs jusqu'à la fin du mois payé, puis l'abonnement s'arrête.",
      q2: "Comment sont utilisés les crédits mensuels ?", a2: "Les crédits sont remis à zéro à chaque période et ne sont pas reportés. Leur utilisation au paiement est en cours de finalisation : dans cette démo, les réductions membres et les quotas d'accès s'appliquent, mais les crédits ne sont pas encore déduits.",
      q3: "L'accès est-il illimité ?", a3: "Non. Chaque formule inclut un nombre plafonné d'accès par mois (toilettes, douches, vestiaires), indiqué dans le tableau.",
      q4: "Le renouvellement est-il automatique ?", a4: "La facturation mensuelle automatique nécessite Stripe Billing, non connecté dans cette démo : le renouvellement se confirme manuellement depuis votre compte.",
    },
  },
});
