import { defineMessages } from "../define";

const en = {
  draft: "Draft — to be validated by a lawyer before production. Fields marked [to be completed] depend on the legal entity, which is not yet registered.",
  updated: "Last updated: December 2026",
  mentions: {
    title: "Legal notice",
    s1t: "Publisher", s1b: "RIPOSE — [company name, legal form and share capital to be completed]. Registered office: [to be completed]. Registration number: [to be completed]. VAT number: [to be completed]. Founder and publication director: Baptiste Krempff. Contact: via the support page.",
    s2t: "Hosting", s2b: "[Hosting provider, address and phone to be completed at deployment]. The database is hosted in the European Union.",
    s3t: "Demonstration status", s3b: "This platform currently displays fictitious demonstration locations, people and prices. No RIPOSE location is operating yet. Payments run in sandbox mode and no money is charged.",
    s4t: "Intellectual property", s4b: "The RIPOSE name, logo and content are protected. Any reproduction without authorisation is prohibited. Map data © OpenStreetMap contributors.",
  },
  privacy: {
    title: "Privacy policy",
    s1t: "Controller", s1b: "RIPOSE [legal entity to be completed] is the data controller. Data protection contact: via the support page (category “Personal data”). A Data Protection Officer will be appointed before launch if required.",
    s2t: "Data we process and why", s2b: "Account data (email, name, optional phone) to provide RIPOSE ID — contract. Bookings, payments and invoices — contract and legal accounting obligations. Access logs (code used, door, time; never images) — security and legitimate interest, 12 months. Support requests — contract, 3 years. Marketing — only with your consent, withdrawable at any time. Optional sport dashboard — your consent; never shared with an employer.",
    s3t: "Health", s3b: "RIPOSE does not keep medical records. Health appointments contain scheduling data only and are visible only to you and the practitioner. Neither RIPOSE commercial staff nor your employer can access them. Teleconsultation or medical documents would require a certified health data host (HDS) and are not offered.",
    s4t: "Recipients and processors", s4b: "Payment provider (Stripe, when activated — card data never reaches RIPOSE), email provider (Resend, when activated), hosting provider. An external AI provider receives the text of your RIPOSE AI request only if you enable it in your privacy settings. No data is sold.",
    s5t: "Retention", s5b: "Bookings and invoices: 10 years (accounting). Access logs: 12 months. Support: 3 years. Inactive accounts: deletion proposed after 3 years. Deleted accounts: personal data erased, invoices anonymised.",
    s6t: "Your rights", s6b: "Access, rectification, erasure, portability, objection and restriction: most can be exercised directly in your account (export and deletion under “Privacy & data”). You may also lodge a complaint with your supervisory authority (CNIL in France).",
    s7t: "Security", s7b: "Passwords hashed (scrypt), optional two-step verification, encrypted connections, row-level access control in the database, audit logs of sensitive actions, temporary signed and revocable access codes.",
  },
  cookies: {
    title: "Cookie policy",
    intro: "RIPOSE uses only the cookies needed for the service. No advertising cookie. Audience measurement, if enabled, requires your consent.",
    name: "Cookie", purpose: "Purpose", duration: "Duration",
    c1: "Keeps you signed in (httpOnly, secure)", c2: "Remembers your language", c3: "Remembers light/dark theme", c4: "Stores your cookie choice", c5: "Keeps your cart before payment (no personal data)",
    manage: "You can change your choice at any time by deleting the cookie “ripose_consent” or from your privacy settings.",
  },
  terms: {
    title: "Terms of use and sale",
    s1t: "Purpose", s1b: "These terms govern the use of the RIPOSE platform and the booking of services (rest cabins, workspaces, wellness, sport, sanitary facilities, lockers, food).",
    s2t: "Account", s2b: "You are responsible for your RIPOSE ID credentials. Two-step verification is recommended.",
    s3t: "Prices and payment", s3b: "Prices are shown VAT included before payment. A booking is confirmed only after server-side validation of the payment. Subscription prices are hypotheses and may change before launch.",
    s4t: "Cancellation and refund", s4b: "Free cancellation up to 2 hours before the start (full refund). Later: no refund. Statutory withdrawal right does not apply to dated leisure/accommodation services, as indicated before payment.",
    s5t: "Access and safety", s5b: "Access codes are personal, temporary and single-use for sanitary facilities. Exiting a space never depends on payment, network or a code. Follow safety instructions; the SOS button alerts on-site staff but does not replace emergency services (112).",
    s6t: "Wellness, sport and health", s6b: "Wellness and sport services are not medical treatments. Precautions are shown for each service. Health appointments are provided by independent verified practitioners.",
    s7t: "Liability and disputes", s7b: "[To be completed by counsel: liability limits, mediation (consumer mediator), applicable law and jurisdiction.]",
  },
  status: {
    title: "Feature status", description: "What is real, what is simulated, and what is coming. We update this page as integrations are connected.",
    real: "Working", simulated: "Simulation / sandbox", planned: "Planned", live: "Connected", notConfigured: "Not configured",
    integrations: "External integrations", features: "Platform features",
  },
};

const fr: typeof en = {
  draft: "Projet — à valider par un avocat avant la mise en production. Les champs marqués [à compléter] dépendent de la société, qui n'est pas encore immatriculée.",
  updated: "Dernière mise à jour : décembre 2026",
  mentions: {
    title: "Mentions légales",
    s1t: "Éditeur", s1b: "RIPOSE — [dénomination, forme juridique et capital à compléter]. Siège social : [à compléter]. RCS : [à compléter]. TVA intracommunautaire : [à compléter]. Fondateur et directeur de la publication : Baptiste Krempff. Contact : via la page Assistance.",
    s2t: "Hébergement", s2b: "[Hébergeur, adresse et téléphone à compléter lors du déploiement]. La base de données est hébergée dans l'Union européenne.",
    s3t: "Statut de démonstration", s3b: "Cette plateforme présente actuellement des établissements, personnes et prix fictifs de démonstration. Aucun établissement RIPOSE n'est encore en exploitation. Les paiements fonctionnent en mode sandbox et rien n'est débité.",
    s4t: "Propriété intellectuelle", s4b: "Le nom, le logo et les contenus RIPOSE sont protégés. Toute reproduction sans autorisation est interdite. Données cartographiques © contributeurs OpenStreetMap.",
  },
  privacy: {
    title: "Politique de confidentialité",
    s1t: "Responsable de traitement", s1b: "RIPOSE [société à compléter] est responsable de traitement. Contact protection des données : via la page Assistance (catégorie « Données personnelles »). Un délégué à la protection des données sera désigné avant le lancement si nécessaire.",
    s2t: "Données traitées et finalités", s2b: "Données de compte (email, nom, téléphone facultatif) pour fournir le RIPOSE ID — exécution du contrat. Réservations, paiements et factures — contrat et obligations comptables. Journaux d'accès (code utilisé, porte, heure ; jamais d'image) — sécurité et intérêt légitime, 12 mois. Assistance — contrat, 3 ans. Marketing — uniquement avec votre consentement, retirable à tout moment. Tableau de bord sport facultatif — consentement ; jamais partagé avec un employeur.",
    s3t: "Santé", s3b: "RIPOSE ne conserve aucun dossier médical. Les rendez-vous santé contiennent uniquement des données de planification, visibles par vous et le praticien seulement. Ni les équipes commerciales de RIPOSE ni votre employeur n'y ont accès. La téléconsultation ou les documents médicaux nécessiteraient un hébergeur certifié HDS et ne sont pas proposés.",
    s4t: "Destinataires et sous-traitants", s4b: "Prestataire de paiement (Stripe, lorsqu'il sera activé — les données bancaires ne transitent jamais par RIPOSE), prestataire d'email (Resend, lorsqu'il sera activé), hébergeur. Un fournisseur d'IA externe ne reçoit le texte de votre demande RIPOSE AI que si vous l'activez dans vos paramètres. Aucune donnée n'est vendue.",
    s5t: "Durées de conservation", s5b: "Réservations et factures : 10 ans (comptabilité). Journaux d'accès : 12 mois. Assistance : 3 ans. Comptes inactifs : suppression proposée après 3 ans. Comptes supprimés : données personnelles effacées, factures anonymisées.",
    s6t: "Vos droits", s6b: "Accès, rectification, effacement, portabilité, opposition et limitation : la plupart s'exercent directement depuis votre compte (export et suppression dans « Confidentialité & données »). Vous pouvez aussi saisir la CNIL.",
    s7t: "Sécurité", s7b: "Mots de passe hachés (scrypt), validation en deux étapes facultative, connexions chiffrées, contrôle d'accès par ligne dans la base de données, journal d'audit des actions sensibles, codes d'accès temporaires, signés et révocables.",
  },
  cookies: {
    title: "Politique cookies",
    intro: "RIPOSE n'utilise que les cookies nécessaires au service. Aucun cookie publicitaire. La mesure d'audience, si elle est activée, nécessite votre consentement.",
    name: "Cookie", purpose: "Finalité", duration: "Durée",
    c1: "Maintient votre connexion (httpOnly, sécurisé)", c2: "Mémorise votre langue", c3: "Mémorise le thème clair/sombre", c4: "Enregistre votre choix cookies", c5: "Conserve votre panier avant paiement (aucune donnée personnelle)",
    manage: "Vous pouvez modifier votre choix à tout moment en supprimant le cookie « ripose_consent » ou depuis vos paramètres de confidentialité.",
  },
  terms: {
    title: "Conditions générales d'utilisation et de vente",
    s1t: "Objet", s1b: "Les présentes conditions régissent l'utilisation de la plateforme RIPOSE et la réservation des services (cabines de repos, espaces de travail, bien-être, sport, sanitaires, consignes, restauration).",
    s2t: "Compte", s2b: "Vous êtes responsable de vos identifiants RIPOSE ID. La validation en deux étapes est recommandée.",
    s3t: "Prix et paiement", s3b: "Les prix sont affichés TTC avant paiement. Une réservation n'est confirmée qu'après validation du paiement côté serveur. Les prix des abonnements sont des hypothèses susceptibles d'évoluer avant le lancement.",
    s4t: "Annulation et remboursement", s4b: "Annulation gratuite jusqu'à 2 heures avant le début (remboursement intégral). Au-delà : aucun remboursement. Le droit de rétractation ne s'applique pas aux prestations de loisirs/hébergement à date déterminée, comme indiqué avant paiement.",
    s5t: "Accès et sécurité", s5b: "Les codes d'accès sont personnels, temporaires et à usage unique pour les sanitaires. La sortie d'un espace ne dépend jamais d'un paiement, du réseau ou d'un code. Respectez les consignes de sécurité ; le bouton SOS alerte le personnel sur place mais ne remplace pas les secours (112).",
    s6t: "Bien-être, sport et santé", s6b: "Les services de bien-être et de sport ne sont pas des soins médicaux. Les précautions sont affichées pour chaque service. Les rendez-vous santé sont assurés par des praticiens indépendants vérifiés.",
    s7t: "Responsabilité et litiges", s7b: "[À compléter par le conseil : limites de responsabilité, médiation de la consommation, droit applicable et juridiction compétente.]",
  },
  status: {
    title: "État des fonctionnalités", description: "Ce qui fonctionne réellement, ce qui est simulé et ce qui arrive. Cette page évolue au fil des intégrations.",
    real: "Fonctionnel", simulated: "Simulation / sandbox", planned: "Prévu", live: "Connecté", notConfigured: "Non configuré",
    integrations: "Intégrations externes", features: "Fonctionnalités de la plateforme",
  },
};

export default defineMessages({ en, fr });
