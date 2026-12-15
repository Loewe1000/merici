// Zweitbestätigung (Plan einheitliche Anmeldung, 2.5 c, 2.6): Eine heikle Operation (Zusammenführen und manuelles Verknüpfen über Rollen oder mit Lehrkräften, mit
// Einzelkind-Rechten oder gegen die Sperrliste; Entsperren) wartet als Zeile in konto__freigabe, bis eine ZWEITE Plattform-Admin-Person sie
// bestätigt. Die Zeile trägt nur Art und Parameter (Person-IDs, Schalter), nie Namen. Sie verfällt nach 24 Stunden; wer sie angefragt hat,
// kann sie zurücknehmen, nie selbst bestätigen. Stehen in KONTO_ADMIN_UUIDS weniger als zwei Werte, gibt es keine Freigabe: Die Operation
// läuft dann mit der einen Person und einem Audit-Eintrag „zweitbestaetigung-entfallen“ (Einzelbetrieb, siehe plattform-admin.ts).
// Das Ausführen und das Schließen der Freigabe laufen in DERSELBEN Transaktion (Parameter vorCommit der Operation): Eine doppelt bestätigte
// Freigabe führt nur einmal aus, eine gescheiterte Operation lässt die Freigabe offen.
// Ohne Laufzeit-Import von @app.

import crypto from "node:crypto";
import { alle, eine, schreibe, type KontoRoh } from "./db.ts";
import { KontoFehler } from "./operationen.ts";

export const FREIGABE_STUNDEN = 24;
export type FreigabeArt = "zusammenfuehren" | "verknuepfen" | "entsperren" | "recht-vergeben" | "rolle-vergeben";
export type FreigabeStatus = "offen" | "ausgefuehrt" | "abgelehnt" | "zurueckgenommen" | "verfallen";

export interface FreigabeZeile {
  id: string;
  art: FreigabeArt;
  parameter: Record<string, unknown>;
  angefragtVon: string;
  angefragtAm: string;
  verfaelltAm: string;
  status: FreigabeStatus;
}

interface Row { id: string; art: string; parameter: string; angefragt_von: string; angefragt_am: string; verfaellt_am: string; status: FreigabeStatus }

const lies = (r: Row): FreigabeZeile => ({ id: r.id, art: r.art as FreigabeArt, parameter: JSON.parse(r.parameter), angefragtVon: r.angefragt_von, angefragtAm: r.angefragt_am, verfaelltAm: r.verfaellt_am, status: r.status });

/** Markiert abgelaufene offene Freigaben als „verfallen“ (vor jedem Lesen) */
export function verfalleAbgelaufene(roh: KontoRoh, jetzt: string): number {
  return Number(schreibe(roh, "UPDATE konto__freigabe SET status = 'verfallen', entschieden_am = verfaellt_am WHERE status = 'offen' AND verfaellt_am <= ?", jetzt).changes);
}

/** Legt eine Freigabe an; eine gleiche offene derselben anfragenden Person wird wiederverwendet (kein Stapel durch Doppelklick) */
export function legeFreigabeAn(roh: KontoRoh, art: FreigabeArt, parameter: Record<string, unknown>, von: string, jetzt: string): FreigabeZeile {
  verfalleAbgelaufene(roh, jetzt);
  const json = JSON.stringify(parameter);
  const da = eine<Row>(roh, "SELECT * FROM konto__freigabe WHERE status = 'offen' AND art = ? AND parameter = ? AND angefragt_von = ?", art, json, von);
  if (da) return lies(da);
  const id = crypto.randomUUID();
  const verfaellt = new Date(Date.parse(jetzt) + FREIGABE_STUNDEN * 3_600_000).toISOString();
  schreibe(roh, "INSERT INTO konto__freigabe (id, art, parameter, angefragt_von, angefragt_am, verfaellt_am, status) VALUES (?, ?, ?, ?, ?, ?, 'offen')", id, art, json, von, jetzt, verfaellt);
  return lies(eine<Row>(roh, "SELECT * FROM konto__freigabe WHERE id = ?", id)!);
}

export function offeneFreigaben(roh: KontoRoh, jetzt: string): FreigabeZeile[] {
  verfalleAbgelaufene(roh, jetzt);
  return alle<Row>(roh, "SELECT * FROM konto__freigabe WHERE status = 'offen' ORDER BY angefragt_am").map(lies);
}

export function freigabe(roh: KontoRoh, id: string, jetzt: string): FreigabeZeile | null {
  verfalleAbgelaufene(roh, jetzt);
  const r = eine<Row>(roh, "SELECT * FROM konto__freigabe WHERE id = ?", id);
  return r ? lies(r) : null;
}

/**
 * Schließt eine offene Freigabe (innerhalb einer Transaktion). Wirft KontoFehler „unbekannt“, wenn sie nicht (mehr) offen ist: Die
 * Transaktion der Operation wird dadurch zurückgenommen, eine zweite gleichzeitige Bestätigung führt nichts mehr aus.
 */
export function schliesseFreigabe(roh: KontoRoh, id: string, status: Exclude<FreigabeStatus, "offen" | "verfallen">, von: string, jetzt: string): void {
  const n = Number(schreibe(roh, "UPDATE konto__freigabe SET status = ?, entschieden_von = ?, entschieden_am = ? WHERE id = ? AND status = 'offen' AND verfaellt_am > ?", status, von, jetzt, id, jetzt).changes);
  if (n !== 1) throw new KontoFehler("unbekannt", "Diese Freigabe ist nicht mehr offen (entschieden oder abgelaufen).");
}
