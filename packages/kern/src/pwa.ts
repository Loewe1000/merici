// Web-App: meldet den Hintergrunddienst aus dem Kern an (packages/kern/server/pwa.ts, GET /sw.js). Nur im gebauten Stand; unter Vite
// liefert der Entwicklungsserver /sw.js nicht aus. Unter einem Basispfad (apps/merici-alle) gilt der Dienst nur für diesen Pfad.
// Danach (verzögert) das Gerät für Mitteilungen beim Server auffrischen (push.ts).

import { BASIS, mitBasis } from "./basis";
import { autoSyncPush } from "./push";
import { watchNeueVersion } from "./ui/neueVersion";

export function registerServiceWorker(): void {
  if (!import.meta.env.PROD) return;
  // veralteter Tab nach einem Deploy: lädt sich auf der nächsten Übersichtsseite selbst neu
  watchNeueVersion();
  if (!("serviceWorker" in navigator)) return;
  const register = () => {
    void navigator.serviceWorker.register(mitBasis("/sw.js"), { scope: BASIS + "/" }).catch(() => undefined);
    setTimeout(() => void autoSyncPush(), 8000);
  };
  if (document.readyState === "complete") register();
  else window.addEventListener("load", register, { once: true });
}
