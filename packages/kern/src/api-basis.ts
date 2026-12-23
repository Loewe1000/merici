// Gemeinsamer Kern der typisierten fetch-Clients (früher vierfach kopiert in apps/*/src/api.ts): Fehlerklasse, Anfrage mit
// Sitzungs-Epoche und X-MM-User, Fehlerübersetzung, Zustand „Konto-Sitzung ohne Zuordnung“ (no-assignment), Konto-Anfragen.
// Die Apps behalten ihr `api`-Objekt mit den fachlichen Aufrufen und reichen diese Namen wieder aus.
import type { KeineZuordnung, KontoFach, KontoMe } from "./shared/konto-types";
import { profil } from "./shared/profil";
import { setzeStartUrl } from "./shared/start";

/** Fehler aus der API mit deutscher, anzeigbarer Meldung. */
export class ApiError extends Error {
  /** HTTP-Status, 0 = keine Verbindung */
  status: number;
  /** Server nicht erreichbar (Netzwerkfehler oder Proxy ohne Server dahinter) */
  offline: boolean;
  /** JSON-Body der Fehlerantwort (neben `error` z. B. `conflict` bei Versionskonflikten der Werkstatt) */
  body?: Record<string, unknown>;

  constructor(message: string, status: number, offline = false, body?: Record<string, unknown>) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.offline = offline;
    this.body = body;
  }
}

export const OFFLINE_MESSAGE = `Der ${profil.name}-Server ist gerade nicht erreichbar. Prüfe die Internetverbindung und versuch es gleich nochmal.`;

/** Link für die Anmeldung über IServ (normaler Seitenwechsel, kein fetch). */
export const ISERV_LOGIN_URL = "/auth/iserv/login";

let unauthorizedHandler: ((code?: string) => void) | null = null;
/** 404 ohne Meldung des Servers: nur die Sprach-Apps hören darauf (Fächer nur für Plattform-Admins, packages/sprachen/src/ui/gesperrt.ts) */
let nichtGefundenHandler: (() => void) | null = null;
export function setNichtGefundenHandler(handler: (() => void) | null) { nichtGefundenHandler = handler; }
/** Testmodus (nur Mathe): Server 423 „exam-active“ → die Testseite übernimmt */
let examActiveHandler: ((examId: string) => void) | null = null;
export function setExamActiveHandler(handler: ((examId: string) => void) | null) { examActiveHandler = handler; }

/**
 * Sitzungs-Epoche: steigt bei Abmelden, Anmelden und abgelaufener Sitzung. Hintergrund-Sendungen (Pause sichern,
 * liegengebliebene Ergebnisse) merken sich die Epoche beim Start und hören auf, sobald sie wechselt – sonst könnten
 * Daten eines Kindes mit dem Cookie des nächsten Kindes gesendet werden (gemeinsamer Schul-PC).
 */
let sessionEpoch = 0;
/** Person dieses Tabs: geht bei ändernden Anfragen als X-MM-User mit (der Server lehnt ab, wenn die Sitzung inzwischen einer anderen Person gehört) */
let requestUser: string | null = null;
const requestUserListeners = new Set<() => void>();
export function setRequestUser(id: string | null) {
  if (id === requestUser) return;
  requestUser = id;
  // setRequestUser läuft beim Rendern der App: die Hörer erst danach benachrichtigen (kein Zustandswechsel mitten im Rendern)
  queueMicrotask(() => { for (const listener of requestUserListeners) listener(); });
}
export const currentRequestUser = () => requestUser;
/** Nutzerwechsel melden (Anmelden, Abmelden, anderes Kind am selben Gerät); liefert die Abmeldung. Für useSyncExternalStore. */
export function onRequestUserChange(listener: () => void): () => void {
  requestUserListeners.add(listener);
  return () => { requestUserListeners.delete(listener); };
}
/** Kopfzeilen für ändernde Anfragen im Namen von `user` */
export function userHeaders(user: string | null = requestUser): Record<string, string> { return user ? { "X-MM-User": user } : {}; }
export const currentSessionEpoch = () => sessionEpoch;
export function bumpSessionEpoch() { sessionEpoch += 1; }

/**
 * Handler für 401; `code` aus der Server-Antwort: "other-account" (anderes Konto am Gerät), "signed-out" oder "no-assignment". Vom Wächter der Anmeldung
 * (ui/leerlauf.ts, Paket 19): "leerlauf" (Inaktivität) und "abgemeldet" (in einem anderen Tab oder Fach abgemeldet).
 */
export function setUnauthorizedHandler(handler: ((code?: string) => void) | null) {
  unauthorizedHandler = handler;
}

/** Die Anmeldung dieses Tabs gilt nicht mehr (Wächter, Paket 19): derselbe Weg wie ein 401 */
export function meldeSitzungsende(code: "leerlauf" | "abgemeldet" | "other-account") {
  bumpSessionEpoch();
  unauthorizedHandler?.(code);
}

export type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
export interface RequestOptions { quiet401?: boolean; cache?: RequestCache; signal?: AbortSignal; asUser?: string; headers?: Record<string, string> }

export async function request<T>(method: Method, path: string, body?: unknown, options: RequestOptions = {}): Promise<T> {
  const who = path === "/api/me" || path === "/api/config" ? {} : userHeaders(options.asUser ?? requestUser);
  let response: Response;
  try {
    response = await fetch(path, {
      method,
      credentials: "same-origin",
      cache: options.cache,
      signal: options.signal,
      headers: body === undefined ? { Accept: "application/json", ...who, ...options.headers } : { Accept: "application/json", "Content-Type": "application/json", ...who, ...options.headers },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (error) {
    // vom Aufrufer abgebrochen (AbortController): kein „Server nicht erreichbar“
    if (options.signal?.aborted || (error as Error)?.name === "AbortError") throw new DOMException("Abgebrochen", "AbortError");
    throw new ApiError(OFFLINE_MESSAGE, 0, true);
  }

  const isJson = (response.headers.get("content-type") ?? "").includes("application/json");
  let data: unknown = null;
  if (isJson) {
    try { data = await response.json(); } catch { data = null; }
  }

  if (response.ok) {
    if (!isJson) throw new ApiError(OFFLINE_MESSAGE, response.status, true);
    return data as T;
  }
  throw responseError(response, data, options.quiet401);
}

/** Fehlerantwort (Status + JSON) in einen ApiError übersetzen; 401 meldet die abgelaufene Sitzung */
export function responseError(response: Response, data: unknown, quiet401?: boolean): ApiError {
  if (response.status === 401) bumpSessionEpoch();
  const serverMessage = data && typeof data === "object" && "error" in data && typeof (data as { error: unknown }).error === "string"
    ? (data as { error: string }).error
    : null;
  const serverCode = data && typeof data === "object" && "code" in data && typeof (data as { code: unknown }).code === "string" ? (data as { code: string }).code : undefined;
  if (response.status === 401 && !quiet401) unauthorizedHandler?.(serverCode);
  // Testmodus: ein offener Test sperrt alles andere (Server 423) – die Testseite übernimmt
  if (response.status === 423 && serverCode === "exam-active" && typeof (data as { examId?: unknown } | null)?.examId === "string") examActiveHandler?.((data as { examId: string }).examId);

  if (serverMessage) return new ApiError(serverMessage, response.status, false, data as Record<string, unknown>);
  if (response.status === 404) nichtGefundenHandler?.();
  // Kein JSON-Fehler: z. B. der Vite-Proxy antwortet mit 500/502, wenn der Server nicht läuft.
  if (response.status >= 500 || response.status === 404) return new ApiError(OFFLINE_MESSAGE, response.status, true);
  if (response.status === 401) return new ApiError("Du bist nicht mehr angemeldet. Bitte melde dich neu an.", 401);
  if (response.status === 403) return new ApiError("Dafür fehlt dir die Berechtigung.", 403);
  return new ApiError(`Da ist etwas schiefgelaufen (Fehler ${response.status}).`, response.status);
}

/** Einfache Anfragen für Module mit eigenem Vertrag (z. B. Lernstand, packages/kern/src/ui/lernstand/api.ts) */
export const apiRequest = <T,>(method: Method, path: string, body?: unknown, options?: RequestOptions) => request<T>(method, path, body, options);

// ---- Konto: Zustand „Konto-Sitzung ohne Zuordnung“ (/api/me bleibt 401, Code no-assignment, Plan 3.5) ----

/** Fächer der Person, wenn /api/me zuletzt 401 mit Code no-assignment lieferte; sonst null */
let keineZuordnung: KontoFach[] | null = null;
const zuordnungHoerer = new Set<() => void>();
export const aktuelleKeineZuordnung = () => keineZuordnung;
export function onKeineZuordnung(listener: () => void): () => void {
  zuordnungHoerer.add(listener);
  return () => { zuordnungHoerer.delete(listener); };
}
export function setzeKeineZuordnung(faecher: KontoFach[] | null) {
  if (faecher === keineZuordnung) return;
  keineZuordnung = faecher;
  for (const h of zuordnungHoerer) h();
}

/** Aus einer 401-Antwort von /api/me die Fächerliste lesen (nur bei Code no-assignment), sonst null */
export function faecherAusKeineZuordnung(body: Record<string, unknown> | undefined): KontoFach[] | null {
  if (!body || body.code !== "no-assignment" || !Array.isArray(body.faecher)) return null;
  return (body as unknown as KeineZuordnung).faecher.filter((f) => f && typeof f.fach === "string" && typeof f.pfad === "string");
}

/** Endete die Anmeldung dieses Browsers durch Inaktivität (zuletzt 401 von /api/me mit Code leerlauf, Paket 19)? Dann zeigt die Anmeldeseite den Hinweis. */
let abgelaufenDurchLeerlauf = false;
export const endeteDurchLeerlauf = () => abgelaufenDurchLeerlauf;

/**
 * GET /api/me: die angemeldete Person oder null. Bei 401 mit Code no-assignment merkt sich der Client die Fächerliste
 * (aktuelleKeineZuordnung), die Anmeldeseite zeigt dann „Fach öffnen“ statt „Mit IServ anmelden“. Alte Tabs sehen weiter nur das 401.
 */
export async function meLaden<U>(): Promise<U | null> {
  try {
    const user = await request<U>("GET", "/api/me", undefined, { quiet401: true });
    setzeKeineZuordnung(null);
    abgelaufenDurchLeerlauf = false;
    return user;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      abgelaufenDurchLeerlauf = error.body?.code === "leerlauf";
      setzeKeineZuordnung(faecherAusKeineZuordnung(error.body));
      return null;
    }
    throw error;
  }
}

/** GET /api/konto/me: Anmeldezustand und Fächer ohne Fachdaten */
export const kontoMeLaden = () => request<KontoMe>("GET", "/api/konto/me", undefined, { cache: "no-store" });
/** „Abmelden überall“: alle Konto-Sitzungen der Person weg; danach ist dieser Browser in keinem Fach mehr angemeldet */
export const abmeldenUeberall = () => request<{ ok: true }>("POST", "/api/konto/abmelden-ueberall");

/** Start der stillen Anmeldung (Klick auf „Fach öffnen“): fetch-POST mit JSON, Antwort { url } (Plan 2.4, serverseitig Paket 7a) */
export const STILLE_ANMELDUNG_PFAD = "/auth/iserv/stille-anmeldung";
export async function starteStilleAnmeldung(): Promise<string | null> {
  try {
    const antwort = await request<{ url?: unknown }>("POST", STILLE_ANMELDUNG_PFAD, {}, { quiet401: true });
    return typeof antwort.url === "string" && /^https?:\/\//.test(antwort.url) ? antwort.url : null;
  } catch {
    // Server kennt den Weg (noch) nicht oder lehnt ab: normaler Klick auf „Mit IServ anmelden“
    return null;
  }
}

// ---- Konfiguration zur Laufzeit (GET /api/config): Konto-Sitzung und START_URL ----

let kontoSitzungAn = false;
let kontoUebersichtAn = false;
/** Nimmt dieses Fach Konto-Sitzungen an (Konfiguration geladen)? Dann zeigt das Kontomenü „Mein Konto“. */
export const kontoSitzungAktiv = () => kontoSitzungAn;
/** Ist die Klassenleitung (KONTO_UEBERSICHT) eingeschaltet? Dann zeigt „Mein Konto“ den Abschnitt für Klassenlehrkräfte und die Verwaltung die Klassenleitungen. */
export const kontoUebersichtAktiv = () => kontoUebersichtAn;

let leerlaufMin = 0;
/** Frist für das Abmelden nach Inaktivität in Minuten (KONTO_LEERLAUF_MINUTEN, Paket 19), 0 = keine: dann auch kein Haken und keine Warnung */
export const leerlaufMinuten = () => leerlaufMin;

let verwaltungAn = false;
/** Gibt es die fachunabhängige Verwaltung (KONTO_VERWALTUNG, nur mit Konto-Sitzung in diesem Fach)? Dann leiten alte Adressen dorthin um (Paket 17). */
export const verwaltungAktiv = () => verwaltungAn;
/** Ereignis nach dem Laden der Konfiguration (für Umleitungen, die von ihr abhängen) */
export const KONFIG_GELADEN = "merici-konfig-geladen";

/** GET /api/config; merkt sich kontoSitzung und startUrl (die Startseite der Fächer gilt zur Laufzeit statt zur Bauzeit) */
export async function configLaden<C extends { kontoSitzung?: boolean; kontoUebersicht?: boolean; verwaltung?: boolean; leerlaufMinuten?: number; startUrl?: string }>(): Promise<C> {
  const config = await request<C>("GET", "/api/config");
  kontoSitzungAn = config.kontoSitzung === true;
  kontoUebersichtAn = config.kontoUebersicht === true;
  verwaltungAn = config.verwaltung === true;
  leerlaufMin = config.kontoSitzung === true && typeof config.leerlaufMinuten === "number" && config.leerlaufMinuten > 0 ? config.leerlaufMinuten : 0;
  setzeStartUrl(config.startUrl);
  if (typeof window !== "undefined" && typeof window.dispatchEvent === "function") window.dispatchEvent(new Event(KONFIG_GELADEN));
  return config;
}
