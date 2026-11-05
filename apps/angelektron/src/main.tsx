import React, { useEffect, useState } from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { ErrorBoundary, installGlobalErrorReporting } from "@schule/kern/src/ui/ErrorBoundary";
import { api } from "./api";
import { setFerien } from "@schule/kern/src/shared/schoolcalendar";
import { loadWorkshopBlocks } from "@schule/luecken/src/ui/workshopLoader";
import { installScrollFocus } from "@schule/kern/src/ui/scrollFocus";
import "./styles.css";
import { profil } from "@schule/kern/src/shared/profil";

installGlobalErrorReporting();
const removeScrollFocus = installScrollFocus();
import.meta.hot?.dispose(removeScrollFocus);
migrateStorageKeys();

/** Speicherschlüssel einer früheren Schreibweise (profil.storage.legacyDot) einmalig übernehmen (u. a. noch nicht gesendete Ergebnisse). */
function migrateStorageKeys() {
  const legacy = profil.storage.legacyDot;
  if (!legacy) return;
  try {
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith(legacy + ".")) continue;
      const next = `${profil.storage.dot}.` + key.slice(legacy.length + 1);
      if (localStorage.getItem(next) === null) localStorage.setItem(next, localStorage.getItem(key)!);
      localStorage.removeItem(key);
    }
  } catch { /* Speicher gesperrt – dann gibt es auch nichts zu übernehmen */ }
}

/** Letzte Absicherung: statt weißer Seite eine Meldung; nach einem Seitenwechsel wird neu versucht. */
function Root() {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    const onChange = () => setHash(location.hash);
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return (
    <ErrorBoundary
      where="app"
      resetKey={hash}
      fallback={() => (
        <main className="page narrow crash">
          <h1>Hier ist etwas schiefgelaufen.</h1>
          <p className="muted">Der Fehler wurde gemeldet. Dein bisheriger Stand ist gespeichert.</p>
          <p className="crash-actions">
            <a className="button primary big" href="#/">Zur Startseite</a>
            <button type="button" className="button big" onClick={() => location.reload()}>Neu laden</button>
          </p>
        </main>
      )}
    >
      <App />
    </ErrorBoundary>
  );
}

// Ein Root je Seite (bei Hot-Reload im Entwicklungsmodus würde sonst createRoot ein zweites Mal auf denselben Container laufen)
type RootHost = HTMLElement & { __appRoot?: ReactDOM.Root };
const render = () => {
  const container = document.getElementById("root") as RootHost;
  const root = (container.__appRoot ??= ReactDOM.createRoot(container));
  root.render(
    <React.StrictMode>
      <Root />
    </React.StrictMode>,
  );
};
// Sofort rendern; die freigegebenen Werkstatt-Übungen kommen danach (gemerkter Stand sofort, frischer vom Server) und
// lösen einen neuen Render aus – wo eine Übung noch fehlt, steht „Lädt …“
void loadWorkshopBlocks();
// Schulferien aus der Datenbank (Admins pflegen sie): kurz abwarten, damit die erste Anzeige schon stimmt; sonst gelten die eingebauten
const ferienLoaded = api.ferienCalendar().then((list) => { if (Array.isArray(list) && list.length) setFerien(list); }).catch(() => undefined);
void Promise.race([ferienLoaded, new Promise((resolve) => window.setTimeout(resolve, 1200))]).then(render);
