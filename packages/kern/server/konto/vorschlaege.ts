// Zweifelsfälle und die Sperrliste (konto__verknuepfung_vorschlag, Plan 2.2). Nichts hier verknüpft etwas: Der Login legt höchstens einen
// offenen Vorschlag an, entschieden wird später von Plattform-Admins. Status abgelehnt und getrennt sind eine Sperrliste, die der Login
// beachtet: Ein solches Paar wird nie automatisch (wieder) verknüpft.
//
// Paare sind an Identitätsschlüssel gebunden, nicht an users.id, damit die Sperre auch nach Löschen und Neuanmeldung (neue users.id) greift.
// Schlüssel: „u:<iserv_uuid>“ oder „s:<aussteller>:<sub>“. Der Hash (gesalzener SHA-256 von Fach und Schlüssel, Salz je Installation in
// konto__meta) steht immer daneben, damit die Sperre auch gilt, wenn der Klartext nach dem Löschen einer Fach-Person entfernt ist.

import crypto from "node:crypto";
import { alle, eine, schreibe, type KontoRoh } from "./db.ts";

export type Grund = "mehrere-personen" | "rolle" | "doppelt-im-fach" | "kennung-konflikt";

/** Die Schlüssel einer Fach-Person aus ihrer Identität (uuid zuerst) */
export function schluesselVon(i: { aussteller: string; sub: string; uuid: string | null }): string[] {
  return [...(i.uuid ? [`u:${i.uuid}`] : []), `s:${i.aussteller}:${i.sub}`];
}

export function sperrSalz(roh: KontoRoh): string {
  const salz = eine<{ value: string }>(roh, "SELECT value FROM konto__meta WHERE key = 'sperr_salz'")?.value;
  if (!salz) throw new Error("konto__meta.sperr_salz fehlt");
  return salz;
}

/** Gesalzener Hash von Fach und Schlüssel (Länge der Felder trennt eindeutig) */
export function schluesselHash(salz: string, fach: string, schluessel: string): string {
  return crypto.createHash("sha256").update(`${salz}\0${fach}\0${schluessel}`).digest("hex");
}

interface Seite { fach: string; schluessel: string[] }

/**
 * Steht eines der Schlüsselpaare (ein Schlüssel von a, ein Schlüssel von b) auf der Sperrliste (abgelehnt oder getrennt,
 * nicht verfallen)? Prüft über die Hashes, gilt also für Zeilen mit und ohne Klartext.
 */
export function istGesperrtesPaar(roh: KontoRoh, a: Seite, b: Seite, jetzt: string): boolean {
  const salz = sperrSalz(roh);
  for (const ka of a.schluessel) {
    const ha = schluesselHash(salz, a.fach, ka);
    for (const kb of b.schluessel) {
      const hb = schluesselHash(salz, b.fach, kb);
      const treffer = eine(
        roh,
        `SELECT 1 AS x FROM konto__verknuepfung_vorschlag
          WHERE status IN ('abgelehnt', 'getrennt') AND ((hash_a = ? AND hash_b = ?) OR (hash_a = ? AND hash_b = ?))
            AND (verfaellt_am IS NULL OR verfaellt_am > ?)`,
        ha, hb, hb, ha, jetzt,
      );
      if (treffer) return true;
    }
  }
  return false;
}

export interface VorschlagSeite { fach: string; userId: string | null; schluessel: string | null }

/**
 * Legt einen offenen Zweifelsfall an, wenn es für dasselbe Paar und denselben Grund noch keinen gibt (in irgendeinem Status:
 * ein abgelehnter oder bestätigter Fall wird nicht bei jedem Login neu aufgemacht). Liefert true, wenn einer entstanden ist.
 */
export function legeVorschlagAn(roh: KontoRoh, a: VorschlagSeite, b: VorschlagSeite, grund: Grund, jetzt: string): boolean {
  const gleich = eine(
    roh,
    `SELECT 1 AS x FROM konto__verknuepfung_vorschlag WHERE grund = ?
        AND ((fach_a = ? AND user_a IS ? AND fach_b = ? AND user_b IS ?) OR (fach_a = ? AND user_a IS ? AND fach_b = ? AND user_b IS ?))`,
    grund, a.fach, a.userId, b.fach, b.userId, b.fach, b.userId, a.fach, a.userId,
  );
  if (gleich) return false;
  const salz = sperrSalz(roh);
  const hash = (s: VorschlagSeite) => (s.schluessel ? schluesselHash(salz, s.fach, s.schluessel) : null);
  schreibe(
    roh,
    `INSERT INTO konto__verknuepfung_vorschlag (id, created_at, fach_a, user_a, schluessel_a, fach_b, user_b, schluessel_b, grund, status, hash_a, hash_b)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'offen', ?, ?)`,
    crypto.randomUUID(), jetzt, a.fach, a.userId, a.schluessel, b.fach, b.userId, b.schluessel, grund, hash(a), hash(b),
  );
  return true;
}

/**
 * Trägt eine Sperrmarke ein (abgelehnt oder getrennt) für zwei Schlüssel. Für die Verwaltung (Trennen, Ablehnen); der Login ruft das nie.
 * `verfaellt_am` nur bei Marken gelöschter Kinder.
 */
export function sperrmarkeSetzen(
  roh: KontoRoh,
  a: { fach: string; schluessel: string; userId?: string | null },
  b: { fach: string; schluessel: string; userId?: string | null },
  status: "abgelehnt" | "getrennt",
  opt: { von?: string | null; jetzt?: string; verfaelltAm?: string | null; grund?: string } = {},
) {
  const jetzt = opt.jetzt ?? new Date().toISOString();
  const salz = sperrSalz(roh);
  schreibe(
    roh,
    `INSERT INTO konto__verknuepfung_vorschlag (id, created_at, fach_a, user_a, schluessel_a, fach_b, user_b, schluessel_b, grund, status, entschieden_von, entschieden_am, hash_a, hash_b, verfaellt_am)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    crypto.randomUUID(), jetzt, a.fach, a.userId ?? null, a.schluessel, b.fach, b.userId ?? null, b.schluessel, opt.grund ?? "manuell", status, opt.von ?? null, jetzt,
    schluesselHash(salz, a.fach, a.schluessel), schluesselHash(salz, b.fach, b.schluessel), opt.verfaelltAm ?? null,
  );
}

/**
 * Sperrmarke für ein gelöschtes Kind (Löschkette, Plan 3.6): „getrennt“ zwischen dem Schlüssel der gelöschten Fach-Person und dem einer
 * lebenden anderen Fach-Person derselben Person. Von der gelöschten Seite steht nur der gesalzene Hash in der Zeile (kein users.id, kein
 * Klartext-Schlüssel), die lebende Seite behält ihren Klartext. `verfaelltAm` ist Pflicht: Die Marke ist ein Pseudonym mit eigener Frist.
 */
export function sperrmarkeGeloescht(
  roh: KontoRoh,
  geloescht: { fach: string; schluessel: string },
  lebend: { fach: string; schluessel: string; userId: string },
  opt: { jetzt: string; verfaelltAm: string },
) {
  const salz = sperrSalz(roh);
  schreibe(
    roh,
    `INSERT INTO konto__verknuepfung_vorschlag (id, created_at, fach_a, user_a, schluessel_a, fach_b, user_b, schluessel_b, grund, status, entschieden_von, entschieden_am, hash_a, hash_b, verfaellt_am)
     VALUES (?, ?, ?, NULL, NULL, ?, ?, ?, 'getrennt', 'getrennt', 'loeschkette', ?, ?, ?, ?)`,
    crypto.randomUUID(), opt.jetzt, geloescht.fach, lebend.fach, lebend.userId, lebend.schluessel, opt.jetzt,
    schluesselHash(salz, geloescht.fach, geloescht.schluessel), schluesselHash(salz, lebend.fach, lebend.schluessel), opt.verfaelltAm,
  );
}

/** Zahl der offenen Zweifelsfälle (für Tests und die spätere Verwaltung) */
export function offeneVorschlaege(roh: KontoRoh): number {
  return alle(roh, "SELECT 1 AS x FROM konto__verknuepfung_vorschlag WHERE status = 'offen'").length;
}
