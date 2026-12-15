// konten-zurueck (Plan einheitliche Anmeldung, 3.4, 4.4, Paket 5b): entfernt das Konto-Schema (alle konto__*-Tabellen) aus der Gesamtdatei;
// Fach-Tabellen bleiben, wie sie sind (Hash vor und nach, sonst alles zurückgenommen). Verloren gehen damit die Entscheidungen von Menschen
// (manuelle Verknüpfungen, bestätigte und abgelehnte Zweifelsfälle, Sperren, Sperrliste, Klassenlehrkraft und Rechte, Audit). Deshalb verlangt der
// Befehl einen Export und die Passphrase dazu, und der Export bindet seinen Stand an das Entfernen.
// Auch die Anmeldecodes für alle Fächer (konto__login_code, Paket 15) gehen verloren, und der Export nimmt sie nicht mit (nach
// konten-wiederanwenden sind sie ebenfalls weg): Ausgeteilte Karten „Merici“ gelten danach still nicht mehr. Kinder ohne IServ brauchen dann
// neue Codes je Fach. Vor dem Rückweg die Lehrkräfte informieren (Betriebsanleitung).
//
// Ablauf (Plan 4.4, Runde 6; nur bei gestopptem Container, die Datei wird gesperrt, läuft noch etwas, bricht der Befehl mit „laeuft“ ab):
//   1. Export: Ohne `exportDatei` schreibt dieser Befehl den Export selbst, im selben Lauf bei gestoppten Workern (Name konten-export-<Zeit>.enc im
//      Datenordner, Rechte 600, danach zurückgelesen und geprüft). Mit `exportDatei` wird ein vorhandener Export verwendet: Er wird entschlüsselt, und
//      sein Stand (Zeilenzahl und Hash der Entscheidungen) muss dem aktuellen entsprechen. Bei Abweichung bricht das Entfernen ab (KontoFehler
//      „export-alt“): Was zwischen Export und Entfernen entstand (Verknüpfen, Trennen, Sperren), ginge verloren.
//   2. konten-abmeldungen-anwenden: Die Fach-Sitzungen gesperrter Personen und aller Personen mit Abmelde-Marke werden gelöscht, ihre MCP-Schlüssel
//      widerrufen: Ohne das lebten die Fach-Cookies nach dem Entfernen wieder auf (die Fächer prüfen dann keine Marke mehr).
//   3. Sicherung der Gesamtdatei (geprüft), außer `ohneSicherung`.
//   4. Entfernen in einer Transaktion (Fremdschlüssel aus, damit die Reihenfolge keine Rolle spielt), danach Prüfung: keine konto__*-Tabelle, Fach-Hash gleich.
// Das Löschprotokoll (.konten-loeschprotokoll) und die Exportdatei bleiben im Datenordner liegen. Das Aktivieren von KONTO_SCHICHT=aus vor dem
// Neustart ist Sache des Betreibers (scripts/konten-test.sh prüft es für das Testsystem); sonst legt der Start das Schema leer neu an.
// Ohne `ausfuehren` ein Trockenlauf auf einer Kopie (nichts geschrieben, auch keine Exportdatei), Ausgaben nur Zahlen.

import fs from "node:fs";
import type { DatabaseSync } from "node:sqlite";
import { KontoFehler } from "../konto/operationen.ts";
import { wendeAbmeldungenAn, type AbmeldungenBericht } from "./abmeldungen.ts";
import { existiert } from "./dateien.ts";
import { abweichendeAbschnitte, berechneStand, exportPfad, ladeExport, liesEntscheidungen, schreibeExport, vorhandenerExportPfad, zaehleExport, type ExportZahlen, type Stand } from "./konten-export.ts";
import { pruefePassphrase } from "./konten-export-format.ts";
import { checkpointBusy, fachHash, gesamtPfad, oeffneImStillstand, pruefeMarke } from "./konten-verknuepfen.ts";
import { dateiGroesse, mitOnlineKopie, pruefePlatz, sichereGesamt, sicherungsName } from "./sichern.ts";

export interface ZurueckOptionen {
  passphrase: string;
  /** vorhandener Export (Dateiname im Datenordner); ohne Angabe schreibt der Befehl den Export selbst */
  exportDatei?: string;
  /** Entfernen wirklich ausführen (die ausdrückliche Bestätigung); ohne: Trockenlauf */
  ausfuehren?: boolean;
  ohneSicherung?: boolean;
  jetzt?: string;
  wartenMs?: number;
}

export interface ZurueckBericht {
  trocken: boolean;
  /** Tabellen, die entfernt werden (wurden) */
  tabellen: number;
  /** Zeilen in diesen Tabellen (nur Zahl) */
  zeilen: number;
  export: { datei: string | null; neuGeschrieben: boolean; zahlen: ExportZahlen; stand: Stand };
  /** Der Stand des vorhandenen Exports entsprach dem aktuellen (bei neuem Export trivial) */
  standGleich: boolean;
  abmeldungen: AbmeldungenBericht[];
  sicherung: string | null;
  fachTabellen: { tabellen: number; zeilen: number; vorherGleichNachher: boolean } | null;
}

const q = (n: string) => `"${n.replaceAll('"', '""')}"`;

/** Namen der konto__*-Tabellen (ohne Systemtabellen) */
export const kontoTabellenNamen = (db: DatabaseSync): string[] =>
  (db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name LIKE 'konto\\_\\_%' ESCAPE '\\' ORDER BY name").all() as { name: string }[]).map((r) => r.name);

function zeilenZahl(db: DatabaseSync, tabellen: string[]): number {
  return tabellen.reduce((s, t) => s + Number((db.prepare(`SELECT count(*) AS n FROM ${q(t)}`).get() as { n: number | bigint }).n), 0);
}

/** Der Ablauf auf einer geöffneten Verbindung (Echtlauf im Stillstand oder Trockenlauf auf einer Kopie) */
async function entferne(db: DatabaseSync, ordner: string, opt: ZurueckOptionen, trocken: boolean, sicherungsVerbindung: boolean): Promise<ZurueckBericht> {
  const tabellen = kontoTabellenNamen(db);
  if (!tabellen.includes("konto__meta")) throw new Error("In der Gesamtdatei gibt es kein Konto-Schema (konto__*): nichts zu entfernen.");
  const jetzt = opt.jetzt ?? new Date().toISOString();

  // 1. Export: lesen (ein in sich stimmender Stand) und mit der Datei vergleichen oder die Datei schreiben
  db.exec("BEGIN");
  let gelesen;
  try {
    gelesen = liesEntscheidungen(db);
  } finally {
    db.exec("ROLLBACK");
  }
  const aktuell = berechneStand(gelesen.inhalt);
  let datei: string | null = null;
  let neu = false;
  let zahlen = zaehleExport(gelesen.inhalt, gelesen.verworfen);
  let standGleich = true;
  if (opt.exportDatei) {
    const ex = ladeExport(vorhandenerExportPfad(ordner, opt.exportDatei), opt.passphrase);
    datei = opt.exportDatei;
    if (ex.stand.gesamt !== aktuell.gesamt) {
      const namen = abweichendeAbschnitte(aktuell, ex.stand);
      throw new KontoFehler("export-alt", `Die Entscheidungen im Konto haben sich seit dem Export geändert (Abschnitte: ${namen.join(", ") || "unbekannt"}): Es wurde nichts entfernt. Neuen Export schreiben (ohne --export) und es erneut versuchen.`);
    }
    zahlen = zaehleExport(gelesen.inhalt, gelesen.verworfen);
  } else if (!trocken) {
    const ziel = exportPfad(ordner, undefined, new Date(jetzt));
    const b = schreibeExport(ziel, gelesen.inhalt, gelesen.verworfen, opt.passphrase, jetzt);
    datei = b.datei;
    neu = true;
    zahlen = b.zahlen;
  }
  const exportBericht = { datei, neuGeschrieben: neu, zahlen, stand: aktuell };

  // 2. Abmeldungen und Sperren in die Fach-Tabellen
  const abmeldungen = wendeAbmeldungenAn(db, { jetzt });

  // 3. Sicherung (nur im Echtlauf)
  let sicherung: string | null = null;
  if (!trocken && !opt.ohneSicherung) {
    pruefePlatz(ordner, dateiGroesse(gesamtPfad(ordner)), "die Sicherung vor dem Entfernen");
    sicherung = sicherungsName(ordner, "merici-vor-zurueck");
    await sichereGesamt(gesamtPfad(ordner), sicherung, sicherungsVerbindung ? { verbindung: db } : {});
  }

  // 4. Entfernen
  const anzahlZeilen = zeilenZahl(db, tabellen);
  const vorher = fachHash(db);
  db.exec("PRAGMA foreign_keys = OFF");
  try {
    db.exec("BEGIN IMMEDIATE");
    try {
      for (const t of tabellen) db.exec(`DROP TABLE IF EXISTS ${q(t)}`);
      if (kontoTabellenNamen(db).length) throw new Error("Nach dem Entfernen gibt es noch konto__*-Tabellen. Alles zurückgenommen.");
      const nachher = fachHash(db);
      if (nachher.sha256 !== vorher.sha256 || nachher.zeilen !== vorher.zeilen) throw new KontoFehler("nachweis", "Die Fach-Tabellen haben sich beim Entfernen verändert. Alles zurückgenommen.");
      db.exec(trocken ? "ROLLBACK" : "COMMIT");
    } catch (e) {
      try { db.exec("ROLLBACK"); } catch { /* schon beendet */ }
      throw e;
    }
  } finally {
    db.exec("PRAGMA foreign_keys = ON");
  }
  return {
    trocken,
    tabellen: tabellen.length,
    zeilen: anzahlZeilen,
    export: exportBericht,
    standGleich,
    abmeldungen,
    sicherung,
    fachTabellen: { tabellen: vorher.tabellen, zeilen: vorher.zeilen, vorherGleichNachher: true },
  };
}

/** konten-zurueck: Trockenlauf (Standard) oder Entfernen (`ausfuehren`, nur im Stillstand) */
export async function kontenZurueck(ordner: string, opt: ZurueckOptionen): Promise<ZurueckBericht> {
  const datei = gesamtPfad(ordner);
  if (!existiert(datei)) throw new Error(`${datei} fehlt.`);
  pruefePassphrase(opt.passphrase);
  if (!opt.ausfuehren) {
    // Trockenlauf: ein vorhandener Export wird wirklich entschlüsselt und verglichen, ein neuer nicht geschrieben
    return mitOnlineKopie(
      datei,
      ordner,
      async (db) => {
        pruefeMarke(db, datei);
        db.exec("PRAGMA busy_timeout = 20000");
        return entferne(db, ordner, opt, true, false);
      },
      { schreibbar: true },
    );
  }
  const db = oeffneImStillstand(datei, opt.wartenMs);
  try {
    pruefeMarke(db, datei);
    if (checkpointBusy(db)) throw new KontoFehler("laeuft", "Der Checkpoint vor dem Lauf konnte nicht vollständig ausgeführt werden (die Datei ist noch in Gebrauch). Nichts geändert.");
    const b = await entferne(db, ordner, opt, false, true);
    if (checkpointBusy(db)) console.error("Hinweis: Der Checkpoint nach dem Entfernen war nicht vollständig; vor einem Kopieren der Datei den Befehl checkpoint ausführen.");
    if (fs.existsSync(datei) === false) throw new Error("Die Gesamtdatei fehlt nach dem Lauf.");
    return b;
  } finally {
    db.close();
  }
}
