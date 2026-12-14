// Fach-Personen der Gesamtdatei lesen und für die Verknüpfung ordnen (Plan einheitliche Anmeldung, 4.1 und 4.2, Paket 5a).
// Gemeinsame Grundlage von konten-inventar und konten-verknuepfen: beide rechnen dieselben Gruppen aus, damit das Inventar vorhersagt,
// was die Verknüpfung tut. Nur lesend, nur Zahlen nach außen. Das unabhängige Gegenprüfen (konten-gegenpruefung.ts) benutzt dieses
// Modul bewusst nicht.
//
// Geltende Regel bis zur Messung der sub (4.2, Rang 2 ist nicht belegt): Verknüpft wird nur über Rang 1, die gleiche iserv_uuid.
// Eine Gruppe (Komponente) sind alle Fach-Personen mit derselben iserv_uuid, über beliebig viele Fächer. Sie wird NICHT verknüpft, sondern
// als Zweifelsfall gemeldet, wenn
//   - die Rollen verschieden sind (Lehrkraft in einem, Schüler:in im anderen Fach),
//   - zwei Fach-Personen desselben Fachs darin stehen (mit Rang 1 allein nicht möglich, iserv_uuid ist je Fach UNIQUE; geprüft wird trotzdem),
//   - ein Mitglied dieselbe sub wie eine Person einer anderen Gruppe trägt, aber eine andere iserv_uuid (Widerspruch).
// Verschiedene sub je Fach brechen eine Gruppe nicht ab (die sub steht je Fach in der Identitätszeile, bei Rang 1 ist die iserv_uuid
// der Schlüssel). Eine gleiche sub bei fehlender iserv_uuid auf einer Seite ist ein Kandidat für Rang 2, kein Zweifelsfall.
//
// Wer überhaupt eine Konto-Person bekommt (4.1, Übersichten Runde 3, Nr. 1): jede Fach-Person mit iserv_uuid oder sub, die über den
// Umgebungs-IServ angemeldet war, auch wenn sie nur in einem Fach steht. Nicht: Demo, lokale Personen (origin „local“), Personen eines
// Verwaltungs-Anbieters (sub mit „sso:“ oder Zeile in user_identities, 2.5a) und Personen ohne jede Kennung (CSV, Einladung, nie angemeldet).

import type { DatabaseSync } from "node:sqlite";
import type { Grund } from "../konto/vorschlaege.ts";
import { FAECHER } from "./faecher.ts";

export type Rolle = "teacher" | "student";
export type Art = "umgebung" | "verwaltung" | "demo" | "lokal" | "ohne-kennung";

export interface FachPerson {
  fach: string;
  id: string;
  sub: string | null;
  uuid: string | null;
  account: string | null;
  name: string;
  rolle: Rolle;
  origin: string | null;
  letzterLogin: string | null;
  art: Art;
}

const q = (n: string) => `"${n.replaceAll('"', '""')}"`;

export const tabelleDa = (db: DatabaseSync, name: string) => !!db.prepare("SELECT 1 AS x FROM sqlite_master WHERE type = 'table' AND name = ?").get(name);
export const spaltenVon = (db: DatabaseSync, tabelle: string): Set<string> => new Set((db.prepare(`PRAGMA table_info(${q(tabelle)})`).all() as { name: string }[]).map((c) => c.name));

/** Fächer, die in der Gesamtdatei eine Personentabelle haben (in der Reihenfolge von FAECHER) */
export const faecherMitPersonen = (db: DatabaseSync): string[] => FAECHER.map((f) => f.fach).filter((f) => tabelleDa(db, `${f}__users`));

const text = (v: unknown): string | null => (typeof v === "string" && v.trim() !== "" ? v : null);

/** Art einer Fach-Person für die Verknüpfung (siehe Kopf). `verwaltungsAnbieter`: es gibt eine Zeile in user_identities. */
export function artVon(p: { id: string; sub: string | null; uuid: string | null; origin: string | null }, verwaltungsAnbieter: boolean): Art {
  if (p.origin === "demo" || p.id.startsWith("demo-")) return "demo";
  if (p.origin === "local") return "lokal";
  if (verwaltungsAnbieter || p.sub?.startsWith("sso:")) return "verwaltung";
  if (!p.uuid && !p.sub) return "ohne-kennung";
  return "umgebung";
}

/** Alle Fach-Personen aller Fächer, sortiert nach Fach (Reihenfolge FAECHER) und users.id */
export function liesFachPersonen(db: DatabaseSync, faecher: readonly string[] = faecherMitPersonen(db)): FachPerson[] {
  const aus: FachPerson[] = [];
  for (const fach of faecher) {
    const tabelle = `${fach}__users`;
    if (!tabelleDa(db, tabelle)) continue;
    const sp = spaltenVon(db, tabelle);
    const spalte = (name: string, ersatz = "NULL") => (sp.has(name) ? q(name) : ersatz);
    const verwaltung = new Set<string>();
    if (tabelleDa(db, `${fach}__user_identities`)) for (const r of db.prepare(`SELECT DISTINCT user_id FROM ${q(`${fach}__user_identities`)}`).all() as { user_id: string }[]) verwaltung.add(r.user_id);
    const zeilen = db
      .prepare(`SELECT id, ${spalte("sub")} AS sub, ${spalte("iserv_uuid")} AS uuid, ${spalte("account")} AS account, ${spalte("name", "''")} AS name, ${spalte("role", "'student'")} AS role, ${spalte("origin")} AS origin, ${spalte("last_login_at")} AS letzter FROM ${q(tabelle)} ORDER BY id`)
      .all() as { id: string; sub: unknown; uuid: unknown; account: unknown; name: unknown; role: unknown; origin: unknown; letzter: unknown }[];
    for (const z of zeilen) {
      const p = { id: String(z.id), sub: text(z.sub), uuid: text(z.uuid), origin: text(z.origin) };
      aus.push({
        fach,
        id: p.id,
        sub: p.sub,
        uuid: p.uuid,
        account: text(z.account)?.toLowerCase() ?? null,
        name: typeof z.name === "string" ? z.name : "",
        rolle: z.role === "teacher" ? "teacher" : "student",
        origin: p.origin,
        letzterLogin: text(z.letzter),
        art: artVon(p, verwaltung.has(p.id)),
      });
    }
  }
  return aus;
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Gruppen

export interface Gruppe {
  /** Mitglieder, sortiert nach Fach (Reihenfolge FAECHER) und users.id */
  mitglieder: FachPerson[];
  /** Gründe, aus denen die Gruppe nicht verknüpft wird; leer: verknüpfbar (oder ein Einzelner) */
  zweifel: Grund[];
}

export interface ZweifelPaar { a: FachPerson; b: FachPerson; grund: Grund }

export interface Plan {
  gruppen: Gruppe[];
  /** Paare für offene Vorschläge (Zweifelsfälle), eindeutig je ungeordnetem Paar und Grund */
  paare: ZweifelPaar[];
  /** Zahlen der Fach-Personen, die keine Konto-Person bekommen */
  ausgenommen: { demo: number; lokal: number; verwaltung: number; ohneKennung: number };
  /** Paare über gleiche sub bei fehlender iserv_uuid auf einer Seite (Kandidaten für Rang 2, werden nicht verknüpft) */
  rang2Paare: number;
  /** Paare über gleichen account und gleiche Rolle in verschiedenen Fächern, die nicht schon über die iserv_uuid zusammenhängen (Rang 3, nur Hinweis) */
  rang3Paare: number;
}

const fachNr = (fach: string) => FAECHER.findIndex((f) => f.fach === fach);
const vergleiche = (a: FachPerson, b: FachPerson) => fachNr(a.fach) - fachNr(b.fach) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
const schluesselDer = (p: FachPerson) => `${p.fach}\u0000${p.id}`;
const paarSchluessel = (a: FachPerson, b: FachPerson, grund: Grund) => [schluesselDer(a), schluesselDer(b)].sort().join("\u0001") + "\u0002" + grund;

/** Berechnet die Gruppen und Zweifelsfälle aus den Fach-Personen (rein, schreibt nichts) */
export function plane(personen: FachPerson[]): Plan {
  const ausgenommen = { demo: 0, lokal: 0, verwaltung: 0, ohneKennung: 0 };
  const tauglich: FachPerson[] = [];
  for (const p of personen) {
    if (p.art === "umgebung") tauglich.push(p);
    else if (p.art === "demo") ausgenommen.demo++;
    else if (p.art === "lokal") ausgenommen.lokal++;
    else if (p.art === "verwaltung") ausgenommen.verwaltung++;
    else ausgenommen.ohneKennung++;
  }
  tauglich.sort(vergleiche);

  // Gruppen über die iserv_uuid (Rang 1); wer keine hat, steht allein
  const nachUuid = new Map<string, Gruppe>();
  const gruppen: Gruppe[] = [];
  const gruppeVon = new Map<string, Gruppe>();
  for (const p of tauglich) {
    let g = p.uuid ? nachUuid.get(p.uuid) : undefined;
    if (g) g.mitglieder.push(p);
    else {
      g = { mitglieder: [p], zweifel: [] };
      gruppen.push(g);
      if (p.uuid) nachUuid.set(p.uuid, g);
    }
    gruppeVon.set(schluesselDer(p), g);
  }

  const paare = new Map<string, ZweifelPaar>();
  const merke = (a: FachPerson, b: FachPerson, grund: Grund) => {
    const k = paarSchluessel(a, b, grund);
    if (!paare.has(k)) paare.set(k, { a, b, grund });
  };
  const zweifelAn = (g: Gruppe, grund: Grund) => { if (!g.zweifel.includes(grund)) g.zweifel.push(grund); };

  for (const g of gruppen) {
    const m = g.mitglieder;
    if (m.length < 2) continue;
    if (new Set(m.map((x) => x.rolle)).size > 1) zweifelAn(g, "rolle");
    if (new Set(m.map((x) => x.fach)).size < m.length) zweifelAn(g, "doppelt-im-fach");
    if (g.zweifel.length)
      for (let i = 0; i < m.length; i++)
        for (let j = i + 1; j < m.length; j++) {
          const grund: Grund = m[i].fach === m[j].fach ? "doppelt-im-fach" : m[i].rolle !== m[j].rolle ? "rolle" : "mehrere-personen";
          merke(m[i], m[j], grund);
        }
  }

  // gleiche sub in verschiedenen Gruppen: Widerspruch bei verschiedener iserv_uuid, sonst nur ein Kandidat für Rang 2
  const nachSub = new Map<string, FachPerson[]>();
  for (const p of tauglich) if (p.sub) (nachSub.get(p.sub) ?? nachSub.set(p.sub, []).get(p.sub)!).push(p);
  let rang2Paare = 0;
  for (const liste of nachSub.values()) {
    for (let i = 0; i < liste.length; i++)
      for (let j = i + 1; j < liste.length; j++) {
        const [a, b] = [liste[i], liste[j]];
        if (a.fach === b.fach || (a.uuid && a.uuid === b.uuid)) continue;
        if (a.uuid && b.uuid) {
          zweifelAn(gruppeVon.get(schluesselDer(a))!, "kennung-konflikt");
          zweifelAn(gruppeVon.get(schluesselDer(b))!, "kennung-konflikt");
          merke(a, b, "kennung-konflikt");
        } else rang2Paare++;
      }
  }

  // Rang 3: gleicher account, gleiche Rolle, verschiedenes Fach, nicht über die iserv_uuid verbunden
  const nachAccount = new Map<string, FachPerson[]>();
  for (const p of tauglich) if (p.account && (p.origin === "iserv" || p.origin === "csv")) (nachAccount.get(p.account) ?? nachAccount.set(p.account, []).get(p.account)!).push(p);
  let rang3Paare = 0;
  for (const liste of nachAccount.values())
    for (let i = 0; i < liste.length; i++)
      for (let j = i + 1; j < liste.length; j++) {
        const [a, b] = [liste[i], liste[j]];
        if (a.fach !== b.fach && a.rolle === b.rolle && !(a.uuid && a.uuid === b.uuid)) rang3Paare++;
      }

  return { gruppen, paare: [...paare.values()], ausgenommen, rang2Paare, rang3Paare };
}

/** Verknüpfbar: mindestens zwei Fächer, keine Zweifel */
export const istVerknuepfbar = (g: Gruppe) => g.mitglieder.length >= 2 && g.zweifel.length === 0;

// ---------------------------------------------------------------------------------------------------------------------------------
// Vergleich der Namen (semantischer Gegencheck, 4.6)

/** Nachname für den Vergleich: klein, ohne Umlaut- und Akzentunterschied, letztes Wort, nur Buchstaben und Ziffern */
export function normalisierterNachname(name: string): string {
  const woerter = name.trim().split(/\s+/).filter(Boolean);
  const letztes = (woerter[woerter.length - 1] ?? "").toLowerCase();
  return letztes
    .replaceAll("ß", "ss")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/(a|o|u)e/g, "$1")
    .replace(/[^a-z0-9]/g, "");
}

export interface Abweichungen {
  /** verknüpfte Personen (mindestens zwei Fächer), bei denen mindestens ein Merkmal abweicht */
  personen: number;
  /** account (klein geschrieben) in zwei Fach-Personen gesetzt und verschieden */
  ungleichesAccount: number;
  /** normalisierter Nachname verschieden */
  ungleicherNachname: number;
}

/** Zählt Abweichungen in Gruppen von Fach-Personen, die verknüpft sind oder würden (nur Zahlen, nie Werte) */
export function zaehleAbweichungen(gruppen: FachPerson[][]): Abweichungen {
  const aus: Abweichungen = { personen: 0, ungleichesAccount: 0, ungleicherNachname: 0 };
  for (const g of gruppen) {
    if (g.length < 2) continue;
    const accounts = new Set(g.map((p) => p.account).filter((a): a is string => !!a));
    const namen = new Set(g.map((p) => normalisierterNachname(p.name)));
    const a = accounts.size > 1;
    const n = namen.size > 1;
    if (a) aus.ungleichesAccount++;
    if (n) aus.ungleicherNachname++;
    if (a || n) aus.personen++;
  }
  return aus;
}
