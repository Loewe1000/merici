// Aufrufe der KI-Freitext-Routen (Typen: src/shared/api-types.ts). Eigene Datei neben api.ts. Fehler und fehlende Routen
// werfen nie: der Aufrufer bekommt null und fällt auf „Noch offen“ bzw. die Liste zurück.
import { userHeaders } from "./api";
import type { KiSatzAnfrage, KiSatzAntwort, KiStatus, KiUrteilAnfrage, KiUrteilAntwort } from "./shared/ki-types";
import { KI_GESAMT_MAX_MS } from "./shared/api-types";

/** Zeit, nach der wir nicht mehr warten: der Server begrenzt den ganzen Weg (Hauptanbieter plus Ersatz) auf KI_GESAMT_MAX_MS, dazu etwas Luft */
export const KI_WARTEZEIT_MS = KI_GESAMT_MAX_MS + 5000;

async function holen<T>(method: "GET" | "POST", path: string, body?: unknown, wartezeit = KI_WARTEZEIT_MS): Promise<T | null> {
  const abbruch = new AbortController();
  const timer = setTimeout(() => abbruch.abort(), wartezeit);
  try {
    const antwort = await fetch(path, {
      method,
      credentials: "same-origin",
      signal: abbruch.signal,
      headers: body === undefined ? { Accept: "application/json", ...userHeaders() } : { Accept: "application/json", "Content-Type": "application/json", ...userHeaders() },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!antwort.ok || !(antwort.headers.get("content-type") ?? "").includes("application/json")) return null;
    return (await antwort.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** GET /api/ki/status; null = nicht erreichbar */
export const kiStatus = (): Promise<KiStatus | null> => holen<KiStatus>("GET", "/api/ki/status", undefined, 4000);

/** POST /api/ki/urteil; null = Fehler, Zeitüberschreitung oder keine Verbindung (Urteil bleibt offen) */
export const kiUrteil = (anfrage: KiUrteilAnfrage): Promise<KiUrteilAntwort | null> =>
  typeof navigator !== "undefined" && navigator.onLine === false ? Promise.resolve(null) : holen<KiUrteilAntwort>("POST", "/api/ki/urteil", anfrage);

/** POST /api/ki/satz (A und B); null = Fehler, Zeitüberschreitung oder keine Verbindung (das Kind bekommt gleich den Rückfall mit Satzbausteinen) */
export const kiSatz = (anfrage: KiSatzAnfrage): Promise<KiSatzAntwort | null> =>
  typeof navigator !== "undefined" && navigator.onLine === false ? Promise.resolve(null) : holen<KiSatzAntwort>("POST", "/api/ki/satz", anfrage);
