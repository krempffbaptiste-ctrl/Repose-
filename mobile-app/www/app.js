/* RIPOSE — application mobile (PWA) de démonstration.
 * Tout ce qui n'est pas branché à un vrai fournisseur est en mode SIMULATION et l'interface le dit.
 * Aucune donnée n'est envoyée à un serveur : les réservations restent dans le stockage local de l'appareil.
 */
{
"use strict";

/* ---------------------------------------------------------------- données (hypothèses) */
// Deux cabines. Dimensions de la ONE reprises du dossier de préconception (industrial/, PDF 03) ; non disponible à la vente.
const CABINS = {
  one: { key: "one", name: "RIPOSE ONE", m2: "2,00", l: 2.0, w: 1.0, h: 2.3 },
  capsule: { key: "capsule", name: "RIPOSE Capsule", m2: "3,00", l: 2.0, w: 1.5, h: 1.6 },
};
// Sites de DÉMONSTRATION fictifs (aucun site ouvert). [place, type, gamme]
const AIRPORTS = [
  { id: "cdg", code: "CDG", name: "Paris-Charles de Gaulle", zone: { fr: "Terminal 2F, zone internationale", en: "Terminal 2F, international area" }, tz: "Europe/Paris",
    pods: [["C-01","capsule","std"],["C-02","capsule","std"],["C-03","capsule","prem"],["C-04","capsule","std"],["O-01","one","std"],["O-02","one","std"],["O-03","one","std"],["O-04","one","std"]] },
  { id: "nce", code: "NCE", name: "Nice Côte d'Azur", zone: { fr: "Terminal 1, après les contrôles", en: "Terminal 1, airside" }, tz: "Europe/Paris",
    pods: [["C-01","capsule","std"],["C-02","capsule","prem"],["O-01","one","std"],["O-02","one","std"],["O-03","one","std"],["O-04","one","std"]] },
];
// Tarifs indicatifs = HYPOTHÈSES de lancement. Centimes, EUR, TTC. Capsule alignée sur les price_rules du seed.
const PRICING = { currency: "EUR", isHypothesis: true,
  one:     { ext30: 700, durations: [{ min: 30, std: 700 }, { min: 60, std: 1200 }, { min: 120, std: 2000 }, { min: 180, std: 2700 }] },
  capsule: { ext30: 900, durations: [{ min: 60, std: 1500, prem: 1900 }, { min: 90, std: 2300, prem: 2900 }, { min: 180, std: 4500, prem: 5600 }, { min: 480, std: 8500, prem: 10500 }] },
};
const BOARD_MARGIN = 45; // minutes conseillées entre la fin du créneau et l'embarquement

/* ---------------------------------------------------------------- i18n */
const I18N = {
  fr: {
    "nav.home":"Accueil","nav.book":"Réserver","nav.bookings":"Réservations","nav.profile":"Profil",
    "demo.badge":"Démo","home.hello":"Bonjour ! Prenez votre temps.","home.helloN":"Bonjour {n} ! Prenez votre temps.",
    "home.title":"Une cabine de repos, juste avant votre vol.",
    "home.lead":"Sieste de 30 minutes ou nuit complète. Réservation en 1 minute, prix total affiché, accès par QR code.",
    "home.where":"Aéroport","home.s1v":"dès 30 min","home.s1":"de sieste","home.s2v":"2 cabines","home.s2":"2 m² ou 3 m²","home.s3v":"0 €","home.s3":"frais cachés",
    "how.title":"Comment ça marche","how.1t":"1. Choisissez","how.1":"Votre aéroport et votre cabine : ONE ou Capsule.","how.2t":"2. Réservez","how.2":"De 30 min à la nuit, calé sur votre embarquement.","how.3t":"3. Scannez","how.3":"Votre QR ouvre la cabine pendant votre créneau.",
    "cab.title":"Deux cabines, au choix","cab.lead":"Plans à l'échelle, vus de dessus.",
    "cab.one.tag":"Compacte · 2 m²","cab.one.pos":"Fauteuil inclinable « zéro gravité »","cab.one.for":"Idéale pour une sieste de 30 min à 3 h, travailler au calme, recharger.",
    "cab.one.f":["2,00 × 1,00 m, 2,30 m de hauteur","Fauteuil zéro gravité, retour manuel","Tablette, patère, rangement sac","Lumière réglable et réveil lumineux","Prise 230 V, USB-C, air filtré"],
    "cab.capsule.tag":"Couchage · 3 m²","cab.capsule.pos":"Matelas 90 × 180 à plat","cab.capsule.for":"Idéale pour dormir allongé, de 1 h à une nuit complète.",
    "cab.capsule.f":["2,00 × 1,50 m","Matelas 90 × 180 surélevé","Vitrage électrique occultant","Panneaux acoustiques","Prises USB, lumière réglable"],
    "cab.from":"dès {p}","cab.book":"Réserver","cab.access":"Aucune des deux n'est accessible en fauteuil roulant. Une cabine ACCESS dédiée est à l'étude.",
    "cab.safe":"Sortie libre de l'intérieur, toujours.","cab.l":"Longueur","cab.w":"Largeur","cab.area":"Surface",
    "ap.title":"Nos aéroports","ap.note":"Sites de démonstration fictifs : aucun site RIPOSE n'est encore ouvert. Disponibilités simulées.",
    "ap.free":"{n} libres maintenant","ap.fake":"Démo fictive","ap.mix":"{o} ONE · {c} Capsules",
    "pr.title":"Tarifs","pr.note":"Tarifs indicatifs (hypothèses de lancement), TTC, par cabine. Le prix final est toujours affiché avant de valider.",
    "faq.title":"Questions fréquentes",
    "ft.help":"Aide","ft.safety":"Sécurité","ft.privacy":"Confidentialité","ft.legal":"Mentions légales","ft.proto":"Prototype de démonstration, aucune réservation réelle.",
    "bk.title":"Réserver","bk.s1":"Où êtes-vous ?","bk.s2":"Quelle cabine ?","bk.s3":"Quand ?","bk.s4":"Choisissez votre place","bk.s5":"Vérifiez et confirmez",
    "bk.day":"Jour","bk.time":"Heure d'arrivée","bk.dur":"Durée","bk.from":"dès {p}","bk.night":"Nuit (8 h)","bk.h":"{h} h","bk.hm":"{h} h {m}","bk.min":"{m} min",
    "bk.noTime":"Plus de créneau aujourd'hui : choisissez un autre jour.","bk.tz":"Heures locales de l'aéroport ({tz}).",
    "bk.board":"Heure d'embarquement (facultatif)","bk.boardHelp":"Nous vérifions qu'il vous reste au moins {m} min après votre repos.",
    "bk.boardOk":"Fin à {e}, soit {d} avant l'embarquement.","bk.boardShort":"Fin à {e} : seulement {d} avant l'embarquement. Prévoyez au moins {m} min.",
    "bk.boardBefore":"L'embarquement est avant la fin du créneau : choisissez une heure plus tôt ou une durée plus courte.","bk.fit":"Choisir la durée pour moi",
    "bk.fitNone":"Aucune durée ne laisse {m} min avant l'embarquement à cette heure.",
    "bk.std":"Standard","bk.prem":"Premium","bk.premS":"Premium : plus d'espace de rangement, douche à proximité.","bk.busy":"Occupée","bk.free":"Libre","bk.corr":"COULOIR",
    "bk.noPod":"Toutes les cabines de ce type sont prises sur ce créneau. Essayez une autre heure.",
    "bk.legend":"Disponibilités simulées pour la démo.",
    "bk.where":"Aéroport","bk.when":"Créneau","bk.pod":"Cabine","bk.price":"Durée","bk.total":"Total TTC",
    "bk.wake":"Réveil lumineux 10 min avant la fin","bk.wakeS":"La lumière monte doucement (simulé dans la démo).",
    "bk.cgv":"J'accepte les conditions de réservation : annulation gratuite jusqu'à l'heure d'arrivée (hypothèse).",
    "bk.sim":"Paiement simulé : aucune carte n'est demandée et rien n'est débité. Le paiement réel arrivera avec le lancement.",
    "bk.next":"Continuer","bk.back":"Retour","bk.pay":"Confirmer ({p})","bk.pick":"Choisissez une place libre","bk.accept":"Acceptez les conditions pour confirmer",
    "bk.done":"C'est réservé !","bk.doneP":"Votre QR code est prêt. Il ouvrira la cabine {c} pendant votre créneau.","bk.see":"Voir ma réservation","bk.another":"Nouvelle réservation",
    "ls.title":"Mes réservations","ls.up":"À venir","ls.past":"Passées","ls.empty":"Aucune réservation à venir.","ls.emptyP":"Aucune réservation passée.","ls.book":"Réserver une cabine",
    "st.up":"Confirmée","st.live":"En cours","st.past":"Terminée","st.cx":"Annulée",
    "ls.starts":"Commence dans","ls.ends":"Se termine dans","ls.open":"Ouvrir la cabine","ls.openOff":"« Ouvrir la cabine » s'active 10 min avant votre créneau",
    "ls.cal":"Calendrier","ls.share":"Partager","ls.cancel":"Annuler","ls.extend":"+30 min","ls.qrNote":"QR de démonstration : il n'ouvre aucune porte réelle.",
    "ls.wakeOn":"Réveil lumineux à {t}",
    "ls.cxT":"Annuler cette réservation ?","ls.cxP":"Annulation gratuite avant l'heure d'arrivée (hypothèse). Dans la démo, rien n'a été débité.","ls.cxY":"Oui, annuler","ls.cxN":"Garder",
    "ls.cxDone":"Réservation annulée","ls.openT":"Cabine déverrouillée (simulation)","ls.openP":"Dans la version réelle, le lecteur de la cabine {c} vérifie votre code côté serveur. Ici, aucune porte n'est commandée.",
    "ls.extT":"Prolonger de 30 minutes ?","ls.extP":"Nouvelle fin : {e}. Supplément : {p} TTC (paiement simulé).","ls.extY":"Prolonger","ls.extDone":"Créneau prolongé jusqu'à {e}",
    "ls.extBusy":"Impossible de prolonger : la cabine est réservée juste après. Réservez une autre cabine.",
    "pf.title":"Profil","pf.name":"Prénom (facultatif, reste sur cet appareil)","pf.local":"Mode démo : vos données restent sur cet appareil. Aucun compte, aucun envoi à un serveur.",
    "pf.lang":"Langue","pf.install":"Installer l'application","pf.installS":"Sur l'écran d'accueil, fonctionne hors ligne","pf.installed":"Déjà installée sur cet appareil",
    "pf.account":"Compte et connexion","pf.accountS":"Synchronisation entre appareils","pf.notif":"Rappels avant votre créneau","pf.notifS":"Notifications push",
    "pf.pay":"Paiement réel","pf.payS":"Carte, Apple Pay, Google Pay","soon":"Bientôt disponible",
    "pf.export":"Copier mes données","pf.exportS":"Format JSON (droit d'accès RGPD)","pf.wipe":"Effacer toutes mes données",
    "pf.wipeT":"Tout effacer ?","pf.wipeP":"Vos réservations de démo et votre prénom seront supprimés de cet appareil.","pf.wipeY":"Effacer","pf.wiped":"Données effacées",
    "pf.iosT":"Installer sur iPhone","pf.iosP":"Dans Safari, touchez Partager puis « Sur l'écran d'accueil ».","pf.genT":"Installer l'application","pf.genP":"Ouvrez ce site dans Chrome, Edge ou Safari, puis utilisez « Installer » ou « Sur l'écran d'accueil » dans le menu du navigateur.",
    "help.contact":"Nous contacter","help.contactP":"Le support client sera ouvert avec le premier site. Adresse e-mail de contact : à définir avant la mise en ligne.",
    "sf.title":"Votre sécurité","sf.1":"La sortie de la cabine se fait toujours de l'intérieur, par une poignée mécanique : sans application, sans réseau, sans paiement.","sf.2":"Aucune caméra à l'intérieur des cabines occupées.","sf.3":"Le QR code n'est valable que pendant votre créneau et ne peut être utilisé qu'une fois pour l'entrée.","sf.4":"Un bouton SOS est à portée de main dans chaque cabine. En cas d'urgence en Europe, appelez le 112.","sf.note":"Dans cette démo, aucune porte réelle n'est commandée.",
    "lg.1":"Éditeur : RIPOSE (projet fondé par Baptiste Krempff). Forme juridique, siège, SIREN et directeur de la publication : à compléter avant la mise en ligne publique.",
    "lg.2":"Hébergement : Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis (si déployé sur Vercel).",
    "lg.3":"Cette application est un prototype de démonstration. Les sites, disponibilités et tarifs affichés sont fictifs ou hypothétiques. Aucun paiement n'est effectué. Les cabines ONE et Capsule sont en préconception et ne sont pas disponibles à la vente.",
    "back":"Retour","close":"Fermer","copy":"Copier","copied":"Copié","copyFail":"Copie impossible : sélectionnez le texte à la main.",
    "demoT":"Version de démonstration","demoP":"Cette application montre le parcours RIPOSE. Les aéroports, disponibilités et tarifs sont fictifs ou hypothétiques ; le paiement, le réveil et l'ouverture des portes sont simulés. Aucune réservation réelle n'est créée.",
    "calT":"Ajouter au calendrier","calP":"Copiez ce texte dans un fichier .ics, ou ouvrez l'application installée pour le télécharger directement.",
    "shareTxt":"Ma cabine RIPOSE {c} à {a}, {w}.","calDl":"Fichier calendrier téléchargé",
    "faq":[
      ["Quelle différence entre la ONE et la Capsule ?","La ONE fait 2 m² avec un fauteuil inclinable « zéro gravité » : parfaite pour une sieste de 30 min à 3 h. La Capsule fait 3 m² avec un vrai matelas à plat : pour dormir allongé, jusqu'à une nuit."],
      ["Comment ouvrir ma cabine ?","Votre réservation contient un QR code à présenter au lecteur de la cabine. Il n'est valable que pendant votre créneau."],
      ["Puis-je toujours sortir de la cabine ?","Oui. La sortie se fait de l'intérieur par une poignée mécanique, sans application, sans réseau et sans paiement."],
      ["Le prix affiché est-il le prix final ?","Oui, le prix affiché avant validation est le prix total TTC de la réservation."],
      ["Et si mon vol est retardé ?","Depuis « Réservations », prolongez votre créneau de 30 minutes si la cabine est libre ensuite."],
      ["Puis-je annuler ?","Oui, depuis « Réservations ». L'annulation est gratuite jusqu'à l'heure d'arrivée (règle envisagée pour le lancement)."],
      ["Où sont les cabines ?","Les premiers sites étudiés sont à Paris-CDG et Nice. Ils ne sont pas encore ouverts : ceux de l'application sont des démos fictives."],
    ],
  },
  en: {
    "nav.home":"Home","nav.book":"Book","nav.bookings":"Bookings","nav.profile":"Profile",
    "demo.badge":"Demo","home.hello":"Hello! Take your time.","home.helloN":"Hello {n}! Take your time.",
    "home.title":"A rest cabin, right before your flight.",
    "home.lead":"A 30-minute nap or a full night. Book in 1 minute, full price shown, access by QR code.",
    "home.where":"Airport","home.s1v":"from 30 min","home.s1":"nap","home.s2v":"2 cabins","home.s2":"2 m² or 3 m²","home.s3v":"€0","home.s3":"hidden fees",
    "how.title":"How it works","how.1t":"1. Choose","how.1":"Your airport and your cabin: ONE or Capsule.","how.2t":"2. Book","how.2":"From 30 min to a night, fitted to your boarding time.","how.3t":"3. Scan","how.3":"Your QR opens the cabin during your slot.",
    "cab.title":"Two cabins to choose from","cab.lead":"Floor plans to scale, seen from above.",
    "cab.one.tag":"Compact · 2 m²","cab.one.pos":"“Zero gravity” reclining chair","cab.one.for":"Ideal for a 30 min to 3 h nap, quiet work, recharging.",
    "cab.one.f":["2.00 × 1.00 m, 2.30 m high","Zero gravity chair, manual return","Shelf, hook, bag storage","Dimmable light and light alarm","230 V socket, USB-C, filtered air"],
    "cab.capsule.tag":"Bed · 3 m²","cab.capsule.pos":"Flat 90 × 180 mattress","cab.capsule.for":"Ideal to sleep lying down, from 1 h to a full night.",
    "cab.capsule.f":["2.00 × 1.50 m","Raised 90 × 180 mattress","Electric blackout glazing","Acoustic panels","USB sockets, dimmable light"],
    "cab.from":"from {p}","cab.book":"Book","cab.access":"Neither cabin is wheelchair accessible. A dedicated ACCESS cabin is being studied.",
    "cab.safe":"Free exit from inside, always.","cab.l":"Length","cab.w":"Width","cab.area":"Area",
    "ap.title":"Our airports","ap.note":"Fictitious demo sites: no RIPOSE site is open yet. Simulated availability.",
    "ap.free":"{n} free now","ap.fake":"Fictitious demo","ap.mix":"{o} ONE · {c} Capsules",
    "pr.title":"Prices","pr.note":"Indicative prices (launch hypotheses), incl. VAT, per cabin. The final price is always shown before you confirm.",
    "faq.title":"Frequently asked questions",
    "ft.help":"Help","ft.safety":"Safety","ft.privacy":"Privacy","ft.legal":"Legal notice","ft.proto":"Demo prototype, no real booking.",
    "bk.title":"Book","bk.s1":"Where are you?","bk.s2":"Which cabin?","bk.s3":"When?","bk.s4":"Pick your spot","bk.s5":"Check and confirm",
    "bk.day":"Day","bk.time":"Arrival time","bk.dur":"Duration","bk.from":"from {p}","bk.night":"Night (8 h)","bk.h":"{h} h","bk.hm":"{h} h {m}","bk.min":"{m} min",
    "bk.noTime":"No slot left today: pick another day.","bk.tz":"Local airport time ({tz}).",
    "bk.board":"Boarding time (optional)","bk.boardHelp":"We check you keep at least {m} min after your rest.",
    "bk.boardOk":"Ends at {e}, {d} before boarding.","bk.boardShort":"Ends at {e}: only {d} before boarding. Allow at least {m} min.",
    "bk.boardBefore":"Boarding is before the end of the slot: pick an earlier time or a shorter duration.","bk.fit":"Pick the duration for me",
    "bk.fitNone":"No duration leaves {m} min before boarding at this time.",
    "bk.std":"Standard","bk.prem":"Premium","bk.premS":"Premium: more storage, shower nearby.","bk.busy":"Taken","bk.free":"Free","bk.corr":"CORRIDOR",
    "bk.noPod":"Every cabin of this type is taken for this slot. Try another time.",
    "bk.legend":"Simulated availability for the demo.",
    "bk.where":"Airport","bk.when":"Slot","bk.pod":"Cabin","bk.price":"Duration","bk.total":"Total incl. VAT",
    "bk.wake":"Light alarm 10 min before the end","bk.wakeS":"The light rises gently (simulated in the demo).",
    "bk.cgv":"I accept the booking terms: free cancellation until arrival time (hypothesis).",
    "bk.sim":"Simulated payment: no card is requested and nothing is charged. Real payment comes with the launch.",
    "bk.next":"Continue","bk.back":"Back","bk.pay":"Confirm ({p})","bk.pick":"Pick a free spot","bk.accept":"Accept the terms to confirm",
    "bk.done":"You're booked!","bk.doneP":"Your QR code is ready. It will open cabin {c} during your slot.","bk.see":"See my booking","bk.another":"New booking",
    "ls.title":"My bookings","ls.up":"Upcoming","ls.past":"Past","ls.empty":"No upcoming booking.","ls.emptyP":"No past booking.","ls.book":"Book a cabin",
    "st.up":"Confirmed","st.live":"In progress","st.past":"Finished","st.cx":"Cancelled",
    "ls.starts":"Starts in","ls.ends":"Ends in","ls.open":"Open the cabin","ls.openOff":"“Open the cabin” turns on 10 min before your slot",
    "ls.cal":"Calendar","ls.share":"Share","ls.cancel":"Cancel","ls.extend":"+30 min","ls.qrNote":"Demo QR: it opens no real door.",
    "ls.wakeOn":"Light alarm at {t}",
    "ls.cxT":"Cancel this booking?","ls.cxP":"Free cancellation before arrival time (hypothesis). In the demo, nothing was charged.","ls.cxY":"Yes, cancel","ls.cxN":"Keep it",
    "ls.cxDone":"Booking cancelled","ls.openT":"Cabin unlocked (simulation)","ls.openP":"In the real version, the reader of cabin {c} checks your code on the server. Here, no door is controlled.",
    "ls.extT":"Extend by 30 minutes?","ls.extP":"New end: {e}. Extra: {p} incl. VAT (simulated payment).","ls.extY":"Extend","ls.extDone":"Slot extended until {e}",
    "ls.extBusy":"Can't extend: the cabin is booked right after. Book another cabin.",
    "pf.title":"Profile","pf.name":"First name (optional, stays on this device)","pf.local":"Demo mode: your data stays on this device. No account, nothing sent to a server.",
    "pf.lang":"Language","pf.install":"Install the app","pf.installS":"On your home screen, works offline","pf.installed":"Already installed on this device",
    "pf.account":"Account and sign-in","pf.accountS":"Sync across devices","pf.notif":"Reminders before your slot","pf.notifS":"Push notifications",
    "pf.pay":"Real payment","pf.payS":"Card, Apple Pay, Google Pay","soon":"Coming soon",
    "pf.export":"Copy my data","pf.exportS":"JSON format (GDPR right of access)","pf.wipe":"Erase all my data",
    "pf.wipeT":"Erase everything?","pf.wipeP":"Your demo bookings and first name will be removed from this device.","pf.wipeY":"Erase","pf.wiped":"Data erased",
    "pf.iosT":"Install on iPhone","pf.iosP":"In Safari, tap Share then “Add to Home Screen”.","pf.genT":"Install the app","pf.genP":"Open this site in Chrome, Edge or Safari, then use “Install” or “Add to Home Screen” from the browser menu.",
    "help.contact":"Contact us","help.contactP":"Customer support opens with the first site. Contact email: to be set before going live.",
    "sf.title":"Your safety","sf.1":"You can always leave the cabin from inside with a mechanical handle: no app, no network, no payment needed.","sf.2":"No camera inside occupied cabins.","sf.3":"The QR code is only valid during your slot and can be used once to enter.","sf.4":"An SOS button is within reach in every cabin. In an emergency in Europe, call 112.","sf.note":"In this demo, no real door is controlled.",
    "lg.1":"Publisher: RIPOSE (project founded by Baptiste Krempff). Legal form, registered office, company number and publication director: to be completed before public launch.",
    "lg.2":"Hosting: Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, USA (if deployed on Vercel).",
    "lg.3":"This app is a demo prototype. Sites, availability and prices shown are fictitious or hypothetical. No payment is made. The ONE and Capsule cabins are in pre-design and not for sale.",
    "back":"Back","close":"Close","copy":"Copy","copied":"Copied","copyFail":"Copy failed: select the text by hand.",
    "demoT":"Demo version","demoP":"This app shows the RIPOSE journey. Airports, availability and prices are fictitious or hypothetical; payment, light alarm and door opening are simulated. No real booking is created.",
    "calT":"Add to calendar","calP":"Copy this text into an .ics file, or open the installed app to download it directly.",
    "shareTxt":"My RIPOSE cabin {c} at {a}, {w}.","calDl":"Calendar file downloaded",
    "faq":[
      ["What's the difference between ONE and Capsule?","ONE is 2 m² with a “zero gravity” reclining chair: perfect for a 30 min to 3 h nap. Capsule is 3 m² with a real flat mattress: to sleep lying down, up to a full night."],
      ["How do I open my cabin?","Your booking holds a QR code to show to the cabin reader. It is only valid during your slot."],
      ["Can I always get out of the cabin?","Yes. You leave from inside with a mechanical handle, with no app, no network and no payment."],
      ["Is the price shown the final price?","Yes, the price shown before you confirm is the full price of the booking, incl. VAT."],
      ["What if my flight is delayed?","From “Bookings”, extend your slot by 30 minutes if the cabin is free afterwards."],
      ["Can I cancel?","Yes, from “Bookings”. Cancellation is free until arrival time (rule planned for launch)."],
      ["Where are the cabins?","The first sites studied are at Paris-CDG and Nice. They are not open yet: those in the app are fictitious demos."],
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
  if (s === "fr" || s === "en") return s;
  return (navigator.language || "fr").toLowerCase().startsWith("fr") ? "fr" : "en";
})();
const t = (k, vars) => {
  let s = I18N[lang][k] ?? I18N.fr[k] ?? k;
  if (vars && typeof s === "string") for (const [a, b] of Object.entries(vars)) s = s.split("{" + a + "}").join(b);
  return s;
};
const loc = () => (lang === "fr" ? "fr-FR" : "en-GB");
const money = (c) => new Intl.NumberFormat(loc(), { style: "currency", currency: PRICING.currency, maximumFractionDigits: c % 100 ? 2 : 0 }).format(c / 100);
const durLabel = (m) => (m === 480 ? t("bk.night") : m < 60 ? t("bk.min", { m }) : m % 60 ? t("bk.hm", { h: Math.floor(m / 60), m: String(m % 60).padStart(2, "0") }) : t("bk.h", { h: m / 60 }));
const gap = (m) => (m < 60 ? t("bk.min", { m }) : m % 60 ? t("bk.hm", { h: Math.floor(m / 60), m: String(m % 60).padStart(2, "0") }) : t("bk.h", { h: m / 60 }));
const ap = (id) => AIRPORTS.find((a) => a.id === id);
const podInfo = (a, p) => { const x = a.pods.find((y) => y[0] === p); return x ? { p: x[0], type: x[1], cat: x[2] } : null; };
const minPrice = (type) => Math.min(...PRICING[type].durations.map((d) => d.std));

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
function podBusy(apId, pod, start, end, ignoreId) {
  for (let s = Math.floor(start / 1800000); s < Math.ceil(end / 1800000); s++) if (hash(apId + pod + Math.floor(s / 2)) < 0.26) return true;
  return bookings.some((b) => b.id !== ignoreId && b.status !== "cancelled" && b.ap === apId && b.pod === pod && b.start < end && b.end > start);
}
function freeNow(a, type) { const n = Date.now(); return a.pods.filter(([p, ty]) => (!type || ty === type) && !podBusy(a.id, p, n, n + 3600000)).length; }

function rnd(bytes) { const a = new Uint8Array(bytes); crypto.getRandomValues(a); return [...a].map((x) => x.toString(16).padStart(2, "0")).join(""); }
function code() { const A = "ACDEFGHJKMNPQRTUVWXY34679"; const a = new Uint8Array(6); crypto.getRandomValues(a); return "RP-" + [...a].map((x) => A[x % A.length]).join(""); }

function toast(msg) { const el = $("toast"); el.textContent = msg; el.hidden = false; clearTimeout(toast.h); toast.h = setTimeout(() => (el.hidden = true), 2800); }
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

/* Plan vu de dessus, à l'échelle (100 px = 1 m). */
function planSvg(type, small) {
  const c = CABINS[type], W = c.l * 100, H = c.w * 100, ox = 34, oy = 14;
  const dim = (v) => (lang === "fr" ? v.toFixed(2).replace(".", ",") : v.toFixed(2)) + " m";
  const inner = type === "one"
    ? `<rect x="${ox + 32}" y="${oy + 22}" width="150" height="56" rx="22" fill="#8EC9F0"/>
       <rect x="${ox + 40}" y="${oy + 30}" width="54" height="40" rx="14" fill="#5BAEE6"/>
       <rect x="${ox + 100}" y="${oy + 14}" width="70" height="10" rx="5" fill="#163A5F"/><rect x="${ox + 100}" y="${oy + 76}" width="70" height="10" rx="5" fill="#163A5F"/>
       <path d="M${ox + 184} ${oy + 30}v40" stroke="#163A5F" stroke-width="4" stroke-linecap="round"/>
       <rect x="${ox + 4}" y="${oy + 4}" width="20" height="92" fill="#F5B301" opacity=".25"/>`
    : `<rect x="${ox + 10}" y="${oy + 50}" width="180" height="90" rx="10" fill="#EAF4FB" stroke="#163A5F" stroke-width="2"/>
       <rect x="${ox + 18}" y="${oy + 64}" width="34" height="62" rx="12" fill="#8EC9F0"/>
       <path d="M${ox + 60} ${oy + 95}h120" stroke="#8EC9F0" stroke-width="22" stroke-linecap="round" opacity=".55"/>
       <path d="M${ox + 14} ${oy + 6}h172" stroke="#8EC9F0" stroke-width="5" stroke-linecap="round" stroke-dasharray="10 6"/>
       <rect x="${ox + 4}" y="${oy + 14}" width="40" height="30" fill="#F5B301" opacity=".25"/>`;
  const door = type === "one" ? `<path d="M${ox} ${oy + 12}v76" stroke="#F5B301" stroke-width="5"/>` : `<path d="M${ox} ${oy + 10}v40" stroke="#F5B301" stroke-width="5"/>`;
  const vw = W + ox + 16, vh = H + oy + 30;
  return `<svg viewBox="0 0 ${vw} ${vh}" ${small ? 'style="width:100%;max-width:200px"' : 'style="width:100%"'} role="img" aria-label="${esc(c.name)} : ${dim(c.l)} × ${dim(c.w)}">
    <rect x="${ox}" y="${oy}" width="${W}" height="${H}" rx="8" fill="#fff" stroke="#03082F" stroke-width="3"/>${inner}${door}
    <g font-family="Manrope,system-ui,sans-serif" font-size="12" font-weight="700" fill="currentColor">
      <path d="M${ox} ${oy + H + 12}h${W}" stroke="currentColor" stroke-width="1.2" opacity=".5"/><text x="${ox + W / 2}" y="${oy + H + 26}" text-anchor="middle">${dim(c.l)}</text>
      <path d="M${ox - 12} ${oy}v${H}" stroke="currentColor" stroke-width="1.2" opacity=".5"/><text x="${ox - 16}" y="${oy + H / 2}" text-anchor="middle" transform="rotate(-90 ${ox - 16} ${oy + H / 2})">${dim(c.w)}</text>
    </g></svg>`;
}

/* ---------------------------------------------------------------- état */
let bookings = store.get("ripose.bookings.v1", []);
if (!Array.isArray(bookings)) bookings = [];
for (const b of bookings) if (!b.type) b.type = "capsule"; // réservations de la v1 (Capsule uniquement)
const saveBookings = () => store.set("ripose.bookings.v1", bookings);
const freshFlow = (o) => Object.assign({ step: 1, ap: null, type: null, day: 0, hour: null, dur: null, board: "", pod: null, wake: true, ok: false, done: null }, o);
let flow = freshFlow();
let listTab = "up";
const statusOf = (b) => { const n = Date.now(); return b.status === "cancelled" ? "cx" : n >= b.end ? "past" : n >= b.start - 600000 ? "live" : "up"; };

/* ---------------------------------------------------------------- rendu : accueil */
function cabinCard(type) {
  const c = CABINS[type];
  return `<article class="card cab">
    <div class="cab-plan">${planSvg(type)}</div>
    <div class="cab-body">
      <p class="eyebrow">${t("cab." + type + ".tag")}</p>
      <h3 style="font-size:22px">${esc(c.name)}</h3>
      <p class="cab-pos">${t("cab." + type + ".pos")}</p>
      <p class="note">${t("cab." + type + ".for")}</p>
      <ul class="feat">${t("cab." + type + ".f").map((f) => `<li><svg class="i"><use href="#i-check"/></svg><span>${esc(f)}</span></li>`).join("")}</ul>
      <div class="cab-foot"><span class="cab-price">${t("cab.from", { p: money(minPrice(type)) })}</span>
        <button type="button" class="btn pri" data-type="${type}">${t("cab.book")} ${type === "one" ? "ONE" : "Capsule"}</button></div>
    </div></article>`;
}
function renderHome() {
  const name = store.get("ripose.name", "");
  $("hello").textContent = name ? t("home.helloN", { n: name }) : t("home.hello");
  $("quickAp").innerHTML = AIRPORTS.map((a) => `<option value="${a.id}">${esc(a.code + " · " + a.name)}</option>`).join("");
  $("cabins").innerHTML = cabinCard("one") + cabinCard("capsule");
  $("apList").innerHTML = AIRPORTS.map((a) => `<button type="button" class="ap" data-ap="${a.id}">
     <span class="code">${a.code}</span>
     <span class="meta"><b>${esc(a.name)}</b><span>${esc(a.zone[lang])}</span>
     <span><i class="dot" aria-hidden="true"></i>${t("ap.mix", { o: a.pods.filter((p) => p[1] === "one").length, c: a.pods.filter((p) => p[1] === "capsule").length })} · ${t("ap.free", { n: freeNow(a) })}</span></span>
     <span class="tag demo-l">${t("ap.fake")}</span></button>`).join("");
  const rows = [...PRICING.one.durations.map((d) => ["one", d]), ...PRICING.capsule.durations.map((d) => ["capsule", d])];
  const max = Math.max(...rows.map(([, d]) => d.std));
  const group = (type) => `<p class="eyebrow" style="margin:6px 0 2px">${esc(CABINS[type].name)} · ${CABINS[type].m2} m²</p>` + rows.filter(([ty]) => ty === type).map(([ty, d]) => `<div class="prow"><span class="lbl">${durLabel(d.min)}</span><span class="bar"><i class="${ty}" style="width:${Math.max(8, Math.round((d.std / max) * 100))}%"></i></span><span class="amt">${money(d.std)}</span></div>`).join("");
  $("priceBars").innerHTML = group("one") + group("capsule");
  const faq = I18N[lang].faq.map(([q, a]) => `<details class="faq"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("");
  $("faqList").innerHTML = faq; $("faqList2").innerHTML = faq;
  const next = bookings.filter((b) => ["up", "live"].includes(statusOf(b))).sort((a, b) => a.start - b.start)[0];
  $("nextSlot").innerHTML = next ? `<a class="card next-bk" href="#reservations"><span class="ic"><svg class="i"><use href="#i-cal"/></svg></span>
     <span style="flex:1"><span class="eyebrow" style="display:block;margin:0">${statusOf(next) === "live" ? t("st.live") : t("ls.up")} · ${esc(CABINS[next.type].name)}</span><b>${esc(ap(next.ap).code)}-${esc(next.pod)} · ${esc(fmtTime(next.start, ap(next.ap).tz))}–${esc(fmtTime(next.end, ap(next.ap).tz))}</b><span class="note">${esc(fmtDay(next.start, ap(next.ap).tz))}</span></span>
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
function boardAt() {
  if (!/^\d{2}:\d{2}$/.test(flow.board || "")) return null;
  const a = ap(flow.ap); const d = days(a)[flow.day]; const [h, m] = flow.board.split(":").map(Number);
  let ms = zonedToUtc(d.y, d.m, d.d, h, m, a.tz);
  if (flow.hour != null && ms < slotStart()) ms += 86400000; // embarquement après minuit
  return ms;
}
function priceFor(type, dur, cat) { const p = PRICING[type].durations.find((x) => x.min === dur); return p ? (p[cat] ?? p.std) : 0; }
const STEPS = 5;

function renderFlow() {
  const F = $("flow");
  document.querySelectorAll("#stepper i").forEach((el, i) => el.classList.toggle("on", i < (flow.done ? STEPS : flow.step)));
  if (flow.done) {
    const b = bookings.find((x) => x.id === flow.done);
    if (!b) { flow.done = null; return renderFlow(); }
    F.innerHTML = `<div class="card bk" style="text-align:center;justify-items:center">
      <h2>${t("bk.done")}</h2><p class="note">${esc(t("bk.doneP", { c: ap(b.ap).code + "-" + b.pod }))}</p>
      <div class="qrbox">${qrSvg(b.qr)}<code>${esc(b.code)}</code></div>
      <p><b>${esc(CABINS[b.type].name)} · ${esc(ap(b.ap).name)}</b><br>${esc(fmtSlot(b))} · ${money(b.cents)}</p>
      <div class="row-btns" style="width:100%"><a class="btn pri" href="#reservations">${t("bk.see")}</a><button class="btn ghost" type="button" data-act="again">${t("bk.another")}</button></div></div>`;
    return;
  }
  const a = flow.ap ? ap(flow.ap) : null;
  let h = "", canNext = false, nextLbl = t("bk.next");
  if (flow.step === 1) {
    h = `<h2 style="margin-bottom:12px">${t("bk.s1")}</h2><div class="opts">` + AIRPORTS.map((x) => `<button type="button" class="opt" data-ap="${x.id}" aria-pressed="${flow.ap === x.id}">
      <span class="apc">${x.code}</span>
      <span class="grow"><b>${esc(x.name)}</b><small>${esc(x.zone[lang])} · ${t("ap.free", { n: freeNow(x) })}</small></span><span class="tag demo-l">${t("ap.fake")}</span></button>`).join("") + `</div>`;
    canNext = !!flow.ap;
  } else if (flow.step === 2) {
    h = `<h2 style="margin-bottom:12px">${t("bk.s2")}</h2><div class="opts">` + ["one", "capsule"].filter((ty) => a.pods.some((p) => p[1] === ty)).map((ty) => `<button type="button" class="opt opt-cab" data-type="${ty}" aria-pressed="${flow.type === ty}">
      <span class="mini">${planSvg(ty, true)}</span>
      <span class="grow"><b>${esc(CABINS[ty].name)}</b><small>${t("cab." + ty + ".tag")} · ${t("cab." + ty + ".pos")}</small><small>${t("ap.free", { n: freeNow(a, ty) })}</small></span>
      <span class="price">${t("bk.from", { p: money(minPrice(ty)) })}</span></button>`).join("") + `</div><p class="note" style="margin-top:10px">${t("cab.access")}</p>`;
    canNext = !!flow.type;
  } else if (flow.step === 3) {
    const ds = days(a); const now = Date.now();
    const hours = [];
    for (let hr = 0; hr < 24; hr++) { const s = zonedToUtc(ds[flow.day].y, ds[flow.day].m, ds[flow.day].d, hr, 0, a.tz); if (s > now - 1800000) hours.push(hr); }
    if (flow.hour != null && !hours.includes(flow.hour)) flow.hour = null;
    const durs = PRICING[flow.type].durations;
    if (!durs.some((d) => d.min === flow.dur)) flow.dur = durs[1].min;
    let advice = "";
    const bt = flow.hour != null ? boardAt() : null;
    if (bt) {
      const end = slotStart() + flow.dur * 60000, left = Math.round((bt - end) / 60000);
      advice = left < 0 ? `<p class="adv bad">${t("bk.boardBefore")}</p>`
        : left < BOARD_MARGIN ? `<p class="adv bad">${t("bk.boardShort", { e: fmtTime(end, a.tz), d: gap(left), m: BOARD_MARGIN })}</p>`
        : `<p class="adv ok">${t("bk.boardOk", { e: fmtTime(end, a.tz), d: gap(left) })}</p>`;
      advice += `<button type="button" class="btn ghost" data-act="fit" style="margin-top:8px">${t("bk.fit")}</button>`;
    }
    h = `<h2 style="margin-bottom:12px">${t("bk.s3")}</h2>
      <p class="eyebrow">${t("bk.day")}</p><div class="days" role="group" aria-label="${t("bk.day")}">` + ds.map((d, i) => { const parts = fmtDay(d.ms, a.tz).replace(".", "").split(" "); return `<button type="button" class="day" data-day="${i}" aria-pressed="${flow.day === i}"><small>${esc(parts[0])}</small>${d.d}<small>${esc(parts.slice(2).join(" ") || parts[1] || "")}</small></button>`; }).join("") + `</div>
      <p class="eyebrow" style="margin-top:16px">${t("bk.time")}</p>` +
      (hours.length ? `<div class="times" role="group" aria-label="${t("bk.time")}">` + hours.map((hr) => `<button type="button" class="time" data-hour="${hr}" aria-pressed="${flow.hour === hr}">${String(hr).padStart(2, "0")}:00</button>`).join("") + `</div>` : `<p class="note">${t("bk.noTime")}</p>`) +
      `<p class="note" style="margin-top:8px">${t("bk.tz", { tz: a.tz })}</p>
      <p class="eyebrow" style="margin-top:16px">${t("bk.dur")} · ${esc(CABINS[flow.type].name)}</p><div class="durs">` + durs.map((d) => `<button type="button" class="dur" data-dur="${d.min}" aria-pressed="${flow.dur === d.min}"><b>${durLabel(d.min)}</b><span>${money(d.std)}</span></button>`).join("") + `</div>
      <div class="field" style="margin-top:16px"><label for="board">${t("bk.board")}</label><input id="board" type="time" value="${esc(flow.board || "")}" style="max-width:180px"><small class="note">${t("bk.boardHelp", { m: BOARD_MARGIN })}</small></div>
      <div id="advice" aria-live="polite">${advice}</div>`;
    canNext = flow.hour != null;
  } else if (flow.step === 4) {
    const s = slotStart(), e = s + flow.dur * 60000;
    const pods = a.pods.filter((p) => p[1] === flow.type).map(([p, type, cat]) => ({ p, type, cat, busy: podBusy(a.id, p, s, e) }));
    if (flow.pod && pods.find((x) => x.p === flow.pod)?.busy) flow.pod = null;
    const half = Math.ceil(pods.length / 2);
    const lbl = (x) => (x.cat === "prem" ? t("bk.prem") : t("bk.std"));
    const btn = (x) => `<button type="button" class="pod ${x.type}" data-pod="${x.p}" aria-pressed="${flow.pod === x.p}" ${x.busy ? "disabled" : ""} aria-label="${x.p}, ${lbl(x)}, ${x.busy ? t("bk.busy") : t("bk.free") + ", " + money(priceFor(x.type, flow.dur, x.cat))}">${x.p}<small>${x.busy ? t("bk.busy") : (x.type === "capsule" ? lbl(x) + " · " : "") + money(priceFor(x.type, flow.dur, x.cat))}</small></button>`;
    h = `<h2 style="margin-bottom:6px">${t("bk.s4")}</h2><p class="note" style="margin-bottom:12px">${esc(CABINS[flow.type].name)} · ${esc(a.code)} · ${esc(fmtDay(s, a.tz))} · ${esc(fmtTime(s, a.tz))}–${esc(fmtTime(e, a.tz))}</p>
      <div class="plan ${flow.type}" style="grid-template-columns:repeat(${half},minmax(0,1fr))">${pods.slice(0, half).map(btn).join("")}<div class="corridor">${t("bk.corr")}</div>${pods.slice(half).map(btn).join("")}</div>
      <p class="note" style="margin-top:8px">${flow.type === "capsule" ? t("bk.premS") + " " : ""}${t("bk.legend")}</p>` + (pods.every((x) => x.busy) ? `<p class="adv bad">${t("bk.noPod")}</p>` : "");
    canNext = !!flow.pod; if (!canNext) nextLbl = t("bk.pick");
  } else {
    const s = slotStart(), e = s + flow.dur * 60000; const pi = podInfo(a, flow.pod); const c = priceFor(pi.type, flow.dur, pi.cat);
    h = `<h2 style="margin-bottom:12px">${t("bk.s5")}</h2><div class="card sum">
      <div class="r"><span>${t("bk.where")}</span><b>${esc(a.name)}</b></div>
      <div class="r"><span>${t("bk.when")}</span><b>${esc(fmtDay(s, a.tz))} · ${esc(fmtTime(s, a.tz))}–${esc(fmtTime(e, a.tz))}</b></div>
      <div class="r"><span>${t("bk.pod")}</span><b>${esc(CABINS[pi.type].name)} ${esc(a.code)}-${esc(flow.pod)}${pi.type === "capsule" ? " · " + (pi.cat === "prem" ? t("bk.prem") : t("bk.std")) : ""}</b></div>
      <div class="r"><span>${t("bk.price")}</span><b>${durLabel(flow.dur)}</b></div>
      <div class="r tot"><span>${t("bk.total")}</span><span>${money(c)}</span></div></div>
      <label class="check" style="margin-top:14px"><input type="checkbox" id="wake" ${flow.wake ? "checked" : ""}><span>${t("bk.wake")}<small class="note" style="display:block">${t("bk.wakeS")}</small></span></label>
      <label class="check" style="margin-top:12px"><input type="checkbox" id="cgv" ${flow.ok ? "checked" : ""}><span>${t("bk.cgv")}</span></label>
      <div class="sim" style="margin-top:12px"><svg class="i"><use href="#i-info"/></svg><span>${t("bk.sim")}</span></div>`;
    canNext = flow.ok; nextLbl = flow.ok ? t("bk.pay", { p: money(c) }) : t("bk.accept");
  }
  h += `<div class="bar-actions">${flow.step > 1 ? `<button type="button" class="btn line" data-act="prev"><svg class="i"><use href="#i-back"/></svg>${t("bk.back")}</button>` : ""}<button type="button" class="btn pri" data-act="next" ${canNext ? "" : "disabled"}>${esc(nextLbl)}</button></div>`;
  F.innerHTML = h;
}

function fitDuration() {
  const bt = boardAt(); if (!bt || flow.hour == null) return;
  const s = slotStart();
  const ok = PRICING[flow.type].durations.filter((d) => bt - (s + d.min * 60000) >= BOARD_MARGIN * 60000);
  if (!ok.length) { toast(t("bk.fitNone", { m: BOARD_MARGIN })); return; }
  flow.dur = ok[ok.length - 1].min;
}

function confirmBooking() {
  const a = ap(flow.ap); const s = slotStart(); const e = s + flow.dur * 60000;
  if (podBusy(a.id, flow.pod, s, e)) { flow.step = 4; flow.pod = null; renderFlow(); return; }
  const pi = podInfo(a, flow.pod);
  const b = { id: rnd(8), code: code(), ap: a.id, pod: flow.pod, type: pi.type, cat: pi.cat, start: s, end: e, dur: flow.dur, cents: priceFor(pi.type, flow.dur, pi.cat), currency: PRICING.currency, wake: !!flow.wake, status: "confirmed", createdAt: Date.now(), simulated: true };
  b.qr = `RIPOSE-DEMO:${b.code}:${rnd(16)}`; // jeton aléatoire 128 bits ; en production : nonce + signature HMAC vérifiée côté serveur
  bookings.push(b); saveBookings();
  flow = freshFlow({ ap: flow.ap, done: b.id });
  renderFlow(); renderHome(); snap();
  scrollTo({ top: 0 });
}

/* ---------------------------------------------------------------- rendu : réservations */
function countdown(ms) {
  const s = Math.max(0, Math.floor(ms / 1000)); const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
  return d ? `${d} ${lang === "fr" ? "j" : "d"} ${h} h ${String(m).padStart(2, "0")}` : `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(x).padStart(2, "0")}`;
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
      <div class="bk-head"><div><p class="eyebrow" style="margin:0">${esc(b.code)} · ${esc(CABINS[b.type].name)}</p><h3>${esc(a.code)}-${esc(b.pod)} · ${esc(a.name)}</h3><p class="note">${esc(fmtSlot(b))} · ${money(b.cents)}</p></div><span class="st ${st}">${t("st." + st)}</span></div>
      ${active ? `<div class="qrbox">${qrSvg(b.qr)}<code>${esc(b.code)}</code><span style="font-size:12px;color:#556377">${t("ls.qrNote")}</span></div>
      <div class="cd-row"><div><p class="note">${st === "live" ? t("ls.ends") : t("ls.starts")}</p><p class="count" data-cd="${st === "live" ? b.end : b.start}">${countdown((st === "live" ? b.end : b.start) - Date.now())}</p></div>
        ${b.wake ? `<p class="note wk"><svg class="i"><use href="#i-sun"/></svg>${t("ls.wakeOn", { t: fmtTime(b.end - 600000, a.tz) })}</p>` : ""}</div>
      <button type="button" class="btn sky full" data-act="open" ${st === "live" ? "" : `disabled aria-describedby="off-${esc(b.id)}"`}>${t("ls.open")}</button>
      ${st === "live" ? "" : `<p class="note" id="off-${esc(b.id)}" style="margin-top:-8px;text-align:center">${t("ls.openOff")}.</p>`}
      <div class="acts">
        <button type="button" class="act" data-act="extend"><svg class="i"><use href="#i-plus"/></svg>${t("ls.extend")}</button>
        <button type="button" class="act" data-act="cal"><svg class="i"><use href="#i-cal"/></svg>${t("ls.cal")}</button>
        <button type="button" class="act" data-act="share"><svg class="i"><use href="#i-share"/></svg>${t("ls.share")}</button>
        ${st === "up" ? `<button type="button" class="act bad" data-act="cancel"><svg class="i"><use href="#i-x"/></svg>${t("ls.cancel")}</button>` : ""}
      </div>` : ""}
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
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//RIPOSE//Demo//FR", "BEGIN:VEVENT", `UID:${b.id}@ripose.ai`, `DTSTAMP:${f(Date.now())}`, `DTSTART:${f(b.start)}`, `DTEND:${f(b.end)}`,
    `SUMMARY:${CABINS[b.type].name} ${a.code}-${b.pod} (${b.code})`, `LOCATION:${a.name} — ${a.zone[lang]}`, "DESCRIPTION:Demo — simulated booking",
    "BEGIN:VALARM", "TRIGGER:-PT30M", "ACTION:DISPLAY", "DESCRIPTION:RIPOSE", "END:VALARM", "END:VEVENT", "END:VCALENDAR"];
  return lines.join("\r\n");
}
function bookingAction(act, b) {
  const a = ap(b.ap);
  if (act === "cancel") {
    dialog(t("ls.cxT"), `<p>${esc(t("ls.cxP"))}</p>`, [[t("ls.cxN"), "ghost"], [t("ls.cxY"), "danger", () => { b.status = "cancelled"; b.cancelledAt = Date.now(); saveBookings(); renderList(); renderHome(); toast(t("ls.cxDone")); }]]);
  } else if (act === "open") {
    dialog(t("ls.openT"), `<p>${esc(t("ls.openP", { c: a.code + "-" + b.pod }))}</p>`, [[t("close"), "pri"]]);
  } else if (act === "extend") {
    const ne = b.end + 1800000;
    if (podBusy(a.id, b.pod, b.end, ne, b.id)) { dialog(t("ls.extT"), `<p>${esc(t("ls.extBusy"))}</p>`, [[t("close"), "pri"]]); return; }
    const p = PRICING[b.type].ext30;
    dialog(t("ls.extT"), `<p>${esc(t("ls.extP", { e: fmtTime(ne, a.tz), p: money(p) }))}</p>`, [[t("ls.cxN"), "ghost"], [t("ls.extY"), "pri", () => {
      b.end = ne; b.dur += 30; b.cents += p; b.extensions = (b.extensions || 0) + 1; saveBookings(); renderList(); renderHome(); toast(t("ls.extDone", { e: fmtTime(ne, a.tz) }));
    }]]);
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
  const titles = { accueil: "RIPOSE — Cabines de repos en aéroport", reserver: "RIPOSE — " + t("bk.title"), reservations: "RIPOSE — " + t("ls.title"), profil: "RIPOSE — " + t("pf.title"), aide: "RIPOSE — " + t("ft.help"), securite: "RIPOSE — " + t("sf.title"), mentions: "RIPOSE — " + t("ft.legal") };
  document.title = titles[v];
  if (changed) scrollTo({ top: 0 });
  snap();
}
function rerender() { applyI18n(); route(); renderHome(); }
function startBooking(o) { flow = freshFlow(o); if (location.hash === "#reserver") renderFlow(); else location.hash = "reserver"; }

/* ---------------------------------------------------------------- événements */
$("langBtn").addEventListener("click", () => { lang = lang === "fr" ? "en" : "fr"; store.set("ripose.lang", lang); rerender(); });
$("pfLang").addEventListener("click", () => $("langBtn").click());
$("demoBtn").addEventListener("click", () => dialog(t("demoT"), `<p>${esc(t("demoP"))}</p>`, [[t("close"), "pri"]]));
$("quickForm").addEventListener("submit", (e) => { e.preventDefault(); startBooking({ step: 2, ap: $("quickAp").value }); });
$("apList").addEventListener("click", (e) => { const b = e.target.closest("[data-ap]"); if (b) startBooking({ step: 2, ap: b.dataset.ap }); });
$("cabins").addEventListener("click", (e) => { const b = e.target.closest("[data-type]"); if (b) startBooking({ step: 1, type: b.dataset.type }); });
$("flow").addEventListener("click", (e) => {
  const el = e.target.closest("button"); if (!el || el.disabled) return;
  const d = el.dataset;
  if (d.ap) { flow.ap = d.ap; flow.pod = null; if (flow.type && !ap(d.ap).pods.some((p) => p[1] === flow.type)) flow.type = null; }
  else if (d.type) { flow.type = d.type; flow.pod = null; flow.dur = null; }
  else if (d.day) { flow.day = +d.day; flow.pod = null; }
  else if (d.hour) { flow.hour = +d.hour; flow.pod = null; }
  else if (d.dur) { flow.dur = +d.dur; flow.pod = null; }
  else if (d.pod) flow.pod = d.pod;
  else if (d.act === "fit") { fitDuration(); flow.pod = null; }
  else if (d.act === "prev") { flow.step--; scrollTo({ top: 0 }); }
  else if (d.act === "next") {
    if (flow.step === STEPS) return confirmBooking();
    flow.step++;
    if (flow.step === 2 && flow.type && ap(flow.ap).pods.some((p) => p[1] === flow.type)) flow.step = 3; // cabine déjà choisie depuis l'accueil
    scrollTo({ top: 0 });
  }
  else if (d.act === "again") flow = freshFlow();
  renderFlow(); snap();
});
$("flow").addEventListener("change", (e) => {
  const id = e.target.id;
  if (id === "cgv") flow.ok = e.target.checked;
  else if (id === "wake") flow.wake = e.target.checked;
  else if (id === "board") { flow.board = e.target.value; flow.pod = null; }
  else return;
  renderFlow(); snap();
  if (id === "board") $("board")?.focus();
});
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
  if (d && d.flow && typeof d.flow === "object") flow = freshFlow(d.flow);
  if (d && d.listTab) listTab = d.listTab;
  applyI18n(); route();
}
if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start(window.claude?.hot?.data ?? {});
}
