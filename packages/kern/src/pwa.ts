// Web-App: meldet den Hintergrunddienst aus dem Kern an (packages/kern/server/pwa.ts, GET /sw.js). Nur im gebauten Stand; unter Vite
// liefert der Entwicklungsserver /sw.js nicht aus. Unter einem Basispfad (apps/merici-alle) gilt der Dienst nur für diesen Pfad.
// Danach (verzögert) das Gerät für Mitteilungen beim Server auffrischen (push.ts) und im gemeinsamen Container die offenen Hausaufgaben an
// die Merici-App melden (Zähler am Symbol).

import { BASIS, mitBasis } from "./basis";
import { autoSyncPush, meldeOffenAnMericiApp } from "./push";
import { watchNeueVersion } from "./ui/neueVersion";

export function registerServiceWorker(): void {
  if (!import.meta.env.PROD) return;
  // veralteter Tab nach einem Deploy: lädt sich auf der nächsten Übersichtsseite selbst neu
  watchNeueVersion();
  if (!("serviceWorker" in navigator)) return;
  const register = () => {
    void navigator.serviceWorker.register(mitBasis("/sw.js"), { scope: BASIS + "/" }).catch(() => undefined);
    setTimeout(() => void autoSyncPush(), 8000);
    // Zähler am Symbol der Merici-App (nur im gemeinsamen Container mit deren Abo): beim Start und beim Verlassen der Seite
    if (BASIS) {
      setTimeout(() => void meldeOffenAnMericiApp(), 9000);
      document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") void meldeOffenAnMericiApp(); });
    }
  };
  if (document.readyState === "complete") register();
  else window.addEventListener("load", register, { once: true });
}
