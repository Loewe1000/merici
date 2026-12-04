// Schlüssel für Mitteilungen (VAPID): ohne Zutun. Beim ersten Bedarf erzeugt der Server ein Schlüsselpaar und legt es verschlüsselt
// in der Datenbank ab (meta „push_vapid“, secret-box mit dem Server-Geheimnis); die Sicherung der Datenbank sichert es mit.
// Wer will, gibt die Schlüssel fest in der .env vor (VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, optional VAPID_SUBJECT); die haben Vorrang.
// Admins können Mitteilungen für die ganze Schule ausschalten (meta „push_enabled“ = „0“, Verwaltung → Benachrichtigungen).
//
// Gehen die Schlüssel verloren (neue Datenbank), melden sich die Geräte beim nächsten Öffnen der App selbst neu an (kern/src/push.ts).

import { get, run, type Db } from "@app/server/db.ts";
import { secretBox } from "../secret-box.ts";
import { mailEnv } from "../mail/transport.ts";
import { generateVapidKeys, vapidFromEnv, type VapidKeys } from "./webpush.ts";

const META_KEYS = "push_vapid";
const META_ON = "push_enabled";

const meta = (db: Db, key: string) => get<{ value: string }>(db, "SELECT value FROM meta WHERE key = ?", key)?.value;
const setMeta = (db: Db, key: string, value: string) =>
  run(db, "INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", key, value);

/** Absender-Kennung für die Push-Dienste: die Adresse der App (https), sonst die Absenderadresse der Mails */
function subject(): string {
  const url = process.env.PUBLIC_URL?.trim().replace(/\/+$/, "");
  if (url?.startsWith("https://")) return url;
  const from = mailEnv().from;
  return from.includes("@") ? `mailto:${from}` : "mailto:admin@localhost";
}

type Found = { keys: VapidKeys | null; source: "env" | "datenbank" };
/** je Datenbank (mehrere Fächer in einem Prozess, apps/merici-alle) */
let cached = new WeakMap<Db, Found>();

/** Schlüssel aus der .env oder der Datenbank (beim ersten Mal erzeugt); null nur, wenn sie sich nicht lesen lassen */
export function vapidKeys(db: Db, secret: string): Found {
  const hit = cached.get(db);
  if (hit) return hit;
  const fromEnv = vapidFromEnv(process.env, subject());
  if (fromEnv) { const found: Found = { keys: fromEnv, source: "env" }; cached.set(db, found); return found; }
  const box = secretBox(secret, "push-vapid");
  const stored = meta(db, META_KEYS);
  let pair: { publicKey: string; privateKey: string } | null = null;
  if (stored) {
    try { pair = JSON.parse(box.open(stored) ?? "null"); } catch { pair = null; }
    if (!pair) console.error("[push] Gespeicherte Schlüssel lassen sich nicht öffnen (anderes Server-Geheimnis?). Es werden neue erzeugt; Geräte melden sich neu an.");
  }
  if (!pair) {
    pair = generateVapidKeys();
    setMeta(db, META_KEYS, box.seal(JSON.stringify(pair)));
  }
  const found: Found = { keys: { ...pair, subject: subject() }, source: "datenbank" };
  cached.set(db, found);
  return found;
}

export const pushSwitchedOn = (db: Db): boolean => meta(db, META_ON) !== "0";
export const setPushSwitch = (db: Db, on: boolean): void => { setMeta(db, META_ON, on ? "1" : "0"); };

/** Schlüssel, wenn Mitteilungen an sind; sonst null (dann blendet die App die Schalter aus und nichts wird verschickt) */
export function activePushKeys(db: Db, secret: string): VapidKeys | null {
  return pushSwitchedOn(db) ? vapidKeys(db, secret).keys : null;
}

/** nur für Tests: Merker leeren */
export function resetPushKeyCache(): void { cached = new WeakMap(); }
