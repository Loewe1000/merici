// Web-App: meldet den Hintergrunddienst aus dem Kern an (packages/kern/server/pwa.ts, GET /sw.js). Nur im gebauten Stand; unter Vite
// liefert der Entwicklungsserver /sw.js nicht aus. Unter einem Basispfad (apps/merici-alle) gilt der Dienst nur für diesen Pfad.

import { BASIS, mitBasis } from "./basis";

export function registerServiceWorker(): void {
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
  const register = () => { void navigator.serviceWorker.register(mitBasis("/sw.js"), { scope: BASIS + "/" }).catch(() => undefined); };
  if (document.readyState === "complete") register();
  else window.addEventListener("load", register, { once: true });
}
