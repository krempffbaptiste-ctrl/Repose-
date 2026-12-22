/** Version autonome : mêmes écrans que l’application Next, avec une navigation par hash. */
import { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { App } from "../club/app";
import { NavContext } from "../club/nav";
import { known } from "../club/routes";
const enc = (p: string) => p === "/" ? "accueil" : p.slice(1).replaceAll("/", "--");
const dec = () => { const h = location.hash.slice(1); if (!h || h === "accueil") return "/"; const p = "/" + h.replaceAll("--", "/"); return known(p) ? p : "/"; };
function Root() {
  const [path, setPath] = useState(dec);
  useEffect(() => { const f = () => { setPath(dec()); window.scrollTo({ top: 0 }); }; addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); }, []);
  const nav = useMemo(() => ({ path, go: (p: string) => { if (dec() === p) window.scrollTo({ top: 0 }); else location.hash = enc(p); }, href: (p: string) => `#${enc(p)}` }), [path]);
  return <NavContext value={nav}><App /></NavContext>;
}
createRoot(document.getElementById("app")!).render(<Root />);
