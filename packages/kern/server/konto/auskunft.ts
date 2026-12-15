// Auskunft und Löschen über alle Fächer einer Person (Plan einheitliche Anmeldung, 5.1 „Löschen“, Runde 6, Betroffenenrechte): Das Konto
// schafft die fachübergreifende Verarbeitung, deshalb gibt es einen Weg, alles zu einer Person zu finden und zu löschen. Frage 15 ist
// entschieden: Kinder löscht eine Lehrkraft nur im Fach (deleteStudent). Dies hier ist ein Betreiberwerkzeug (merici-daten konten-auskunft,
// konten-loeschen) und für Plattform-Admins nur lesend (Auskunft); Lehrkräfte bekommen keine Löschfunktion über Fächer.
//
// Auskunft: nur Zahlen und Namen von Tabellen, nie Inhalte, Namen oder Kennungen. Je Fach-Person: Zeilen aller Tabellen des Fachs, die eine
// Spalte user_id oder owner_id tragen und die Person nennen (dazu die Zeile in users selbst). Dazu die Konto-Seite (Identitäten, Sitzungen,
// Abmelde-Marke, Zweifelsfälle, Sperrmarken, Anträge, Rechte, Klassenlehrkraft-Zeilen, Zugriffe, Audit).
//
// Löschen: je Fach-Person erst die Konto-Spuren (Löschkette), dann die Fach-Zeile in users (die Fremdschlüssel der Fach-Tabellen löschen
// mit: Ergebnisse, Sitzungen, MCP-Schlüssel, Push-Abos, Mitgliedschaften). Eine Lehrkraft nimmt ihre eigenen Inhalte mit (Tabellen mit
// owner_id ON DELETE CASCADE: Übungsblätter, Serien, Pläne, Entwürfe, Werkstatt; ihre Klassen bleiben dagegen ohne Besitzer stehen,
// classes.owner_id ist ON DELETE SET NULL, und auch Rechte und Rollen fallen mit ihr weg): Das gibt es nur mit ausdrücklicher Zustimmung
// (mitLehrkraeften), sonst KontoFehler „lehrkraft“ und nichts wird geändert. Das Löschprotokoll bekommt einen Eintrag als letzten
// Schritt vor dem COMMIT. Die Verbindung muss Fremdschlüssel eingeschaltet haben (PRAGMA foreign_keys = ON, oeffneKonten tut das).
// Ohne Laufzeit-Import von @app.

import { AUDIT_SYSTEM, auditVonDa, kontoAudit } from "./audit.ts";
import { alle, eine, schreibe, type KontoRoh } from "./db.ts";
import { entfernePerson, loescheKontoSpuren } from "./loeschkette.ts";
import { fachPersonenVon, KontoFehler, type FachPersonSicht } from "./operationen.ts";
import { MERKZEILEN } from "./person-einstellung.ts";
import { KETTE } from "./personen.ts";
import { protokolliereFachPersonen } from "./protokoll-betrieb.ts";
import { schluesselHash, sperrSalz } from "./vorschlaege.ts";

const q = (n: string) => `"${n.replaceAll('"', '""')}"`;
const tabelleDa = (roh: KontoRoh, name: string) => !!eine(roh, "SELECT 1 AS x FROM sqlite_master WHERE type = 'table' AND name = ?", name);
const FACH_NAME = /^[a-z]{2,20}$/;

/** aktion: was beim Löschen der Fach-Zeile mit diesen Zeilen geschieht (Fremdschlüssel auf users): CASCADE gelöscht, SET NULL ohne Person, sonst bleiben sie/ohne Schlüssel */
export interface AuskunftTabelle { tabelle: string; spalte: string; zeilen: number; aktion: string }
export interface AuskunftFachPerson {
  fach: string;
  rolle: string;
  quelle: string;
  /** gibt es die Fach-Zeile (users) noch? */
  fachZeile: boolean;
  tabellen: AuskunftTabelle[];
}
export interface Auskunft {
  person: string;
  zustand: string;
  zusammengefuehrteAufgegebene: number;
  fachPersonen: AuskunftFachPerson[];
  konto: Record<string, number>;
}

/** Zeilen einer Fach-Person in allen Tabellen ihres Fachs mit einer Spalte user_id oder owner_id (nur Nicht-Null-Zählungen) */
function fachTabellen(roh: KontoRoh, fach: string, userId: string): AuskunftTabelle[] {
  if (!FACH_NAME.test(fach)) return [];
  const praefix = `${fach}__`;
  const tabellen = alle<{ name: string }>(roh, "SELECT name FROM sqlite_master WHERE type = 'table' AND substr(name, 1, ?) = ? ORDER BY name", praefix.length, praefix).map((t) => t.name);
  const aus: AuskunftTabelle[] = [];
  for (const t of tabellen) {
    const spalten = alle<{ name: string }>(roh, `PRAGMA table_info(${q(t)})`).map((s) => s.name);
    const kurz = t.slice(praefix.length);
    const kandidaten = kurz === "users" ? ["id"] : ["user_id", "owner_id"].filter((s) => spalten.includes(s));
    for (const spalte of kandidaten) {
      const n = Number(eine<{ n: number }>(roh, `SELECT count(*) AS n FROM ${q(t)} WHERE ${q(spalte)} = ?`, userId)!.n);
      const fk = alle<{ from: string; table: string; on_delete: string }>(roh, `PRAGMA foreign_key_list(${q(t)})`).find((f) => f.from === spalte && f.table === `${fach}__users`);
      if (n > 0) aus.push({ tabelle: kurz, spalte, zeilen: n, aktion: kurz === "users" ? "Zeile selbst" : (fk?.on_delete ?? "ohne Fremdschlüssel") });
    }
  }
  return aus;
}

/** Auskunft über eine Person (Zahlen). Wirft KontoFehler „unbekannt“, wenn es sie nicht gibt. */
export function auskunftUeberPerson(roh: KontoRoh, personId: string): Auskunft {
  const p = eine<{ id: string; state: string }>(roh, "SELECT id, state FROM konto__person WHERE id = ?", personId);
  if (!p) throw new KontoFehler("unbekannt", "Diese Person gibt es nicht.");
  const fachPersonen = fachPersonenVon(roh, p.id);
  const salz = sperrSalz(roh);
  const hashes = fachPersonen.flatMap((f) => f.schluessel.map((s) => schluesselHash(salz, f.fach, s)));
  const zahl = (sql: string, ...pa: (string | number | null)[]) => Number(eine<{ n: number }>(roh, sql, ...pa)!.n);
  const bedingungen: string[] = [];
  const parameter: string[] = [];
  for (const f of fachPersonen) { bedingungen.push("(fach_a = ? AND user_a = ?) OR (fach_b = ? AND user_b = ?)"); parameter.push(f.fach, f.userId, f.fach, f.userId); }
  if (hashes.length) {
    const platz = hashes.map(() => "?").join(",");
    bedingungen.push(`hash_a IN (${platz}) OR hash_b IN (${platz})`);
    parameter.push(...hashes, ...hashes);
  }
  return {
    person: p.id,
    zustand: p.state,
    zusammengefuehrteAufgegebene: zahl("SELECT count(*) AS n FROM konto__person WHERE merged_into = ?", p.id),
    fachPersonen: fachPersonen.map((f) => {
      const z = eine<{ rolle: string; quelle: string }>(roh, "SELECT rolle, quelle FROM konto__zuordnung WHERE fach = ? AND user_id = ?", f.fach, f.userId)!;
      const tabellen = fachTabellen(roh, f.fach, f.userId);
      return { fach: f.fach, rolle: z.rolle, quelle: z.quelle, fachZeile: tabellen.some((t) => t.tabelle === "users"), tabellen };
    }),
    konto: {
      identitaeten: zahl("SELECT count(*) AS n FROM konto__identitaet WHERE person_id = ?", p.id),
      sitzungen: zahl("SELECT count(*) AS n FROM konto__sitzung WHERE person_id = ?", p.id),
      anmeldecodes: zahl("SELECT count(*) AS n FROM konto__login_code WHERE person_id = ?", p.id),
      pushAbos: zahl("SELECT count(*) AS n FROM konto__push_abo WHERE person_id = ?", p.id),
      benachrichtigungen: zahl("SELECT count(*) AS n FROM konto__benachrichtigung WHERE person_id = ?", p.id),
      // ohne die Merkzeilen (erstbefuellt, nach-import): sie sind keine Einstellungen der Person
      einstellungen: zahl(`SELECT count(*) AS n FROM konto__person_einstellung WHERE person_id = ? AND schluessel NOT IN (${MERKZEILEN.map(() => "?").join(", ")})`, p.id, ...MERKZEILEN),
      mcpSchluessel: zahl("SELECT count(*) AS n FROM konto__mcp_schluessel WHERE person_id = ?", p.id),
      abmeldeMarke: zahl("SELECT count(*) AS n FROM konto__abmeldung WHERE person_id = ?", p.id),
      zweifelsfaelleUndSperrliste: bedingungen.length ? zahl(`SELECT count(*) AS n FROM konto__verknuepfung_vorschlag WHERE ${bedingungen.join(" OR ")}`, ...parameter) : 0,
      antraege: zahl("SELECT count(*) AS n FROM konto__antrag WHERE person_id = ?", p.id) + (fachPersonen.length ? zahl(`SELECT count(*) AS n FROM konto__antrag WHERE ${fachPersonen.map(() => "(fach = ? AND kind_user_id = ?)").join(" OR ")}`, ...fachPersonen.flatMap((f) => [f.fach, f.userId])) : 0),
      freigaben: zahl("SELECT count(*) AS n FROM konto__freigabe WHERE angefragt_von = ? OR entschieden_von = ?", p.id, p.id),
      rechte: zahl("SELECT count(*) AS n FROM konto__recht WHERE person_id = ?", p.id),
      klassenlehrkraft: zahl("SELECT count(*) AS n FROM konto__klassenlehrkraft WHERE person_id = ?", p.id),
      einzelkindRechte: zahl("SELECT count(*) AS n FROM konto__klassenlehrkraft_kind WHERE lehrkraft_person_id = ? OR kind_person_id = ?", p.id, p.id),
      zugriffe: zahl("SELECT count(*) AS n FROM konto__zugriff WHERE person_id = ?", p.id),
      // als betroffene oder als handelnde Person, auch mit der Kennung einer in ihr aufgegangenen Person (wie entfernePerson)
      audit: zahl(`${KETTE} SELECT count(*) AS n FROM konto__audit WHERE person_id IN (SELECT id FROM kette)${auditVonDa(roh) ? " OR von_person_id IN (SELECT id FROM kette)" : ""}`, p.id),
    },
  };
}

export interface LoeschenErgebnis {
  person: string;
  faecher: { fach: string; rolle: string; fachZeileGeloescht: boolean }[];
  /** Zeilen eigener Inhalte (owner_id ON DELETE CASCADE) der Fach-Personen, die mit der Fach-Zeile verschwinden */
  eigeneInhalteMitgeloescht: number;
}

/**
 * Löscht eine Person in allen Fächern (siehe Kopf). LÄUFT IN der Transaktion des Aufrufers. Nach dem Löschen der Fach-Zeilen schreibt die
 * Funktion das Löschprotokoll (letzter Schritt vor dem COMMIT). `trocken` gibt es hier nicht: Der Aufrufer nimmt die Transaktion zurück.
 */
export function loeschePersonUeberAlleFaecher(roh: KontoRoh, personId: string, opt: { mitLehrkraeften?: boolean; jetzt?: string; ordner?: string | null } = {}): LoeschenErgebnis {
  const jetzt = opt.jetzt ?? new Date().toISOString();
  const p = eine<{ id: string }>(roh, "SELECT id FROM konto__person WHERE id = ?", personId);
  if (!p) throw new KontoFehler("unbekannt", "Diese Person gibt es nicht.");
  const fachPersonen: FachPersonSicht[] = fachPersonenVon(roh, p.id);
  const lehrkraefte = fachPersonen.filter((f) => f.rolle === "teacher");
  let eigene = 0;
  for (const f of fachPersonen) {
    if (!FACH_NAME.test(f.fach) || !tabelleDa(roh, `${f.fach}__users`)) throw new KontoFehler("fach-fehlt", `Die Tabellen des Fachs ${f.fach} fehlen in der Datei: nichts gelöscht.`);
    eigene += fachTabellen(roh, f.fach, f.userId).filter((t) => t.spalte === "owner_id" && t.aktion === "CASCADE").reduce((summe, t) => summe + t.zeilen, 0);
  }
  if (lehrkraefte.length && !opt.mitLehrkraeften) {
    throw new KontoFehler("lehrkraft", `${lehrkraefte.length} Fach-Person(en) sind Lehrkraft (${eigene} Zeile(n) eigener Inhalte wie Übungsblätter, Serien und Pläne würden mitgelöscht): nur mit ausdrücklicher Zustimmung.`);
  }

  const ergebnis: LoeschenErgebnis = { person: p.id, faecher: [], eigeneInhalteMitgeloescht: eigene };
  const protokoll: FachPersonSicht[] = [];
  for (const f of fachPersonen) {
    const kette = loescheKontoSpuren(roh, f.fach, f.userId, { jetzt, ohneSperrmarken: true, protokollArt: "person-geloescht", handelnd: AUDIT_SYSTEM });
    const n = Number(schreibe(roh, `DELETE FROM ${q(`${f.fach}__users`)} WHERE id = ?`, f.userId).changes);
    protokoll.push(kette.fachPerson);
    ergebnis.faecher.push({ fach: f.fach, rolle: f.rolle, fachZeileGeloescht: n === 1 });
  }
  // eine Person ohne Zuordnung (oder deren letzte Zuordnung eben fiel) ist weg; sonst jetzt entfernen
  if (eine(roh, "SELECT 1 AS x FROM konto__person WHERE id = ?", p.id)) entfernePerson(roh, p.id);
  kontoAudit(roh, "person-geloescht", null, { zahl: fachPersonen.length, zeit: jetzt, von: AUDIT_SYSTEM });
  protokolliereFachPersonen(opt.ordner ?? null, "person-geloescht", protokoll);
  return ergebnis;
}
