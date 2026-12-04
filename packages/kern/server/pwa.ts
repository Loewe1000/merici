// Web-App für alle Fächer: Der Hintergrunddienst (Service Worker) kommt aus dem Kern, nicht aus public/ der Apps. Jede App hängt
// pwaRoutes() in server/app.ts ein; angemeldet wird er in src/main.tsx über registerServiceWorker (kern/src/pwa.ts).
//
// Bewusst ohne Zwischenspeicher: Die App kommt immer frisch vom Server, nach einem Update bleibt kein alter Stand hängen. Aufgaben:
// Mitteilungen (Web-Push) anzeigen und beim Antippen die passende Seite öffnen. Nachricht vom Server (JSON): { title?, body, url?, tag? }

import { Hono } from "hono";
import { profil } from "../src/shared/profil.ts";

export const SERVICE_WORKER_PATH = "/sw.js";

export function serviceWorkerScript(appName: string): string {
  return `// ${appName}: Hintergrunddienst aus packages/kern/server/pwa.ts
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch { data = { body: event.data ? event.data.text() : "" }; }
  event.waitUntil(self.registration.showNotification(data.title || ${JSON.stringify(appName)}, {
    body: data.body || "",
    icon: new URL("icon-192.png", self.registration.scope).href,
    badge: new URL("icon-192.png", self.registration.scope).href,
    tag: data.tag || undefined,
    data: { url: data.url || "/" },
  }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  // Pfade der Nachricht ("/#/…") gelten relativ zum Bereich des Dienstes, damit sie auch unter einem Basispfad (/mathe/) stimmen
  const ziel = String((event.notification.data && event.notification.data.url) || "/");
  const url = new URL(ziel.startsWith("/") && !ziel.startsWith("//") ? "." + ziel : ziel, self.registration.scope).href;
  event.waitUntil((async () => {
    const open = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of open) {
      if (!client.url.startsWith(self.registration.scope)) continue;
      await client.focus();
      if ("navigate" in client) await client.navigate(url).catch(() => undefined);
      return;
    }
    await self.clients.openWindow(url);
  })());
});
`;
}

/** GET /sw.js: immer frisch prüfen (no-cache), sonst greift ein Update erst spät */
export function pwaRoutes(appName: string = profil.name): Hono {
  const script = serviceWorkerScript(appName);
  const routes = new Hono();
  routes.get(SERVICE_WORKER_PATH, (c) => c.body(script, 200, {
    "Content-Type": "text/javascript; charset=utf-8",
    "Cache-Control": "no-cache",
    "Service-Worker-Allowed": "/",
  }));
  return routes;
}
