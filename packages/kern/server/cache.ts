// Kurzlebiger Zwischenspeicher für teure Auswertungen (Lernstand, Übersicht, Lob, Challenges, Startseite).
//
// Regeln:
// - Je Datenbank ein Speicher mit Namensräumen (z. B. "ctx", "json"); jeder Eintrag lebt höchstens `ttlMs` (60 s).
// - Jeder Eintrag hängt an Schlagwörtern (Tags): Klasse, Person, "*" (alles). Wer Daten ändert, ruft invalidate() mit dem
//   Tag auf; der Eintrag ist dann sofort ungültig (Versionszähler je Tag, kein Aufräumen nötig).
// - Neue Runde (POST /api/results): afterRoundSaved (challenge/guards.ts) → invalidateUser (Person + ihre Klassen).
// - Alle anderen schreibenden Anfragen (POST/PUT/PATCH/DELETE, Anmeldung, MCP): cacheInvalidation() in app.ts → "*".
//   Ausgenommen sind nur die Kinder-Schnellwege (PUT /api/paused usw., siehe QUIET_WRITES): sie ändern nichts, was die
//   Auswertungen zeigen.
// - Ausgeschaltet (Tests, Entwicklung) rechnet cached() jedes Mal neu: Verhalten wie ohne Zwischenspeicher.

import type { Context, MiddlewareHandler } from "hono";
import { all } from "@app/server/db.ts";
import type { Db } from "@app/server/db.ts";

export const ALL_TAG = "*";
export const classTag = (classId: string) => `class:${classId}`;
export const userTag = (userId: string) => `user:${userId}`;

export const CACHE_TTL_MS = 60_000;

interface Entry { at: number; value: unknown; stamp: [string, number][] }
interface Store { enabled: boolean; ttlMs: number; versions: Map<string, number>; spaces: Map<string, Map<string, Entry>>; swept: Map<string, number> }

const stores = new WeakMap<object, Store>();

function storeOf(db: object): Store {
  let store = stores.get(db);
  if (!store) stores.set(db, (store = { enabled: false, ttlMs: CACHE_TTL_MS, versions: new Map(), spaces: new Map(), swept: new Map() }));
  return store;
}

/** Zwischenspeicher dieser Datenbank ein- bzw. ausschalten (createApp: config.responseCache) */
export function configureCache(db: object, options: { enabled: boolean; ttlMs?: number }): void {
  const store = storeOf(db);
  store.enabled = options.enabled;
  store.ttlMs = options.ttlMs ?? CACHE_TTL_MS;
  if (!options.enabled) store.spaces.clear();
}

export const cacheEnabled = (db: object): boolean => storeOf(db).enabled;

const version = (store: Store, tag: string) => store.versions.get(tag) ?? 0;

/** Stand des Versionszählers eines Tags (für Speicher, die nicht an ALL_TAG hängen, z. B. kennzahlen/speicher.ts) */
export const tagVersion = (db: object, tag: string): number => version(storeOf(db), tag);

/**
 * Wert aus dem Zwischenspeicher oder neu berechnet. `space` trennt Arten von Einträgen (eigene Obergrenze `max`, älteste
 * zuerst verdrängt), `key` unterscheidet Anfragen (Klasse, Zeitraum …), `tags` sagen, wovon der Wert abhängt.
 * Der Wert wird geteilt: nie verändern.
 */
export function cached<T>(db: object, space: string, key: string, tags: readonly string[], compute: () => T, options: { max?: number; nowMs?: number } = {}): T {
  const store = storeOf(db);
  if (!store.enabled) return compute();
  const nowMs = options.nowMs ?? Date.now();
  let entries = store.spaces.get(space);
  if (!entries) store.spaces.set(space, (entries = new Map()));
  const hit = entries.get(key);
  if (hit && nowMs - hit.at >= 0 && nowMs - hit.at < store.ttlMs && hit.stamp.every(([tag, v]) => version(store, tag) === v)) {
    // zuletzt benutzt nach hinten (LRU)
    entries.delete(key);
    entries.set(key, hit);
    return hit.value as T;
  }
  if (hit) entries.delete(key);
  const stamp = [ALL_TAG, ...tags].map((tag) => [tag, version(store, tag)] as [string, number]);
  const value = compute();
  entries.set(key, { at: nowMs, value, stamp });
  const max = options.max ?? 400;
  // abgelaufene Einträge nicht liegen lassen (große Kontexte würden sonst bis zur nächsten Verdrängung Speicher belegen);
  // höchstens alle 5 s je Namensraum durchsehen
  if (entries.size > 1 && nowMs - (store.swept.get(space) ?? 0) >= 5_000) {
    store.swept.set(space, nowMs);
    for (const [k, v] of entries) if (k !== key && nowMs - v.at >= store.ttlMs) entries.delete(k);
  }
  // Obergrenze: die am längsten nicht benutzten zuerst verdrängen (Map behält die Reihenfolge des letzten Zugriffs)
  if (entries.size > max) for (const k of entries.keys()) { if (entries.size <= max) break; if (k !== key) entries.delete(k); }
  return value;
}

/** Schlüssel einer JSON-Antwort (Pfad, Query, Person, Tag) – von cachedJson/cachedJsonAsync und der Vorberechnung gleich benutzt */
export const jsonKey = (path: string, search: string, viewer = "") => `${path}${search}|${viewer}|${new Date().toLocaleDateString("sv-SE")}`;

/** Stand der Versionszähler zu diesen Tags als Text (ändert sich bei jeder Invalidierung) – Schlüssel für Zwischenspeicher im Worker */
export function stampOf(db: object, tags: readonly string[]): string {
  const store = storeOf(db);
  return [ALL_TAG, ...tags].map((tag) => `${tag}=${version(store, tag)}`).join(",");
}

const inflight = new WeakMap<object, Map<string, { stamp: string; promise: Promise<unknown> }>>();

/**
 * Wie cached(), aber die Berechnung ist asynchron (Worker). Gleichzeitige Anfragen mit demselben Schlüssel teilen sich EINE
 * Berechnung – aber nur, solange sich seit ihrem Start nichts geändert hat (stampOf gleich): wer nach einer Änderung fragt,
 * bekommt nie das Ergebnis einer älteren Berechnung. Ein Ergebnis wird nur gemerkt, wenn es beim Eintreffen noch gültig ist.
 */
export function cachedAsync<T>(db: object, space: string, key: string, tags: readonly string[], compute: () => Promise<T>, options: { max?: number } = {}): Promise<T> {
  const store = storeOf(db);
  if (!store.enabled) return compute();
  const nowMs = Date.now();
  const entries = store.spaces.get(space) ?? store.spaces.set(space, new Map()).get(space)!;
  const hit = entries.get(key);
  if (hit && nowMs - hit.at >= 0 && nowMs - hit.at < store.ttlMs && hit.stamp.every(([tag, v]) => version(store, tag) === v)) {
    entries.delete(key);
    entries.set(key, hit);
    return Promise.resolve(hit.value as T);
  }
  const stampText = stampOf(db, tags);
  const flights = inflight.get(db) ?? inflight.set(db, new Map()).get(db)!;
  const flightKey = `${space}|${key}`;
  const running = flights.get(flightKey);
  if (running && running.stamp === stampText) return running.promise as Promise<T>;
  const stamp = [ALL_TAG, ...tags].map((tag) => [tag, version(store, tag)] as [string, number]);
  const promise = compute().then((value) => {
    if (stamp.every(([tag, v]) => version(store, tag) === v)) {
      const list = store.spaces.get(space) ?? store.spaces.set(space, new Map()).get(space)!;
      list.delete(key);
      list.set(key, { at: Date.now(), value, stamp });
      const max = options.max ?? 400;
      if (list.size > max) for (const k of list.keys()) { if (list.size <= max) break; if (k !== key) list.delete(k); }
    }
    return value;
  }).finally(() => { if (flights.get(flightKey)?.promise === promise) flights.delete(flightKey); });
  flights.set(flightKey, { stamp: stampText, promise });
  return promise;
}

/** Einträge mit einem dieser Tags sind ab sofort ungültig */
export function invalidate(db: object, ...tags: string[]): void {
  const store = storeOf(db);
  for (const tag of tags) store.versions.set(tag, version(store, tag) + 1);
}

/** Alles ungültig (jede schreibende Anfrage, die nicht ausdrücklich ausgenommen ist) */
export const invalidateAll = (db: object): void => invalidate(db, ALL_TAG);

/** Klassen einer Person (als Kind oder Lehrkraft) – die Tags, an denen ihre Auswertungen hängen */
export function classTagsOfUser(db: Db, userId: string): string[] {
  return all<{ class_id: string }>(db, "SELECT class_id FROM memberships WHERE user_id = ?", userId).map((row) => classTag(row.class_id));
}

/** Eine Person hat Daten geschrieben (neue Runde): ihre eigenen Einträge und die ihrer Klassen ungültig */
export function invalidateUser(db: Db, userId: string): void {
  const store = storeOf(db);
  if (!store.enabled) return;
  invalidate(db, userTag(userId), ...classTagsOfUser(db, userId));
}

const roundHooks = new WeakMap<object, (userId: string) => void>();
/** Hook nach einer neuen Runde (class-compute.ts: Auswertungen der Klasse im Hintergrund vorrechnen) */
export const onRoundSaved = (db: object, hook: (userId: string) => void): void => { roundHooks.set(db, hook); };
export const emitRoundSaved = (db: object, userId: string): void => { try { roundHooks.get(db)?.(userId); } catch (error) { console.warn("[cache] Vorberechnung:", error); } };

/**
 * Schreibende Anfragen, die den Zwischenspeicher nicht leeren: Pausieren (Zwischenstand der laufenden Runde), Fehlermeldung
 * des Browsers, Merker für gesehene Hinweise. Die Runde selbst (POST /api/results) leert über afterRoundSaved gezielt.
 */
const QUIET_WRITES = [
  /^POST \/api\/results$/,
  /^(PUT|POST|DELETE) \/api\/paused(\/|$)/,
  /^POST \/api\/client-error$/,
  /^PUT \/api\/me\/(tour|tours-seen)$/,
  /^POST \/api\/logout$/,
  // interne Teilaufrufe der Kennzahlen (Personenliste, Drosselung): lesen nur, sie dürfen weder den Speicher der Lehrkraft-Startseite
  // noch die Klassen-Kontexte oder Job-Stempel leeren (sonst leerte jede Klassen- oder Kindansicht alles in jedem beteiligten Fach)
  /^POST \/api\/konto\/kennzahlen\//,
  // fachübergreifende Ansichten (Fach-Pfad und Verwaltung an der Wurzel): Der Antrag „Verknüpfung vorschlagen“, Druck und Gesprächsbogen schreiben nur in
  // die Konto-Tabellen
  /^POST \/api\/(konto|verwaltung)\/uebersicht\//,
];

/**
 * Hono-Middleware: jede andere schreibende Anfrage (und jeder Aufruf unter /auth/) macht den Speicher ungültig – nach der Anfrage
 * (die Sitzung ist dann bekannt): schreibt ein Kind, nur seine eigenen Einträge und die seiner Klassen (ein Kind kann nur eigene
 * Daten und die gemeinsamen Ansichten seiner Klassen ändern), sonst alles (Lehrkraft, Admin, MCP, Anmeldung).
 */
export function cacheInvalidation(db: Db): MiddlewareHandler {
  return async (c, next) => {
    const method = c.req.method;
    const path = c.req.path;
    const flush = (method !== "GET" && method !== "HEAD" && method !== "OPTIONS" || path.startsWith("/auth/")) && !QUIET_WRITES.some((re) => re.test(`${method} ${path}`));
    try {
      await next();
    } finally {
      if (flush) {
        const user = (c as Context & { get(key: string): unknown }).get("user") as { id?: string; role?: string } | undefined;
        if (user?.role === "student" && user.id) invalidateUser(db, user.id);
        else invalidateAll(db);
      }
    }
  };
}

const today = () => new Date().toLocaleDateString("sv-SE");

/**
 * JSON-Antwort einer GET-Anfrage aus dem Zwischenspeicher: der fertige Text wird je Pfad, Query, Tag (und `viewer`, wenn die
 * Antwort von der Person abhängt) gemerkt – nach Rechtepüfung aufrufen, nie davor. Ausgeschaltet: wie c.json.
 * `space`/`max`: Klassen-Auswertungen sind wenige und groß (Standard "json", 150), Antworten je Kind viele und klein ("kid", 3000).
 */
export function cachedJson(c: Context, db: object, tags: readonly string[], compute: () => unknown, viewer = "", space: "json" | "kid" = "json"): Response {
  const url = c.req.url;
  const query = url.indexOf("?");
  const text = cached<string>(db, space, `${c.req.path}${query < 0 ? "" : url.slice(query)}|${viewer}|${today()}`, tags, () => JSON.stringify(compute()), { max: space === "kid" ? KID_MAX : 150 });
  return c.body(text, 200, { "Content-Type": "application/json" });
}

/** Antworten, die nur ein Kind betreffen (Fortschritt, Wochenzeile, Challenges): hängen an ihm und seiner Runde */
export function cachedKidJson(c: Context, db: object, userId: string, compute: () => unknown, extraTags: readonly string[] = []): Response {
  return cachedJson(c, db, [userTag(userId), ...extraTags], compute, userId, "kid");
}

/** so viele Kinder-Einträge höchstens (Schule mit rund 1000 Kindern; je Eintrag wenige KB) */
export const KID_MAX = 3000;

/** Wie cachedJson, aber die Berechnung liefert den fertigen JSON-Text asynchron (Worker, class-compute.ts) */
export async function cachedJsonAsync(c: Context, db: object, tags: readonly string[], computeText: () => Promise<string>, viewer = "", space: "json" | "kid" = "json"): Promise<Response> {
  const url = c.req.url;
  const query = url.indexOf("?");
  const text = await cachedAsync<string>(db, space, jsonKey(c.req.path, query < 0 ? "" : url.slice(query), viewer), tags, computeText, { max: space === "kid" ? KID_MAX : 150 });
  return c.body(text, 200, { "Content-Type": "application/json" });
}
