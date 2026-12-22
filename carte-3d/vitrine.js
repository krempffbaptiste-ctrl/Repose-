/* Presentation des cabines, du kiosque de Nice et des tarifs envisages (data/offres.json). */
import { t, prix } from "./textes.js";
const el = (tag, cls, texte) => { const e = document.createElement(tag); if (cls) e.className = cls; if (texte != null) e.textContent = texte; return e; };
const image = (src, alt) => { const f = el("figure"), i = el("img"); i.src = src; i.alt = t(alt); i.width = 1240; i.height = 775; i.loading = "lazy"; f.append(i, el("figcaption", "", t("Image 3D du projet"))); return f; };
const duree = (m) => { const h = Math.floor(m / 60), r = m % 60; return h + " h" + (r ? " " + r : ""); };
const ATOUTS = ["Fauteuil inclinable avec repose-jambes", "Parois isolantes contre le bruit", "Lumière réglable et réveil lumineux", "Air renouvelé en continu", "Prise et ports USB-C", "Ouverture par QR code personnel", "Sortie libre à tout moment et bouton SOS", "Aucune caméra à l'intérieur"];
const GAMME = [["RIPOSE SNOW", "Le froid et la neige des stations de ski."], ["RIPOSE COOL", "Les très fortes chaleurs."], ["RIPOSE MOUNTAIN", "La montagne en toutes saisons."], ["RIPOSE ACCESS", "Une cabine plus grande, pensée pour les fauteuils roulants."], ["RIPOSE RECOVERY", "Une salle de récupération de six fauteuils."]];
export async function vitrine(offres, aller) {
  const D = document.getElementById("vitrine"), C = el("div", "corps"), x = el("button", "ferme", "×"), bt = (texte, f, cls = "") => { const b = el("button", cls, t(texte)); b.onclick = () => { D.close(); f(); }; const r = el("div", "rang"); r.append(b); return r; };
  x.setAttribute("aria-label", t("Fermer")); x.onclick = () => D.close(); D.onclick = (e) => { if (e.target === D) D.close(); };
  const titre = el("h2", "", "RIPOSE ONE"); titre.id = "vit-t";
  C.append(titre, el("p", "", t("La cabine individuelle, compacte, pour les gares, aéroports, campus et bureaux. 2 m de long, 1 m de large, 2,30 m de haut.")), el("p", "etat", t("Projet en développement. Aucune cabine n'est encore ouverte au public et la réservation n'est pas disponible.")), bt("Visiter en 3D", aller.cabine, "plein"));
  C.append(el("h3", "", t("Ce que la cabine doit offrir"))); const u = el("ul"); u.append(...ATOUTS.map((a) => el("li", "", t(a)))); C.append(u);
  const o = await offres; if (o) { C.append(el("h3", "", t("Tarifs envisagés"))); const T = el("table"), h = T.createTHead().insertRow(), b = T.createTBody(); for (const n of ["Durée", "Standard", "Premium"]) { const c = el("th", "", t(n)); c.scope = "col"; h.append(c); } for (const l of o.tarifs) { const r = b.insertRow(), c = el("th", "", duree(l.duree_min)); c.scope = "row"; r.append(c, el("td", "", prix(l.standard, o.devise)), el("td", "", prix(l.premium, o.devise))); } C.append(T, el("p", "petit", t("Ces prix sont des hypothèses de travail. Ils peuvent changer avant l'ouverture."))); }
  const k = image("data/kiosque.webp", "Kiosque RIPOSE Nice"); k.className = "kiosque"; C.append(k, el("h3", "", t("Le kiosque de Nice")), el("p", "", t("Un point RIPOSE en plein centre de Nice : des cabines ONE côte à côte sous un auvent, un comptoir et un banc pour patienter.")), el("p", "petit", t("Représentation provisoire. L'adresse, la date et l'aménagement restent à confirmer.")), bt("Visiter le kiosque de Nice", aller.kiosque, "plein"));
  C.append(el("h3", "", t("La gamme prévue"))); const l = el("dl"); for (const [n, d] of GAMME) l.append(el("dt", "", n), el("dd", "", t(d))); C.append(l);
  D.replaceChildren(x, image("data/cabine.webp", "RIPOSE ONE"), C); if (!D.open) D.showModal(); D.scrollTop = 0;
}
