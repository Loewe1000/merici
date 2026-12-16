// Nur für die lokale Vorschau (vorschau-konto-start.ts, Steuer-Port /rest/<sekunden>): setzt die letzte Eingabe aller laufenden Anmeldungen ohne Gerät so,
// dass `sekunden` bis zum Abmelden nach Inaktivität bleiben. Arbeitet auf den erfundenen Daten der Vorschau, je Gesamtdatei über openFachConnection.
import { openFachConnection } from "../server/fach-db/fach-database.ts";

export function setzeRest(dateien: readonly string[], minuten: number, sekunden: number) {
  const aktivAm = new Date(Date.now() - (minuten * 60 - sekunden) * 1000).toISOString();
  for (const datei of dateien) {
    const db = openFachConnection(datei, "mathe");
    try {
      const roh = (db as unknown as { roh(): import("node:sqlite").DatabaseSync }).roh();
      roh.exec("PRAGMA busy_timeout = 5000");
      roh.prepare("UPDATE konto__sitzung SET aktiv_am = ? WHERE geraet IS NULL").run(aktivAm);
      roh.prepare("UPDATE konto__fach_sitzung SET aktiv_am = ? WHERE sitzung IS NULL AND geraet IS NULL").run(aktivAm);
    } finally { db.close(); }
  }
}
