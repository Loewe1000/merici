// Ziel nach einer normalen Anmeldung über IServ (Plan einheitliche Anmeldung, Paket 17.1 Nr. 2): Die Verwaltung an der Wurzel startet die Anmeldung
// mit /verwaltung/auth/iserv/login?nach=verwaltung (der Verteiler reicht das an das Wurzel-Fach weiter). Der Wert wählt einen Pfad aus einer FESTEN
// Liste; Unbekanntes wird ignoriert (nie eine Adresse aus der Anfrage, kein offener Redirect). Gemerkt wird das Ziel in der Flow-Zeile
// (oidc_flows.ruecksprung_pfad, Spalte der stillen Anmeldung aus schema.ts, nur mit Konto-Schicht vorhanden); stille Flow-Zeilen (stille = 1)
// nutzen die Spalte für ihren eigenen Rücksprung und sind hier ausgenommen. Nur mit KONTO_VERWALTUNG; ohne den Schalter bleibt alles wie vorher.
// Ohne Laufzeit-Import von @app (oidc_flows ist eine Fach-Tabelle und wird wie in stille-anmeldung.ts direkt über die Fach-Verbindung gelesen).

import type { DatabaseSync } from "node:sqlite";
import { stilleFlowSpaltenDa } from "./schema.ts";
import { kontoVerwaltungAn } from "./schalter.ts";
import type { StilleFlowSpalten } from "./stille-anmeldung.ts";

type Umgebung = Record<string, string | undefined>;

/** feste Liste: Wert von „nach“ → absoluter Pfad an der Wurzel des Containers */
export const ANMELDE_RUECKSPRUENGE: Readonly<Record<string, string>> = Object.freeze({ verwaltung: "/verwaltung/" });

const PFADE = new Set(Object.values(ANMELDE_RUECKSPRUENGE));

/** Merkt das Ziel in der gerade angelegten Flow-Zeile; tut nichts ohne Schalter, ohne Spalten oder mit unbekanntem Wert */
export function merkeAnmeldeRuecksprung(db: DatabaseSync, flowId: string, nach: string | undefined, env: Umgebung = process.env): void {
  if (!nach || !Object.prototype.hasOwnProperty.call(ANMELDE_RUECKSPRUENGE, nach) || !kontoVerwaltungAn(env)) return;
  try {
    if (!stilleFlowSpaltenDa(db)) return;
    db.prepare("UPDATE oidc_flows SET ruecksprung_pfad = ? WHERE id = ? AND (stille IS NULL OR stille = 0)").run(ANMELDE_RUECKSPRUENGE[nach]!, flowId);
  } catch {
    // ohne Ziel geht die Anmeldung wie immer ins Fach
  }
}

/** Ziel nach einer gelungenen normalen Anmeldung oder null (dann wie immer die Startseite des Fachs) */
export function anmeldeRuecksprung(flow: StilleFlowSpalten | undefined, env: Umgebung = process.env): string | null {
  if (!flow || flow.stille === 1 || !flow.ruecksprung_pfad || !kontoVerwaltungAn(env)) return null;
  return PFADE.has(flow.ruecksprung_pfad) ? flow.ruecksprung_pfad : null;
}
