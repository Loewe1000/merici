// Warteschlange in der Datenbank: Mails werden erst gespeichert und dann verschickt. Ein Neustart verliert nichts; scheitert
// der Versand, kommt ein neuer Versuch (5, 10, 20, 40, 80 Minuten), nach 6 Versuchen bleibt die Mail als „fehler“ liegen.
// Vor dem Versand wird die Einstellung noch einmal geprüft (abbestellt = übersprungen).

import { all, get, newId, nowIso, run, type Db } from "@app/server/db.ts";
import { appIconAttachments } from "./appicon.ts";
import { addressOf, mailEnabled, MAIL_USER_SQL, type MailKind, type MailUser } from "./prefs.ts";
import { maskAddress, type MailTransport } from "./transport.ts";

export const MAX_ATTEMPTS = 6;
const RETRY_BASE_MS = 5 * 60 * 1000;
const DAY = 24 * 60 * 60 * 1000;

export interface NewMail {
  userId: string;
  kind: MailKind;
  subject: string;
  text: string;
  html: string;
  headers?: Record<string, string>;
  /** Merker gegen doppelten Versand; sind alle schon vergeben, wird nichts eingereiht */
  keys?: readonly string[];
}

export type EnqueueResult = "eingereiht" | "doppelt" | "aus" | "ohne-adresse";

/** Merker vergeben; true, wenn mindestens einer neu war */
export function claimKeys(db: Db, keys: readonly string[], now = new Date()): boolean {
  let fresh = false;
  for (const key of keys) {
    if (Number(run(db, "INSERT OR IGNORE INTO mail_keys (key, created_at) VALUES (?, ?)", key, now.toISOString()).changes) > 0) fresh = true;
  }
  return fresh;
}

export const keyTaken = (db: Db, key: string) => !!get(db, "SELECT 1 AS x FROM mail_keys WHERE key = ?", key);

/** Mail einreihen, wenn die Person die Art eingeschaltet und eine Adresse hat */
export function enqueueMail(db: Db, mail: NewMail, now = new Date()): EnqueueResult {
  if (mail.keys?.length && !claimKeys(db, mail.keys, now)) return "doppelt";
  const user = get<MailUser>(db, `SELECT ${MAIL_USER_SQL} FROM users u WHERE u.id = ?`, mail.userId);
  if (!user || !mailEnabled(db, user, mail.kind)) return "aus";
  const to = addressOf(db, user.id);
  if (!to) return "ohne-adresse";
  const at = now.toISOString();
  run(
    db,
    `INSERT INTO mail_queue (id, user_id, kind, to_addr, subject, body_text, body_html, headers_json, created_at, next_try_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    newId(), user.id, mail.kind, to, mail.subject, mail.text, mail.html, mail.headers ? JSON.stringify(mail.headers) : null, at, at,
  );
  return "eingereiht";
}

interface QueueRow {
  id: string; user_id: string | null; kind: MailKind; to_addr: string; subject: string; body_text: string; body_html: string;
  headers_json: string | null; attempts: number;
}

/** Fällige Mails verschicken (höchstens `batch`); wirft nie. Liefert die Zahl der verschickten Mails. */
export async function processQueue(db: Db, transport: MailTransport, now = new Date(), batch = 20): Promise<number> {
  let rows: QueueRow[];
  try {
    rows = all<QueueRow>(db, "SELECT * FROM mail_queue WHERE state = 'wartet' AND next_try_at <= ? ORDER BY next_try_at LIMIT ?", now.toISOString(), batch);
  } catch (error) {
    console.error("[mail] Warteschlange nicht lesbar:", (error as Error).message);
    return 0;
  }
  let sent = 0;
  for (const row of rows) {
    try {
      const user = row.user_id ? get<MailUser>(db, `SELECT ${MAIL_USER_SQL} FROM users u WHERE u.id = ?`, row.user_id) : undefined;
      if (!user || !mailEnabled(db, user, row.kind)) {
        run(db, "UPDATE mail_queue SET state = 'uebersprungen', done_at = ? WHERE id = ?", nowIso(), row.id);
        continue;
      }
      await transport.send({
        to: row.to_addr, subject: row.subject, text: row.body_text, html: row.body_html,
        headers: row.headers_json ? (JSON.parse(row.headers_json) as Record<string, string>) : undefined,
        attachments: appIconAttachments(row.body_html),
      });
      run(db, "UPDATE mail_queue SET state = ?, attempts = attempts + 1, last_error = NULL, done_at = ? WHERE id = ?", transport.live ? "gesendet" : "probelauf", nowIso(), row.id);
      sent += 1;
    } catch (error) {
      const attempts = row.attempts + 1;
      const message = String((error as Error)?.message ?? error).slice(0, 300);
      try {
        if (attempts >= MAX_ATTEMPTS) {
          run(db, "UPDATE mail_queue SET state = 'fehler', attempts = ?, last_error = ?, done_at = ? WHERE id = ?", attempts, message, nowIso(), row.id);
          console.error(`[mail] Aufgegeben nach ${attempts} Versuchen (an ${maskAddress(row.to_addr)}): ${message}`);
        } else {
          const next = new Date(now.getTime() + RETRY_BASE_MS * 2 ** (attempts - 1)).toISOString();
          run(db, "UPDATE mail_queue SET attempts = ?, last_error = ?, next_try_at = ? WHERE id = ?", attempts, message, next, row.id);
          console.warn(`[mail] Versand fehlgeschlagen (Versuch ${attempts}, an ${maskAddress(row.to_addr)}), neuer Versuch ${next}: ${message}`);
        }
      } catch (inner) {
        console.error("[mail] Fehler beim Merken des Fehlversuchs:", (inner as Error).message);
      }
    }
  }
  return sent;
}

/** Aufräumen: erledigte Mails nach 30 Tagen, Merker nach 90 Tagen */
export function purgeMail(db: Db, now = new Date()): void {
  run(db, "DELETE FROM mail_queue WHERE done_at IS NOT NULL AND done_at < ?", new Date(now.getTime() - 30 * DAY).toISOString());
  run(db, "DELETE FROM mail_keys WHERE created_at < ?", new Date(now.getTime() - 90 * DAY).toISOString());
}
