// Manuelle Verknüpfung von Fach-Personen durch Plattform-Admins (Plan einheitliche Anmeldung, 2.6, 4.2, Etappe E4, Paket 13).
//
// Wozu: Kinder ohne IServ-Anmeldung (Anmeldecode, Einladung, CSV ohne Kennung) und lokale Konten haben keine Konto-Person und bekommen nie
// automatisch eine (2.6, 4.2). Wollen zwei Fach-Personen als eine Person gelten (ein Kind hat einen Code in Mathe und einen in Physik),
// legt eine Plattform-Admin-Person sie hier zusammen: Die Konto-Person entsteht erst dabei. Auch Fach-Personen, die die automatische
// Zuordnung nicht erkennt (Rolle verschieden, verschiedene Kennungen), lassen sich so von Hand verbinden.
//
// Regeln:
//   - Nie automatisch, nie durch Lehrkräfte (die beantragen nur, 2.6), nie über Demo-Personen.
//   - Der Weg ist dieselbe Zusammenführung wie sonst (konto/operationen.ts, zusammenfuehrenInTransaktion): gleiche Regeln für Rollen, Kennungen,
//     Sperrliste und Einzelkind-Rechte, gleiche Ausnahmen mit ausdrücklicher Bestätigung. Die Personen, die noch fehlen, entstehen in DERSELBEN
//     Transaktion: Scheitert die Zusammenführung, bleibt auch keine neue Konto-Person zurück.
//   - Eine neue Zuordnung trägt quelle „manuell“ und die anlegende Person (created_by). Eine IServ-Kennung (sub, iserv_uuid) der Fach-Person
//     wird nur übernommen, wenn sie über den Umgebungs-IServ angemeldet war und keiner anderen Konto-Person gehört (sonst Abbruch mit Code
//     „kennung“: Zweifelsfälle gehören in die Liste der Zweifelsfälle). Personen eines Verwaltungs-Anbieters und ohne Kennung bekommen keine
//     Identitätszeile (2.5a).
//   - Fach-Tabellen werden nur gelesen. Nichts wird in ihnen geändert.
// Ohne Laufzeit-Import von @app: nur node:sqlite, node:crypto und die Konto-Module.

import crypto from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { artVon, spaltenVon, tabelleDa, type Art } from "../merge/konten-personen.ts";
import { kontoAudit } from "./audit.ts";
import { alle, eine, inTransaktion, schreibe, type KontoRoh } from "./db.ts";
import {
  fachPersonenVon, KontoFehler, pruefeZusammenfuehren, zusammenfuehrenInTransaktion,
  type ZusammenfuehrenErgebnis, type ZusammenfuehrenOptionen, type ZusammenfuehrenVorpruefung,
} from "./operationen.ts";
import { personDerFachPerson } from "./personen.ts";

const FACH_NAME = /^[a-z]{2,20}$/;
const q = (n: string) => `"${n.replaceAll('"', '""')}"`;

/** Eine Fach-Person, wie die Verwaltung sie kennt: (Fach, users.id) */
export interface FachGriff { fach: string; userId: string }

export interface VerknuepfenOptionen extends ZusammenfuehrenOptionen {
  /** Fächer, die dieser Betrieb kennt (FAECHER): nur sie sind erlaubt */
  faecher: readonly string[];
}

export interface VerknuepfenErgebnis extends ZusammenfuehrenErgebnis {
  /** Konto-Personen, die erst durch diese Verknüpfung entstanden sind (0 bis 2) */
  neuAngelegt: number;
}

export interface VerknuepfenSeite { fach: string; userId: string; name: string; rolle: "teacher" | "student"; neu: boolean; auchIn: string[] }
export interface VerknuepfenVorpruefung extends ZusammenfuehrenVorpruefung {
  /** Fach-Personen, für die erst eine Konto-Person entsteht (0 bis 2) */
  neuePersonen: number;
  seiten: VerknuepfenSeite[];
}

interface Geladen { fach: string; userId: string; name: string; rolle: "teacher" | "student"; sub: string | null; uuid: string | null; art: Art }

const text = (v: unknown): string | null => (typeof v === "string" && v.trim() !== "" ? v : null);

/**
 * LIKE-Muster für einen Namen: Groß- und Kleinschreibung für Umlaute wie für ASCII (SQLite kennt bei LIKE nur ASCII), deshalb die
 * Schreibweisen wie eingegeben, kleingeschrieben und mit großem Anfangsbuchstaben je Wort. Sonderzeichen von LIKE sind entwertet.
 */
export function namensMuster(suche: string): string[] {
  const kapital = suche.replace(/(^|\s)(\S)/gu, (_m, vor: string, z: string) => vor + z.toUpperCase());
  return [...new Set([suche, suche.toLowerCase(), kapital])].map((m) => `%${m.replace(/[\\%_]/g, (z) => "\\" + z)}%`);
}

function pruefeFach(fach: string, erlaubt: readonly string[]) {
  if (!FACH_NAME.test(fach) || !erlaubt.includes(fach)) throw new KontoFehler("unbekannt", "Dieses Fach gibt es nicht.");
}

/** Fach-Person aus der Fach-Tabelle lesen (nur lesen), mit Art (Umgebung, Verwaltung, lokal, ohne Kennung); Demo ist ausgeschlossen */
function ladeFachPerson(roh: KontoRoh, griff: FachGriff, erlaubt: readonly string[]): Geladen {
  pruefeFach(griff.fach, erlaubt);
  const db = roh as unknown as DatabaseSync;
  const tabelle = `${griff.fach}__users`;
  if (!tabelleDa(db, tabelle)) throw new KontoFehler("unbekannt", "Dieses Fach gibt es nicht.");
  const sp = spaltenVon(db, tabelle);
  const spalte = (name: string, ersatz = "NULL") => (sp.has(name) ? q(name) : ersatz);
  const r = eine<Record<string, unknown>>(
    roh,
    `SELECT id, ${spalte("sub")} AS sub, ${spalte("iserv_uuid")} AS uuid, ${spalte("name", "''")} AS name, ${spalte("role", "'student'")} AS role, ${spalte("origin")} AS origin FROM ${q(tabelle)} WHERE id = ?`,
    griff.userId,
  );
  if (!r) throw new KontoFehler("unbekannt", "Diese Fach-Person gibt es nicht.");
  const verwaltung = tabelleDa(db, `${griff.fach}__user_identities`) && !!eine(roh, `SELECT 1 AS x FROM ${q(`${griff.fach}__user_identities`)} WHERE user_id = ?`, griff.userId);
  const p = { id: String(r.id), sub: text(r.sub), uuid: text(r.uuid), origin: text(r.origin) };
  const art = artVon(p, verwaltung);
  if (art === "demo") throw new KontoFehler("demo", "Demo-Personen lassen sich nicht verknüpfen.");
  return { fach: griff.fach, userId: p.id, name: typeof r.name === "string" ? r.name : "", rolle: r.role === "teacher" ? "teacher" : "student", sub: p.sub, uuid: p.uuid, art };
}

/**
 * Die Konto-Person einer Fach-Person; gibt es keine, wird sie angelegt (Zuordnung manuell, Identitätszeile nur für Personen des
 * Umgebungs-IServ mit freier Kennung). Läuft in der Transaktion des Aufrufers.
 */
function stelleBereit(roh: KontoRoh, g: Geladen, von: string | null, jetzt: string): { personId: string; neu: boolean } {
  const da = personDerFachPerson(roh, g.fach, g.userId);
  if (da) return { personId: da, neu: false };
  const mitIdentitaet = g.art === "umgebung" && !!g.sub;
  if (mitIdentitaet) {
    const belegt = eine(
      roh,
      "SELECT 1 AS x FROM konto__identitaet WHERE (aussteller = 'iserv' AND sub = ?) OR (iserv_uuid IS NOT NULL AND iserv_uuid = ?) OR (fach = ? AND user_id = ?)",
      g.sub!, g.uuid, g.fach, g.userId,
    );
    if (belegt) throw new KontoFehler("kennung", "Die IServ-Kennung dieser Fach-Person gehört im Konto schon einer Person. Bitte den Zweifelsfall in der Liste der Zweifelsfälle bearbeiten oder die vorhandene Konto-Person wählen.");
  }
  const personId = crypto.randomUUID();
  schreibe(roh, "INSERT INTO konto__person (id, created_at, state) VALUES (?, ?, 'aktiv')", personId, jetzt);
  schreibe(
    roh,
    "INSERT INTO konto__zuordnung (fach, user_id, person_id, quelle, rolle, stand, created_at, created_by, claims_stand) VALUES (?, ?, ?, 'manuell', ?, ?, ?, ?, NULL)",
    g.fach, g.userId, personId, g.rolle, jetzt, jetzt, von,
  );
  if (mitIdentitaet) {
    schreibe(roh, "INSERT INTO konto__identitaet (person_id, fach, user_id, aussteller, sub, iserv_uuid, updated_at) VALUES (?, ?, ?, 'iserv', ?, ?, ?)", personId, g.fach, g.userId, g.sub!, g.uuid, jetzt);
  }
  return { personId, neu: true };
}

function vorbereiten(roh: KontoRoh, a: FachGriff, b: FachGriff, opt: { faecher: readonly string[]; von?: string; jetzt: string }) {
  if (a.fach === b.fach) throw new KontoFehler("kollision", "Beide Fach-Personen liegen im selben Fach. Eine Person hat höchstens eine Fach-Person je Fach.");
  const ga = ladeFachPerson(roh, a, opt.faecher);
  const gb = ladeFachPerson(roh, b, opt.faecher);
  const pa = stelleBereit(roh, ga, opt.von ?? null, opt.jetzt);
  const pb = stelleBereit(roh, gb, opt.von ?? null, opt.jetzt);
  return { ga, gb, pa, pb };
}

function innen(roh: KontoRoh, a: FachGriff, b: FachGriff, opt: VerknuepfenOptionen): VerknuepfenErgebnis {
  const jetzt = opt.jetzt ?? new Date().toISOString();
  const { pa, pb } = vorbereiten(roh, a, b, { faecher: opt.faecher, von: opt.von, jetzt });
  const e = zusammenfuehrenInTransaktion(roh, pa.personId, pb.personId, { ...opt, jetzt });
  const neu = (pa.neu ? 1 : 0) + (pb.neu ? 1 : 0);
  if (neu) kontoAudit(roh, "manuell-verknuepft", e.ziel, { zahl: neu, zeit: jetzt, von: opt.handelnd });
  return { ...e, neuAngelegt: neu };
}

/**
 * Verknüpft zwei Fach-Personen von Hand (siehe Kopf): fehlende Konto-Personen entstehen, dann die Zusammenführung (Regeln und Ausnahmen wie
 * zusammenfuehren). Eine Transaktion; wirft KontoFehler ohne jede Änderung.
 */
export function verknuepfeFachPersonen(roh: KontoRoh, a: FachGriff, b: FachGriff, opt: VerknuepfenOptionen): VerknuepfenErgebnis {
  return inTransaktion(roh, () => innen(roh, a, b, opt));
}

/**
 * Probelauf mit denselben Regeln (auch die Ausnahmen müssen stimmen): führt alles aus und nimmt es zurück. Wirft KontoFehler wie
 * verknuepfeFachPersonen. Das Ergebnis zeigt, was die Verknüpfung täte (zum Beispiel, ob eine Lehrkraft beteiligt ist).
 */
export function probeVerknuepfen(roh: KontoRoh, a: FachGriff, b: FachGriff, opt: VerknuepfenOptionen): VerknuepfenErgebnis {
  roh.exec("BEGIN IMMEDIATE");
  try {
    const { vorCommit: _ohne, ...rest } = opt;
    return innen(roh, a, b, rest);
  } finally {
    try { roh.exec("ROLLBACK"); } catch { /* schon beendet */ }
  }
}

/**
 * Vorprüfung ohne Wirkung für die Oberfläche: wer die Fach-Personen sind, wo noch eine Konto-Person entsteht, und alles, was die
 * Zusammenführung sonst meldet (Rollen, Lehrkraft, Sperrliste, Einzelkind-Rechte). Harte Hindernisse stehen in `hindernis`.
 * Wirft nur bei unbekannten Fächern und Fach-Personen (KontoFehler „unbekannt“).
 */
export function pruefeVerknuepfen(roh: KontoRoh, a: FachGriff, b: FachGriff, opt: { faecher: readonly string[]; jetzt?: string }): VerknuepfenVorpruefung {
  const jetzt = opt.jetzt ?? new Date().toISOString();
  roh.exec("BEGIN IMMEDIATE");
  try {
    try {
      const { ga, gb, pa, pb } = vorbereiten(roh, a, b, { faecher: opt.faecher, jetzt });
      const v = pruefeZusammenfuehren(roh, pa.personId, pb.personId, { jetzt });
      const seite = (g: Geladen, p: { personId: string; neu: boolean }): VerknuepfenSeite => ({
        fach: g.fach, userId: g.userId, name: g.name, rolle: g.rolle, neu: p.neu,
        auchIn: fachPersonenVon(roh, p.personId).filter((f) => f.fach !== g.fach).map((f) => f.fach),
      });
      return { ...v, neuePersonen: (pa.neu ? 1 : 0) + (pb.neu ? 1 : 0), seiten: [seite(ga, pa), seite(gb, pb)] };
    } catch (e) {
      if (e instanceof KontoFehler && e.code !== "unbekannt") {
        return { hindernis: { code: e.code, text: e.message }, rollenVerschieden: false, lehrkraft: false, sperrlistePaare: 0, einzelkindRechte: 0, neuePersonen: 0, seiten: [] };
      }
      throw e;
    }
  } finally {
    try { roh.exec("ROLLBACK"); } catch { /* schon beendet */ }
  }
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Suche nach Fach-Personen (für die Auswahl in der Verwaltung)

export interface FachSuchZeile {
  userId: string;
  name: string;
  rolle: "teacher" | "student";
  /** Herkunft der Fach-Person: „umgebung“ (IServ), „verwaltung“ (anderer Anbieter), „lokal“ (Einladung, lokaler Admin), „ohne-kennung“ (Code, CSV) */
  herkunft: Exclude<Art, "demo">;
  /** hat schon eine Konto-Person */
  konto: boolean;
  /** Fächer, in denen die Konto-Person außerdem eine Fach-Person hat (ohne dieses Fach) */
  auchIn: string[];
}

/** Mindestlänge des Suchbegriffs: Die Auswahl listet nie alle Personen eines Fachs */
export const SUCHE_MIN = 2;

/** Fach-Personen eines Fachs nach Namen (nie Demo), höchstens `limit` ab `offset`, mit der Gesamtzahl der Treffer */
export function sucheFachPersonen(roh: KontoRoh, opt: { fach: string; suche: string; faecher: readonly string[]; limit: number; offset: number }): { zeilen: FachSuchZeile[]; gesamt: number } {
  pruefeFach(opt.fach, opt.faecher);
  const suche = opt.suche.trim();
  if (suche.length < SUCHE_MIN) return { zeilen: [], gesamt: 0 };
  const db = roh as unknown as DatabaseSync;
  const tabelle = `${opt.fach}__users`;
  if (!tabelleDa(db, tabelle)) return { zeilen: [], gesamt: 0 };
  const sp = spaltenVon(db, tabelle);
  const spalte = (name: string, ersatz = "NULL") => (sp.has(name) ? q(name) : ersatz);
  const muster = namensMuster(suche);
  const wo = `(${muster.map(() => "name LIKE ? ESCAPE '\\'").join(" OR ")})${sp.has("origin") ? " AND (origin IS NULL OR origin <> 'demo')" : ""}`;
  const gesamt = eine<{ n: number }>(roh, `SELECT count(*) AS n FROM ${q(tabelle)} WHERE ${wo}`, ...muster)!.n;
  const zeilen = alle<Record<string, unknown>>(
    roh,
    `SELECT id, ${spalte("sub")} AS sub, ${spalte("iserv_uuid")} AS uuid, ${spalte("name", "''")} AS name, ${spalte("role", "'student'")} AS role, ${spalte("origin")} AS origin
       FROM ${q(tabelle)} WHERE ${wo} ORDER BY name, id LIMIT ? OFFSET ?`,
    ...muster, opt.limit, opt.offset,
  );
  const hatVerwaltung = tabelleDa(db, `${opt.fach}__user_identities`);
  return {
    gesamt,
    zeilen: zeilen.map((r) => {
      const id = String(r.id);
      const verwaltung = hatVerwaltung && !!eine(roh, `SELECT 1 AS x FROM ${q(`${opt.fach}__user_identities`)} WHERE user_id = ?`, id);
      const art = artVon({ id, sub: text(r.sub), uuid: text(r.uuid), origin: text(r.origin) }, verwaltung);
      const person = personDerFachPerson(roh, opt.fach, id);
      return {
        userId: id,
        name: typeof r.name === "string" ? r.name : "",
        rolle: r.role === "teacher" ? "teacher" : "student",
        herkunft: art === "demo" ? "ohne-kennung" : art,
        konto: !!person,
        auchIn: person ? fachPersonenVon(roh, person).filter((f) => f.fach !== opt.fach).map((f) => f.fach) : [],
      } satisfies FachSuchZeile;
    }),
  };
}
