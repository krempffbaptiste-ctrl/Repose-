"use client";
import { useEffect, useState } from "react";
import { A, useNav } from "./nav";
import { current } from "./domain";
import { act, reset, useClub } from "./store";
import { ACCOUNTS, LIVE } from "./config";
import { DIVISIONS } from "./labels";
import { Btn, Confirm, cx, Go, Logo, Mark, Modal, toast, Toasts } from "./ui";
import { Club, Home, Pricing } from "./screens/home";
import { EventPage, Events } from "./screens/events";
import { VenuePage, Venues } from "./screens/venues";
import { Academy, MasterclassPage } from "./screens/academy";
import { Ambassadors, CityPage, Founders, Newsletter, NotFound, Partners, Soon } from "./screens/misc";
import { Community, MemberPage } from "./screens/community";
import { Join, Login } from "./screens/join";
import { MemberArea } from "./screens/member";
import { Admin } from "./screens/admin";
import { Accompany, Business, OppPage } from "./screens/business";
import { ArticlePage, Media } from "./screens/media";
import { PartnerArea } from "./screens/partner";
import { AgencyLogin, DeptPage, ProviderApply, RequestPage, Services } from "./agency/public";
import { ClientArea } from "./agency/client";
import { ProviderArea } from "./agency/provider";
import { Office } from "./agency/office";
import { DEPTS } from "./agency/labels";
import { logout, useAgency, useSync } from "./agency/store";
import { Cgu, Cgv, Cookies, Mentions, Privacy } from "./screens/legal";

const NAV: [string, string][] = [["/services", "Services"], ["/communaute", "Network"], ["/evenements", "Events"], ["/academy", "Academy"], ["/business", "Business"], ["/media", "Media"], ["/partenaires", "Partners"], ["/le-club", "Le club"], ["/tarifs", "Tarifs"]];

function Screen({ path, cookies }: { path: string; cookies: () => void }) {
  const [a = "", b, c] = path.split("/").filter(Boolean).map((x) => decodeURIComponent(x));
  if (LIVE && !ACCOUNTS && (["espace-client", "espace-prestataire", "agence"].includes(a) || (a === "services" && b === "connexion"))) return <ServicesSoon />;
  if (LIVE && ["inscription", "connexion", "communaute", "espace-membre", "espace-partenaire", "admin"].includes(a)) return <Soon />;
  switch (a) {
    case "": return <Home />; case "le-club": return <Club />; case "tarifs": return <Pricing />; case "partenaires": return <Partners />; case "fondateurs": return <Founders />; case "ambassadeurs": return <Ambassadors />;
    case "evenements": return b ? <EventPage key={b} id={b} /> : <Events />; case "lieux": return b ? <VenuePage key={b} id={b} /> : <Venues />; case "academy": return b ? <MasterclassPage key={b} id={b} /> : <Academy />;
    case "communaute": return b ? <MemberPage key={b} id={b} /> : <Community />; case "business": return b ? <OppPage key={b} id={b} /> : <Business />; case "accompagnement": return <Accompany />; case "media": return b ? <ArticlePage key={b} id={b} /> : <Media />; case "espace-partenaire": return <PartnerArea tab={b ?? ""} />; case "villes": return <CityPage key={b} id={b ?? ""} />;
    case "inscription": return <Join />; case "connexion": return <Login />; case "espace-membre": return <MemberArea tab={b ?? ""} sub={c} />; case "admin": return <Admin tab={b ?? ""} sub={c} />;
    case "services": return !b ? <Services /> : b === "demande" ? <RequestPage key={c} preset={c} /> : b === "prestataires" ? <ProviderApply /> : b === "connexion" ? <AgencyLogin /> : <DeptPage key={b} id={b} />;
    case "espace-client": return <ClientArea tab={b ?? ""} sub={c} />; case "espace-prestataire": return <ProviderArea tab={b ?? ""} sub={c} />; case "agence": return <Office tab={b ?? ""} sub={c} />;
    case "mentions-legales": return <Mentions />; case "confidentialite": return <Privacy />; case "cgu": return <Cgu />; case "cgv": return <Cgv />; case "cookies": return <Cookies open={cookies} />;
    default: return <NotFound />;
  }
}

const ServicesSoon = () => <section className="band"><div className="wrap max-w-2xl py-10"><h1 className="h1">Cet espace ouvrira bientôt</h1><p className="mt-4 text-lg">Vous pouvez déjà déposer une demande : un responsable vous répond par e-mail.</p><Go to="/services/demande" className="mt-7">Décrire mon besoin</Go></div></section>;
const SERVICE_NAV: [string, string][] = [["/services", "Services"], ["/services/prestataires", "Prestataires"], ["/", "Le club"]];
/** En-tête propre à l’agence : site commercial, espaces client et prestataire, back-office. */
function AgencyHeader({ path, menu, setMenu }: { path: string; menu: boolean; setMenu: (v: boolean) => void }) {
  useSync(true); const a = useAgency(), { go } = useNav(), role = a.me?.role, home = role === "admin" ? "/agence" : role === "provider" ? "/espace-prestataire" : "/espace-client", office = path.startsWith("/agence");
  return <header className={cx("sticky top-0 z-40 border-b", office ? "on-dark border-paper/15 bg-[#07090F] text-paper" : "border-ink/10 bg-paper")}><div className="mx-auto flex h-[72px] max-w-[1400px] items-center gap-6 px-[max(3vw,16px)]"><A to="/services" aria-label="SUDORA Business Services, accueil" className="flex items-center gap-2.5"><Mark className="size-9" /><span className="leading-none"><span className="block font-display text-[1.35rem] font-medium tracking-[.02em]">SUDORA</span><span className="mt-1 block whitespace-nowrap text-[.8rem] opacity-80">Business Services</span></span></A>
    <nav aria-label="Principale" className="ml-auto hidden items-center gap-6 lg:flex">{SERVICE_NAV.map(([p, l]) => <A key={p} to={p} className={cx("nav-link", office && "hover:!text-ivory")}>{l}</A>)}</nav>
    <div className="ml-auto flex items-center gap-2 lg:ml-2">{role ? <>{!path.startsWith(home) && <Go to={home} small look={office ? "ivory" : "primary"}>{role === "admin" ? "Back-office" : "Mon espace"}</Go>}<Btn look="quiet" className="hidden sm:inline-flex" onClick={async () => { await logout(); go("/services/connexion"); }}>{ACCOUNTS ? "Me déconnecter" : "Changer de compte"}</Btn></> : <>{(!LIVE || ACCOUNTS) && <Go to="/services/connexion" look="quiet" className="hidden sm:inline-flex">Connexion</Go>}<Go to="/services/demande" small look={office ? "ivory" : "primary"}>Décrire mon besoin</Go></>}
      <button type="button" className="grid size-11 place-items-center rounded-full lg:hidden" aria-expanded={menu} aria-controls="menu" aria-label={menu ? "Fermer le menu" : "Ouvrir le menu"} onClick={() => setMenu(!menu)}><svg viewBox="0 0 24 24" className="size-6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">{menu ? <path d="M5 5l14 14M19 5L5 19" /> : <path d="M3 7h18M3 12h18M3 17h18" />}</svg></button></div></div>
    {menu && <nav id="menu" aria-label="Menu" className="max-h-[calc(100dvh-110px)] overflow-y-auto border-t border-ink/10 bg-paper px-5 pb-8 text-ink lg:hidden">{[...SERVICE_NAV, ["/services/demande", "Décrire mon besoin"], ...(LIVE && !ACCOUNTS ? [] : [["/services/connexion", role ? (ACCOUNTS ? "Me déconnecter" : "Changer de compte") : "Connexion"]])].map(([p, l]) => <A key={p} to={p!} onClick={() => { setMenu(false); if (p === "/services/connexion") void logout(); }} className="block border-b border-ink/10 py-3.5 font-display text-xl font-semibold aria-[current=page]:text-azur">{l}</A>)}</nav>}</header>;
}
export function App() {
  const s = useClub(); const { path } = useNav(); const me = current(s); const [menu, setMenu] = useState(false); const [ck, setCk] = useState(false); const [ask, setAsk] = useState<Parameters<typeof Confirm>[0]["ask"]>(null);
  useEffect(() => { setMenu(false); }, [path]);
  const area = me?.role === "admin" ? "/admin" : me?.role === "partner" ? "/espace-partenaire" : "/espace-membre"; const unread = me ? s.notices.filter((n) => n.memberId === me.id && !n.read).length + s.messages.filter((g) => g.to === me.id && !g.read).length : 0;
  const inApp = path.startsWith("/espace-membre") || path.startsWith("/admin") || path.startsWith("/espace-partenaire"); const private2 = ["/espace-client", "/espace-prestataire", "/agence"].some((p) => path.startsWith(p)), agency = private2 || path.startsWith("/services");
  const consent = (v: string) => { try { localStorage.setItem("sudora-consent", v); } catch { /* choix gardé pour cette visite */ } setCk(false); toast("Votre choix est enregistré."); };
  return <>
    <a href="#contenu" onClick={(e) => { e.preventDefault(); document.getElementById("contenu")?.focus(); }} className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-white focus:p-3">Aller au contenu</a>
    {!LIVE && <div className="bg-ivory px-4 py-1.5 text-center text-[.88rem] leading-snug text-night"><strong>Démonstration.</strong> {agency ? "Vos saisies restent dans ce navigateur. Aucun envoi, aucun paiement." : <>Contenus fictifs, aucun paiement réel. <button type="button" className="min-h-6 underline underline-offset-2" onClick={() => setAsk({ title: "Réinitialiser la démonstration ?", body: <p>Vos essais dans ce navigateur sont effacés et les données de départ reviennent.</p>, yes: "Réinitialiser", run: () => { reset(); toast("Démonstration réinitialisée."); } })}>Réinitialiser</button></>}</div>}
    {agency ? <AgencyHeader path={path} menu={menu} setMenu={setMenu} /> : <header className="sticky top-0 z-40 border-b border-ink/10 bg-paper"><div className="mx-auto flex h-[72px] max-w-[1400px] items-center gap-6 px-[max(3vw,16px)]"><A to="/" aria-label="SUDORA, accueil"><Logo /></A>
      <nav aria-label="Principale" className="ml-auto hidden items-center gap-5 xl:flex">{NAV.map(([p, l]) => <A key={p} to={p} className="nav-link">{l}</A>)}</nav>
      <div className="ml-auto flex items-center gap-2 xl:ml-2">{me ? <Go to={area} small className="whitespace-nowrap">{me.role === "admin" ? "Administration" : "Mon espace"}{unread > 0 && <span className="ml-2 grid size-6 place-items-center rounded-full bg-ivory text-xs font-bold text-night" aria-label={`${unread} non lus`}>{unread}</span>}</Go> : LIVE ? <Go to="/fondateurs" small>Me préinscrire</Go> : <><Go to="/connexion" look="quiet" className="hidden sm:inline-flex">Connexion</Go><Go to="/inscription" small>Rejoindre</Go></>}
        <button type="button" className="grid size-11 place-items-center rounded-full hover:bg-sand xl:hidden" aria-expanded={menu} aria-controls="menu" aria-label={menu ? "Fermer le menu" : "Ouvrir le menu"} onClick={() => setMenu(!menu)}><svg viewBox="0 0 24 24" className="size-6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">{menu ? <path d="M5 5l14 14M19 5L5 19" /> : <path d="M3 7h18M3 12h18M3 17h18" />}</svg></button></div></div>
      {menu && <nav id="menu" aria-label="Menu" className="max-h-[calc(100dvh-110px)] overflow-y-auto border-t border-ink/10 bg-paper px-5 pb-8 xl:hidden">{[...NAV, ["/accompagnement", "Se faire accompagner"], ["/lieux", "Lieux"], ["/fondateurs", "Les 50 premiers membres"], ["/ambassadeurs", "Ambassadeurs"]].map(([p, l]) => <A key={p} to={p!} onClick={() => setMenu(false)} className="block border-b border-ink/10 py-3.5 font-display text-xl font-semibold aria-[current=page]:text-azur">{l}</A>)}{!me && !LIVE && <Go to="/connexion" look="line" className="mt-6 w-full">Connexion</Go>}</nav>}</header>}
    <main id="contenu" tabIndex={-1} className="outline-none"><Screen path={path} cookies={() => setCk(true)} /></main>
    {!inApp && !private2 && <footer className="on-dark bg-night text-paper"><div className="band !pb-10"><div className="wrap grid gap-12 lg:grid-cols-[1.4fr_1fr_1fr_1fr]"><div><Logo full line={agency ? "Business Services" : undefined} /><p className="mb-8 mt-5 max-w-[34ch] text-lg">{agency ? "Un interlocuteur, les bonnes compétences, une mission suivie." : "Les rencontres qui font avancer les projets."}</p>{!agency && <Newsletter />}</div>
      {((agency ? [["Services", DEPTS.slice(0, 6).map((d) => [`/services/${d.id}`, d.name])], ["Services, suite", DEPTS.slice(6).map((d) => [`/services/${d.id}`, d.name])], ["L’agence", [["/services/demande", "Décrire mon besoin"], ["/services/prestataires", "Devenir prestataire"], ...(LIVE && !ACCOUNTS ? [] : [["/services/connexion", "Connexion"]]), ["/", "Le club SUDORA"]]]] : [["Les divisions", [["/le-club", "Le club"], ...DIVISIONS.map((d): [string, string] => [d.to, `SUDORA ${d.name}`])]], ["Participer", [["/fondateurs", "Les 50 premiers membres"], ["/ambassadeurs", "Ambassadeurs"], ["/accompagnement", "Se faire accompagner"], ["/lieux", "Lieux"], ["/tarifs", "Tarifs"], ...(LIVE ? [] : [["/espace-partenaire", "Espace partenaire (démo)"], ["/admin", "Administration (démo)"]])]], ["Villes", s.cities.map((c) => [`/villes/${c.id}`, c.name])]]) as [string, [string, string][]][]).map(([t, l]) => <nav key={t} aria-label={t}><h2 className="font-display text-lg font-semibold">{t}</h2><ul className="mt-3">{l.map(([p, x]) => <li key={p}><A to={p} className="inline-block py-1.5 text-paper/85 hover:text-ivory">{x}</A></li>)}</ul></nav>)}</div>
      <div className="wrap mt-12 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-paper/20 pt-6 text-[.92rem] text-paper/80"><span className="flex items-center gap-2"><Mark className="size-5" />Un projet de KREMPF GROUP</span>{[["/mentions-legales", "Mentions légales"], ["/confidentialite", "Confidentialité"], ["/cgu", "CGU"], ["/cgv", "CGV"], ["/cookies", "Cookies"]].map(([p, l]) => <A key={p} to={p!} className="py-1 hover:text-ivory">{l}</A>)}<span>Réseaux sociaux : comptes à venir</span></div></div></footer>}
    {me?.role === "member" && inApp && <nav aria-label="Raccourcis" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-ink/15 bg-white pb-[env(safe-area-inset-bottom,0px)] lg:hidden">{[["/espace-membre", "Accueil"], ["/evenements", "Agenda"], ["/espace-membre/projets", "Projets"], ["/communaute", "Membres"], ["/espace-membre/messages", "Messages"]].map(([p, l]) => <A key={p} to={p!} className={cx("grid min-h-14 place-items-center text-[.84rem] font-semibold aria-[current=page]:bg-night aria-[current=page]:text-ivory")}>{l}</A>)}</nav>}
    <Modal open={ck} onClose={() => setCk(false)} title="Cookies"><p>SUDORA n’utilise que le stockage nécessaire au service. Aucun outil de mesure n’est installé. Vous pouvez indiquer votre préférence pour l’avenir.</p><div className="mt-6 flex flex-wrap gap-3"><Btn look="line" onClick={() => consent("refus")}>Refuser la mesure d’audience</Btn><Btn look="line" onClick={() => consent("accord")}>L’accepter si elle est ajoutée</Btn></div></Modal>
    <Confirm ask={ask} onClose={() => setAsk(null)} /><Toasts /></>;
}
