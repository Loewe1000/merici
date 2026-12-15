// konten-zurueck (Plan einheitliche Anmeldung, 3.4, 4.4, Paket 5b): entfernt das Konto-Schema (alle konto__*-Tabellen) aus der Gesamtdatei;
// Fach-Tabellen bleiben, wie sie sind (Hash vor und nach, sonst alles zurückgenommen). Verloren gehen damit die Entscheidungen von Menschen
// (manuelle Verknüpfungen, bestätigte und abgelehnte Zweifelsfälle, Sperren, Sperrliste, Klassenlehrkraft und Rechte, Audit). Deshalb verlangt der
// Befehl einen Export und die Passphrase dazu, und der Export bindet seinen Stand an das Entfernen.
// Die Schuleinstellungen für alle Fächer (konto__schul_einstellung, Paket 17.3) stehen im Export und kommen mit konten-import zurück; bis dahin gelten
// wieder Schulname und Ferien je Fach (app_settings, school_holidays, nie gelöscht) und die Standards der Mitteilungen und E-Mails im Code.
// Ebenso die gültigen MCP-Schlüssel für alle Fächer (konto__mcp_schluessel, Paket 17.6): Ohne Konto-Schicht gibt es <PUBLIC_URL>/mcp nicht, sie gelten
// erst nach dem Import wieder.
// Ebenso die Einstellungen der Personen für alle Fächer (konto__person_einstellung, Paket 17.5); bis zum Import gilt in jedem Fach sein user_prefs
// (wird immer mitgeschrieben), Abweichungen je Fach und der Ton aus dem Konto wirken bis dahin nicht. Eine Wahl bis zum Import geht nur in
// user_prefs: Der Import setzt je Person die Merkzeile „nach-import“, und das erste Lesen danach ersetzt eine Zeile aus der Datei, wenn user_prefs
// eines Fachs jünger ist (person-einstellung.ts, Kopf). Ohne diesen Vergleich gewänne still der ältere Wert aus der Datei.
// Verloren und nicht im Export (nach konten-import und konten-wiederanwenden ebenfalls weg):
//   - die Anmeldecodes für alle Fächer (konto__login_code, Paket 15): Ausgeteilte Karten „Merici“ gelten danach nicht mehr, der QR-Link
//     /anmelden antwortet mit 404. Alte Fach-Codes, die beim Nachdruck durch Merici-Karten ersetzt wurden, bleiben zurückgezogen. Kinder ohne
//     IServ brauchen dann neue Karten je Fach;
//   - die Push-Abos der Merici-App an der Wurzel (konto__push_abo): Die installierte App bekommt still keine Mitteilungen mehr;
//   - die Einstellungen „In allen Fächern“ der Mitteilungen (konto__benachrichtigung): Es gelten wieder die Einstellungen je Fach (push_prefs);
//   - Konto-Sitzungen, Codes-Sitzungsvermerke und das Audit samt der handelnden Person (bleibt nur in der Sicherung und, mit Schlüsseln statt Konto-IDs, in der Exportdatei).
// Vor dem Rückweg die Lehrkräfte informieren (apps/merici-alle/README.md, Abschnitt „Konten: Export und Rückweg“).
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
// Das Löschprotokoll (.konten-loeschprotokoll) und die Exportdatei bleiben im Datenordner liegen. Im selben Schritt setzt der Befehl die Sperre
// `konto_rueckweg` in merici_meta (konto/schema.ts): Solange sie steht, legt kein Start das Konto-Schema neu an, auch nicht mit KONTO_SCHICHT=an.
// Sie fällt erst mit dem Echtlauf von konten-import oder ausdrücklich mit konten-rueckweg-aufheben. Zusätzlich verweigert merici-daten den
// Echtlauf, wenn KONTO_SCHICHT in seiner eigenen Umgebung an ist, und scripts/konten-test.sh sowie scripts/deploy-merici.sh konten prüfen den
// Container und seine .env vor dem Anhalten.
// Ohne `ausfuehren` ein Trockenlauf auf einer Kopie (nichts geschrieben, auch keine Exportdatei), Ausgaben nur Zahlen.

import fs from "node:fs";
import type { DatabaseSync } from "node:sqlite";
import { KontoFehler } from "../konto/operationen.ts";
import { hebeRueckwegMarkeAuf, rueckwegMarke, setzeRueckwegMarke } from "../konto/schema.ts";
import { kontoSchichtAn } from "../konto/schalter.ts";
import { wendeAbmeldungenAn, type AbmeldungenBericht } from "./abmeldungen.ts";
import { existiert } from "./dateien.ts";
import { abweichendeAbschnitte, berechneStand, exportPfad, ladeExport, liesEntscheidungen, schreibeExport, vorhandenerExportPfad, zaehleExport, type ExportZahlen, type Stand } from "./konten-export.ts";
import { pruefePassphrase } from "./konten-export-format.ts";
import { checkpointBusy, fachHash, gesamtPfad, oeffneImStillstand, pruefeMarke } from "./konten-verknuepfen.ts";
import { dateiGroesse, mitOnlineKopie, pruefePlatz, sichereGesamt, sicherungsName } from "./sichern.ts";

export interface ZurueckOptionen {
  passphrase: string;
  /** Umgebung des Werkzeugs (Standard process.env): Mit KONTO_SCHICHT=an verweigert der Echtlauf */
  env?: Record<string, string | undefined>;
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
      // Sperre gegen ein leeres Neuanlegen beim nächsten Start mit KONTO_SCHICHT=an (konto/schema.ts, RUECKWEG_MARKE)
      setzeRueckwegMarke(db, jetzt);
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
  // Läuft das Werkzeug mit der Umgebung des Containers (docker compose run, docker exec), sieht es den Schalter: dann nie
  if (kontoSchichtAn(opt.env ?? process.env)) {
    throw new KontoFehler("schicht-an", "KONTO_SCHICHT ist an: Erst die Schicht in der .env ausschalten (KONTO_SCHICHT=aus) und den Container neu anlegen, dann den Rückweg im Stillstand ausführen. Nichts geändert.");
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

/**
 * konten-rueckweg-aufheben (nur im Stillstand): hebt die Sperre `konto_rueckweg` auf, ohne einen Export zurückzuspielen. Ein bewusster Neubeginn:
 * Der nächste Start mit KONTO_SCHICHT=an legt ein leeres Konto an (neues Salz, keine Sperrliste, keine Sperren). Liefert den Zeitpunkt des
 * Rückwegs oder null, wenn keine Sperre stand.
 */
export function kontenRueckwegAufheben(ordner: string, wartenMs?: number): string | null {
  const datei = gesamtPfad(ordner);
  if (!existiert(datei)) throw new Error(`${datei} fehlt.`);
  const db = oeffneImStillstand(datei, wartenMs);
  try {
    pruefeMarke(db, datei);
    const zeit = rueckwegMarke(db);
    if (zeit) hebeRueckwegMarkeAuf(db);
    return zeit;
  } finally {
    db.close();
  }
}
