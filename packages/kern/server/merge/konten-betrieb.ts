// Betrieb des Kontos für das Werkzeug (merici-daten konten-*), Plan einheitliche Anmeldung, 3.4 und 5c: Trennen, Zusammenführen,
// Sperren, Entsperren, Anwenden der Abmeldungen, Aufräumen, Checkpoint und Auskunft über das Löschprotokoll. Diese Schicht öffnet die
// Gesamtdatei (mit busy_timeout, bei laufenden Fach-Workern: WAL und kurze Transaktionen genügen), prüft Marke und Konto-Schema und
// verbindet jede Operation mit dem Löschprotokoll. Die Regeln selbst stehen in server/konto/operationen.ts und bereinigen.ts.
// Im Protokoll (konto__audit) steht als handelnde Person „system“: Das Werkzeug läuft ohne Anmeldung.
// Ausgaben nur Zahlen und Codes: nie Namen, Kennungen oder Schlüsselwerte.

import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { MERICI_ANWENDUNG } from "../fach-db/fach-database.ts";
import { AUDIT_SYSTEM } from "../konto/audit.ts";
import { bereinigeKonto, type BereinigenBericht, type BereinigenOptionen } from "../konto/bereinigen.ts";
import { inTransaktion, kontoSchemaDa } from "../konto/db.ts";
import { auskunftUeberPerson, loeschePersonUeberAlleFaecher, type Auskunft, type LoeschenErgebnis } from "../konto/auskunft.ts";
import { protokollBefund, type ProtokollArt, type ProtokollBefund } from "../konto/loeschprotokoll.ts";
import { protokolliereFachPersonen } from "../konto/protokoll-betrieb.ts";
import {
  entsperren, sperren, trennen, waehlePerson, zusammenfuehren,
  type FachPersonSicht, type SperrErgebnis, type TrennenErgebnis, type ZusammenfuehrenErgebnis, type ZusammenfuehrenOptionen,
} from "../konto/operationen.ts";
import { wendeAbmeldungenAn, type AbmeldungenBericht } from "./abmeldungen.ts";
import { existiert } from "./dateien.ts";
import { sichereGesamt, sicherungsName } from "./sichern.ts";
import { GESAMT_DATEI } from "./zusammenfuehren.ts";

export const BUSY_MS = 20_000;

/** Pfad der Gesamtdatei im Datenordner */
export const gesamtDatei = (ordner: string) => path.join(ordner, GESAMT_DATEI);

/**
 * Öffnet die Gesamtdatei für Konto-Operationen: Marke der Gesamtdatei, Konto-Schema vorhanden, busy_timeout, Fremdschlüssel an
 * (die Kaskaden von konto__* hängen daran). Ändert nichts an der Datei (kein journal_mode).
 */
export function oeffneKonten(ordner: string, opt: { schemaNoetig?: boolean } = {}): DatabaseSync {
  const datei = gesamtDatei(ordner);
  if (!existiert(datei)) throw new Error(`${datei} fehlt.`);
  const db = new DatabaseSync(datei);
  try {
    db.exec(`PRAGMA busy_timeout = ${BUSY_MS}`);
    const marke = (db.prepare("PRAGMA application_id").get() as { application_id: number }).application_id;
    if (marke !== MERICI_ANWENDUNG) throw new Error(`${datei} ist keine Merici-Gesamtdatei (Marke fehlt): nichts geändert.`);
    db.exec("PRAGMA foreign_keys = ON");
    if ((opt.schemaNoetig ?? true) && !kontoSchemaDa(db)) throw new Error("In der Gesamtdatei gibt es noch kein Konto-Schema (konto__*): nichts zu tun.");
    return db;
  } catch (e) {
    db.close();
    throw e;
  }
}

/** Schreibt das Löschprotokoll innerhalb der Transaktion der Operation (Wirft: dann gilt nichts) */
const protokoll = (ordner: string, art: ProtokollArt, personen: FachPersonSicht[]) => protokolliereFachPersonen(ordner, art, personen);

function mitKonten<T>(ordner: string, fn: (db: DatabaseSync) => T, opt: { schemaNoetig?: boolean } = {}): T {
  const db = oeffneKonten(ordner, opt);
  try {
    return fn(db);
  } finally {
    db.close();
  }
}

export interface KontenTrennenBericht extends Omit<TrennenErgebnis, "abgetrennt" | "verbleibend" | "betroffen"> { verbleibendeFachPersonen: number }

/** Trennt eine Fach-Person von ihrer Konto-Person; Abmelde-Marken kommen ins Löschprotokoll */
export function kontenTrennen(ordner: string, ziel: { fach: string; userId: string }, opt: { jetzt?: string } = {}): KontenTrennenBericht {
  return mitKonten(ordner, (db) => {
    const e = trennen(db, ziel, { jetzt: opt.jetzt, handelnd: AUDIT_SYSTEM, vorCommit: (r) => protokoll(ordner, "abmeldung", r.betroffen) });
    return { person: e.person, neuePerson: e.neuePerson, sperrmarken: e.sperrmarken, verbleibendeFachPersonen: e.verbleibend.length };
  });
}

export type KontenZusammenfuehrenBericht = Omit<ZusammenfuehrenErgebnis, "betroffen"> & { fachPersonen: number };

/** Führt zwei Personen zusammen (Angaben: Person-ID oder „<fach>:<users.id>“) */
export function kontenZusammenfuehren(ordner: string, a: string, b: string, opt: ZusammenfuehrenOptionen = {}): KontenZusammenfuehrenBericht {
  return mitKonten(ordner, (db) => {
    const pa = waehlePerson(db, a);
    const pb = waehlePerson(db, b);
    const e = zusammenfuehren(db, pa, pb, { ...opt, handelnd: AUDIT_SYSTEM, vorCommit: (r) => { if (r.neuGesperrt) protokoll(ordner, "gesperrt", r.betroffen); } });
    const { betroffen, ...rest } = e;
    return { ...rest, fachPersonen: betroffen.length };
  });
}

export interface KontenSperrBericht { person: string; geaendert: boolean; kontoSitzungen: number; fachPersonen: number; faecher: AbmeldungenBericht[] }

/** Sperrt eine Person in allen Fächern und bereinigt danach Fach-Sitzungen und MCP-Schlüssel (konten-abmeldungen-anwenden) */
export function kontenSperren(ordner: string, person: string, opt: { jetzt?: string } = {}): KontenSperrBericht {
  return mitKonten(ordner, (db) => {
    const e = sperren(db, waehlePerson(db, person), { jetzt: opt.jetzt, handelnd: AUDIT_SYSTEM, vorCommit: (r) => protokoll(ordner, "gesperrt", r.betroffen) });
    const faecher = wendeAbmeldungenAn(db, { jetzt: opt.jetzt });
    return { person: e.person, geaendert: e.geaendert, kontoSitzungen: e.sitzungen, fachPersonen: e.betroffen.length, faecher };
  });
}

/** Hebt eine Sperre auf; das Löschprotokoll bekommt ein „entsperrt“, damit eine Wiederherstellung sie nicht wieder einsetzt */
export function kontenEntsperren(ordner: string, person: string, opt: { jetzt?: string } = {}): Omit<KontenSperrBericht, "faecher" | "kontoSitzungen"> {
  return mitKonten(ordner, (db) => {
    const e: SperrErgebnis = entsperren(db, waehlePerson(db, person), { jetzt: opt.jetzt, handelnd: AUDIT_SYSTEM, vorCommit: (r) => { if (r.geaendert) protokoll(ordner, "entsperrt", r.betroffen); } });
    return { person: e.person, geaendert: e.geaendert, fachPersonen: e.betroffen.length };
  });
}

/** konten-abmeldungen-anwenden: Sperren und Marken in die Fach-Tabellen (nur sessions und mcp_tokens) */
export function kontenAbmeldungenAnwenden(ordner: string, opt: { trocken?: boolean; jetzt?: string } = {}): AbmeldungenBericht[] {
  // ohne Konto-Schema gibt es nichts anzuwenden (leere Liste, kein Fehler)
  return mitKonten(ordner, (db) => wendeAbmeldungenAn(db, opt), { schemaNoetig: false });
}

/**
 * konten-bereinigen: Fristen und Aufbewahrung (5.1). Ohne `ausfuehren` ein Trockenlauf (derselbe Lauf, am Ende zurückgenommen). Vor dem
 * echten Lauf eine geprüfte Sicherung in <ordner>/backups, außer `ohneSicherung`.
 */
export async function kontenBereinigen(ordner: string, opt: BereinigenOptionen & { ausfuehren?: boolean; ohneSicherung?: boolean } = {}): Promise<BereinigenBericht & { sicherung: string | null }> {
  let sicherung: string | null = null;
  if (opt.ausfuehren && !opt.ohneSicherung) {
    sicherung = sicherungsName(ordner, "merici-vor-bereinigen");
    await sichereGesamt(gesamtDatei(ordner), sicherung);
  }
  return mitKonten(ordner, (db) => ({ ...bereinigeKonto(db, { ...opt, trocken: !opt.ausfuehren }), sicherung }));
}

/** konten-auskunft: alles zu einer Person über alle Fächer (nur Zahlen und Tabellennamen); Angabe: Person-ID oder <fach>:<users.id> */
export function kontenAuskunft(ordner: string, angabe: string): Auskunft {
  return mitKonten(ordner, (db) => auskunftUeberPerson(db, waehlePerson(db, angabe)));
}

export type KontenLoeschenBericht = LoeschenErgebnis & { trocken: boolean; sicherung: string | null };

/**
 * konten-loeschen: löscht eine Person in allen Fächern (Fach-Zeilen mit allem, was daran hängt, und die Konto-Spuren). Ohne `ausfuehren`
 * ein Trockenlauf (dieselbe Transaktion, am Ende zurückgenommen, ohne Eintrag im Löschprotokoll). Lehrkräfte nur mit `mitLehrkraeften`
 * (ihre Klassen gehen mit). Vor dem echten Lauf eine geprüfte Sicherung, außer `ohneSicherung`.
 */
export async function kontenLoeschen(ordner: string, angabe: string, opt: { ausfuehren?: boolean; mitLehrkraeften?: boolean; ohneSicherung?: boolean; jetzt?: string } = {}): Promise<KontenLoeschenBericht> {
  let sicherung: string | null = null;
  if (opt.ausfuehren && !opt.ohneSicherung) {
    sicherung = sicherungsName(ordner, "merici-vor-loeschen");
    await sichereGesamt(gesamtDatei(ordner), sicherung);
  }
  const trocken = !opt.ausfuehren;
  return mitKonten(ordner, (db) => {
    const person = waehlePerson(db, angabe);
    const ROLLBACK = Symbol("trocken");
    let bericht!: LoeschenErgebnis;
    try {
      inTransaktion(db, () => {
        bericht = loeschePersonUeberAlleFaecher(db, person, { mitLehrkraeften: opt.mitLehrkraeften, jetzt: opt.jetzt, ordner: trocken ? null : ordner });
        if (trocken) throw ROLLBACK;
      });
    } catch (e) {
      if (e !== ROLLBACK) throw e;
    }
    return { ...bericht, trocken, sicherung };
  });
}

/** checkpoint: schreibt das WAL in die Hauptdatei und kürzt es (vor Sicherung und Stillstand-Läufen). busy ≠ 0: es lief ein Leser dazwischen. */
export function checkpoint(ordner: string): { busy: number; log: number; checkpointed: number } {
  return mitKonten(ordner, (db) => {
    const r = db.prepare("PRAGMA wal_checkpoint(TRUNCATE)").get() as { busy: number; log: number; checkpointed: number };
    return { busy: Number(r.busy), log: Number(r.log), checkpointed: Number(r.checkpointed) };
  }, { schemaNoetig: false });
}

/** konten-protokoll: Zahlen über das Löschprotokoll (Einträge je Art, Rechte), ohne Inhalte */
export const kontenProtokoll = (ordner: string): ProtokollBefund => protokollBefund(ordner);
