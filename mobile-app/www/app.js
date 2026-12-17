/* RIPOSE — application mobile (PWA) de démonstration.
 * Tout ce qui n'est pas branché à un vrai fournisseur est en mode SIMULATION et l'interface le dit.
 * Aucune donnée n'est envoyée à un serveur : les réservations restent dans le stockage local de l'appareil.
 */
{
"use strict";

/* ---------------------------------------------------------------- données (hypothèses) */
// Sites de DÉMONSTRATION fictifs (aucun site ouvert). Mettre à jour depuis l'API quand le backend sera branché.
const AIRPORTS = [
  { id: "cdg", code: "CDG", name: "Paris-Charles de Gaulle", zone: { fr: "Terminal 2F, zone internationale", en: "Terminal 2F, international area" }, tz: "Europe/Paris",
    pods: [["2F-01","std"],["2F-02","std"],["2F-03","prem"],["2F-04","std"],["2F-05","std"],["2F-06","prem"]] },
  { id: "nce", code: "NCE", name: "Nice Côte d'Azur", zone: { fr: "Terminal 1, après les contrôles", en: "Terminal 1, airside" }, tz: "Europe/Paris",
    pods: [["T1-01","std"],["T1-02","std"],["T1-03","prem"],["T1-04","std"]] },
];
// Tarifs indicatifs = hypothèses (alignés sur les price_rules du seed). Centimes, EUR, TTC.
const PRICING = { currency: "EUR", isHypothesis: true, durations: [
  { min: 60,  std: 1500, prem: 1900 },
  { min: 90,  std: 2300, prem: 2900 },
  { min: 180, std: 4500, prem: 5600 },
  { min: 480, std: 8500, prem: 10500, night: true },
]};

/* ---------------------------------------------------------------- i18n */
const I18N = {
  fr: {
    "nav.home":"Accueil","nav.book":"Réserver","nav.bookings":"Réservations","nav.profile":"Profil",
    "demo.badge":"Démo","home.hello":"Bonjour ! Prenez votre temps.","home.helloN":"Bonjour {n} ! Prenez votre temps.",
    "home.title":"Une capsule de repos, juste avant votre vol.",
    "home.lead":"Dormez, rechargez, travaillez au calme. Réservation en 1 minute, prix total affiché, accès par QR code.",
    "home.where":"Aéroport","home.s1v":"1 min","home.s1":"pour réserver","home.s2v":"24 h/24","home.s2":"accès prévu","home.s3v":"0 €","home.s3":"frais cachés",
    "how.title":"Comment ça marche","how.1t":"1. Trouvez","how.1":"Votre aéroport et une capsule libre.","how.2t":"2. Réservez","how.2":"De 1 h à la nuit, prix total affiché.","how.3t":"3. Scannez","how.3":"Votre QR ouvre la capsule pendant votre créneau.",
    "cap.eye":"La capsule","cap.title":"2,00 × 1,50 m de calme","cap.f1":"Matelas 90 × 180 surélevé","cap.f2":"Vitrage électrique occultant","cap.f3":"Panneaux acoustiques","cap.f4":"Prises USB et éclairage réglable","cap.f5":"Sortie libre de l'intérieur, toujours",
    "ap.title":"Nos aéroports","ap.note":"Sites de démonstration fictifs : aucun site RIPOSE n'est encore ouvert. Disponibilités simulées.",
    "ap.pods":"{n} capsules","ap.free":"{n} libres maintenant","ap.fake":"Démo fictive",
    "pr.title":"Tarifs","pr.note":"Tarifs indicatifs (hypothèses de lancement), TTC, par capsule. Le prix final est toujours affiché avant de valider.",
    "faq.title":"Questions fréquentes",
    "ft.help":"Aide","ft.safety":"Sécurité","ft.privacy":"Confidentialité","ft.legal":"Mentions légales","ft.proto":"Prototype de démonstration, aucune réservation réelle.",
    "bk.title":"Réserver","bk.s1":"Où êtes-vous ?","bk.s2":"Quand ?","bk.s3":"Choisissez votre capsule","bk.s4":"Vérifiez et confirmez",
    "bk.day":"Jour","bk.time":"Heure d'arrivée","bk.dur":"Durée","bk.from":"dès {p}","bk.night":"Nuit (8 h)","bk.h":"{h} h","bk.hm":"{h} h {m}",
    "bk.noTime":"Plus de créneau aujourd'hui : choisissez un autre jour.","bk.tz":"Heures locales de l'aéroport ({tz}).",
    "bk.std":"Standard","bk.prem":"Premium","bk.premS":"Plus spacieuse, douche à proximité","bk.busy":"Occupée","bk.free":"Libre","bk.corr":"COULOIR",
    "bk.noPod":"Toutes les capsules sont prises sur ce créneau. Essayez une autre heure.",
    "bk.legend":"Disponibilités simulées pour la démo.",
    "bk.where":"Aéroport","bk.when":"Créneau","bk.pod":"Capsule","bk.price":"Tarif","bk.total":"Total TTC",
    "bk.cgv":"J'accepte les conditions de réservation : annulation gratuite jusqu'à l'heure d'arrivée (hypothèse).",
    "bk.sim":"Paiement simulé : aucune carte n'est demandée et rien n'est débité. Le paiement réel arrivera avec le lancement.",
    "bk.next":"Continuer","bk.back":"Retour","bk.pay":"Confirmer ({p})","bk.pick":"Choisissez une capsule libre","bk.accept":"Acceptez les conditions pour confirmer",
    "bk.done":"C'est réservé !","bk.doneP":"Votre QR code est prêt. Il ouvrira la capsule {c} pendant votre créneau.","bk.see":"Voir ma réservation","bk.another":"Nouvelle réservation",
    "ls.title":"Mes réservations","ls.up":"À venir","ls.past":"Passées","ls.empty":"Aucune réservation à venir.","ls.emptyP":"Aucune réservation passée.","ls.book":"Réserver une capsule",
    "st.up":"Confirmée","st.live":"En cours","st.past":"Terminée","st.cx":"Annulée",
    "ls.starts":"Commence dans","ls.ends":"Se termine dans","ls.open":"Ouvrir la capsule","ls.openOff":"« Ouvrir la capsule » s’active 10 min avant votre créneau",
    "ls.cal":"Ajouter au calendrier","ls.share":"Partager","ls.cancel":"Annuler","ls.qrNote":"QR de démonstration : il n'ouvre aucune porte réelle.",
    "ls.cxT":"Annuler cette réservation ?","ls.cxP":"Annulation gratuite avant l'heure d'arrivée (hypothèse). Dans la démo, rien n'a été débité.","ls.cxY":"Oui, annuler","ls.cxN":"Garder",
    "ls.cxDone":"Réservation annulée","ls.openT":"Capsule déverrouillée (simulation)","ls.openP":"Dans la version réelle, le lecteur de la capsule {c} vérifie votre code côté serveur. Ici, aucune porte n'est commandée.",
    "pf.title":"Profil","pf.name":"Prénom (facultatif, reste sur cet appareil)","pf.local":"Mode démo : vos données restent sur cet appareil. Aucun compte, aucun envoi à un serveur.",
    "pf.lang":"Langue","pf.install":"Installer l'application","pf.installS":"Sur l'écran d'accueil, fonctionne hors ligne","pf.installed":"Déjà installée sur cet appareil",
    "pf.account":"Compte et connexion","pf.accountS":"Synchronisation entre appareils","pf.notif":"Rappels avant votre créneau","pf.notifS":"Notifications push",
    "pf.pay":"Paiement réel","pf.payS":"Carte, Apple Pay, Google Pay","soon":"Bientôt disponible",
    "pf.export":"Copier mes données","pf.exportS":"Format JSON (droit d'accès RGPD)","pf.wipe":"Effacer toutes mes données",
    "pf.wipeT":"Tout effacer ?","pf.wipeP":"Vos réservations de démo et votre prénom seront supprimés de cet appareil.","pf.wipeY":"Effacer","pf.wiped":"Données effacées",
    "pf.iosT":"Installer sur iPhone","pf.iosP":"Dans Safari, touchez Partager puis « Sur l'écran d'accueil ».","pf.genT":"Installer l'application","pf.genP":"Ouvrez ce site dans Chrome, Edge ou Safari, puis utilisez « Installer » ou « Sur l'écran d'accueil » dans le menu du navigateur.",
    "help.contact":"Nous contacter","help.contactP":"Le support client sera ouvert avec le premier site. Adresse e-mail de contact : à définir avant la mise en ligne.",
    "sf.title":"Votre sécurité","sf.1":"La sortie de la capsule se fait toujours de l'intérieur, par une poignée mécanique : sans application, sans réseau, sans paiement.","sf.2":"Aucune caméra à l'intérieur des capsules occupées.","sf.3":"Le QR code n'est valable que pendant votre créneau et ne peut être utilisé qu'une fois pour l'entrée.","sf.4":"En cas d'urgence en Europe, appelez le 112. Le personnel de l'aéroport peut aussi vous aider.","sf.note":"Dans cette démo, aucune porte réelle n'est commandée.",
    "lg.1":"Éditeur : RIPOSE (projet fondé par Baptiste Krempff). Forme juridique, siège, SIREN et directeur de la publication : à compléter avant la mise en ligne publique.",
    "lg.2":"Hébergement : Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis (si déployé sur Vercel).",
    "lg.3":"Cette application est un prototype de démonstration. Les sites, disponibilités et tarifs affichés sont fictifs ou hypothétiques. Aucun paiement n'est effectué.",
    "back":"Retour","close":"Fermer","copy":"Copier","copied":"Copié","copyFail":"Copie impossible : sélectionnez le texte à la main.",
    "demoT":"Version de démonstration","demoP":"Cette application montre le parcours RIPOSE. Les aéroports, disponibilités et tarifs sont fictifs ou hypothétiques, le paiement et l'ouverture des portes sont simulés. Aucune réservation réelle n'est créée.",
    "calT":"Ajouter au calendrier","calP":"Copiez ce texte dans un fichier .ics, ou ouvrez l'application installée pour le télécharger directement.",
    "shareTxt":"Ma capsule RIPOSE {c} à {a}, {w}.","calDl":"Fichier calendrier téléchargé",
    "faq":[
      ["Comment ouvrir ma capsule ?","Votre réservation contient un QR code à présenter au lecteur de la capsule. Il n'est valable que pendant votre créneau."],
      ["Puis-je toujours sortir de la capsule ?","Oui. La sortie se fait de l'intérieur par une poignée mécanique, sans application, sans réseau et sans paiement."],
      ["Le prix affiché est-il le prix final ?","Oui, le prix affiché avant validation est le prix total TTC de la réservation."],
      ["Puis-je annuler ?","Oui, depuis « Réservations ». L'annulation est gratuite jusqu'à l'heure d'arrivée (règle envisagée pour le lancement)."],
      ["Que se passe-t-il si mon vol est retardé ?","La prolongation de créneau depuis l'application est prévue. En attendant, vous pouvez réserver un nouveau créneau."],
      ["Où sont les capsules ?","Les premiers sites étudiés sont à Paris-CDG et Nice. Ils ne sont pas encore ouverts : ceux de l'application sont des démos fictives."],
    ],
  },
  en: {
    "nav.home":"Home","nav.book":"Book","nav.bookings":"Bookings","nav.profile":"Profile",
    "demo.badge":"Demo","home.hello":"Hello! Take your time.","home.helloN":"Hello {n}! Take your time.",
    "home.title":"A rest capsule, right before your flight.",
    "home.lead":"Sleep, recharge, work in peace. Book in 1 minute, full price shown, access by QR code.",
    "home.where":"Airport","home.s1v":"1 min","home.s1":"to book","home.s2v":"24/7","home.s2":"planned access","home.s3v":"€0","home.s3":"hidden fees",
    "how.title":"How it works","how.1t":"1. Find","how.1":"Your airport and a free capsule.","how.2t":"2. Book","how.2":"From 1 h to a full night, total price shown.","how.3t":"3. Scan","how.3":"Your QR opens the capsule during your slot.",
    "cap.eye":"The capsule","cap.title":"2.00 × 1.50 m of calm","cap.f1":"Raised 90 × 180 mattress","cap.f2":"Electric blackout glazing","cap.f3":"Acoustic panels","cap.f4":"USB sockets and dimmable light","cap.f5":"Free exit from inside, always",
    "ap.title":"Our airports","ap.note":"Fictitious demo sites: no RIPOSE site is open yet. Simulated availability.",
    "ap.pods":"{n} capsules","ap.free":"{n} free now","ap.fake":"Fictitious demo",
    "pr.title":"Prices","pr.note":"Indicative prices (launch hypotheses), incl. VAT, per capsule. The final price is always shown before you confirm.",
    "faq.title":"Frequently asked questions",
    "ft.help":"Help","ft.safety":"Safety","ft.privacy":"Privacy","ft.legal":"Legal notice","ft.proto":"Demo prototype, no real booking.",
    "bk.title":"Book","bk.s1":"Where are you?","bk.s2":"When?","bk.s3":"Pick your capsule","bk.s4":"Check and confirm",
    "bk.day":"Day","bk.time":"Arrival time","bk.dur":"Duration","bk.from":"from {p}","bk.night":"Night (8 h)","bk.h":"{h} h","bk.hm":"{h} h {m}",
    "bk.noTime":"No slot left today: pick another day.","bk.tz":"Local airport time ({tz}).",
    "bk.std":"Standard","bk.prem":"Premium","bk.premS":"Roomier, shower nearby","bk.busy":"Taken","bk.free":"Free","bk.corr":"CORRIDOR",
    "bk.noPod":"Every capsule is taken for this slot. Try another time.",
    "bk.legend":"Simulated availability for the demo.",
    "bk.where":"Airport","bk.when":"Slot","bk.pod":"Capsule","bk.price":"Rate","bk.total":"Total incl. VAT",
    "bk.cgv":"I accept the booking terms: free cancellation until arrival time (hypothesis).",
    "bk.sim":"Simulated payment: no card is requested and nothing is charged. Real payment comes with the launch.",
    "bk.next":"Continue","bk.back":"Back","bk.pay":"Confirm ({p})","bk.pick":"Pick a free capsule","bk.accept":"Accept the terms to confirm",
    "bk.done":"You're booked!","bk.doneP":"Your QR code is ready. It will open capsule {c} during your slot.","bk.see":"See my booking","bk.another":"New booking",
    "ls.title":"My bookings","ls.up":"Upcoming","ls.past":"Past","ls.empty":"No upcoming booking.","ls.emptyP":"No past booking.","ls.book":"Book a capsule",
    "st.up":"Confirmed","st.live":"In progress","st.past":"Finished","st.cx":"Cancelled",
    "ls.starts":"Starts in","ls.ends":"Ends in","ls.open":"Open the capsule","ls.openOff":"“Open the capsule” turns on 10 min before your slot",
    "ls.cal":"Add to calendar","ls.share":"Share","ls.cancel":"Cancel","ls.qrNote":"Demo QR: it opens no real door.",
    "ls.cxT":"Cancel this booking?","ls.cxP":"Free cancellation before arrival time (hypothesis). In the demo, nothing was charged.","ls.cxY":"Yes, cancel","ls.cxN":"Keep it",
    "ls.cxDone":"Booking cancelled","ls.openT":"Capsule unlocked (simulation)","ls.openP":"In the real version, the reader of capsule {c} checks your code on the server. Here, no door is controlled.",
    "pf.title":"Profile","pf.name":"First name (optional, stays on this device)","pf.local":"Demo mode: your data stays on this device. No account, nothing sent to a server.",
    "pf.lang":"Language","pf.install":"Install the app","pf.installS":"On your home screen, works offline","pf.installed":"Already installed on this device",
    "pf.account":"Account and sign-in","pf.accountS":"Sync across devices","pf.notif":"Reminders before your slot","pf.notifS":"Push notifications",
    "pf.pay":"Real payment","pf.payS":"Card, Apple Pay, Google Pay","soon":"Coming soon",
    "pf.export":"Copy my data","pf.exportS":"JSON format (GDPR right of access)","pf.wipe":"Erase all my data",
    "pf.wipeT":"Erase everything?","pf.wipeP":"Your demo bookings and first name will be removed from this device.","pf.wipeY":"Erase","pf.wiped":"Data erased",
    "pf.iosT":"Install on iPhone","pf.iosP":"In Safari, tap Share then “Add to Home Screen”.","pf.genT":"Install the app","pf.genP":"Open this site in Chrome, Edge or Safari, then use “Install” or “Add to Home Screen” from the browser menu.",
    "help.contact":"Contact us","help.contactP":"Customer support opens with the first site. Contact email: to be set before going live.",
    "sf.title":"Your safety","sf.1":"You can always leave the capsule from inside with a mechanical handle: no app, no network, no payment needed.","sf.2":"No camera inside occupied capsules.","sf.3":"The QR code is only valid during your slot and can be used once to enter.","sf.4":"In an emergency in Europe, call 112. Airport staff can also help you.","sf.note":"In this demo, no real door is controlled.",
    "lg.1":"Publisher: RIPOSE (project founded by Baptiste Krempff). Legal form, registered office, company number and publication director: to be completed before public launch.",
    "lg.2":"Hosting: Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, USA (if deployed on Vercel).",
    "lg.3":"This app is a demo prototype. Sites, availability and prices shown are fictitious or hypothetical. No payment is made.",
    "back":"Back","close":"Close","copy":"Copy","copied":"Copied","copyFail":"Copy failed: select the text by hand.",
    "demoT":"Demo version","demoP":"This app shows the RIPOSE journey. Airports, availability and prices are fictitious or hypothetical; payment and door opening are simulated. No real booking is created.",
    "calT":"Add to calendar","calP":"Copy this text into an .ics file, or open the installed app to download it directly.",
    "shareTxt":"My RIPOSE capsule {c} at {a}, {w}.","calDl":"Calendar file downloaded",
    "faq":[
      ["How do I open my capsule?","Your booking holds a QR code to show to the capsule reader. It is only valid during your slot."],
      ["Can I always get out of the capsule?","Yes. You leave from inside with a mechanical handle, with no app, no network and no payment."],
      ["Is the price shown the final price?","Yes, the price shown before you confirm is the full price of the booking, incl. VAT."],
      ["Can I cancel?","Yes, from “Bookings”. Cancellation is free until arrival time (rule planned for launch)."],
      ["What if my flight is delayed?","Extending a slot from the app is planned. Meanwhile you can book a new slot."],
      ["Where are the capsules?","The first sites studied are at Paris-CDG and Nice. They are not open yet: those in the app are fictitious demos."],
    ],
  },
};

/* ---------------------------------------------------------------- utilitaires */
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* stockage indisponible : la démo continue en mémoire */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* idem */ } },
};
const inFrame = (() => { try { return window.self !== window.top; } catch { return true; } })();

let lang = (() => {
  const q = new URLSearchParams(location.search).get("lang");
  if (q === "en" || q === "fr") return q;
  const s = store.get("ripose.lang", null);
  if (s) return s;
  return (navigator.language || "fr").toLowerCase().startsWith("fr") ? "fr" : "en";
})();
const t = (k, vars) => {
  let s = I18N[lang][k] ?? I18N.fr[k] ?? k;
  if (vars) for (const [a, b] of Object.entries(vars)) s = s.replace("{" + a + "}", b);
  return s;
};
const loc = () => (lang === "fr" ? "fr-FR" : "en-GB");
const money = (c) => new Intl.NumberFormat(loc(), { style: "currency", currency: PRICING.currency, maximumFractionDigits: c % 100 ? 2 : 0 }).format(c / 100);
const durLabel = (m) => (m === 480 ? t("bk.night") : m % 60 ? t("bk.hm", { h: Math.floor(m / 60), m: String(m % 60).padStart(2, "0") }) : t("bk.h", { h: m / 60 }));
const ap = (id) => AIRPORTS.find((a) => a.id === id);

// Fuseau horaire : on affiche toujours l'heure locale de l'aéroport.
function tzParts(ms, tz) {
  const p = new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }).formatToParts(new Date(ms));
  const o = {}; for (const x of p) o[x.type] = +x.value;
  return o;
}
function zonedToUtc(y, mo, d, h, mi, tz) {
  const guess = Date.UTC(y, mo - 1, d, h, mi);
  const p = tzParts(guess, tz);
  const off = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - guess;
  return guess - off;
}
const fmtDay = (ms, tz) => new Intl.DateTimeFormat(loc(), { timeZone: tz, weekday: "short", day: "numeric", month: "short" }).format(new Date(ms));
const fmtTime = (ms, tz) => new Intl.DateTimeFormat(loc(), { timeZone: tz, hour: "2-digit", minute: "2-digit" }).format(new Date(ms));
const fmtSlot = (b) => { const a = ap(b.ap); return `${fmtDay(b.start, a.tz)} · ${fmtTime(b.start, a.tz)}–${fmtTime(b.end, a.tz)}`; };

// Disponibilité simulée, déterministe (même résultat pour tout le monde à créneau égal).
function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967295; }
function podBusy(apId, pod, start, end) {
  for (let s = Math.floor(start / 3600000); s < Math.ceil(end / 3600000); s++) if (hash(apId + pod + s) < 0.28) return true;
  return bookings.some((b) => b.status !== "cancelled" && b.ap === apId && b.pod === pod && b.start < end && b.end > start);
}
function freeNow(a) { const n = Date.now(); return a.pods.filter(([p]) => !podBusy(a.id, p, n, n + 3600000)).length; }

function rnd(bytes) { const a = new Uint8Array(bytes); crypto.getRandomValues(a); return [...a].map((x) => x.toString(16).padStart(2, "0")).join(""); }
function code() { const A = "ACDEFGHJKMNPQRTUVWXY34679"; const a = new Uint8Array(6); crypto.getRandomValues(a); return "RP-" + [...a].map((x) => A[x % A.length]).join(""); }

function toast(msg) { const el = $("toast"); el.textContent = msg; el.hidden = false; clearTimeout(toast.h); toast.h = setTimeout(() => (el.hidden = true), 2600); }
function dialog(title, bodyHtml, actions) {
  const d = $("dlg"); $("dlgT").textContent = title; $("dlgB").innerHTML = bodyHtml;
  const A = $("dlgA"); A.innerHTML = "";
  for (const [label, cls, fn] of actions) {
    const b = document.createElement("button"); b.type = "button"; b.className = "btn " + cls; b.textContent = label;
    b.addEventListener("click", () => { const keep = fn && fn(b) === "keep"; if (!keep) d.close(); });
    A.appendChild(b);
  }
  if (typeof d.showModal === "function") d.showModal(); else d.setAttribute("open", "");
}
async function copyText(txt) {
  try { await navigator.clipboard.writeText(txt); toast(t("copied")); } catch { toast(t("copyFail")); }
}
function qrSvg(text) {
  if (typeof qrcode !== "function") return "";
  const q = qrcode(0, "M"); q.addData(text); q.make();
  const n = q.getModuleCount(), m = 4; let d = "";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + m} ${r + m}h1v1h-1z`;
  return `<svg viewBox="0 0 ${n + 2 * m} ${n + 2 * m}" role="img" aria-label="QR code" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#03082F"/></svg>`;
}

/* ---------------------------------------------------------------- état */
let bookings = store.get("ripose.bookings.v1", []);
if (!Array.isArray(bookings)) bookings = [];
const saveBookings = () => store.set("ripose.bookings.v1", bookings);
let flow = { step: 1, ap: null, day: 0, hour: null, dur: 60, pod: null, ok: false, done: null };
let listTab = "up";
const statusOf = (b) => { const n = Date.now(); return b.status === "cancelled" ? "cx" : n >= b.end ? "past" : n >= b.start - 600000 ? "live" : "up"; };

/* ---------------------------------------------------------------- rendu : accueil */
function renderHome() {
  const name = store.get("ripose.name", "");
  $("hello").textContent = name ? t("home.helloN", { n: name }) : t("home.hello");
  $("quickAp").innerHTML = AIRPORTS.map((a) => `<option value="${a.id}">${esc(a.code + " · " + a.name)}</option>`).join("");
  $("apList").innerHTML = AIRPORTS.map((a) => `<button type="button" class="ap" data-ap="${a.id}">
     <span class="code">${a.code}</span>
     <span class="meta"><b>${esc(a.name)}</b><span>${esc(a.zone[lang])}</span>
     <span><i class="dot" aria-hidden="true"></i>${t("ap.pods", { n: a.pods.length })} · ${t("ap.free", { n: freeNow(a) })}</span></span>
     <span class="tag demo-l">${t("ap.fake")}</span></button>`).join("");
  const max = Math.max(...PRICING.durations.map((d) => d.std));
  $("priceBars").innerHTML = PRICING.durations.map((d) => `<div class="prow"><span class="lbl">${durLabel(d.min)}</span><span class="bar"><i style="width:${Math.round((d.std / max) * 100)}%"></i></span><span class="amt">${money(d.std)}</span></div>`).join("");
  const faq = I18N[lang].faq.map(([q, a]) => `<details class="faq"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("");
  $("faqList").innerHTML = faq; $("faqList2").innerHTML = faq;
  const next = bookings.filter((b) => ["up", "live"].includes(statusOf(b))).sort((a, b) => a.start - b.start)[0];
  $("nextSlot").innerHTML = next ? `<a class="card next-bk" href="#reservations"><span class="ic"><svg class="i"><use href="#i-cal"/></svg></span>
     <span style="flex:1"><span class="eyebrow" style="display:block;margin:0">${t("ls.up")}</span><b>${esc(ap(next.ap).code)}-${esc(next.pod)} · ${esc(fmtTime(next.start, ap(next.ap).tz))}–${esc(fmtTime(next.end, ap(next.ap).tz))}</b><span class="note">${esc(fmtDay(next.start, ap(next.ap).tz))}</span></span>
     <svg class="i"><use href="#i-chev"/></svg></a>` : "";
  const up = bookings.filter((b) => ["up", "live"].includes(statusOf(b))).length;
  const tc = $("tabCount"); tc.hidden = !up; tc.textContent = up;
}

/* ---------------------------------------------------------------- rendu : réservation */
function days(a) {
  const out = []; const now = tzParts(Date.now(), a.tz);
  for (let i = 0; i < 7; i++) { const ms = zonedToUtc(now.year, now.month, now.day + i, 12, 0, a.tz); const p = tzParts(ms, a.tz); out.push({ y: p.year, m: p.month, d: p.day, ms }); }
  return out;
}
function slotStart() { const a = ap(flow.ap); const d = days(a)[flow.day]; return zonedToUtc(d.y, d.m, d.d, flow.hour, 0, a.tz); }
function priceFor(dur, cat) { const p = PRICING.durations.find((x) => x.min === dur); return p ? p[cat] : 0; }

function renderFlow() {
  const F = $("flow");
  document.querySelectorAll("#stepper i").forEach((el, i) => el.classList.toggle("on", i < (flow.done ? 4 : flow.step)));
  if (flow.done) {
    const b = bookings.find((x) => x.id === flow.done);
    if (!b) { flow.done = null; return renderFlow(); }
    F.innerHTML = `<div class="card bk" style="text-align:center;justify-items:center">
      <h2>${t("bk.done")}</h2><p class="note">${esc(t("bk.doneP", { c: ap(b.ap).code + "-" + b.pod }))}</p>
      <div class="qrbox">${qrSvg(b.qr)}<code>${esc(b.code)}</code></div>
      <p><b>${esc(ap(b.ap).name)}</b><br>${esc(fmtSlot(b))} · ${money(b.cents)}</p>
      <div class="row-btns" style="width:100%"><a class="btn pri" href="#reservations">${t("bk.see")}</a><button class="btn ghost" type="button" data-act="again">${t("bk.another")}</button></div></div>`;
    return;
  }
  const a = flow.ap ? ap(flow.ap) : null;
  let h = "", canNext = false, nextLbl = t("bk.next");
  if (flow.step === 1) {
    h = `<h2 style="margin-bottom:12px">${t("bk.s1")}</h2><div class="opts">` + AIRPORTS.map((x) => `<button type="button" class="opt" data-ap="${x.id}" aria-pressed="${flow.ap === x.id}">
      <span class="code" style="width:48px;height:48px;border-radius:14px;background:#03082F;color:#fff;display:grid;place-items:center;font-weight:800;flex:none">${x.code}</span>
      <span class="grow"><b>${esc(x.name)}</b><small>${esc(x.zone[lang])} · ${t("ap.free", { n: freeNow(x) })}</small></span><span class="tag demo-l">${t("ap.fake")}</span></button>`).join("") + `</div>`;
    canNext = !!flow.ap;
  } else if (flow.step === 2) {
    const ds = days(a); const now = Date.now();
    const hours = [];
    for (let hr = 0; hr < 24; hr++) { const s = zonedToUtc(ds[flow.day].y, ds[flow.day].m, ds[flow.day].d, hr, 0, a.tz); if (s > now - 1800000) hours.push(hr); }
    if (flow.hour != null && !hours.includes(flow.hour)) flow.hour = null;
    h = `<h2 style="margin-bottom:12px">${t("bk.s2")}</h2>
      <p class="eyebrow">${t("bk.day")}</p><div class="days" role="group" aria-label="${t("bk.day")}">` + ds.map((d, i) => { const parts = fmtDay(d.ms, a.tz).replace(".", "").split(" "); return `<button type="button" class="day" data-day="${i}" aria-pressed="${flow.day === i}"><small>${esc(parts[0])}</small>${d.d}<small>${esc(parts.slice(2).join(" ") || parts[1] || "")}</small></button>`; }).join("") + `</div>
      <p class="eyebrow" style="margin-top:16px">${t("bk.time")}</p>` +
      (hours.length ? `<div class="times" role="group" aria-label="${t("bk.time")}">` + hours.map((hr) => `<button type="button" class="time" data-hour="${hr}" aria-pressed="${flow.hour === hr}">${String(hr).padStart(2, "0")}:00</button>`).join("") + `</div>` : `<p class="note">${t("bk.noTime")}</p>`) +
      `<p class="note" style="margin-top:8px">${t("bk.tz", { tz: a.tz })}</p>
      <p class="eyebrow" style="margin-top:16px">${t("bk.dur")}</p><div class="opts">` + PRICING.durations.map((d) => `<button type="button" class="opt" data-dur="${d.min}" aria-pressed="${flow.dur === d.min}"><span class="grow"><b>${durLabel(d.min)}</b></span><span class="price">${t("bk.from", { p: money(d.std) })}</span></button>`).join("") + `</div>`;
    canNext = flow.hour != null;
  } else if (flow.step === 3) {
    const s = slotStart(), e = s + flow.dur * 60000;
    const pods = a.pods.map(([p, cat]) => ({ p, cat, busy: podBusy(a.id, p, s, e) }));
    if (flow.pod && pods.find((x) => x.p === flow.pod)?.busy) flow.pod = null;
    const half = Math.ceil(pods.length / 2);
    const btn = (x) => `<button type="button" class="pod" data-pod="${x.p}" aria-pressed="${flow.pod === x.p}" ${x.busy ? "disabled" : ""} aria-label="${x.p}, ${x.cat === "prem" ? t("bk.prem") : t("bk.std")}, ${x.busy ? t("bk.busy") : t("bk.free") + ", " + money(priceFor(flow.dur, x.cat))}">${x.p}<small>${x.busy ? t("bk.busy") : (x.cat === "prem" ? t("bk.prem") : t("bk.std")) + " · " + money(priceFor(flow.dur, x.cat))}</small></button>`;
    h = `<h2 style="margin-bottom:6px">${t("bk.s3")}</h2><p class="note" style="margin-bottom:12px">${esc(a.code)} · ${esc(fmtDay(s, a.tz))} · ${esc(fmtTime(s, a.tz))}–${esc(fmtTime(e, a.tz))}</p>
      <div class="plan">${pods.slice(0, half).map(btn).join("")}<div class="corridor">${t("bk.corr")}</div>${pods.slice(half).map(btn).join("")}</div>
      <p class="note" style="margin-top:8px">${t("bk.premS")} (${t("bk.prem")}). ${t("bk.legend")}</p>` + (pods.every((x) => x.busy) ? `<p class="note" style="color:var(--bad)">${t("bk.noPod")}</p>` : "");
    canNext = !!flow.pod; if (!canNext) nextLbl = t("bk.pick");
  } else {
    const s = slotStart(), e = s + flow.dur * 60000; const cat = a.pods.find(([p]) => p === flow.pod)[1]; const c = priceFor(flow.dur, cat);
    h = `<h2 style="margin-bottom:12px">${t("bk.s4")}</h2><div class="card sum">
      <div class="r"><span>${t("bk.where")}</span><b>${esc(a.name)}</b></div>
      <div class="r"><span>${t("bk.when")}</span><b>${esc(fmtDay(s, a.tz))} · ${esc(fmtTime(s, a.tz))}–${esc(fmtTime(e, a.tz))}</b></div>
      <div class="r"><span>${t("bk.pod")}</span><b>${esc(a.code)}-${esc(flow.pod)} · ${cat === "prem" ? t("bk.prem") : t("bk.std")}</b></div>
      <div class="r"><span>${t("bk.price")}</span><b>${durLabel(flow.dur)}</b></div>
      <div class="r tot"><span>${t("bk.total")}</span><span>${money(c)}</span></div></div>
      <label class="check" style="margin-top:14px"><input type="checkbox" id="cgv" ${flow.ok ? "checked" : ""}><span>${t("bk.cgv")}</span></label>
      <div class="sim" style="margin-top:12px"><svg class="i"><use href="#i-info"/></svg><span>${t("bk.sim")}</span></div>`;
    canNext = flow.ok; nextLbl = flow.ok ? t("bk.pay", { p: money(c) }) : t("bk.accept");
  }
  h += `<div class="bar-actions">${flow.step > 1 ? `<button type="button" class="btn line" data-act="prev"><svg class="i"><use href="#i-back"/></svg>${t("bk.back")}</button>` : ""}<button type="button" class="btn pri" data-act="next" ${canNext ? "" : "disabled"}>${esc(nextLbl)}</button></div>`;
  F.innerHTML = h;
}

function confirmBooking() {
  const a = ap(flow.ap); const s = slotStart(); const e = s + flow.dur * 60000;
  if (podBusy(a.id, flow.pod, s, e)) { flow.step = 3; flow.pod = null; renderFlow(); return; }
  const cat = a.pods.find(([p]) => p === flow.pod)[1];
  const b = { id: rnd(8), code: code(), ap: a.id, pod: flow.pod, cat, start: s, end: e, dur: flow.dur, cents: priceFor(flow.dur, cat), currency: PRICING.currency, status: "confirmed", createdAt: Date.now(), simulated: true };
  b.qr = `RIPOSE-DEMO:${b.code}:${rnd(16)}`; // jeton aléatoire 128 bits ; en production : nonce + signature HMAC vérifiée côté serveur
  bookings.push(b); saveBookings();
  flow = { step: 1, ap: flow.ap, day: 0, hour: null, dur: 60, pod: null, ok: false, done: b.id };
  renderFlow(); renderHome(); snap();
  scrollTo({ top: 0 });
}

/* ---------------------------------------------------------------- rendu : réservations */
function countdown(ms) {
  const s = Math.max(0, Math.floor(ms / 1000)); const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
  return d ? `${d} j ${h} h ${String(m).padStart(2, "0")}` : `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(x).padStart(2, "0")}`;
}
function renderList() {
  $("segUp").setAttribute("aria-pressed", listTab === "up"); $("segPast").setAttribute("aria-pressed", listTab === "past");
  const items = bookings.filter((b) => (listTab === "up" ? ["up", "live"] : ["past", "cx"]).includes(statusOf(b)))
    .sort((a, b) => (listTab === "up" ? a.start - b.start : b.start - a.start));
  if (!items.length) {
    $("bkList").innerHTML = `<div class="card empty"><svg class="i" style="width:40px;height:40px;color:var(--soft)"><use href="#i-moon"/></svg><p>${listTab === "up" ? t("ls.empty") : t("ls.emptyP")}</p><a class="btn pri" href="#reserver">${t("ls.book")}</a></div>`;
    return;
  }
  $("bkList").innerHTML = items.map((b) => {
    const st = statusOf(b); const a = ap(b.ap); const active = st === "up" || st === "live";
    return `<article class="card bk" data-id="${esc(b.id)}">
      <div class="bk-head"><div><p class="eyebrow" style="margin:0">${esc(b.code)}</p><h3>${esc(a.code)}-${esc(b.pod)} · ${esc(a.name)}</h3><p class="note">${esc(fmtSlot(b))} · ${money(b.cents)}</p></div><span class="st ${st}">${t("st." + st)}</span></div>
      ${active ? `<div class="qrbox">${qrSvg(b.qr)}<code>${esc(b.code)}</code><span style="font-size:12px;color:#556377">${t("ls.qrNote")}</span></div>
      <div><p class="note">${st === "live" ? t("ls.ends") : t("ls.starts")}</p><p class="count" data-cd="${st === "live" ? b.end : b.start}">${countdown((st === "live" ? b.end : b.start) - Date.now())}</p></div>
      <div class="row-btns">
        <button type="button" class="btn sky" data-act="open" ${st === "live" ? "" : `disabled aria-describedby="off-${esc(b.id)}"`}>${t("ls.open")}</button>
        <button type="button" class="btn ghost" data-act="cal">${t("ls.cal")}</button>
        <button type="button" class="btn ghost" data-act="share">${t("ls.share")}</button>
        ${st === "up" ? `<button type="button" class="btn danger" data-act="cancel">${t("ls.cancel")}</button>` : ""}
      </div>
      ${st === "live" ? "" : `<p class="note" id="off-${esc(b.id)}" style="margin-top:-6px">${t("ls.openOff")}.</p>`}` : ""}
    </article>`;
  }).join("");
}
setInterval(() => {
  if (current !== "reservations") return;
  let changed = false;
  document.querySelectorAll("[data-cd]").forEach((el) => { const left = +el.dataset.cd - Date.now(); if (left <= 0) changed = true; el.textContent = countdown(left); });
  if (changed) { renderList(); renderHome(); }
}, 1000);

function ics(b) {
  const a = ap(b.ap); const f = (ms) => new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//RIPOSE//Demo//FR", "BEGIN:VEVENT", `UID:${b.id}@ripose.ai`, `DTSTAMP:${f(Date.now())}`, `DTSTART:${f(b.start)}`, `DTEND:${f(b.end)}`,
    `SUMMARY:RIPOSE ${a.code}-${b.pod} (${b.code})`, `LOCATION:${a.name} — ${a.zone[lang]}`, "DESCRIPTION:Demo — simulated booking", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
}
function bookingAction(act, b) {
  const a = ap(b.ap);
  if (act === "cancel") {
    dialog(t("ls.cxT"), `<p>${esc(t("ls.cxP"))}</p>`, [[t("ls.cxN"), "ghost"], [t("ls.cxY"), "danger", () => { b.status = "cancelled"; b.cancelledAt = Date.now(); saveBookings(); renderList(); renderHome(); toast(t("ls.cxDone")); }]]);
  } else if (act === "open") {
    dialog(t("ls.openT"), `<p>${esc(t("ls.openP", { c: a.code + "-" + b.pod }))}</p>`, [[t("close"), "pri"]]);
  } else if (act === "cal") {
    const txt = ics(b);
    if (!inFrame) {
      try {
        const url = URL.createObjectURL(new Blob([txt], { type: "text/calendar" }));
        const l = document.createElement("a"); l.href = url; l.download = `ripose-${b.code}.ics`; document.body.appendChild(l); l.click(); l.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000); toast(t("calDl")); return;
      } catch { /* repli : copie */ }
    }
    dialog(t("calT"), `<p>${esc(t("calP"))}</p><textarea class="copy" readonly aria-label="ICS">${esc(txt)}</textarea>`, [[t("close"), "ghost"], [t("copy"), "pri", () => { copyText(txt); return "keep"; }]]);
  } else if (act === "share") {
    const txt = t("shareTxt", { c: a.code + "-" + b.pod, a: a.name, w: fmtSlot(b) });
    if (navigator.share && !inFrame) navigator.share({ title: "RIPOSE", text: txt }).catch(() => {});
    else copyText(txt);
  }
}

/* ---------------------------------------------------------------- profil */
let installEvt = null;
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); installEvt = e; });
const standalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
function renderProfile() {
  $("pfName").value = store.get("ripose.name", "");
  $("pfLangV").textContent = lang === "fr" ? "Français" : "English";
  $("pfInstallV").textContent = standalone() ? t("pf.installed") : t("pf.installS");
}

/* ---------------------------------------------------------------- i18n statique + routage */
function applyI18n() {
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
  $("langBtn").textContent = lang === "fr" ? "EN" : "FR";
  $("langBtn").setAttribute("aria-label", lang === "fr" ? "Switch to English" : "Passer en français");
  $("quickAp").setAttribute("aria-label", t("home.where"));
}
const VIEWS = ["accueil", "reserver", "reservations", "profil", "aide", "securite", "mentions"];
const TAB_OF = { accueil: "accueil", reserver: "reserver", reservations: "reservations", profil: "profil", aide: "profil", securite: "accueil", mentions: "accueil" };
let current = "accueil";
function route() {
  const h = location.hash.slice(1);
  const v = VIEWS.includes(h) ? h : "accueil";
  const changed = v !== current; current = v;
  for (const id of VIEWS) $("v-" + id).classList.toggle("on", id === v);
  document.querySelectorAll(".tabs a, .desk-nav a").forEach((a) => { if (a.getAttribute("href") === "#" + TAB_OF[v]) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
  if (v === "reserver") renderFlow();
  if (v === "reservations") renderList();
  if (v === "profil") renderProfile();
  if (v === "accueil") renderHome();
  const titles = { accueil: "RIPOSE — Capsules de repos en aéroport", reserver: "RIPOSE — " + t("bk.title"), reservations: "RIPOSE — " + t("ls.title"), profil: "RIPOSE — " + t("pf.title"), aide: "RIPOSE — " + t("ft.help"), securite: "RIPOSE — " + t("sf.title"), mentions: "RIPOSE — " + t("ft.legal") };
  document.title = titles[v];
  if (changed) scrollTo({ top: 0 });
  snap();
}
function rerender() { applyI18n(); route(); renderHome(); }

/* ---------------------------------------------------------------- événements */
$("langBtn").addEventListener("click", () => { lang = lang === "fr" ? "en" : "fr"; store.set("ripose.lang", lang); rerender(); });
$("pfLang").addEventListener("click", () => $("langBtn").click());
$("demoBtn").addEventListener("click", () => dialog(t("demoT"), `<p>${esc(t("demoP"))}</p>`, [[t("close"), "pri"]]));
$("quickForm").addEventListener("submit", (e) => { e.preventDefault(); flow = { step: 2, ap: $("quickAp").value, day: 0, hour: null, dur: 60, pod: null, ok: false, done: null }; location.hash = "reserver"; if (current === "reserver") renderFlow(); });
$("apList").addEventListener("click", (e) => { const b = e.target.closest("[data-ap]"); if (!b) return; flow = { step: 2, ap: b.dataset.ap, day: 0, hour: null, dur: 60, pod: null, ok: false, done: null }; location.hash = "reserver"; });
$("flow").addEventListener("click", (e) => {
  const el = e.target.closest("button"); if (!el || el.disabled) return;
  const d = el.dataset;
  if (d.ap) { flow.ap = d.ap; flow.pod = null; }
  else if (d.day) { flow.day = +d.day; flow.pod = null; }
  else if (d.hour) { flow.hour = +d.hour; flow.pod = null; }
  else if (d.dur) { flow.dur = +d.dur; flow.pod = null; }
  else if (d.pod) flow.pod = d.pod;
  else if (d.act === "prev") { flow.step--; scrollTo({ top: 0 }); }
  else if (d.act === "next") { if (flow.step === 4) return confirmBooking(); flow.step++; scrollTo({ top: 0 }); }
  else if (d.act === "again") flow = { step: 1, ap: null, day: 0, hour: null, dur: 60, pod: null, ok: false, done: null };
  renderFlow(); snap();
});
$("flow").addEventListener("change", (e) => { if (e.target.id === "cgv") { flow.ok = e.target.checked; renderFlow(); snap(); } });
$("segUp").addEventListener("click", () => { listTab = "up"; renderList(); });
$("segPast").addEventListener("click", () => { listTab = "past"; renderList(); });
$("bkList").addEventListener("click", (e) => { const el = e.target.closest("[data-act]"); if (!el || el.disabled) return; const b = bookings.find((x) => x.id === el.closest("[data-id]").dataset.id); if (b) bookingAction(el.dataset.act, b); });
$("pfName").addEventListener("input", (e) => { const v = e.target.value.trim().slice(0, 40); if (v) store.set("ripose.name", v); else store.del("ripose.name"); });
$("pfInstall").addEventListener("click", async () => {
  if (standalone()) return toast(t("pf.installed"));
  if (installEvt) { installEvt.prompt(); try { await installEvt.userChoice; } catch { /* ignoré */ } installEvt = null; return; }
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  dialog(ios ? t("pf.iosT") : t("pf.genT"), `<p>${esc(ios ? t("pf.iosP") : t("pf.genP"))}</p>`, [[t("close"), "pri"]]);
});
$("pfExport").addEventListener("click", () => {
  const data = JSON.stringify({ exportedAt: new Date().toISOString(), name: store.get("ripose.name", null), language: lang, bookings }, null, 2);
  dialog(t("pf.export"), `<textarea class="copy" readonly aria-label="JSON">${esc(data)}</textarea>`, [[t("close"), "ghost"], [t("copy"), "pri", () => { copyText(data); return "keep"; }]]);
});
$("pfWipe").addEventListener("click", () => dialog(t("pf.wipeT"), `<p>${esc(t("pf.wipeP"))}</p>`, [[t("ls.cxN"), "ghost"], [t("pf.wipeY"), "danger", () => {
  bookings = []; store.del("ripose.bookings.v1"); store.del("ripose.name"); renderProfile(); renderHome(); toast(t("pf.wiped"));
}]]));
$("dlg").addEventListener("click", (e) => { if (e.target === $("dlg")) $("dlg").close(); });
addEventListener("hashchange", route);
addEventListener("storage", (e) => { if (e.key === "ripose.bookings.v1") { bookings = store.get("ripose.bookings.v1", []); route(); } });

/* ---------------------------------------------------------------- hors ligne (service worker) */
if ("serviceWorker" in navigator && location.protocol === "https:" && !inFrame) {
  addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
}

/* ---------------------------------------------------------------- reprise après mise à jour de l'aperçu */
function snap() { window.claude?.hot?.snapshot?.(() => ({ flow, listTab })); }
function start(d) {
  if (d && d.flow && typeof d.flow === "object") flow = Object.assign(flow, d.flow);
  if (d && d.listTab) listTab = d.listTab;
  applyI18n(); route();
}
if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start(window.claude?.hot?.data ?? {});
}
