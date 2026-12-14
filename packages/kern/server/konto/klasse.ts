// Klassenschlüssel des Kontos (konto__klasse, Plan 2.2 und 8.1): der gemeinsame IServ-Gruppenschlüssel einer Klasse, nur Name und Jahrgang,
// nie Mitglieder. Sie wird nur bei Lehrkraft-Logins über den Umgebungsanbieter fortgeschrieben (sie braucht die Klassenliste zum
// Ankreuzen der Klassenleitung), nie bei Kinder-Logins, und nur bei Änderung oder wenn der Eintrag älter als ein Tag ist.
//
// Schlüssel: Gruppen-UUID („uuid:…“) oder Gruppenkonto („act:…“) sind IServ-weit gleich und gelten als gleichrangige globale Schlüssel.
// „id:…“ und „name:…“ sind es nicht. Für sie und für Klassen ohne Schlüssel gilt der Rückfall „name:<classKey(name)>“, aber nur, wenn der
// Name ein nacktes „7b“ ist (sonst würde ein Kurs oder eine Wahlgruppe gleichen Namens mit der Klasse verwechselt). Ein Rückfallschlüssel
// ist für die Klassenleitung nicht zum Ankreuzen zugelassen (nur Plattform-Admins sehen ihn, „nicht verknüpfbar“, Plan 8.1).

import type { DatabaseSync } from "node:sqlite";
import { classKey } from "../../src/shared/roster-types.ts";
import { alle as alleZeilen, eine, schreibe, type KontoRoh } from "./db.ts";
import { istKlassengruppe } from "./schalter.ts";

export type KlassenschluesselArt = "uuid" | "act" | "name";
export interface Klassenschluessel { key: string; art: KlassenschluesselArt }

/** Nacktes „7b“, „10“, „5a“ (nach classKey, also auch „Klasse 7b“): Name ohne Zusatz */
const NACKTER_KLASSENNAME = /^\d{1,2}[a-z]?$/;

/** Gemeinsamer Schlüssel einer Fach-Klasse (classes.iserv_key und Name), oder null, wenn es keinen gibt */
export function klassenSchluessel(iservKey: string | null | undefined, name: string): Klassenschluessel | null {
  if (iservKey?.startsWith("uuid:") && iservKey.length > 5) return { key: iservKey, art: "uuid" };
  if (iservKey?.startsWith("act:") && iservKey.length > 4) return { key: iservKey, art: "act" };
  const nackt = classKey(name);
  return NACKTER_KLASSENNAME.test(nackt) ? { key: `name:${nackt}`, art: "name" } : null;
}

/** Kann die Klassenleitung diesen Schlüssel ankreuzen? Nur globale Schlüssel (uuid, act), nie der Rückfall. */
export const istAnkreuzbar = (key: string): boolean => key.startsWith("uuid:") || key.startsWith("act:");

export interface KlasseEintrag { key: string; name: string; jahrgang: number | null }

/**
 * Die Klassen, in denen die Person im eigenen Fach über IServ Lehrkraft ist (Fach-Tabellen, über die Fach-Verbindung gelesen).
 * Doppelte Schlüssel (zwei Fach-Klassen, ein Schlüssel) zählen einmal. Es zählen nur Klassengruppen (Muster KONTO_KLASSENGRUPPEN, neutraler
 * Standard in schalter.ts), nie Kurs- und Wahlgruppen: Auch in der Oberstufe gibt es Klassengruppen („Klasse11a“), und deren
 * Klassenleitungen sind immer Mitglied (Entscheidung vom 14.12.2026).
 */
export function klassenDerLehrkraft(db: DatabaseSync, userId: string, env: Record<string, string | undefined> = process.env): KlasseEintrag[] {
  const zeilen = db
    .prepare(
      `SELECT c.iserv_key AS iserv_key, c.name AS name, c.grade AS grade FROM classes c JOIN memberships m ON m.class_id = c.id
        WHERE m.user_id = ? AND m.role = 'teacher' AND m.source = 'iserv' AND c.iserv_key IS NOT NULL`,
    )
    .all(userId) as { iserv_key: string; name: string; grade: number | null }[];
  const nachKey = new Map<string, KlasseEintrag>();
  for (const z of zeilen) {
    const s = klassenSchluessel(z.iserv_key, z.name);
    // Name der Fach-Klasse und Gruppenkonto-Name (aus dem Schlüssel „act:…“) prüfen: Der Anzeigename allein kann „Klasse 11 Mathe“ heißen
    if (!s || !istKlassengruppe([z.name, z.iserv_key.startsWith("act:") ? z.iserv_key.slice(4) : null], env)) continue;
    if (!nachKey.has(s.key)) nachKey.set(s.key, { key: s.key, name: z.name, jahrgang: z.grade });
  }
  return [...nachKey.values()];
}

const TAG_MS = 24 * 60 * 60 * 1000;

/**
 * Schreibt die Klassen in konto__klasse. Ändert eine Zeile nur, wenn Name (nach classKey) oder Jahrgang abweichen oder der Eintrag
 * älter als ein Tag ist: Hunderte Lehrkraft-Logins am Morgen aus vier Fach-Threads sollen die gemeinsame Datei kaum beschreiben.
 * (Der Vergleich über classKey verhindert, dass „7b“ und „Klasse 7b“ aus zwei Fächern einander bei jedem Login überschreiben.)
 * Liefert die Zahl der geschriebenen Zeilen.
 */
export function schreibeKlassen(roh: KontoRoh, klassen: KlasseEintrag[], jetzt: string): number {
  let geschrieben = 0;
  for (const k of klassen) {
    const alt = eine<{ name: string; jahrgang: number | null; zuletzt_gesehen: string }>(roh, "SELECT name, jahrgang, zuletzt_gesehen FROM konto__klasse WHERE gruppen_key = ?", k.key);
    if (!alt) {
      schreibe(roh, "INSERT INTO konto__klasse (gruppen_key, name, jahrgang, zuletzt_gesehen) VALUES (?, ?, ?, ?)", k.key, k.name, k.jahrgang, jetzt);
      geschrieben++;
      continue;
    }
    const aenderung = classKey(alt.name) !== classKey(k.name) || (k.jahrgang !== null && alt.jahrgang !== k.jahrgang);
    const veraltet = Date.parse(jetzt) - Date.parse(alt.zuletzt_gesehen) >= TAG_MS;
    if (!aenderung && !veraltet) continue;
    schreibe(
      roh,
      "UPDATE konto__klasse SET name = ?, jahrgang = COALESCE(?, jahrgang), zuletzt_gesehen = ? WHERE gruppen_key = ?",
      aenderung ? k.name : alt.name, k.jahrgang, jetzt, k.key,
    );
    geschrieben++;
  }
  return geschrieben;
}

/** Alle Klassen des Kontos (für Tests und die spätere Verwaltung) */
export function alleKlassen(roh: KontoRoh): { gruppen_key: string; name: string; jahrgang: number | null }[] {
  return alleZeilen(roh, "SELECT gruppen_key, name, jahrgang FROM konto__klasse ORDER BY gruppen_key");
}
