// Schuleinstellungen für alle Fächer, je Fach abweichend (Plan einheitliche Anmeldung, Paket 17.3). Tabelle konto__schul_einstellung
// (schluessel, fach, wert JSON, updated_at, updated_by_person) mit fach '' für „alle Fächer“.
//
// Lesen im Fach, erster Treffer:
//   1. Umgebung (SCHOOL_NAME für den Schulnamen; Vorrang wie bisher),
//   2. Zeile dieses Fachs (nur bei Schlüsseln mit Abweichung je Fach),
//   3. Zeile für alle Fächer,
//   4. Rückfallwert: der bisherige Wert im Fach (app_settings, school_holidays) oder der Standard im Code.
// Die Standard-Schlüssel (mitteilungen-standard, email-standard) sind Tabellen Art → an/aus; dort gilt die Reihenfolge je Art (artStandard).
//
// Wirksam nur mit laufender Konto-Schicht, Konto-Sitzung im Fach UND KONTO_VERWALTUNG (dieselbe Bedingung wie verwaltungZentral in der Oberfläche: nur
// dann fehlen dort die Reiter Ferien und Version, und nur dann erreicht man die Verwaltung an der Wurzel). Sonst liest jedes Fach wie vorher nur seinen
// eigenen Wert, und die Fach-Verwaltung schreibt ihn wie vorher. Mit Schaltern schreibt kein Fach mehr in app_settings oder school_holidays; die alten
// Werte bleiben stehen (Rückweg: nach konten-zurueck gelten sie wieder).
//
// Ohne Laufzeit-Import von @app. Konto-Tabellen nur über roh() derselben Verbindung (Wächterregel).

import type { DatabaseSync } from "node:sqlite";
import { kontoAudit } from "./audit.ts";
import { alle, eine, inTransaktion, kontoFach, kontoRoh, kontoSchemaDa, schreibe, type KontoRoh } from "./db.ts";
import { KINDER_MAIL_ARTEN, type MailKind } from "../../src/shared/mail-types.ts";
import { faecherListe, kontoSitzungAn, kontoVerwaltungAn } from "./schalter.ts";

type Umgebung = Record<string, string | undefined>;

export const SCHUL_SCHLUESSEL = ["schulname", "ferien", "mitteilungen-standard", "email-standard"] as const;
export type SchulSchluessel = (typeof SCHUL_SCHLUESSEL)[number];
export const istSchulSchluessel = (wert: unknown): wert is SchulSchluessel => SCHUL_SCHLUESSEL.includes(wert as SchulSchluessel);

/** Schlüssel, die je Fach abweichen dürfen (Plan 17.3 Nr. 3) */
export const MIT_ABWEICHUNG: readonly SchulSchluessel[] = ["mitteilungen-standard", "email-standard"];
export const hatAbweichung = (s: SchulSchluessel): boolean => MIT_ABWEICHUNG.includes(s);

/** Umgebungsvariable mit Vorrang (nur zum Anzeigen, nie änderbar) */
export const UMGEBUNG_VON: Partial<Record<SchulSchluessel, string>> = { schulname: "SCHOOL_NAME" };

export type SchulQuelle = "umgebung" | "fach" | "alle" | "rueckfall";

const FACH = /^[a-z]{2,20}$/;
const ART = /^[a-z][a-z-]{0,39}$/;
const TAG = /^\d{4}-\d{2}-\d{2}$/;
export const SCHULNAME_MAX = 120;
export const FERIEN_MAX = 200;

/**
 * Arten nur für Kinder: in „email-standard“ nie „an“ (Datenschutz, siehe KINDER_MAIL_ARTEN), in „mitteilungen-standard“ gar nicht (Paket 19: Admins
 * schalten Mitteilungen an Kinder weder ein noch aus, ohne eigene Wahl gilt der Standard der App). Gespeicherte Werte von früher werden übergangen.
 */
export const istKinderMailArt = (art: string): boolean => KINDER_MAIL_ARTEN.includes(art as MailKind);

// ---------------------------------------------------------------------------------------------------------------------------------
// Werte

/** Eine Ferienzeile, wie sie global gespeichert wird (dieselben Felder wie FerienRow der Fach-Tabelle) */
export interface FerienZeile { id: string; from: string; to: string; name: string; source: "openholidays" | "builtin"; updatedAt: string }
export interface FerienWert { land: string; liste: FerienZeile[] }
/** Art → an (true) oder aus (false); fehlt eine Art, gilt die nächste Stufe */
export type StandardWert = Record<string, boolean>;

export interface SchulWerte {
  schulname: string;
  ferien: FerienWert;
  "mitteilungen-standard": StandardWert;
  "email-standard": StandardWert;
}

/** Prüft und vereinheitlicht einen Wert; null bei Ungültigem (beim Lesen: Zeile wird übergangen, beim Schreiben: 400) */
export function pruefeWert<S extends SchulSchluessel>(s: S, wert: unknown): SchulWerte[S] | null {
  switch (s) {
    case "schulname": {
      if (typeof wert !== "string") return null;
      const t = wert.replace(/\s+/g, " ").trim();
      return (t.length > 0 && t.length <= SCHULNAME_MAX ? t : null) as SchulWerte[S] | null;
    }
    case "ferien": {
      if (!wert || typeof wert !== "object") return null;
      const w = wert as Record<string, unknown>;
      if (typeof w.land !== "string" || !/^[A-Z]{2}$/.test(w.land) || !Array.isArray(w.liste) || w.liste.length > FERIEN_MAX) return null;
      const liste: FerienZeile[] = [];
      for (const z of w.liste as Record<string, unknown>[]) {
        if (!z || typeof z !== "object") return null;
        const { id, from, to, name, source, updatedAt } = z;
        if (typeof id !== "string" || !id || id.length > 100 || typeof from !== "string" || !TAG.test(from) || typeof to !== "string" || !TAG.test(to) || to < from) return null;
        if (typeof name !== "string" || name.length > 100 || typeof updatedAt !== "string" || updatedAt.length > 40) return null;
        liste.push({ id, from, to, name, source: source === "openholidays" ? "openholidays" : "builtin", updatedAt });
      }
      liste.sort((a, b) => (a.from < b.from ? -1 : a.from > b.from ? 1 : a.to < b.to ? -1 : a.to > b.to ? 1 : 0));
      return { land: w.land, liste } as SchulWerte[S];
    }
    case "mitteilungen-standard":
    case "email-standard": {
      if (!wert || typeof wert !== "object" || Array.isArray(wert)) return null;
      const aus: StandardWert = {};
      for (const [art, an] of Object.entries(wert as Record<string, unknown>)) {
        if (!ART.test(art) || typeof an !== "boolean") return null;
        // E-Mails an Kinder schaltet nur das Kind selbst ein: eine Vorgabe „an“ ist ungültig (beim Lesen wird die Zeile übergangen)
        if (s === "email-standard" && an && istKinderMailArt(art)) return null;
        if (s === "mitteilungen-standard" && istKinderMailArt(art)) continue;
        aus[art] = an;
      }
      return aus as SchulWerte[S];
    }
    default:
      return null;
  }
}

/**
 * Gespeicherter Wert (JSON) ohne die Kinder-Arten der Mitteilungen, für Export und Import: unverändert, wenn keine darin steht, null, wenn danach nichts
 * übrig bleibt (die Zeile entfällt). Unlesbares bleibt, wie es ist (darüber entscheidet die Prüfung des Imports).
 */
export function ohneKinderArten(schluessel: string, wert: string): string | null {
  if (schluessel !== "mitteilungen-standard") return wert;
  try {
    const alt = JSON.parse(wert) as unknown;
    if (!alt || typeof alt !== "object" || Array.isArray(alt)) return wert;
    const eintraege = Object.entries(alt);
    const neu = eintraege.filter(([art]) => !istKinderMailArt(art));
    return neu.length === eintraege.length ? wert : neu.length ? JSON.stringify(Object.fromEntries(neu)) : null;
  } catch { return wert; }
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Schalter

/**
 * Gilt die globale Einstellung für diese Fach-Verbindung? Konto-Schicht aktiv, Konto-Sitzung im Fach, KONTO_VERWALTUNG an, Konto-Schema da. Sonst null.
 * Ein Fach mit KONTO_SITZUNG=aus bleibt bei seinen eigenen Werten (seine Verwaltung zeigt dann auch die Reiter Ferien und Version wie vorher).
 */
export function schulEinstellungRoh(db: DatabaseSync, env: Umgebung = process.env): { roh: KontoRoh; fach: string } | null {
  const fach = kontoFach(db);
  if (!fach || !kontoSitzungAn(fach, env) || !kontoVerwaltungAn(env)) return null;
  const roh = kontoRoh(db);
  if (!roh || !kontoSchemaDa(roh)) return null;
  return { roh, fach };
}

/** Kurzform: wird die Einstellung für alle Fächer gelesen (und im Fach nicht mehr geschrieben)? */
export const schulEinstellungGlobal = (db: DatabaseSync, env: Umgebung = process.env): boolean => schulEinstellungRoh(db, env) !== null;

// ---------------------------------------------------------------------------------------------------------------------------------
// Lesen

export interface SchulZeile { schluessel: SchulSchluessel; fach: string; wert: unknown; updatedAt: string; updatedByPerson: string | null }

const tabelleDa = (roh: KontoRoh) => !!eine(roh, "SELECT 1 AS x FROM sqlite_master WHERE type = 'table' AND name = 'konto__schul_einstellung'");

/** Alle Zeilen eines Schlüssels (oder aller Schlüssel); unlesbares JSON wird übergangen. Fehlt die Tabelle (Schema vor Stand 2), leer. */
export function schulZeilen(roh: KontoRoh, schluessel?: SchulSchluessel): SchulZeile[] {
  if (!tabelleDa(roh)) return [];
  const zeilen = schluessel
    ? alle<{ schluessel: string; fach: string; wert: string; updated_at: string; updated_by_person: string | null }>(roh, "SELECT schluessel, fach, wert, updated_at, updated_by_person FROM konto__schul_einstellung WHERE schluessel = ? ORDER BY fach", schluessel)
    : alle<{ schluessel: string; fach: string; wert: string; updated_at: string; updated_by_person: string | null }>(roh, "SELECT schluessel, fach, wert, updated_at, updated_by_person FROM konto__schul_einstellung ORDER BY schluessel, fach");
  const aus: SchulZeile[] = [];
  for (const z of zeilen) {
    if (!istSchulSchluessel(z.schluessel)) continue;
    let wert: unknown;
    try { wert = JSON.parse(z.wert); } catch { continue; }
    const geprueft = pruefeWert(z.schluessel, wert);
    if (geprueft === null) continue;
    aus.push({ schluessel: z.schluessel, fach: z.fach, wert: geprueft, updatedAt: z.updated_at, updatedByPerson: z.updated_by_person });
  }
  return aus;
}

/**
 * Wert der Umgebung (nur Schlüssel mit Umgebungsvariable), sonst undefined. Der Schulname gilt wie vorher immer, wenn er nicht leer ist (nur Leerraum
 * zusammengezogen, ohne die Längengrenze der Verwaltung): Ein langer Wert in der .env wird nicht stillschweigend übergangen.
 */
export function umgebungsWert<S extends SchulSchluessel>(s: S, env: Umgebung = process.env): SchulWerte[S] | undefined {
  const name = UMGEBUNG_VON[s];
  const roh = name ? env[name]?.trim() : undefined;
  if (!roh) return undefined;
  if (s === "schulname") return roh.replace(/\s+/g, " ") as SchulWerte[S];
  return pruefeWert(s, roh) ?? undefined;
}

/** Wert eines Fachs aus den Zeilen (ohne Umgebung und Rückfall): Fach-Zeile (nur mit Abweichung), sonst Zeile für alle */
export function zeilenWert<S extends SchulSchluessel>(zeilen: readonly SchulZeile[], s: S, fach: string): { wert: SchulWerte[S]; quelle: "fach" | "alle" } | undefined {
  if (hatAbweichung(s)) {
    const eigen = zeilen.find((z) => z.schluessel === s && z.fach === fach);
    if (eigen) return { wert: eigen.wert as SchulWerte[S], quelle: "fach" };
  }
  const global = zeilen.find((z) => z.schluessel === s && z.fach === "");
  return global ? { wert: global.wert as SchulWerte[S], quelle: "alle" } : undefined;
}

/**
 * Wert eines Schlüssels für dieses Fach: Umgebung, Fach-Zeile, Zeile für alle, Rückfall (der bisherige Fach-Wert). Ohne Konto-Schicht oder ohne
 * KONTO_VERWALTUNG nur Umgebung und Rückfall, also wie vorher. Lässt sich die Konto-Tabelle nicht lesen, gilt der Rückfall (Zeile im Protokoll).
 */
export function liesSchulEinstellung<S extends SchulSchluessel, R>(db: DatabaseSync, s: S, rueckfall: () => R, env: Umgebung = process.env): { wert: SchulWerte[S] | R; quelle: SchulQuelle } {
  const u = umgebungsWert(s, env);
  if (u !== undefined) return { wert: u, quelle: "umgebung" };
  const g = schulEinstellungRoh(db, env);
  if (g) {
    try {
      const treffer = zeilenWert(schulZeilen(g.roh, s), s, g.fach);
      if (treffer) return treffer;
    } catch (fehler) {
      console.error(`[konto] Schuleinstellung ${s} nicht lesbar, es gilt der Wert im Fach: ${(fehler as Error).message}`);
    }
  }
  return { wert: rueckfall(), quelle: "rueckfall" };
}

/**
 * Standard einer Art (mitteilungen-standard, email-standard) für dieses Fach: Fach-Zeile, sonst Zeile für alle; undefined, wenn keine Zeile die Art
 * festlegt oder die globale Einstellung nicht gilt (dann der bisherige Standard im Code). Fehler beim Lesen: undefined (Zeile im Protokoll).
 */
export function artStandard(db: DatabaseSync, s: "mitteilungen-standard" | "email-standard", art: string, env: Umgebung = process.env): boolean | undefined {
  const g = schulEinstellungRoh(db, env);
  if (!g) return undefined;
  try {
    return artAusZeilen(schulZeilen(g.roh, s), s, art, g.fach);
  } catch (fehler) {
    console.error(`[konto] Schuleinstellung ${s} nicht lesbar, es gilt der Standard im Code: ${(fehler as Error).message}`);
    return undefined;
  }
}

/** Reine Regel je Art: Fach-Zeile, sonst Zeile für alle, sonst undefined */
export function artAusZeilen(zeilen: readonly SchulZeile[], s: "mitteilungen-standard" | "email-standard", art: string, fach: string): boolean | undefined {
  const eigen = zeilen.find((z) => z.schluessel === s && z.fach === fach)?.wert as StandardWert | undefined;
  if (eigen && typeof eigen[art] === "boolean") return eigen[art];
  const global = zeilen.find((z) => z.schluessel === s && z.fach === "")?.wert as StandardWert | undefined;
  return global && typeof global[art] === "boolean" ? global[art] : undefined;
}

/** Zeitpunkt der letzten Änderung eines Schlüssels (alle Zeilen), für den Abgleich im Speicher (Ferien); null ohne Zeile oder ohne globale Einstellung */
export function schulEinstellungStand(db: DatabaseSync, s: SchulSchluessel, env: Umgebung = process.env): string | null {
  const g = schulEinstellungRoh(db, env);
  if (!g || !tabelleDa(g.roh)) return null;
  return eine<{ stand: string | null }>(g.roh, "SELECT MAX(updated_at) AS stand FROM konto__schul_einstellung WHERE schluessel = ?", s)?.stand ?? null;
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Schreiben

export class SchulEinstellungFehler extends Error {
  constructor(message: string, readonly code: string) { super(message); }
}

/**
 * Setzt eine Zeile (wert null: entfernt sie; bei „alle Fächer“ gilt dann wieder der Wert im Fach). Prüft Schlüssel, Fach und Wert, schreibt in einer
 * Transaktion samt Audit „schuleinstellung-geaendert“ (Fach oder leer, ohne Wert). Liefert true, wenn sich etwas geändert hat. Wer das darf, prüft
 * der Aufrufer (Verwaltung: Plattform-Admin für alle Zeilen, Fach-Admin nur die Fach-Zeilen seiner Fächer).
 */
export function setzeSchulEinstellung(
  roh: KontoRoh,
  a: { schluessel: SchulSchluessel; fach: string; wert: unknown; person: string | null; jetzt?: string; env?: Umgebung },
): boolean {
  const env = a.env ?? process.env;
  const jetzt = a.jetzt ?? new Date().toISOString();
  if (!istSchulSchluessel(a.schluessel)) throw new SchulEinstellungFehler("Diese Einstellung gibt es nicht.", "schluessel-unbekannt");
  if (a.fach !== "") {
    if (!FACH.test(a.fach) || !faecherListe(env).includes(a.fach)) throw new SchulEinstellungFehler("Dieses Fach gibt es nicht.", "fach-unbekannt");
    if (!hatAbweichung(a.schluessel)) throw new SchulEinstellungFehler("Diese Einstellung gilt für alle Fächer gleich.", "ohne-abweichung");
  }
  if (a.schluessel === "mitteilungen-standard" && a.wert && typeof a.wert === "object" && Object.keys(a.wert).some(istKinderMailArt)) {
    throw new SchulEinstellungFehler("Mitteilungen an Kinder schalten nur die Kinder selbst ein.", "kinder-selbst");
  }
  const wert = a.wert === null ? null : pruefeWert(a.schluessel, a.wert);
  if (a.wert !== null && wert === null) throw new SchulEinstellungFehler("Der Wert ist ungültig.", "wert-ungueltig");
  return inTransaktion(roh, () => {
    const alt = eine<{ wert: string }>(roh, "SELECT wert FROM konto__schul_einstellung WHERE schluessel = ? AND fach = ?", a.schluessel, a.fach);
    const neu = wert === null ? null : JSON.stringify(wert);
    if ((alt?.wert ?? null) === neu) return false;
    if (neu === null) schreibe(roh, "DELETE FROM konto__schul_einstellung WHERE schluessel = ? AND fach = ?", a.schluessel, a.fach);
    else schreibe(
      roh,
      `INSERT INTO konto__schul_einstellung (schluessel, fach, wert, updated_at, updated_by_person) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(schluessel, fach) DO UPDATE SET wert = excluded.wert, updated_at = excluded.updated_at, updated_by_person = excluded.updated_by_person`,
      a.schluessel, a.fach, neu, jetzt, a.person,
    );
    kontoAudit(roh, "schuleinstellung-geaendert", a.person, { fach: a.fach || undefined, zeit: jetzt, rolle: a.schluessel, von: a.person });
    return true;
  });
}

/** Für die Fach-Seite: Schreibt das Fach seinen Wert noch selbst? (nur ohne globale Einstellung) */
export const fachSchreibtSelbst = (db: DatabaseSync, env: Umgebung = process.env): boolean => !schulEinstellungGlobal(db, env);

/** Einrichtungsassistent eines Fachs mit globaler Einstellung: Der Schulname wird der Wert für alle Fächer, wenn es noch keinen gibt (sonst nichts) */
export function schulnameAusEinrichtung(db: DatabaseSync, name: string, env: Umgebung = process.env): boolean {
  const g = schulEinstellungRoh(db, env);
  if (!g) return false;
  try {
    if (schulZeilen(g.roh, "schulname").some((z) => z.fach === "")) return false;
    return setzeSchulEinstellung(g.roh, { schluessel: "schulname", fach: "", wert: name, person: null, env });
  } catch (fehler) {
    console.error(`[konto] Schulname aus der Einrichtung nicht übernommen: ${(fehler as Error).message}`);
    return false;
  }
}
