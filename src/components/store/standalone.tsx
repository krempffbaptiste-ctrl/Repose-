import { createRoot } from "react-dom/client";
import { useState } from "react";
import store from "@/i18n/messages/store";
import { flatten } from "@/i18n/translate";
import StoreViewer from "./viewer";

/** Entry point of the single-file version (npm run store:standalone): no server, no database, no network. */
function App() {
  const [lang, setLang] = useState<"fr" | "en">(navigator.language.toLowerCase().startsWith("fr") ? "fr" : "en");
  const strings = flatten(store[lang]);
  return (
    <main lang={lang}>
      <header>
        <h1>{strings.title}</h1>
        <div role="group" aria-label="Langue · Language">{(["fr", "en"] as const).map((l) => <button key={l} type="button" aria-pressed={lang === l} onClick={() => setLang(l)}>{l.toUpperCase()}</button>)}</div>
      </header>
      <StoreViewer strings={strings} locale={lang} links={false} capture={window.top === window.self} />
      <p>{strings.concept}</p>
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
