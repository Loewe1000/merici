// Der EINE Baustein für das Bewegen von SQLite-Dateien (Migration, Ablage, Rücksprung). Eine SQLite-Datei besteht im WAL-Betrieb
// aus bis zu drei Dateien: <name>, <name>-wal, <name>-shm. Ein fremdes -wal neben einer neuen Hauptdatei würde beim nächsten Öffnen
// still deren Inhalt ersetzen. Deshalb bewegt dieser Baustein die drei Teile immer gemeinsam und legt eine neue Datei nie neben
// fremde Reste. Er darf nur laufen, wenn keine Verbindung offen ist (Container bzw. Fächer gestoppt).

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

export const TEILE = ["", "-wal", "-shm"] as const;

export const teile = (datei: string) => TEILE.map((t) => datei + t);
export const existiert = (datei: string) => fs.existsSync(datei);

/** SHA-256 einer Datei (hex); null, wenn sie fehlt */
export function sha256Datei(datei: string): string | null {
  if (!fs.existsSync(datei)) return null;
  const hash = crypto.createHash("sha256");
  const fd = fs.openSync(datei, "r");
  try {
    const puffer = Buffer.allocUnsafe(1 << 20);
    let n: number;
    while ((n = fs.readSync(fd, puffer, 0, puffer.length, null)) > 0) hash.update(puffer.subarray(0, n));
  } finally {
    fs.closeSync(fd);
  }
  return hash.digest("hex");
}

/** Fingerabdruck der Dateibytes aller Teile (Hauptdatei und -wal; -shm ist nur Index und ändert sich beim Lesen) */
export function dateiStand(datei: string): { datei: string | null; wal: string | null; groesse: number; walGroesse: number } {
  return {
    datei: sha256Datei(datei),
    wal: sha256Datei(datei + "-wal"),
    groesse: fs.existsSync(datei) ? fs.statSync(datei).size : 0,
    walGroesse: fs.existsSync(datei + "-wal") ? fs.statSync(datei + "-wal").size : 0,
  };
}

/** Entfernt Reste einer Datei (Hauptdatei samt -wal/-shm). Nur für eigene Arbeitsdateien. */
export function entferne(datei: string) {
  for (const t of teile(datei)) fs.rmSync(t, { force: true });
}

/** Kopiert eine Datei samt -wal/-shm byteweise; Ziel darf nicht existieren. Liefert den Stand von Quelle und Kopie. */
export function kopiere(quelle: string, ziel: string) {
  for (const t of TEILE) if (fs.existsSync(ziel + t)) throw new Error(`Ziel ${ziel + t} existiert schon, Kopie abgebrochen.`);
  fs.mkdirSync(path.dirname(ziel), { recursive: true });
  for (const t of TEILE) if (fs.existsSync(quelle + t)) fs.copyFileSync(quelle + t, ziel + t, fs.constants.COPYFILE_EXCL);
}

/**
 * Verschiebt eine Datei samt -wal/-shm. Das Ziel (alle drei Teile) darf nicht existieren: nichts wird überschrieben.
 * Vorhandene Reste eines Ziel-Teils ohne Hauptdatei (verwaistes -wal/-shm) werden vorher entfernt, weil sie sonst
 * den Inhalt der verschobenen Datei überlagern würden.
 */
export function verschiebe(quelle: string, ziel: string) {
  if (!fs.existsSync(quelle)) throw new Error(`${quelle} fehlt, nichts zu verschieben.`);
  if (fs.existsSync(ziel)) throw new Error(`${ziel} existiert schon, nichts wird überschrieben.`);
  for (const t of ["-wal", "-shm"]) fs.rmSync(ziel + t, { force: true });
  fs.mkdirSync(path.dirname(ziel), { recursive: true });
  // erst die Begleitdateien, zuletzt die Hauptdatei: bricht es ab, liegt nie eine Hauptdatei neben einem fremden -wal
  for (const t of ["-wal", "-shm"]) if (fs.existsSync(quelle + t)) fs.renameSync(quelle + t, ziel + t);
  fs.renameSync(quelle, ziel);
}

/** Legt eine Datei beiseite: <datei>.<grund>-<zeit> (samt -wal/-shm). Liefert den neuen Namen. */
export function legeBeiseite(datei: string, grund: string, zeit = new Date()): string {
  const stempel = zeit.toISOString().replace(/[:.]/g, "-");
  const ziel = `${datei}.${grund}-${stempel}`;
  verschiebe(datei, ziel);
  return ziel;
}

/** Freier Platz im Ordner in Bytes */
export function freierPlatz(ordner: string): number {
  const s = fs.statfsSync(ordner);
  return Number(s.bavail) * Number(s.bsize);
}
