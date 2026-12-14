// Sicherung der Gesamtdatei als Online-Backup (auch im laufenden Betrieb), danach geprüft. Gemeinsamer Baustein von
// `merici-daten sichern` und den Befehlen, die vor einem Schreiben auf der Live-Datei eine Sicherung verlangen (konten-verknuepfen).

import fs from "node:fs";
import path from "node:path";
import { backup, DatabaseSync } from "node:sqlite";
import { entferne, existiert } from "./dateien.ts";
import { inventarGesamt } from "./zusammenfuehren.ts";

/** Standardname einer Sicherung im Unterordner backups: <vorsatz>-<Jahr-Monat-Tag-Stunde-Minute>.sqlite */
export function sicherungsName(ordner: string, vorsatz = "merici", jetzt = new Date()): string {
  const stempel = jetzt.toISOString().slice(0, 16).replace(/[:T]/g, "-");
  return path.join(ordner, "backups", `${vorsatz}-${stempel}.sqlite`);
}

/**
 * Sichert `gesamt` nach `ziel` (darf nicht existieren) und prüft die Sicherung selbst (Unversehrtheit, Marke, Aufbau, Tabellen je Fach).
 * Zeilenzahlen werden nicht verglichen: die Fächer schreiben im laufenden Betrieb weiter.
 */
export async function sichereGesamt(gesamt: string, ziel: string): Promise<void> {
  if (!existiert(gesamt)) throw new Error(`${gesamt} fehlt.`);
  if (existiert(ziel)) throw new Error(`${ziel} existiert schon.`);
  fs.mkdirSync(path.dirname(ziel), { recursive: true });
  const tmp = `${ziel}.entsteht`;
  entferne(tmp);
  // rate -1: alle Seiten in einem Schritt unter einer Lesesperre. Mit kleineren Schritten setzt SQLite das Backup neu an,
  // sobald eine andere Verbindung schreibt; im laufenden Betrieb wurde es so nie fertig.
  const db = new DatabaseSync(gesamt, { readOnly: true });
  try {
    await backup(db, tmp, { rate: -1 });
  } finally {
    db.close();
  }
  const struktur = (i: ReturnType<typeof inventarGesamt>) => JSON.stringify({ ...i, faecher: i.faecher.map((f) => [f.fach, f.tabellen]) });
  const a = inventarGesamt(gesamt);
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
