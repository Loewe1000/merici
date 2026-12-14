// Sicherung der Gesamtdatei als Online-Backup (auch im laufenden Betrieb), danach geprüft. Gemeinsamer Baustein von
// `merici-daten sichern` und den Befehlen, die vor einem Schreiben auf der Live-Datei eine Sicherung verlangen (konten-verknuepfen).

import fs from "node:fs";
import path from "node:path";
import { backup, DatabaseSync } from "node:sqlite";
import { entferne, existiert } from "./dateien.ts";
import { inventarGesamt, inventarVonVerbindung } from "./zusammenfuehren.ts";

/** Standardname einer Sicherung im Unterordner backups: <vorsatz>-<Jahr-Monat-Tag-Stunde-Minute>.sqlite */
export function sicherungsName(ordner: string, vorsatz = "merici", jetzt = new Date()): string {
  const stempel = jetzt.toISOString().slice(0, 16).replace(/[:T]/g, "-");
  return path.join(ordner, "backups", `${vorsatz}-${stempel}.sqlite`);
}

/**
 * Sichert `gesamt` nach `ziel` (darf nicht existieren) und prüft die Sicherung selbst (Unversehrtheit, Marke, Aufbau, Tabellen je Fach).
 * Zeilenzahlen werden nicht verglichen: die Fächer schreiben im laufenden Betrieb weiter.
 */
export async function sichereGesamt(gesamt: string, ziel: string, opt: { verbindung?: DatabaseSync } = {}): Promise<void> {
  if (!existiert(gesamt)) throw new Error(`${gesamt} fehlt.`);
  if (existiert(ziel)) throw new Error(`${ziel} existiert schon.`);
  fs.mkdirSync(path.dirname(ziel), { recursive: true });
  const tmp = `${ziel}.entsteht`;
  entferne(tmp);
  // rate -1: alle Seiten in einem Schritt unter einer Lesesperre. Mit kleineren Schritten setzt SQLite das Backup neu an,
  // sobald eine andere Verbindung schreibt; im laufenden Betrieb wurde es so nie fertig.
  // Mit `verbindung` (Echtlauf von konten-verknuepfen) sichert und vergleicht der Aufruf über die eigene, schon gesperrte Verbindung:
  // neben ihr öffnet keine zweite.
  const db = opt.verbindung ?? new DatabaseSync(gesamt, { readOnly: true });
  let a: ReturnType<typeof inventarGesamt>;
  try {
    await backup(db, tmp, { rate: -1 });
    a = opt.verbindung ? inventarVonVerbindung(db) : inventarGesamt(gesamt);
  } finally {
    if (!opt.verbindung) db.close();
  }
  const struktur = (i: ReturnType<typeof inventarGesamt>) => JSON.stringify({ ...i, faecher: i.faecher.map((f) => [f.fach, f.tabellen]) });
  const b = inventarGesamt(tmp);
  const chk = new DatabaseSync(tmp, { readOnly: true });
  const ic = (chk.prepare("PRAGMA integrity_check").all() as { integrity_check: string }[]).map((r) => r.integrity_check).join();
  chk.close();
  if (ic !== "ok" || !b.marke || struktur(a) !== struktur(b)) {
    entferne(tmp);
    throw new Error("Sicherung weicht ab oder ist beschädigt; nicht abgelegt.");
  }
  fs.renameSync(tmp, ziel);
}

/** Vorsatz der Arbeitsordner von mitOnlineKopie im Datenordner */
export const KOPIE_PRAEFIX = ".konten-kopie-";
/** Arbeitsordner, die länger als das herumliegen, stammen von einem harten Abbruch (SIGKILL, Stromausfall) und werden beim nächsten Lauf gelöscht */
const KOPIE_ALT_MS = 60 * 60 * 1000;

/** Löscht liegengebliebene Kopien (mit allen Kinderdaten) alter Läufe, die hart abgebrochen wurden. Gibt die Zahl der gelöschten Ordner zurück. */
export function raeumeAlteKopien(arbeitsordner: string, jetzt = Date.now()): number {
  let n = 0;
  for (const name of fs.existsSync(arbeitsordner) ? fs.readdirSync(arbeitsordner) : []) {
    if (!name.startsWith(KOPIE_PRAEFIX)) continue;
    const voll = path.join(arbeitsordner, name);
    try {
      const st = fs.statSync(voll);
      if (!st.isDirectory() || jetzt - st.mtimeMs < KOPIE_ALT_MS) continue;
      fs.rmSync(voll, { recursive: true, force: true });
      n++;
    } catch { /* ein anderer Lauf hat ihn gerade selbst entfernt */ }
  }
  return n;
}

/** Bricht ab, wenn im Ordner weniger Platz frei ist als `bytes` (mit Zuschlag); ohne Angabe des Dateisystems (ältere Plattform) geschieht nichts */
export function pruefePlatz(ordner: string, bytes: number, wofuer: string): void {
  let frei: number;
  try {
    const s = fs.statfsSync(ordner);
    frei = Number(s.bavail) * Number(s.bsize);
  } catch {
    return;
  }
  const noetig = Math.ceil(bytes * 1.2) + 16 * 1024 * 1024;
  if (frei < noetig) throw new Error(`Zu wenig freier Platz für ${wofuer}: ${Math.ceil(noetig / 1e6)} MB nötig, ${Math.floor(frei / 1e6)} MB frei. Nichts geändert.`);
}

/** Größe der Gesamtdatei samt -wal */
export const dateiGroesse = (gesamt: string): number => [gesamt, `${gesamt}-wal`].reduce((s, f) => s + (fs.existsSync(f) ? fs.statSync(f).size : 0), 0);

/**
 * Führt `fn` mit einer Kopie der Gesamtdatei aus, die über die Online-Sicherung entsteht (ein in sich stimmender Stand, auch bei laufendem
 * Container, anders als ein Kopieren der Dateien Hauptdatei und -wal nacheinander), und löscht die Kopie danach. Lesend, wenn nicht
 * `schreibbar`. Die Datei im Datenordner wird nur lesend geöffnet. Alte, liegengebliebene Kopien eines harten Abbruchs räumt der Aufruf vorher weg.
 */
export async function mitOnlineKopie<T>(gesamt: string, arbeitsordner: string, fn: (db: DatabaseSync) => T | Promise<T>, opt: { schreibbar?: boolean } = {}): Promise<T> {
  if (!existiert(gesamt)) throw new Error(`${gesamt} fehlt.`);
  raeumeAlteKopien(arbeitsordner);
  pruefePlatz(arbeitsordner, dateiGroesse(gesamt), "die Kopie der Gesamtdatei");
  const dir = fs.mkdtempSync(path.join(arbeitsordner, KOPIE_PRAEFIX));
  try {
    const kopie = path.join(dir, "kopie.sqlite");
    const quelle = new DatabaseSync(gesamt, { readOnly: true });
    try {
      await backup(quelle, kopie, { rate: -1 });
    } finally {
      quelle.close();
    }
    const db = new DatabaseSync(kopie, opt.schreibbar ? {} : { readOnly: true });
    try {
      return await fn(db);
    } finally {
      db.close();
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
