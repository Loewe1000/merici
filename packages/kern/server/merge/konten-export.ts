// konten-export (Plan einheitliche Anmeldung, 3.4, 4.4, Paket 5b): schreibt die Entscheidungen von Menschen in eine verschlüsselte Datei, damit sie
// den Rückweg (konten-zurueck) überleben: manuelle Verknüpfungen, bestätigte, abgelehnte und getrennte Zweifelsfälle samt der Sperrliste und den
// Sperrmarken gelöschter Kinder, Sperren, die Entscheidungen der Plattform-Admins (konto__klassenlehrkraft, konto__klassenlehrkraft_kind,
// konto__recht), die Schuleinstellungen für alle Fächer (konto__schul_einstellung, Paket 17.3), die Einstellungen der Personen für alle Fächer
// (konto__person_einstellung, Paket 17.5, ohne die Merkzeilen der Erstbefüllung; bewusst vollständig samt Schrift, weil Abweichungen je Fach, Ton
// und Werte aus „Mein Konto“ nicht in jedem user_prefs stehen; die Datei ist verschlüsselt und kurzlebig, siehe README „Frist“), die gültigen
// MCP-Schlüssel für alle Fächer (konto__mcp_schluessel, Paket 17.6, nur der Hash, widerrufene nicht), das Salz der Sperrmarken, die Einschaltstichtage je
// Fach (konto__meta) und das Audit der Ereignisse. Nicht: konto__zugriff (8.4),
// Sitzungen, offene Zweifelsfälle (entstehen neu), Anträge und Freigaben.
//
// SCHLÜSSEL STATT person_id (Übersichten Runde 3, Nr. 33): konten-zurueck entfernt alle konto__*-Tabellen samt konto__person, und die Zeilen führen
// nur person_id und kind_person_id. Die Datei enthält deshalb keine einzige Konto-Personen-ID. Eine Person steht als Gruppe ihrer Fach-Personen,
// jede Fach-Person mit dem Griff (Fach, users.id) und ihren Identitätsschlüsseln (iserv_uuid, Aussteller und sub). Der Griff bleibt beim Rückweg
// stabil, weil Fach-Tabellen nie angefasst werden (merge/kopieren.ts); er ist der einzige Schlüssel für Kinder ohne iserv_uuid und sub (Code,
// Einladung, CSV). Zeilen verweisen auf Personen über „p1“, „p2“ … (nur Nummern in dieser Datei); wer entschieden hat (entschieden_von,
// bestaetigt_von, vergeben_von, im Audit von_person_id), steht als Schlüssel der Person („u:<iserv_uuid>“), nie als Konto-ID. konten-import findet die Personen über diese
// Schlüssel wieder.
//
// STAND: Die Datei trägt Zeilenzahl und SHA-256 je Abschnitt der Entscheidungen (ohne Audit) und einen Gesamt-Hash, so berechnet, dass er nur
// von den Inhalten abhängt (sortiert, ohne Konto-IDs). konten-zurueck rechnet ihn vor dem Entfernen neu aus der Datei und bricht bei Abweichung
// ab: Was zwischen Export und Entfernen entstand (Verknüpfen, Trennen, Sperren), ginge sonst verloren. Nach konten-import muss der Stand wieder
// derselbe sein, wenn alles zurückgespielt wurde.
//
// Die Ausgabe des Werkzeugs nennt nur Zahlen. Ablage: im Datenordner des Servers (Rechte 600), Name konten-export-<Zeit>.enc; konten-pruefen
// warnt bei Dateien über 30 Tagen, konten-import löscht sie nach vollständigem Zurückspielen (nicht mit --behalten und nicht, solange Konflikte, ein abweichender Stand oder verworfene Zeilen übrig sind).

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { DatabaseSync } from "node:sqlite";
import { auditVonDa } from "../konto/audit.ts";
import { KONTO_SCHEMA_VERSION } from "../konto/schema.ts";
import { ohneKinderArten } from "../konto/schul-einstellung.ts";
import { KontoFehler } from "../konto/operationen.ts";
import { zielPerson } from "../konto/personen.ts";
import { schluesselVon } from "../konto/vorschlaege.ts";
import { FAECHER } from "./faecher.ts";
import { EXPORT_ENDUNG, EXPORT_PRAEFIX } from "./konten-pruefen.ts";
import { liesFachPersonen, type FachPerson } from "./konten-personen.ts";
import { entschluessle, istExportDatei, pruefePassphrase, verschluessle } from "./konten-export-format.ts";
import { oeffneKonten } from "./konten-betrieb.ts";

export const EXPORT_FORMAT = "merici-konten-export";

// ---------------------------------------------------------------------------------------------------------------------------------
// Inhalt der Datei

export interface ExportMitglied {
  fach: string;
  /** users.id im Fach: der Griff */
  user: string;
  rolle: "teacher" | "student";
  quelle: "auto" | "manuell";
  /** Identitätsschlüssel: „u:<iserv_uuid>“, „s:<aussteller>:<sub>“ (leer bei Kindern ohne Schlüssel) */
  schluessel: string[];
}
export interface ExportPerson {
  /** Nummer in dieser Datei (p1, p2, …), keine Konto-ID */
  ref: string;
  zustand: "aktiv" | "gesperrt";
  /** Abmelde-Marke (nur bei gesperrten Personen) */
  marke: string | null;
  mitglieder: ExportMitglied[];
}
export interface ExportVorschlag {
  id: string;
  erstellt: string;
  fach_a: string; user_a: string | null; schluessel_a: string | null;
  fach_b: string; user_b: string | null; schluessel_b: string | null;
  grund: string;
  status: "bestaetigt" | "abgelehnt" | "getrennt";
  /** Schlüssel der entscheidenden Person („u:…“) oder ein Name des Werkzeugs („werkzeug“, „loeschkette“); sonst null */
  entschieden_von: string | null;
  entschieden_am: string | null;
  hash_a: string | null; hash_b: string | null;
  verfaellt_am: string | null;
}
export interface ExportKlassenlehrkraft {
  id: string;
  gruppen_key: string;
  person: string;
  schuljahr: number;
  status: string;
  quelle: string;
  gesetzt_am: string;
  bestaetigt_von: string | null;
  bestaetigt_am: string | null;
  gueltig_bis: string | null;
  antragsteller_name: string | null;
  klasse_name: string | null;
}
export interface ExportKind {
  id: string;
  lehrkraft: string;
  kind: string;
  schuljahr: number;
  status: string;
  begruendung: string | null;
  gesetzt_am: string;
  bestaetigt_von: string | null;
  gueltig_bis: string | null;
  kind_name: string | null;
}
export interface ExportRecht {
  person: string;
  recht: string;
  vergeben_von: string | null;
  vergeben_am: string;
  widerrufen_am: string | null;
}
/** Eine Schuleinstellung (Paket 17.3): wer zuletzt geändert hat, steht als Schlüssel der Person, nie als Konto-ID */
export interface ExportSchulEinstellung {
  schluessel: string;
  /** leer: alle Fächer */
  fach: string;
  /** JSON wie in der Tabelle */
  wert: string;
  updated_at: string;
  updated_by: string | null;
}
/** Eine Einstellung einer Person (Paket 17.5): Person als „p1“ … wie bei den Rechten */
export interface ExportPersonEinstellung {
  person: string;
  schluessel: string;
  /** leer: alle Fächer */
  fach: string;
  wert: string | null;
  updated_at: string;
}
export interface ExportAudit {
  zeit: string;
  art: string;
  /** Schlüssel der Person (Archiv, wird nicht zurückgespielt) */
  person: string[] | null;
  fach: string | null;
  zahl: number | null;
  /** handelnde Person: Schlüssel („u:<iserv_uuid>“), „system“ oder null (nicht erfasst); fehlt in Dateien vor Paket 18.6 und wird wie `person` nicht zurückgespielt */
  von?: string | null;
}
/** Gültiger MCP-Schlüssel für alle Fächer (Paket 17.6): nur der SHA-256, nie der Schlüssel */
export interface ExportMcpSchluessel {
  person: string;
  id: string;
  hash: string;
  scopes: string;
  faecher: string;
  name: string;
  created_at: string;
  /** letzte Benutzung, für den Ablauf; zählt nicht zum Stand (jeder Aufruf ändert sie, das ist keine Entscheidung) */
  last_used_at: string | null;
}
export interface ExportMeta {
  sperrSalz: string;
  schemaVersion: number;
  /** einschaltstichtag:<fach> → Zeitpunkt */
  einschaltstichtage: Record<string, string>;
}

/** Was aus dem Konto gelesen wird, ohne Kopf und Stand */
export interface Entscheidungen {
  meta: ExportMeta;
  personen: ExportPerson[];
  vorschlaege: ExportVorschlag[];
  klassenlehrkraft: ExportKlassenlehrkraft[];
  klassenlehrkraftKind: ExportKind[];
  rechte: ExportRecht[];
  /** fehlt in Dateien vor dem Konto-Schema 2 */
  schulEinstellungen?: ExportSchulEinstellung[];
  /** fehlt in Dateien vor dem Konto-Schema 3 */
  personEinstellungen?: ExportPersonEinstellung[];
  /** fehlt in Dateien vor dem Konto-Schema 4 */
  mcpSchluessel?: ExportMcpSchluessel[];
  audit: ExportAudit[];
}

export interface Stand {
  abschnitte: Record<string, { zeilen: number; sha256: string }>;
  gesamt: string;
}

export interface ExportDokument extends Entscheidungen {
  format: typeof EXPORT_FORMAT;
  version: number;
  erstellt: string;
  stand: Stand;
}

/** Zahlen über einen Export (nie Inhalte) */
export interface ExportZahlen {
  personen: number;
  gesperrt: number;
  manuelleGruppen: number;
  vorschlaege: Record<string, number>;
  /** davon Sperrmarken gelöschter Kinder (eine Seite nur als Hash) */
  sperrmarkenGeloeschterKinder: number;
  klassenlehrkraft: number;
  klassenlehrkraftKind: number;
  rechte: number;
  schulEinstellungen: number;
  personEinstellungen: number;
  mcpSchluessel: number;
  audit: number;
  einschaltstichtage: number;
  /** Einträge, deren Person keine Zuordnung mehr hatte und die deshalb nicht in die Datei kamen */
  verworfenOhnePerson: number;
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Lesen

const alle = <T>(db: DatabaseSync, sql: string, ...p: (string | number | null)[]) => db.prepare(sql).all(...p) as T[];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const fachNr = (fach: string) => FAECHER.findIndex((f) => f.fach === fach);
const vergleicheMitglied = (a: { fach: string; user: string }, b: { fach: string; user: string }) => fachNr(a.fach) - fachNr(b.fach) || (a.user < b.user ? -1 : a.user > b.user ? 1 : 0);
const sortiert = <T>(liste: T[], schluessel: (x: T) => string): T[] => [...liste].sort((a, b) => { const x = schluessel(a), y = schluessel(b); return x < y ? -1 : x > y ? 1 : 0; });

interface ZuordnungZeile { fach: string; user_id: string; person_id: string; rolle: "teacher" | "student"; quelle: "auto" | "manuell" }
interface IdentitaetZeile { fach: string; user_id: string; aussteller: string; sub: string; iserv_uuid: string | null }

/** Die Fach-Personen und Schlüssel hinter jeder (Ziel-)Person, aus Zuordnung und Identität (Fach-Zeile als Ersatz, wenn die Identität fehlt) */
function mitgliederJePerson(db: DatabaseSync): Map<string, ExportMitglied[]> {
  const fach = new Map<string, FachPerson>(liesFachPersonen(db).map((p) => [`${p.fach}\u0000${p.id}`, p]));
  const ident = new Map(alle<IdentitaetZeile>(db, "SELECT fach, user_id, aussteller, sub, iserv_uuid FROM konto__identitaet").map((i) => [`${i.fach}\u0000${i.user_id}`, i]));
  const je = new Map<string, ExportMitglied[]>();
  for (const z of alle<ZuordnungZeile>(db, "SELECT fach, user_id, person_id, rolle, quelle FROM konto__zuordnung")) {
    const k = `${z.fach}\u0000${z.user_id}`;
    const i = ident.get(k);
    const f = fach.get(k);
    let schluessel: string[] = [];
    if (i) schluessel = schluesselVon({ aussteller: i.aussteller, sub: i.sub, uuid: i.iserv_uuid });
    else if (f && f.art === "umgebung") schluessel = [...(f.uuid ? [`u:${f.uuid}`] : []), ...(f.sub ? [`s:iserv:${f.sub}`] : [])];
    const ziel = zielPerson(db, z.person_id);
    (je.get(ziel) ?? je.set(ziel, []).get(ziel)!).push({ fach: z.fach, user: z.user_id, rolle: z.rolle, quelle: z.quelle, schluessel });
  }
  for (const liste of je.values()) liste.sort(vergleicheMitglied);
  return je;
}

/**
 * Eine Gruppe, die konten-verknuepfen nicht von selbst wieder herstellte: nicht alle Mitglieder mit derselben iserv_uuid, oder ein Mitglied mit
 * Quelle „manuell“.
 *
 * Bewusst weit gefasst (Entscheidung Paket 5b): Auch eine Gruppe aus der Login-Zuordnung über eine `sub` (Quelle „auto“, ohne gleiche iserv_uuid)
 * gilt als nicht automatisch wieder herstellbar und kommt in die Datei, obwohl Rang 2 (gleiche `sub`) laut Plan 4.2 noch „nicht belegt“ ist und
 * konten-verknuepfen sie deshalb nicht bildet. Der Import führt sie dann wieder zusammen. Das ist die vorsichtige Richtung: Der Rückweg stellt den
 * Stand vor konten-zurueck her und verliert keine bestehende Zuordnung; zu viel Zusammengeführtes lässt sich mit konten-trennen auflösen, eine
 * verlorene Verknüpfung (und die Sitzungen, Rechte und Sperren, die an ihr hängen) nicht von selbst zurückholen. Soll Rang 2 nie aus dem Export
 * zurückkommen, wäre hier nach quelle „auto“ ohne uuid zu unterscheiden und der Plan 4.2 und 4.4 anzupassen.
 */
function istManuelleGruppe(mitglieder: ExportMitglied[]): boolean {
  if (mitglieder.some((m) => m.quelle === "manuell")) return true;
  if (mitglieder.length < 2) return false;
  const uuids = mitglieder.map((m) => m.schluessel.find((s) => s.startsWith("u:")) ?? null);
  return uuids.some((u) => u === null) || new Set(uuids).size > 1;
}

/**
 * Liest die Entscheidungen des Kontos (in einer Lesetransaktion des Aufrufers, wenn der Stand zusammenpassen soll). `verworfen` zählt
 * Entscheidungen, deren Person keine Zuordnung mehr hatte (ohne Fach-Person gibt es nichts, woran man sie wiederfinden könnte).
 */
export function liesEntscheidungen(db: DatabaseSync): { inhalt: Entscheidungen; verworfen: number } {
  const je = mitgliederJePerson(db);
  const meta = new Map(alle<{ key: string; value: string }>(db, "SELECT key, value FROM konto__meta").map((m) => [m.key, m.value]));
  const salz = meta.get("sperr_salz");
  if (!salz) throw new Error("konto__meta.sperr_salz fehlt: das Konto-Schema ist unvollständig, nichts exportiert.");

  const personZeilen = new Map(alle<{ id: string; state: "aktiv" | "gesperrt"; merged_into: string | null }>(db, "SELECT id, state, merged_into FROM konto__person").map((p) => [p.id, p]));
  const ziel = (id: string): string => zielPerson(db, id);
  const marken = new Map(alle<{ person_id: string; zeit: string }>(db, "SELECT person_id, zeit FROM konto__abmeldung").map((m) => [m.person_id, m.zeit]));

  const klassenlehrkraft = alle<Record<string, unknown>>(db, "SELECT * FROM konto__klassenlehrkraft ORDER BY id");
  const kinder = alle<Record<string, unknown>>(db, "SELECT * FROM konto__klassenlehrkraft_kind ORDER BY id");
  const rechte = alle<Record<string, unknown>>(db, "SELECT * FROM konto__recht ORDER BY person_id, recht, vergeben_am");
  const vorschlaege = alle<Record<string, unknown>>(db, "SELECT * FROM konto__verknuepfung_vorschlag WHERE status IN ('bestaetigt', 'abgelehnt', 'getrennt') ORDER BY id");

  // welche Personen in die Datei kommen: gesperrte, manuelle Gruppen, und alle, auf die eine Entscheidung zeigt
  const auswahl = new Set<string>();
  for (const p of personZeilen.values()) if (!p.merged_into && p.state === "gesperrt") auswahl.add(p.id);
  for (const [id, liste] of je) if (istManuelleGruppe(liste)) auswahl.add(id);
  for (const z of klassenlehrkraft) auswahl.add(ziel(String(z.person_id)));
  for (const z of kinder) { auswahl.add(ziel(String(z.lehrkraft_person_id))); auswahl.add(ziel(String(z.kind_person_id))); }
  for (const z of rechte) auswahl.add(ziel(String(z.person_id)));
  // Einstellungen der Personen (Paket 17.5): ohne die Merkzeilen der Erstbefüllung (sie entstehen nach dem Import neu, person-einstellung.ts)
  const einstellungDa = !!db.prepare("SELECT 1 AS x FROM sqlite_master WHERE type = 'table' AND name = 'konto__person_einstellung'").get();
  const einstellungen = einstellungDa
    ? alle<{ person_id: string; schluessel: string; fach: string; wert: string | null; updated_at: string }>(db, "SELECT person_id, schluessel, fach, wert, updated_at FROM konto__person_einstellung WHERE schluessel NOT IN ('erstbefuellt', 'nach-import') ORDER BY person_id, schluessel, fach")
    : [];
  for (const z of einstellungen) auswahl.add(ziel(z.person_id));
  const mcpDa = !!db.prepare("SELECT 1 AS x FROM sqlite_master WHERE type = 'table' AND name = 'konto__mcp_schluessel'").get();
  const mcpZeilen = mcpDa
    ? alle<Omit<ExportMcpSchluessel, "person"> & { person_id: string }>(db, "SELECT person_id, id, hash, scopes, faecher, name, created_at, last_used_at FROM konto__mcp_schluessel WHERE revoked_at IS NULL ORDER BY id")
    : [];
  for (const z of mcpZeilen) auswahl.add(ziel(z.person_id));

  let verworfen = 0;
  const mitMitgliedern = [...auswahl].filter((id) => (je.get(id)?.length ?? 0) > 0);
  const geordnet = sortiert(mitMitgliedern, (id) => { const m = je.get(id)![0]; return `${String(fachNr(m.fach)).padStart(3, "0")}\u0000${m.user}`; });
  const refVon = new Map(geordnet.map((id, i) => [id, `p${i + 1}`]));
  const ref = (id: string): string | null => refVon.get(ziel(id)) ?? null;

  const personen: ExportPerson[] = geordnet.map((id) => ({
    ref: refVon.get(id)!,
    zustand: personZeilen.get(id)?.state ?? "aktiv",
    marke: personZeilen.get(id)?.state === "gesperrt" ? (marken.get(id) ?? null) : null,
    mitglieder: je.get(id)!,
  }));

  /** Schlüssel einer Konto-Person für „wer hat entschieden“: der erste iserv_uuid-Schlüssel, sonst der erste Schlüssel */
  const schluesselDer = (id: string): string | null => {
    const m = je.get(ziel(id)) ?? [];
    const alleSchluessel = m.flatMap((x) => x.schluessel);
    return alleSchluessel.find((s) => s.startsWith("u:")) ?? alleSchluessel[0] ?? null;
  };
  /** Wert einer Spalte „entschieden_von“ und Verwandter: eine Konto-ID wird zum Schlüssel (oder null), ein Name des Werkzeugs bleibt */
  const von = (wert: unknown): string | null => {
    if (typeof wert !== "string" || !wert) return null;
    if (personZeilen.has(wert)) return schluesselDer(wert);
    return UUID.test(wert) ? null : wert;
  };
  const text = (w: unknown): string | null => (typeof w === "string" ? w : null);

  const vorschlagListe: ExportVorschlag[] = vorschlaege.map((v) => ({
    id: String(v.id), erstellt: String(v.created_at),
    fach_a: String(v.fach_a), user_a: text(v.user_a), schluessel_a: text(v.schluessel_a),
    fach_b: String(v.fach_b), user_b: text(v.user_b), schluessel_b: text(v.schluessel_b),
    grund: String(v.grund), status: v.status as ExportVorschlag["status"], entschieden_von: von(v.entschieden_von), entschieden_am: text(v.entschieden_am),
    hash_a: text(v.hash_a), hash_b: text(v.hash_b), verfaellt_am: text(v.verfaellt_am),
  }));

  const klassenListe: ExportKlassenlehrkraft[] = [];
  for (const z of klassenlehrkraft) {
    const p = ref(String(z.person_id));
    if (!p) { verworfen++; continue; }
    klassenListe.push({
      id: String(z.id), gruppen_key: String(z.gruppen_key), person: p, schuljahr: Number(z.schuljahr), status: String(z.status), quelle: String(z.quelle), gesetzt_am: String(z.gesetzt_am),
      bestaetigt_von: von(z.bestaetigt_von), bestaetigt_am: text(z.bestaetigt_am), gueltig_bis: text(z.gueltig_bis), antragsteller_name: text(z.antragsteller_name), klasse_name: text(z.klasse_name),
    });
  }
  const kindListe: ExportKind[] = [];
  for (const z of kinder) {
    const l = ref(String(z.lehrkraft_person_id));
    const k = ref(String(z.kind_person_id));
    if (!l || !k) { verworfen++; continue; }
    kindListe.push({
      id: String(z.id), lehrkraft: l, kind: k, schuljahr: Number(z.schuljahr), status: String(z.status), begruendung: text(z.begruendung), gesetzt_am: String(z.gesetzt_am),
      bestaetigt_von: von(z.bestaetigt_von), gueltig_bis: text(z.gueltig_bis), kind_name: text(z.kind_name),
    });
  }
  const rechtListe: ExportRecht[] = [];
  for (const z of rechte) {
    const p = ref(String(z.person_id));
    if (!p) { verworfen++; continue; }
    rechtListe.push({ person: p, recht: String(z.recht), vergeben_von: von(z.vergeben_von), vergeben_am: String(z.vergeben_am), widerrufen_am: text(z.widerrufen_am) });
  }

  const schulDa = !!db.prepare("SELECT 1 AS x FROM sqlite_master WHERE type = 'table' AND name = 'konto__schul_einstellung'").get();
  const schulEinstellungen: ExportSchulEinstellung[] = schulDa
    ? alle<{ schluessel: string; fach: string; wert: string; updated_at: string; updated_by_person: string | null }>(db, "SELECT schluessel, fach, wert, updated_at, updated_by_person FROM konto__schul_einstellung ORDER BY schluessel, fach")
      .flatMap((z) => {
        const wert = ohneKinderArten(z.schluessel, z.wert); // Kinder-Arten der Mitteilungen gelten nicht mehr (Paket 19)
        return wert === null ? [] : [{ schluessel: z.schluessel, fach: z.fach, wert, updated_at: z.updated_at, updated_by: von(z.updated_by_person) }];
      })
    : [];

  const einstellungListe: ExportPersonEinstellung[] = [];
  for (const z of einstellungen) {
    const p = ref(z.person_id);
    if (!p) { verworfen++; continue; }
    einstellungListe.push({ person: p, schluessel: z.schluessel, fach: z.fach, wert: z.wert, updated_at: z.updated_at });
  }

  const mcpListe: ExportMcpSchluessel[] = [];
  for (const z of mcpZeilen) {
    const p = ref(z.person_id);
    if (!p) { verworfen++; continue; }
    mcpListe.push({ person: p, id: z.id, hash: z.hash, scopes: z.scopes, faecher: z.faecher, name: z.name, created_at: z.created_at, last_used_at: z.last_used_at });
  }

  // eine Datei, die seit dem Wechsel des Codes noch kein Start geöffnet hat, kennt die Spalte der handelnden Person noch nicht
  const mitVon = auditVonDa(db);
  const audit: ExportAudit[] = alle<{ zeit: string; art: string; person_id: string | null; fach: string | null; zahl: number | null; von_person_id: string | null }>(
    db, `SELECT zeit, art, person_id, fach, zahl, ${mitVon ? "von_person_id" : "NULL AS von_person_id"} FROM konto__audit ORDER BY id`,
  ).map((a) => {
    const m = a.person_id ? (je.get(ziel(a.person_id)) ?? []) : [];
    const sch = [...new Set(m.flatMap((x) => x.schluessel))];
    return { zeit: a.zeit, art: a.art, person: sch.length ? sch : null, fach: a.fach, zahl: a.zahl, von: von(a.von_person_id) };
  });

  const stichtage: Record<string, string> = {};
  for (const [k, v] of [...meta.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1))) if (k.startsWith("einschaltstichtag:")) stichtage[k.slice("einschaltstichtag:".length)] = v;

  return {
    inhalt: {
      meta: { sperrSalz: salz, schemaVersion: Number(meta.get("schema_version") ?? KONTO_SCHEMA_VERSION), einschaltstichtage: stichtage },
      personen,
      vorschlaege: vorschlagListe,
      klassenlehrkraft: klassenListe,
      klassenlehrkraftKind: kindListe,
      rechte: sortiert(rechtListe, (r) => `${r.person}\u0000${r.recht}\u0000${r.vergeben_am}`),
      schulEinstellungen,
      personEinstellungen: sortiert(einstellungListe, (r) => `${r.person}\u0000${r.schluessel}\u0000${r.fach}`),
      mcpSchluessel: sortiert(mcpListe, (r) => `${r.person}\u0000${r.id}`),
      audit,
    },
    verworfen,
  };
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Stand

const hashVon = (wert: unknown): string => crypto.createHash("sha256").update(JSON.stringify(wert)).digest("hex");

/**
 * Zeilenzahl und SHA-256 je Abschnitt der Entscheidungen (ohne Audit: Ereignisse wie Anmelden oder Aufräumen ändern ihn laufend und sind
 * keine Entscheidung) und ein Gesamt-Hash. Hängt nur von den Inhalten ab: Konto-IDs kommen darin nicht vor, die Reihenfolge ist fest.
 */
export function berechneStand(e: Entscheidungen): Stand {
  const abschnitte: Stand["abschnitte"] = {};
  const abschnitt = (name: string, zeilen: unknown[]) => { abschnitte[name] = { zeilen: zeilen.length, sha256: hashVon(zeilen) }; };
  abschnitt("meta", [e.meta]);
  abschnitt("personen", e.personen);
  abschnitt("vorschlaege", e.vorschlaege);
  abschnitt("klassenlehrkraft", e.klassenlehrkraft);
  abschnitt("klassenlehrkraftKind", e.klassenlehrkraftKind);
  abschnitt("rechte", e.rechte);
  // erst ab Konto-Schema 2 und nur mit Zeilen: Ein leerer Abschnitt zählt wie ein fehlender, so bleiben ältere Exporte (ohne ihn) aktuell
  if (e.schulEinstellungen?.length) abschnitt("schulEinstellungen", e.schulEinstellungen);
  // ebenso ab Konto-Schema 3
  if (e.personEinstellungen?.length) abschnitt("personEinstellungen", e.personEinstellungen);
  // ebenso ab Konto-Schema 4, ohne die letzte Benutzung
  if (e.mcpSchluessel?.length) abschnitt("mcpSchluessel", e.mcpSchluessel.map(({ last_used_at: _zuletzt, ...rest }) => rest));
  abschnitte.meta.zeilen = 1 + Object.keys(e.meta.einschaltstichtage).length;
  return { abschnitte, gesamt: hashVon(Object.entries(abschnitte)) };
}

/** Abschnitte, deren Stand sich unterscheidet (nur die Namen, für die Meldung bei Abweichung) */
export function abweichendeAbschnitte(a: Stand, b: Stand): string[] {
  const namen = new Set([...Object.keys(a.abschnitte), ...Object.keys(b.abschnitte)]);
  return [...namen].filter((n) => a.abschnitte[n]?.sha256 !== b.abschnitte[n]?.sha256 || a.abschnitte[n]?.zeilen !== b.abschnitte[n]?.zeilen);
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Dokument, Datei

export function baueDokument(inhalt: Entscheidungen, erstellt: string): ExportDokument {
  return { format: EXPORT_FORMAT, version: 1, erstellt, ...inhalt, stand: berechneStand(inhalt) };
}

export function zaehleExport(e: Entscheidungen, verworfen: number): ExportZahlen {
  const vorschlaege: Record<string, number> = {};
  for (const v of e.vorschlaege) vorschlaege[v.status] = (vorschlaege[v.status] ?? 0) + 1;
  return {
    personen: e.personen.length,
    gesperrt: e.personen.filter((p) => p.zustand === "gesperrt").length,
    manuelleGruppen: e.personen.filter((p) => istManuelleGruppe(p.mitglieder)).length,
    vorschlaege,
    sperrmarkenGeloeschterKinder: e.vorschlaege.filter((v) => v.status !== "bestaetigt" && ((v.user_a === null && v.hash_a !== null) || (v.user_b === null && v.hash_b !== null))).length,
    klassenlehrkraft: e.klassenlehrkraft.length,
    klassenlehrkraftKind: e.klassenlehrkraftKind.length,
    rechte: e.rechte.length,
    schulEinstellungen: e.schulEinstellungen?.length ?? 0,
    personEinstellungen: e.personEinstellungen?.length ?? 0,
    mcpSchluessel: e.mcpSchluessel?.length ?? 0,
    audit: e.audit.length,
    einschaltstichtage: Object.keys(e.meta.einschaltstichtage).length,
    verworfenOhnePerson: verworfen,
  };
}

/**
 * Prüft einen entschlüsselten Klartext und liefert das Dokument. Unbekanntes Format, unbekannte Fassung, ein Konto-Schema, das neuer ist
 * als dieser Code, und ein Stand, der nicht zum Inhalt passt (die Datei wurde verändert, GCM hätte es schon gemerkt) sind KontoFehler „export“.
 */
export function leseDokument(klartext: Buffer): ExportDokument {
  let d: ExportDokument;
  try {
    d = JSON.parse(klartext.toString("utf8")) as ExportDokument;
  } catch {
    throw new KontoFehler("export", "Der Inhalt der Exportdatei ist kein lesbares JSON.");
  }
  if (d.format !== EXPORT_FORMAT || d.version !== 1) throw new KontoFehler("export", "Die Exportdatei hat ein unbekanntes Format oder eine unbekannte Fassung.");
  for (const k of ["personen", "vorschlaege", "klassenlehrkraft", "klassenlehrkraftKind", "rechte", "audit"] as const)
    if (!Array.isArray(d[k])) throw new KontoFehler("export", `Der Exportdatei fehlt der Abschnitt ${k}.`);
  if (d.schulEinstellungen !== undefined && !Array.isArray(d.schulEinstellungen)) throw new KontoFehler("export", "Der Abschnitt schulEinstellungen der Exportdatei ist unlesbar.");
  if (d.personEinstellungen !== undefined && !Array.isArray(d.personEinstellungen)) throw new KontoFehler("export", "Der Abschnitt personEinstellungen der Exportdatei ist unlesbar.");
  if (d.mcpSchluessel !== undefined && !Array.isArray(d.mcpSchluessel)) throw new KontoFehler("export", "Der Abschnitt mcpSchluessel der Exportdatei ist unlesbar.");
  if (!d.meta || typeof d.meta.sperrSalz !== "string" || d.meta.sperrSalz.length < 32) throw new KontoFehler("export", "Der Exportdatei fehlt das Salz der Sperrmarken.");
  if (d.meta.schemaVersion > KONTO_SCHEMA_VERSION) throw new KontoFehler("export", `Die Exportdatei stammt aus dem Konto-Schema ${d.meta.schemaVersion}, dieser Code kennt nur ${KONTO_SCHEMA_VERSION}.`);
  const neu = berechneStand(d);
  if (!d.stand || d.stand.gesamt !== neu.gesamt) throw new KontoFehler("export", "Der Stand in der Exportdatei passt nicht zu ihrem Inhalt.");
  return d;
}

/** Entschlüsselt und prüft eine Exportdatei (Pfad); KontoFehler „passphrase“ oder „export“ */
export function ladeExport(datei: string, passphrase: string): ExportDokument {
  let daten: Buffer;
  try {
    daten = fs.readFileSync(datei);
  } catch {
    throw new KontoFehler("export", `Die Exportdatei ${datei} lässt sich nicht lesen.`);
  }
  if (!istExportDatei(daten)) throw new KontoFehler("export", "Das ist keine Exportdatei von konten-export (Kennung am Anfang fehlt).");
  return leseDokument(entschluessle(daten, passphrase));
}

/** Pfad einer Exportdatei im Datenordner. Ein Name darf nur ein Dateiname im Datenordner sein; ohne Angabe entsteht konten-export-<Zeit>.enc. */
export function exportPfad(ordner: string, name: string | undefined, jetzt = new Date()): string {
  if (name === undefined) return path.join(ordner, `${EXPORT_PRAEFIX}${jetzt.toISOString().slice(0, 19).replace(/[-:]/g, "").replace("T", "-")}${EXPORT_ENDUNG}`);
  if (name !== path.basename(name) || !name.startsWith(EXPORT_PRAEFIX) || !name.endsWith(EXPORT_ENDUNG)) {
    throw new Error(`Der Name der Exportdatei muss ein Dateiname im Datenordner sein: ${EXPORT_PRAEFIX}…${EXPORT_ENDUNG}.`);
  }
  return path.join(ordner, name);
}

/** Pfad einer vorhandenen Exportdatei: ein Dateiname im Datenordner oder ein Pfad darin; nie eine Datei außerhalb */
export function vorhandenerExportPfad(ordner: string, angabe: string): string {
  const voll = path.resolve(ordner, angabe);
  const rel = path.relative(path.resolve(ordner), voll);
  if (rel.startsWith("..") || path.isAbsolute(rel) || rel === "") throw new Error("Die Exportdatei muss im Datenordner liegen.");
  return voll;
}

/**
 * Schreibt die Datei, ohne je eine vorhandene zu überschreiben: erst unter einem Hilfsnamen mit Rechten 600, dann ein harter Link auf den
 * Zielnamen (EEXIST, wenn er schon vergeben ist), dann der Hilfsname weg.
 */
export function schreibeExportDatei(ziel: string, daten: Buffer): void {
  const tmp = `${ziel}.entsteht`;
  fs.rmSync(tmp, { force: true });
  const fd = fs.openSync(tmp, "wx", 0o600);
  try {
    fs.writeSync(fd, daten);
    fs.fsyncSync(fd);
  } finally {
    fs.closeSync(fd);
  }
  try {
    fs.linkSync(tmp, ziel);
  } catch (e) {
    fs.rmSync(tmp, { force: true });
    if ((e as NodeJS.ErrnoException).code === "EEXIST") throw new Error(`${ziel} gibt es schon (wird nie überschrieben): anderen Namen wählen. Nichts geschrieben.`);
    throw e;
  }
  fs.rmSync(tmp, { force: true });
  fs.chmodSync(ziel, 0o600);
}

export interface ExportOptionen {
  passphrase: string;
  /** Dateiname im Datenordner (konten-export-….enc); ohne Angabe aus der Zeit */
  datei?: string;
  jetzt?: string;
}
export interface ExportBericht {
  datei: string;
  zahlen: ExportZahlen;
  stand: Stand;
  bytes: number;
}

/**
 * Entscheidungen lesen (eine Lesetransaktion: ein in sich stimmender Stand, auch bei laufenden Fach-Workern), verschlüsseln, ablegen und die
 * Datei danach wieder entschlüsseln und mit dem gelesenen Stand vergleichen. Wirft, ohne etwas zu hinterlassen, bei kurzer Passphrase,
 * vorhandener Datei oder einem Vergleich, der nicht stimmt.
 */
export function kontenExport(ordner: string, opt: ExportOptionen): ExportBericht {
  pruefePassphrase(opt.passphrase);
  const ziel = exportPfad(ordner, opt.datei, opt.jetzt ? new Date(opt.jetzt) : new Date());
  if (fs.existsSync(ziel)) throw new Error(`${ziel} gibt es schon (wird nie überschrieben): anderen Namen wählen. Nichts geschrieben.`);
  const db = oeffneKonten(ordner);
  let gelesen: { inhalt: Entscheidungen; verworfen: number };
  try {
    db.exec("BEGIN");
    try {
      gelesen = liesEntscheidungen(db);
    } finally {
      db.exec("ROLLBACK");
    }
  } finally {
    db.close();
  }
  return schreibeExport(ziel, gelesen.inhalt, gelesen.verworfen, opt.passphrase, opt.jetzt ?? new Date().toISOString());
}

/** Verschlüsseln, ablegen, zurücklesen und prüfen (auch von konten-zurueck benutzt, das den Export im selben Lauf schreibt) */
export function schreibeExport(ziel: string, inhalt: Entscheidungen, verworfen: number, passphrase: string, jetzt: string): ExportBericht {
  const dokument = baueDokument(inhalt, jetzt);
  const daten = verschluessle(Buffer.from(JSON.stringify(dokument), "utf8"), passphrase);
  schreibeExportDatei(ziel, daten);
  try {
    const zurueck = ladeExport(ziel, passphrase);
    if (zurueck.stand.gesamt !== dokument.stand.gesamt) throw new Error("Die Datei lässt sich nicht fehlerfrei zurücklesen (Stand weicht ab).");
  } catch (e) {
    fs.rmSync(ziel, { force: true });
    throw e;
  }
  return { datei: path.basename(ziel), zahlen: zaehleExport(inhalt, verworfen), stand: dokument.stand, bytes: daten.length };
}
