// Löschfrist für Konten von Kindern (Datenschutz): Wer die Schule verlassen hat, meldet sich nicht mehr an. Nach KINDER_LOESCHEN_TAGE ohne
// Aktivität löscht der stündliche Hausputz das Konto samt Ergebnissen, Lernstand und Protokollen (deleteStudent, mit der Löschkette des Kontos).
//
//   KINDER_LOESCHEN_TAGE         ganze Zahl ab 180. Leer oder 0: aus (Standard). Ein ungültiger Wert löscht nichts und steht beim Start im Protokoll.
//   KINDER_LOESCHEN_NUR_ZAEHLEN  Probelauf: nennt nur die Zahl der fälligen Konten, löscht nichts. Jeder Wert außer aus, nein, false und 0 zählt nur.
//
// Aktivität ist der späteste Zeitpunkt aus Anlegen des Kontos, letzter Anmeldung, Verlängerung einer Sitzung und letztem Ergebnis. Lehrkräfte und
// Demo-Kinder sind ausgenommen. Höchstens JE_LAUF Konten je Lauf. Im Protokoll stehen nur Zahlen, nie Namen.

import { all, type Db } from "@app/server/db.ts";
import { deleteStudent } from "./class-members.ts";

type Umgebung = Record<string, string | undefined>;

const TAG = 24 * 60 * 60 * 1000;
export const MINDEST_TAGE = 180;
export const JE_LAUF = 25;

export interface KinderFrist { tage: number; nurZaehlen: boolean; ungueltig: boolean }

export function kinderFrist(env: Umgebung = process.env): KinderFrist {
  const roh = (env.KINDER_LOESCHEN_TAGE ?? "").trim();
  const wert = /^\d{1,5}$/.test(roh) ? Number(roh) : NaN;
  const zaehlen = (env.KINDER_LOESCHEN_NUR_ZAEHLEN ?? "").trim().toLowerCase();
  const nurZaehlen = !["", "aus", "nein", "false", "0"].includes(zaehlen);
  if (roh === "" || wert === 0) return { tage: 0, nurZaehlen, ungueltig: false };
  return wert >= MINDEST_TAGE ? { tage: wert, nurZaehlen, ungueltig: false } : { tage: 0, nurZaehlen, ungueltig: true };
}

/** ids der Kinder ohne Aktivität seit `tage` Tagen, die am längsten inaktiven zuerst */
export function inaktiveKinder(db: Db, tage: number, jetzt = Date.now()): string[] {
  const grenze = new Date(jetzt - tage * TAG).toISOString();
  return all<{ id: string }>(
    db,
    `SELECT id FROM (
       SELECT u.id, MAX(u.created_at, COALESCE(u.last_login_at, ''),
         COALESCE((SELECT MAX(s.renewed_at) FROM sessions s WHERE s.user_id = u.id), ''),
         COALESCE((SELECT MAX(r.created_at) FROM results r WHERE r.user_id = u.id), '')) AS zuletzt
       FROM users u WHERE u.role = 'student' AND u.origin <> 'demo'
     ) WHERE zuletzt < ? ORDER BY zuletzt, id`,
    grenze,
  ).map((r) => r.id);
}

/** Für den Hausputz: löscht (oder zählt) nach Frist. Wirft nie; ein Fehler hält den übrigen Hausputz nicht auf. */
export function loescheInaktiveKinder(db: Db, opt: { env?: Umgebung; jetzt?: number } = {}): { faellig: number; geloescht: number } {
  const ergebnis = { faellig: 0, geloescht: 0 };
  const frist = kinderFrist(opt.env);
  if (frist.ungueltig) console.error(`[loeschfrist] KINDER_LOESCHEN_TAGE muss eine ganze Zahl ab ${MINDEST_TAGE} sein. Es wird nichts gelöscht.`);
  if (!frist.tage) return ergebnis;
  try {
    const ids = inaktiveKinder(db, frist.tage, opt.jetzt);
    ergebnis.faellig = ids.length;
    if (frist.nurZaehlen) {
      if (ids.length) console.log(`[loeschfrist] Probelauf: ${ids.length} Konto/Konten von Kindern ohne Aktivität seit ${frist.tage} Tagen. Nichts gelöscht.`);
      return ergebnis;
    }
    for (const id of ids.slice(0, JE_LAUF)) { deleteStudent(db, id, null); ergebnis.geloescht += 1; }
  } catch (error) {
    console.error(`[loeschfrist] Löschen fehlgeschlagen (wird beim nächsten Lauf wiederholt): ${(error as Error).message}`);
  }
  if (ergebnis.geloescht) console.log(`[loeschfrist] ${ergebnis.geloescht} von ${ergebnis.faellig} Konto/Konten von Kindern ohne Aktivität seit ${frist.tage} Tagen gelöscht.`);
  return ergebnis;
}
