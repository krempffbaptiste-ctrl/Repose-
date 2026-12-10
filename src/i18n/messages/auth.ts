import { defineMessages } from "../define";

export default defineMessages({
  en: {
    login: { title: "Welcome back", subtitle: "Sign in to your RIPOSE ID.", submit: "Sign in", noAccount: "No account yet?", forgot: "Forgot password?", invalid: "Incorrect email or password." },
    register: {
      title: "Create your RIPOSE ID", subtitle: "One account for every RIPOSE space and service.", submit: "Create my account", hasAccount: "Already have an account?",
      terms: "I accept the terms of use and have read the privacy policy.", termsLink: "Terms of use", privacyLink: "Privacy policy", newTab: "(opens in a new tab)", marketing: "I would like to receive RIPOSE news and offers (optional, can be withdrawn at any time).",
      exists: "An account already exists with this email.", termsRequired: "You must accept the terms of use.", referral: "Referral code (optional)",
    },
    fields: { email: "Email", password: "Password", firstName: "First name", lastName: "Last name", newPassword: "New password", code: "6-digit code" },
    password: { hint: "At least 12 characters. A passphrase is a great choice.", weak: "Password must be at least 12 characters and not trivially guessable." },
    oauth: { google: "Continue with Google", apple: "Continue with Apple", notConfigured: "Not configured yet — requires OAuth credentials", or: "or" },
    mfa: { title: "Two-step verification", subtitle: "Enter the 6-digit code from your authenticator app.", submit: "Verify", invalid: "Invalid code." },
    forgot: { title: "Reset your password", subtitle: "Enter your email: if an account exists, you will receive a reset link.", submit: "Send link", sent: "If an account exists for this email, a reset link has been sent (in this demo, emails are simulated and visible in the admin outbox)." },
    reset: { title: "Choose a new password", submit: "Update password", invalid: "This link is invalid or has expired.", done: "Password updated. All other sessions were signed out." },
    verify: { ok: "Your email address is verified.", invalid: "This verification link is invalid or has expired." },
    demo: { title: "Demo accounts", text: "Demo accounts exist in non-production environments only. See the README for credentials." },
  },
  fr: {
    login: { title: "Bon retour", subtitle: "Connectez-vous à votre RIPOSE ID.", submit: "Se connecter", noAccount: "Pas encore de compte ?", forgot: "Mot de passe oublié ?", invalid: "Email ou mot de passe incorrect." },
    register: {
      title: "Créez votre RIPOSE ID", subtitle: "Un seul compte pour tous les espaces et services RIPOSE.", submit: "Créer mon compte", hasAccount: "Déjà un compte ?",
      terms: "J'accepte les conditions d'utilisation et j'ai lu la politique de confidentialité.", termsLink: "Conditions d'utilisation", privacyLink: "Politique de confidentialité", newTab: "(s'ouvre dans un nouvel onglet)", marketing: "Je souhaite recevoir les actualités et offres RIPOSE (facultatif, retrait possible à tout moment).",
      exists: "Un compte existe déjà avec cet email.", termsRequired: "Vous devez accepter les conditions d'utilisation.", referral: "Code de parrainage (facultatif)",
    },
    fields: { email: "Email", password: "Mot de passe", firstName: "Prénom", lastName: "Nom", newPassword: "Nouveau mot de passe", code: "Code à 6 chiffres" },
    password: { hint: "Au moins 12 caractères. Une phrase de passe est un excellent choix.", weak: "Le mot de passe doit comporter au moins 12 caractères et ne pas être trivial." },
    oauth: { google: "Continuer avec Google", apple: "Continuer avec Apple", notConfigured: "Pas encore configuré — nécessite des identifiants OAuth", or: "ou" },
    mfa: { title: "Validation en deux étapes", subtitle: "Saisissez le code à 6 chiffres de votre application d'authentification.", submit: "Valider", invalid: "Code invalide." },
    forgot: { title: "Réinitialiser votre mot de passe", subtitle: "Saisissez votre email : si un compte existe, vous recevrez un lien de réinitialisation.", submit: "Envoyer le lien", sent: "Si un compte existe pour cet email, un lien de réinitialisation a été envoyé (dans cette démo, les emails sont simulés et visibles dans la boîte d'envoi administrateur)." },
    reset: { title: "Choisissez un nouveau mot de passe", submit: "Mettre à jour", invalid: "Ce lien est invalide ou a expiré.", done: "Mot de passe mis à jour. Toutes les autres sessions ont été déconnectées." },
    verify: { ok: "Votre adresse email est vérifiée.", invalid: "Ce lien de vérification est invalide ou a expiré." },
    demo: { title: "Comptes de démonstration", text: "Les comptes de démonstration existent uniquement hors production. Voir le README pour les identifiants." },
  },
});
