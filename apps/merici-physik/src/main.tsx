// zuerst: Basispfad für fetch (kern/src/basis.ts), bevor anderer Code Anfragen stellt
import "@schule/kern/src/basis";
import React, { useEffect, useState } from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { ErrorBoundary, installGlobalErrorReporting } from "@schule/kern/src/ui/ErrorBoundary";
import { api } from "./api";
import { setFerien } from "@schule/kern/src/shared/schoolcalendar";
import { loadWorkshopBlocks } from "@schule/luecken/src/ui/workshopLoader";
import { loadPublishedContent, watchPublishedContent } from "@schule/luecken/src/ui/entwurf/loader";
import { installScrollFocus } from "@schule/kern/src/ui/scrollFocus";
import "./styles.css";
import "@schule/kern/src/ui/wide.css";
// Meldungen: nach styles.css, weil der Dialog und der Knopf Grundregeln von .dialog und .link-button überschreiben
import "@schule/kern/src/ui/reports.css";
import { profil } from "@schule/kern/src/shared/profil";
import { localAdminPage } from "@schule/kern/src/ui/localAdminPages";
import { setEinheitenAlsBruch } from "@schule/luecken/src/content/math";
import { registerServiceWorker } from "@schule/kern/src/pwa";
// Physik: Einheiten mit Schrägstrich (m/s, km/h) immer als Bruch setzen
setEinheitenAlsBruch(true);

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
      {/* /einrichtung und /verwaltung/anmelden: eigene Seiten ohne die App (kern/src/ui/localAdminPages.tsx) */}
      {localAdminPage(location.pathname) ?? <App />}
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
// veröffentlichte Entwürfe (Kapitel/Übungen): ohne diese Liste bleiben Entwürfe verborgen
void loadPublishedContent();
watchPublishedContent();
// Schulferien aus der Datenbank (Admins pflegen sie): kurz abwarten, damit die erste Anzeige schon stimmt; sonst gelten die eingebauten
const ferienLoaded = api.ferienCalendar().then((list) => { if (Array.isArray(list) && list.length) setFerien(list); }).catch(() => undefined);
// Web-App: Hintergrunddienst aus dem Kern (Mitteilungen)
registerServiceWorker();
void Promise.race([ferienLoaded, new Promise((resolve) => window.setTimeout(resolve, 1200))]).then(render);
