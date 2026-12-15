// Einstellungen einer Fach-Person aus user_prefs DIESES Fachs (Paket 17.5), für die Erstbefüllung der Einstellungen für alle Fächer
// (person-einstellung.ts) und die interne Route /api/konto/intern/verwaltung/prefs-der-person (verwaltung-recht.ts). Die Spalten von user_prefs
// sind je Fach verschieden (Mathe und Physik: Tastenfeld, Formelschrift, Formelschreibweise; Informatik und Musik nur die Textschrift): gelesen
// wird, was es gibt. Fach-Tabellen nur über die Fach-Verbindung (FachDatabase), kein Laufzeit-Import von @app.

import type { DatabaseSync } from "node:sqlite";
import { istPersonEinstellung, WERTE_DER_EINSTELLUNG, type PersonEinstellung } from "../../src/shared/person-einstellung-types.ts";

/** Einstellungen der Fach-Person: nur gültige, gesetzte Werte, gesehene Touren als Liste, Zeit der letzten Änderung */
export interface FachPrefs {
  werte: Partial<Record<PersonEinstellung, string>>;
  touren: string[];
  updatedAt: string | null;
}

const TOUR = /^[a-z0-9-]{1,40}$/;
/** Schlüssel der gesehenen Touren in user_prefs und konto__person_einstellung (Liste als JSON, dort nur fach '') */
export const TOUREN = "tours_seen";

/** gesehene Touren aus dem JSON von user_prefs.tours_seen (Unlesbares wird übergangen) */
export function tourenAusText(text: unknown): string[] {
  if (typeof text !== "string" || !text) return [];
  try {
    const v: unknown = JSON.parse(text);
    return Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === "string" && TOUR.test(x)))].slice(0, 200) : [];
  } catch { return []; }
}

/** Ist der Wert für die Einstellung gültig? */
export const gueltigerWert = (s: PersonEinstellung, wert: unknown): wert is string => typeof wert === "string" && WERTE_DER_EINSTELLUNG[s].includes(wert);

/** user_prefs der Fach-Person, oder null ohne Zeile oder ohne Tabelle */
export function liesFachPrefs(db: DatabaseSync, userId: string): FachPrefs | null {
  let zeile: Record<string, unknown> | undefined;
  try { zeile = db.prepare("SELECT * FROM user_prefs WHERE user_id = ?").get(userId) as Record<string, unknown> | undefined; } catch { return null; }
  if (!zeile) return null;
  const werte: Partial<Record<PersonEinstellung, string>> = {};
  for (const [spalte, wert] of Object.entries(zeile)) if (istPersonEinstellung(spalte) && gueltigerWert(spalte, wert)) werte[spalte] = wert;
  return { werte, touren: tourenAusText(zeile.tours_seen), updatedAt: typeof zeile.updated_at === "string" ? zeile.updated_at : null };
}

/** Spalten von user_prefs dieses Fachs (zum Mitschreiben nur, was es gibt) */
export function fachPrefsSpalten(db: DatabaseSync): Set<string> {
  try { return new Set((db.prepare("PRAGMA table_info(user_prefs)").all() as { name: string }[]).map((s) => s.name)); } catch { return new Set(); }
}
