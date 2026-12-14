// Aufräumlauf des Kontos im stündlichen Hausputz jedes Fach-Workers (cleanupExpired in sessions.ts, Plan 5.1 „Löschfristen“):
//   - abgelaufene Konto-Sitzungen: jede Stunde,
//   - die Fristen und die Aufbewahrung (bereinigeKonto: Audit 180 Tage, Marken 400 Tage, Zuordnungen 24 Monate, Sperrliste, Zweitbestätigungen,
//     Anträge): höchstens alle 20 Stunden, egal welcher Worker (Zeitpunkt in konto__meta, damit vier Fächer nicht viermal rechnen).
// Gesperrte Personen und Personen mit Abmelde-Marke fallen nie unter die Inaktivitätsfrist (bereinigen.ts).
// Ohne laufende Konto-Schicht tut nichts davon etwas. Ein Fehler hier hält den übrigen Hausputz nie auf: Er wird protokolliert und der Lauf
// beim nächsten Mal wiederholt (nichts wird dabei halb gelöscht, bereinigeKonto läuft in einer Transaktion).
// Ohne Laufzeit-Import von @app.

import type { DatabaseSync } from "node:sqlite";
import { bereinigeKonto, type BereinigenBericht } from "./bereinigen.ts";
import { eine, inTransaktion, schreibe, type KontoRoh } from "./db.ts";
import { faecherListe } from "./schalter.ts";
import { kontoKontext, loescheAbgelaufeneKontoSitzungen } from "./sitzung.ts";

type Umgebung = Record<string, string | undefined>;

/** Abstand zwischen zwei Läufen der Fristen (Stunden) */
export const BEREINIGEN_ABSTAND_STUNDEN = 20;
const META_SCHLUESSEL = "letzte_bereinigung";

function istFaellig(roh: KontoRoh, jetzt: Date): boolean {
  const letzte = eine<{ value: string }>(roh, "SELECT value FROM konto__meta WHERE key = ?", META_SCHLUESSEL)?.value;
  const t = letzte ? Date.parse(letzte) : NaN;
  return !Number.isFinite(t) || jetzt.getTime() - t >= BEREINIGEN_ABSTAND_STUNDEN * 3_600_000 || t > jetzt.getTime() + 3_600_000;
}

/** Läuft die Fristen, wenn sie fällig sind; liefert den Bericht oder null (nicht fällig, keine Schicht) */
export function bereinigeKontoWennFaellig(db: DatabaseSync, opt: { jetzt?: Date; env?: Umgebung } = {}): BereinigenBericht | null {
  const env = opt.env ?? process.env;
  const jetzt = opt.jetzt ?? new Date();
  const k = kontoKontext(db, true, env);
  if (!k || !istFaellig(k.roh, jetzt)) return null;
  const bericht = bereinigeKonto(k.roh, { jetzt, faecher: faecherListe(env) });
  inTransaktion(k.roh, () => {
    schreibe(k.roh, "INSERT INTO konto__meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", META_SCHLUESSEL, jetzt.toISOString());
  });
  return bericht;
}

/** Für cleanupExpired: Sitzungen und (wenn fällig) Fristen; wirft nie */
export function kontoAufraeumen(db: DatabaseSync, opt: { jetzt?: Date; env?: Umgebung } = {}): { sitzungen: number; bereinigt: BereinigenBericht | null } {
  try {
    const sitzungen = loescheAbgelaufeneKontoSitzungen(db, opt.jetzt ?? new Date(), opt.env ?? process.env);
    return { sitzungen, bereinigt: bereinigeKontoWennFaellig(db, opt) };
  } catch (error) {
    console.error(`[konto] Aufräumen fehlgeschlagen (wird beim nächsten Lauf wiederholt): ${(error as Error).message}`);
    return { sitzungen: 0, bereinigt: null };
  }
}
