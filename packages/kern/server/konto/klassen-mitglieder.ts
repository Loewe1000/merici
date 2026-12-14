// Fach-Teil der Rechteprüfung (Plan 8.1, Schritt 5, Übersichten Runde 4, Nr. 1 und 6): Aus der erlaubten Menge von Gruppenschlüsseln bestimmt
// jedes Fach seine eigenen Kinder, über seine eigenen Tabellen (die Fach-Verbindung, nie die eines anderen Fachs, nie konto__*).
//
// Quelle der Mitgliedschaft: nur `memberships.source = 'iserv'`. Das ist die Quelle, die der IServ-Login selbst schreibt und wieder entfernt
// (provisioning.ts). CSV-Mitglieder (Quelle csv) und von Hand zurückgeholte (Quelle manual) zählen weder in die Klassenmenge noch in die
// Anker-Runde und öffnen kein Recht. Sonst könnte eine Lehrkraft mit Bearbeitungsrecht an der Fach-Klasse 7b ein Kind aus 7c per CSV in 7b
// aufnehmen, und die Klassenlehrkraft von 7b sähe es ohne jede Kontrolle durch die Plattform-Admins in allen Fächern. Solche Kinder
// erscheinen höchstens als markierte Zeile „nicht über IServ zugeordnet“ (nichtUeberIserv), ohne Recht und ohne Zahlen.
// Von der Lehrkraft aus der Klasse genommene Kinder (class_removals) zählen nie.
//
// Nur Klassen mit globalem Schlüssel (uuid:, act:) sind Gegenstand: Der Rückfall name: ist nie ankreuzbar (klasse.ts) und fällt hier weg.
// Ohne Laufzeit-Import von @app: die Fach-Tabellen users, classes, memberships, class_removals (und optional user_identities) über die Fach-Verbindung.

import type { DatabaseSync } from "node:sqlite";
import { istAnkreuzbar } from "./klasse.ts";

export interface KlassenKind {
  userId: string;
  name: string;
  /** users.last_login_at (die IServ-Mitgliedschaft ändert sich nur im Login: Alter der Mitgliedschaft, Plan 8.1 Schritt 5) */
  letzteAnmeldung: string | null;
  gruppenKey: string;
}

export interface KlassenMenge {
  /** Kinder der Klassen über IServ, ohne Herausgenommene, je Kind einmal */
  kinder: KlassenKind[];
  /** Kinder in den Fach-Klassen dieser Schlüssel, die NICHT über IServ zugeordnet sind (CSV, von Hand): nur als markierte Zeile, ohne Recht (nur Zahl) */
  nichtUeberIserv: number;
}

const marken = (n: number) => Array(n).fill("?").join(", ");
const nurAnkreuzbare = (g: readonly string[]): string[] => [...new Set(g.filter(istAnkreuzbar))];

function tabelleDa(db: DatabaseSync, name: string): boolean {
  return !!db.prepare("SELECT 1 AS x FROM sqlite_master WHERE type = 'table' AND name = ?").get(name);
}

/** Kinder der Fach-Klassen mit den Schlüsseln `gruppen` (Rolle student, Quelle iserv, ohne class_removals); je Kind einmal */
export function kinderDerKlassen(db: DatabaseSync, gruppen: readonly string[]): KlassenMenge {
  const g = nurAnkreuzbare(gruppen);
  if (!g.length) return { kinder: [], nichtUeberIserv: 0 };
  const entfernt = tabelleDa(db, "class_removals");
  const ohneEntfernte = entfernt ? "AND NOT EXISTS (SELECT 1 FROM class_removals r WHERE r.class_id = m.class_id AND r.user_id = m.user_id)" : "";
  const zeilen = db
    .prepare(
      `SELECT u.id AS id, u.name AS name, u.last_login_at AS last_login_at, c.iserv_key AS key
         FROM memberships m JOIN classes c ON c.id = m.class_id JOIN users u ON u.id = m.user_id
        WHERE m.role = 'student' AND m.source = 'iserv' AND u.role = 'student' AND c.iserv_key IN (${marken(g.length)}) ${ohneEntfernte}
        ORDER BY u.name, u.id`,
    )
    .all(...g) as { id: string; name: string; last_login_at: string | null; key: string }[];
  const sicht = new Map<string, KlassenKind>();
  for (const z of zeilen) if (!sicht.has(z.id)) sicht.set(z.id, { userId: z.id, name: z.name, letzteAnmeldung: z.last_login_at, gruppenKey: z.key });
  const fremd = db
    .prepare(
      `SELECT count(DISTINCT m.user_id) AS n FROM memberships m JOIN classes c ON c.id = m.class_id
        WHERE m.role = 'student' AND m.source <> 'iserv' AND c.iserv_key IN (${marken(g.length)}) ${ohneEntfernte}
          AND m.user_id NOT IN (SELECT m2.user_id FROM memberships m2 JOIN classes c2 ON c2.id = m2.class_id WHERE m2.role = 'student' AND m2.source = 'iserv' AND c2.iserv_key IN (${marken(g.length)}))`,
    )
    .get(...g, ...g) as { n: number };
  return { kinder: [...sicht.values()], nichtUeberIserv: fremd.n };
}

/**
 * Hat diese Fach-Person ihren Zugang über den Umgebungsanbieter? Ja, wenn ihre `sub` kein `sso:`-Präfix trägt und es keine Zeile in
 * user_identities gibt (Regel aus 4.2 Rang 1: Anbieter aus der Verwaltung und legacy zählen nie). So braucht es keine neue Spalte.
 */
export function ueberUmgebungsanbieter(db: DatabaseSync, userId: string): boolean {
  const u = db.prepare("SELECT sub FROM users WHERE id = ?").get(userId) as { sub: string | null } | undefined;
  if (!u) return false;
  if ((u.sub ?? "").startsWith("sso:")) return false;
  if (tabelleDa(db, "user_identities") && db.prepare("SELECT 1 AS x FROM user_identities WHERE user_id = ? LIMIT 1").get(userId)) return false;
  return true;
}

/**
 * Anker-Runde (Plan 8.1 Schritt 5): Ist die eigene Fach-Person `userId` Mitglied (student, Quelle iserv, ohne class_removals) einer Fach-Klasse mit
 * einem Schlüssel aus `gruppen`? Antwort: ja, nein oder keine-daten (die Person gibt es im Fach nicht). Ein Kind zählt nur, wenn es über den
 * Umgebungsanbieter angemeldet ist: Ein Fach-Admin mit eigenem Anbieter und fremder Gruppen-UUID bekommt keinen Anker-Treffer.
 */
export function ankerAntwort(db: DatabaseSync, userId: string | null, gruppen: readonly string[]): "ja" | "nein" | "keine-daten" {
  if (!userId) return "keine-daten";
  const u = db.prepare("SELECT role FROM users WHERE id = ?").get(userId) as { role: string } | undefined;
  if (!u) return "keine-daten";
  const g = nurAnkreuzbare(gruppen);
  if (!g.length || u.role !== "student" || !ueberUmgebungsanbieter(db, userId)) return "nein";
  const ohneEntfernte = tabelleDa(db, "class_removals") ? "AND NOT EXISTS (SELECT 1 FROM class_removals r WHERE r.class_id = m.class_id AND r.user_id = m.user_id)" : "";
  const treffer = db
    .prepare(`SELECT 1 AS x FROM memberships m JOIN classes c ON c.id = m.class_id WHERE m.user_id = ? AND m.role = 'student' AND m.source = 'iserv' AND c.iserv_key IN (${marken(g.length)}) ${ohneEntfernte} LIMIT 1`)
    .get(userId, ...g);
  return treffer ? "ja" : "nein";
}

/**
 * Dauerprüfung der Klassenlehrkraft (Plan 8.1): In welchen der Klassen `gruppen` ist die eigene Fach-Person `userId` jetzt noch Lehrkraft
 * (memberships.role teacher, Quelle iserv)? Jedes Fach meldet das mit seinem Teilaufruf, der Koordinator vereinigt (vereinigeDauerpruefung).
 * Die Mitgliedschaft ändert sich nur im IServ-Login der Lehrkraft: Wer die Gruppe verlässt, verliert das Recht spätestens beim nächsten Login.
 */
export function gruppenMitLehrkraft(db: DatabaseSync, userId: string | null, gruppen: readonly string[]): string[] {
  if (!userId) return [];
  const g = nurAnkreuzbare(gruppen);
  if (!g.length) return [];
  const zeilen = db
    .prepare(`SELECT DISTINCT c.iserv_key AS key FROM memberships m JOIN classes c ON c.id = m.class_id WHERE m.user_id = ? AND m.role = 'teacher' AND m.source = 'iserv' AND c.iserv_key IN (${marken(g.length)})`)
    .all(userId, ...g) as { key: string }[];
  return zeilen.map((z) => z.key).sort();
}

/** Der Koordinator vereinigt die Meldungen aller Fächer: Von den Klassen des Rechts bleiben die, in denen mindestens ein Fach die Lehrkraft noch als Mitglied sieht */
export function vereinigeDauerpruefung(klassen: readonly string[], meldungen: readonly (readonly string[])[]): string[] {
  const bestaetigt = new Set(meldungen.flat());
  return klassen.filter((k) => bestaetigt.has(k));
}

/** Anker-Runde: Das Kind ist für den Klassenweg erlaubt, wenn mindestens ein Fach „ja“ sagt; sonst antwortet der Koordinator dem Browser mit 404 */
export const ankerErlaubt = (antworten: readonly ("ja" | "nein" | "keine-daten")[]): boolean => antworten.includes("ja");
