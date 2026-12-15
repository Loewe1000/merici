// Mitteilungen (Web-Push) neben den E-Mails: Geräte, Einstellung je Art, Warteschlange. Gleiche Arten wie die Mails (MailKind),
// aber ein eigener Schalter je Art: Man wählt „E-Mail“, „Mitteilung“ oder beides. Vorgabe für Mitteilungen: aus.
//
// - push_subscriptions: angemeldete Geräte (Browser) einer Person; ein Gerät, das der Push-Dienst nicht mehr kennt (404/410), fliegt raus.
// - push_prefs: Schalter je Person und Art (fehlt die Zeile: aus).
// - push_queue: Warteschlange mit Wiederholung, wie mail_queue. Ruhezeit 21 bis 7 Uhr (Berlin): Mitteilungen warten bis 7 Uhr.
//
// Mit gemeinsamem Konto (Konto-Schicht und KONTO_SITZUNG=an, Paket 16) zusätzlich: Geräte der Merici-App als Ganzes gehören zur Konto-Person
// und bekommen die Mitteilungen dieses Fachs, wenn es dort gewählt ist (konto/push-konto.ts), und die Einstellung für alle Fächer geht der
// Einstellung im Fach vor (Fach-Abweichung, alle Fächer, push_prefs, Standard). Ohne gemeinsames Konto alles wie vorher. Der Standard der Art kommt mit
// Konto-Schicht und KONTO_VERWALTUNG aus der Schuleinstellung „mitteilungen-standard“ (Paket 17.3, Fach vor alle Fächer), sonst aus.

import { all, get, newId, nowIso, run, type Db } from "@app/server/db.ts";
import { claimKeys } from "../mail/queue.ts";
import { defaultFor, MAIL_USER_SQL, type MailKind, type MailUser } from "../mail/prefs.ts";
import { sendPush, type PushMessage, type VapidKeys } from "./webpush.ts";
import { pushSwitchedOn } from "./keys.ts";
import { pruefeAllePushAbos, pruefePushAbos } from "../konto/push-pruefung.ts";
import { fachPersonenMitKontoAbo, hatKontoAbo, kontoAboErgebnis, kontoAbosFuerVersand, kontoBenachrichtigung, kontoMitteilung, kontoVapid, raeumeKontoAbosAuf, type KontoVersand } from "../konto/push-konto.ts";
import { offeneHausaufgaben } from "./offen.ts";
import { artStandard } from "../konto/schul-einstellung.ts";
import { istDatenbankBesetzt } from "../db-besetzt.ts";
export { ensurePushSchema } from "./schema.ts";

export const QUIET_FROM = 21;
export const QUIET_UNTIL = 7;
const MAX_ATTEMPTS = 5;
const RETRY_BASE_MS = 5 * 60 * 1000;
const DAY = 24 * 60 * 60 * 1000;
/** höchstens so viele Geräte je Person (ältere werden ersetzt) */
const MAX_DEVICES = 8;

// --- Geräte ---------------------------------------------------------------------------------------------------------------

export interface DeviceInput { endpoint: string; p256dh: string; auth: string; device?: string | null }

export function addDevice(db: Db, userId: string, input: DeviceInput): void {
  const at = nowIso();
  // dasselbe Gerät (endpoint) gehört immer der zuletzt angemeldeten Person (geteiltes iPad)
  run(
    db,
    `INSERT INTO push_subscriptions (id, user_id, endpoint, p256dh, auth, device, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(endpoint) DO UPDATE SET user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth, device = excluded.device, created_at = excluded.created_at`,
    newId(), userId, input.endpoint, input.p256dh, input.auth, input.device?.slice(0, 80) ?? null, at,
  );
  const extra = all<{ id: string }>(db, "SELECT id FROM push_subscriptions WHERE user_id = ? ORDER BY created_at DESC LIMIT -1 OFFSET ?", userId, MAX_DEVICES);
  for (const row of extra) run(db, "DELETE FROM push_subscriptions WHERE id = ?", row.id);
}

export function removeDevice(db: Db, userId: string, endpoint: string): void {
  run(db, "DELETE FROM push_subscriptions WHERE user_id = ? AND endpoint = ?", userId, endpoint);
}

/** Beim Abmelden vom Konto: das Gerät soll der nächsten Person auf dem iPad nichts mehr zeigen */
export function removeEndpoint(db: Db, endpoint: string): void {
  run(db, "DELETE FROM push_subscriptions WHERE endpoint = ?", endpoint);
}

export const deviceCount = (db: Db, userId: string): number =>
  get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM push_subscriptions WHERE user_id = ?", userId)?.n ?? 0;

export const hasDevice = (db: Db, userId: string, endpoint: string): boolean =>
  !!get(db, "SELECT 1 AS x FROM push_subscriptions WHERE user_id = ? AND endpoint = ?", userId, endpoint);

// --- Einstellung je Art ---------------------------------------------------------------------------------------------------

/**
 * Mitteilung dieser Art eingeschaltet? Erster Treffer: Einstellung der Konto-Person für dieses Fach, für alle Fächer (nur mit gemeinsamem
 * Konto), sonst push_prefs der Fach-Person, sonst der Standard (aus). Lässt sich die Konto-Ebene nicht lesen, gilt für die Anzeige die
 * Fach-Einstellung; der Versand entscheidet streng (pushEnabledStreng).
 */
export function pushEnabled(db: Db, user: MailUser, kind: MailKind): boolean {
  const wert = pushEnabledOderUnklar(db, user, kind);
  return wert === "unklar" ? pushPrefEnabled(db, user.id, kind) : wert;
}

/** wie pushEnabled, aber „unklar“, wenn die Konto-Ebene nicht lesbar ist (Datenbank besetzt …) */
function pushEnabledOderUnklar(db: Db, user: MailUser, kind: MailKind): boolean | "unklar" {
  if (defaultFor(kind, user) === undefined) return false;
  let konto: boolean | undefined;
  try { konto = kontoBenachrichtigung(db, user.id, kind); }
  catch (error) {
    if (!istDatenbankBesetzt(error)) console.error("[push] Einstellung des Kontos nicht lesbar:", (error as Error).message);
    return "unklar";
  }
  if (konto !== undefined) return konto;
  return pushPrefEnabled(db, user.id, kind);
}

/**
 * Für den Versand: wie pushEnabled, wirft aber, wenn die Konto-Ebene nicht lesbar ist. Sonst bekäme jemand mit „In allen Fächern: aus“ bei
 * besetzter Datenbank doch etwas, weil push_prefs noch „an“ sagt; die Mitteilung bleibt dann liegen (wie bei pruefePushAbos).
 */
export function pushEnabledStreng(db: Db, user: MailUser, kind: MailKind): boolean {
  const wert = pushEnabledOderUnklar(db, user, kind);
  if (wert === "unklar") throw new Error("Einstellung des Kontos nicht lesbar");
  return wert;
}

/**
 * nur die Einstellung im Fach (push_prefs), ohne Konto-Ebene der Person; fehlt die Zeile: der Standard der Art (mitteilungen-standard für alle Fächer
 * oder dieses Fach, Paket 17.3, nur mit Konto-Schicht und KONTO_VERWALTUNG), sonst aus
 */
export const pushPrefEnabled = (db: Db, userId: string, kind: MailKind): boolean => {
  const row = get<{ enabled: number }>(db, "SELECT enabled FROM push_prefs WHERE user_id = ? AND kind = ?", userId, kind);
  return row ? row.enabled === 1 : mitteilungStandard(db, kind);
};

/** Standard einer Art für Personen ohne eigene Wahl: Schuleinstellung (Fach vor alle Fächer), sonst aus */
export const mitteilungStandard = (db: Db, kind: MailKind): boolean => artStandard(db, "mitteilungen-standard", kind) ?? false;

/** Hat die Person ein Gerät der Merici-App mit diesem Fach? Fehler zählen als nein (beim Versand wird ohnehin noch einmal geprüft). */
function kontoGeraet(db: Db, userId: string): boolean {
  try { return hatKontoAbo(db, userId); } catch { return false; }
}

export function setPushPref(db: Db, user: MailUser, kind: MailKind, enabled: boolean): void {
  if (defaultFor(kind, user) === undefined) throw new Error("Diese Benachrichtigung gibt es für dich nicht.");
  run(
    db,
    "INSERT INTO push_prefs (user_id, kind, enabled, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(user_id, kind) DO UPDATE SET enabled = excluded.enabled, updated_at = excluded.updated_at",
    user.id, kind, enabled ? 1 : 0, nowIso(),
  );
}

/** Personen mit eingeschalteter Mitteilung dieser Art und mindestens einem Gerät (keine, wenn die Schule Mitteilungen ausgeschaltet hat) */
export function pushRecipients(db: Db, kind: MailKind, role?: "teacher" | "student"): MailUser[] {
  if (!pushSwitchedOn(db)) return [];
  let mitKonto: string[] = [];
  try { mitKonto = fachPersonenMitKontoAbo(db); }
  catch (error) { if (!istDatenbankBesetzt(error)) console.error("[push] Geräte der Merici-App nicht lesbar:", (error as Error).message); }
  // Kandidaten: ein Gerät im Fach oder eines der Merici-App mit diesem Fach; ob die Art an ist, entscheidet pushEnabled (Konto vor Fach)
  const kandidaten = all<MailUser>(
    db,
    `SELECT ${MAIL_USER_SQL} FROM users u
     WHERE (EXISTS (SELECT 1 FROM push_subscriptions s WHERE s.user_id = u.id)${mitKonto.length ? ` OR u.id IN (${mitKonto.map(() => "?").join(",")})` : ""})${role ? " AND u.role = ?" : ""}`,
    ...mitKonto, ...(role ? [role] : []),
  );
  // unklar (Konto-Ebene nicht lesbar): einreihen, der Versand entscheidet streng
  return kandidaten.filter((user) => pushEnabledOderUnklar(db, user, kind) !== false);
}

// --- Warteschlange --------------------------------------------------------------------------------------------------------

export type PushEnqueueResult = "eingereiht" | "doppelt" | "aus" | "ohne-geraet";

/** Mitteilung einreihen, wenn die Person sie für die Art eingeschaltet und ein Gerät angemeldet hat. Merker wie bei den Mails (eigener Namensraum). */
export function enqueuePush(db: Db, item: { userId: string; kind: MailKind; message: PushMessage; keys?: readonly string[] }, now = new Date()): PushEnqueueResult {
  if (!pushSwitchedOn(db)) return "aus";   // für die Schule ausgeschaltet (Verwaltung)
  const user = get<MailUser>(db, `SELECT ${MAIL_USER_SQL} FROM users u WHERE u.id = ?`, item.userId);
  // unklar (Konto-Ebene nicht lesbar): einreihen, ob sie wirklich rausgeht, entscheidet der Versand streng
  if (!user || pushEnabledOderUnklar(db, user, item.kind) === false) return "aus";
  if (!deviceCount(db, user.id) && !kontoGeraet(db, user.id)) return "ohne-geraet";
  if (item.keys?.length && !claimKeys(db, item.keys.map((key) => `push:${key}`), now)) return "doppelt";
  const at = now.toISOString();
  run(
    db,
    "INSERT INTO push_queue (id, user_id, kind, message_json, created_at, next_try_at) VALUES (?, ?, ?, ?, ?, ?)",
    newId(), user.id, item.kind, JSON.stringify(item.message), at, at,
  );
  return "eingereiht";
}

const berlinHourOf = (d: Date) => Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: "Europe/Berlin" }).format(d));
export const quietHour = (d: Date) => { const h = berlinHourOf(d); return h >= QUIET_FROM || h < QUIET_UNTIL; };

interface QueueRow { id: string; user_id: string; kind: MailKind; message_json: string; attempts: number }
interface DeviceRow { id: string; endpoint: string; p256dh: string; auth: string }

/** Fällige Mitteilungen verschicken; wirft nie. Ohne Schlüssel bleiben sie liegen. In der Ruhezeit wartet alles bis 7 Uhr. */
export async function processPushQueue(db: Db, keys: VapidKeys | null, now = new Date(), batch = 30, send: typeof sendPush = sendPush): Promise<number> {
  if (!keys || quietHour(now)) return 0;
  let rows: QueueRow[];
  try {
    rows = all<QueueRow>(db, "SELECT id, user_id, kind, message_json, attempts FROM push_queue WHERE state = 'wartet' AND next_try_at <= ? ORDER BY next_try_at LIMIT ?", now.toISOString(), batch);
  } catch (error) {
    console.error("[push] Warteschlange nicht lesbar:", (error as Error).message);
    return 0;
  }
  let sent = 0;
  for (const row of rows) {
    // Push-Prüfung (Plan 2.3): Abos vor der Abmelde-Marke und Abos gesperrter Personen fallen weg, bevor etwas gesendet wird.
    // Scheitert die Prüfung, wird nicht gesendet; die Mitteilung bleibt für den nächsten Lauf liegen (fail-closed).
    // Geräte der Merici-App (Paket 16): dieselbe Prüfung für die Konto-Abos (Sperre, Marke), ebenfalls fail-closed
    // Einstellung der Art ebenfalls streng: Ist die Konto-Ebene nicht lesbar, bleibt die Mitteilung liegen
    let erlaubt = true;
    let konto: KontoVersand | null = null;
    let user: MailUser | undefined;
    let an = false;
    try {
      erlaubt = pruefePushAbos(db, row.user_id).erlaubt;
      konto = kontoAbosFuerVersand(db, row.user_id);   // auch bei einer Sperre: räumt dann die Geräte der Merici-App ab
      user = get<MailUser>(db, `SELECT ${MAIL_USER_SQL} FROM users u WHERE u.id = ?`, row.user_id);
      an = !!user && pushEnabledStreng(db, user, row.kind);
    } catch (error) {
      if (!istDatenbankBesetzt(error)) console.error("[push] Prüfung vor dem Versand fehlgeschlagen:", (error as Error).message);
      continue;
    }
    try {
      const devices = all<DeviceRow>(db, "SELECT id, endpoint, p256dh, auth FROM push_subscriptions WHERE user_id = ?", row.user_id);
      const kontoKeys = konto?.abos.length ? kontoVapid() : null;
      const kontoAbos = kontoKeys ? konto!.abos : [];
      if (!erlaubt || !user || !an || (!devices.length && !kontoAbos.length)) {
        run(db, "UPDATE push_queue SET state = 'uebersprungen', done_at = ? WHERE id = ?", nowIso(), row.id);
        continue;
      }
      const message = JSON.parse(row.message_json) as PushMessage;
      let delivered = false, retry = false, lastError = "";
      for (const device of devices) {
        const result = await send(device, message, keys);
        if (result.ok) { delivered = true; run(db, "UPDATE push_subscriptions SET last_ok_at = ? WHERE id = ?", nowIso(), device.id); continue; }
        lastError = `${result.status} ${result.message}`;
        if (result.gone) run(db, "DELETE FROM push_subscriptions WHERE id = ?", device.id);
        else if (result.retry) retry = true;
      }
      if (kontoAbos.length && kontoKeys) {
        // Merici-App: Fach vorn im Titel, Ziel /<fach>/#/…, offene Hausaufgaben für den Zähler am Symbol (nur Kinder)
        const offen = user.role === "student" ? offeneHausaufgaben(db, user.id, now) : null;
        const kontoMessage = kontoMitteilung(konto!.fach, message, offen);
        for (const abo of kontoAbos) {
          const result = await send(abo, kontoMessage, kontoKeys);
          if (result.ok) { delivered = true; kontoAboErgebnis(db, abo.id, "ok"); continue; }
          lastError = `${result.status} ${result.message}`;
          if (result.gone) kontoAboErgebnis(db, abo.id, "weg");
          else if (result.retry) retry = true;
        }
      }
      const attempts = row.attempts + 1;
      if (delivered || !retry || attempts >= MAX_ATTEMPTS) {
        run(db, "UPDATE push_queue SET state = ?, attempts = ?, last_error = ?, done_at = ? WHERE id = ?", delivered ? "gesendet" : "fehler", attempts, delivered ? null : lastError.slice(0, 300), nowIso(), row.id);
        if (delivered) sent += 1;
        else console.warn(`[push] Nicht zugestellt (${row.kind}): ${lastError}`);
      } else {
        const next = new Date(now.getTime() + RETRY_BASE_MS * 2 ** (attempts - 1)).toISOString();
        run(db, "UPDATE push_queue SET attempts = ?, last_error = ?, next_try_at = ? WHERE id = ?", attempts, lastError.slice(0, 300), next, row.id);
      }
    } catch (error) {
      console.error("[push] Versand:", (error as Error).message);
      try { run(db, "UPDATE push_queue SET state = 'fehler', attempts = attempts + 1, last_error = ?, done_at = ? WHERE id = ?", String((error as Error).message).slice(0, 300), nowIso(), row.id); }
      catch { /* nichts mehr zu tun */ }
    }
  }
  return sent;
}

/** Aufräumen: erledigte Mitteilungen nach 14 Tagen, Geräte ohne Zustellung seit 120 Tagen */
export function purgePush(db: Db, now = new Date()): void {
  run(db, "DELETE FROM push_queue WHERE done_at IS NOT NULL AND done_at < ?", new Date(now.getTime() - 14 * DAY).toISOString());
  run(db, "DELETE FROM push_subscriptions WHERE COALESCE(last_ok_at, created_at) < ?", new Date(now.getTime() - 120 * DAY).toISOString());
  pruefeAllePushAbos(db);   // Abos vor einer Abmeldung und Abos gesperrter Personen (nur mit laufender Konto-Schicht)
  raeumeKontoAbosAuf(db, now);   // Geräte der Merici-App: veraltet, gesperrt, vor der Abmelde-Marke
}
