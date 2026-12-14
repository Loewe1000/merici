// Schmale Schnittstelle zu den Konto-Tabellen (konto__*) in der gemeinsamen Datei. Die Tabellen stehen nie im Register
// (fach-db/register.ts), der Umschreiber lässt sie unberührt, und ein Fach-Worker greift nur über roh() derselben Verbindung
// darauf zu (keine zweite Verbindung, kein busy_timeout-Stau im selben Thread). Nur Code in server/konto/ darf das
// (Wächterregel in tests/fach-waechter.test.ts). Ohne Laufzeit-Import von @app: nur node:sqlite und Typen.

import type { DatabaseSync, StatementSync } from "node:sqlite";
import { FachDatabase } from "../fach-db/fach-database.ts";

/** SQL ohne Umschreiber (so wie FachDatabase.roh() es liefert) */
export interface KontoRoh {
  prepare(sql: string): StatementSync;
  exec(sql: string): void;
}

export type Wert = string | number | null;

/** Die Konto-Schnittstelle einer Fach-Verbindung, oder null, wenn die Verbindung keine FachDatabase ist (Einzeldatei, Entwicklung) */
export function kontoRoh(db: DatabaseSync): KontoRoh | null {
  return db instanceof FachDatabase ? db.roh() : null;
}

/** Fachschlüssel einer Fach-Verbindung (mathe, physik …) oder null */
export function kontoFach(db: DatabaseSync): string | null {
  return db instanceof FachDatabase ? db.fach : null;
}

export function eine<T = Record<string, unknown>>(roh: KontoRoh, sql: string, ...params: Wert[]): T | undefined {
  return roh.prepare(sql).get(...params) as T | undefined;
}

export function alle<T = Record<string, unknown>>(roh: KontoRoh, sql: string, ...params: Wert[]): T[] {
  return roh.prepare(sql).all(...params) as T[];
}

export function schreibe(roh: KontoRoh, sql: string, ...params: Wert[]) {
  return roh.prepare(sql).run(...params);
}

/**
 * Eine Transaktion mit BEGIN IMMEDIATE (Schreibsperre sofort, nicht erst beim ersten Schreiben): Wer innerhalb sucht und dann anlegt,
 * sieht den Stand, den kein anderer Worker mehr ändern kann, bevor er fertig ist. Nicht schachtelbar.
 */
export function inTransaktion<T>(roh: KontoRoh, fn: () => T): T {
  roh.exec("BEGIN IMMEDIATE");
  try {
    const ergebnis = fn();
    roh.exec("COMMIT");
    return ergebnis;
  } catch (fehler) {
    try { roh.exec("ROLLBACK"); } catch { /* Transaktion schon beendet */ }
    throw fehler;
  }
}

/** Gibt es die Tabelle konto__meta (also das Konto-Schema) in der Datei? */
export function kontoSchemaDa(roh: KontoRoh): boolean {
  return !!eine(roh, "SELECT 1 AS x FROM sqlite_master WHERE type = 'table' AND name = 'konto__meta'");
}
