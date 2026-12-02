/**
 * Q1, Kapitel 2 Datenbanken (Unterkapitel q1-2-1 Begriffe, q1-2-2 Schlüssel, q1-2-3 Anomalien und Redundanz, q1-2-4 SQL
 * lesen und schreiben, q1-2-5 Verbund, q1-2-6 Aggregatfunktionen, q1-2-7 DSGVO). Hilfen und ein Beispiel: hilfen.ts.
 *
 * Aufbau jedes Unterkapitels: zuerst eine Erarbeitung (Info-Kasten und eine leichte Frage), danach geführt vor frei.
 * Die Übungen laufen auf kleinen Datenbanken, die der Generator aus einem Seed baut (Schule, Tierheim, Verein, Bibliothek:
 * je eine Tabelle mit Datensätzen und eine Tabelle, auf die ein Fremdschlüssel zeigt). Jede Abfrage wird mit der SQL-Engine
 * der Kurse (Datenarchiv, packages/kurse/src/course/sql) ausgewertet; Lösungen und falsche Antworten stammen aus diesem
 * Ergebnis, nichts davon steht fest im Text. Personennamen kommen aus packages/kern/src/content/names.ts.
 *
 * Anzeigen: Tabellen („tabelle“), SQL („code“), Schemazeilen („code“ ohne Zeilennummern) und Netzskizzen („graph“).
 * S und K haben nur eine Anzeige als Reiz; wo Daten und Abfrage zugleich nötig sind, steht die Abfrage im Auftrag
 * oder die Übung ist ein T (dort sind mehrere Anzeigen möglich).
 */
import { runSql, type SqlDatabase, type SqlTable, type SqlValue } from "@schule/kurse/src/course/sql/index.ts";
import type { Anzeige, AufgabeK, AufgabeO, AufgabeS, AufgabeT, GraphKante, GraphKnoten, KZelle } from "../aufgaben";
import type { Katalogeintrag } from "../katalog";
import { zufall, type Zufall } from "../zufall";
import { eintrag, kopf } from "./hilfen";

const ORT_BEGRIFFE = "q1-2-1";
const ORT_SCHLUESSEL = "q1-2-2";
const ORT_ANOMALIEN = "q1-2-3";
const ORT_SQL = "q1-2-4";
const ORT_VERBUND = "q1-2-5";
const ORT_AGGREGAT = "q1-2-6";
const ORT_DSGVO = "q1-2-7";

// ---------------------------------------------------------------------------------------------------------------------
// Gemeinsame Hilfen

const text = (t: string): Anzeige => ({ art: "text", text: t });
const sqlAnzeige = (t: string, markiert?: readonly number[]): Anzeige => ({ art: "code", sprache: "sql", text: t, ...(markiert ? { markiert } : {}) });
/** Schemazeilen wie „Schueler(SchuelerID, Name, Klasse)“ in Schreibmaschinenschrift */
const schemaAnzeige = (zeilen: readonly string[]): Anzeige => ({ art: "code", sprache: "pseudocode", text: zeilen.join("\n"), zeilennummern: false });
const einzeilig = (t: string): string => t.replace(/\s*\n\s*/g, " ");
const str = (v: SqlValue): string => (v === null ? "" : String(v));
const tabelleAnzeige = (t: SqlTable, hervor?: readonly (readonly [number, number])[], unterschrift?: string): Anzeige => ({
  art: "tabelle",
  kopf: t.columns,
  zeilen: t.rows.map((r) => r.map(str)),
  ...(hervor ? { hervor } : {}),
  unterschrift: unterschrift ?? `Tabelle ${t.name}`,
});
const schemaZeile = (t: SqlTable): string => `${t.name}(${t.columns.join(", ")})`;

type Opt = { text: string; anzeige?: Anzeige; richtig: true } | { text: string; anzeige?: Anzeige; richtig?: false; hinweis: string; fehlercode: string };
const ok = (t: string, anzeige?: Anzeige): Opt => ({ text: t, ...(anzeige ? { anzeige } : {}), richtig: true });
const nein = (t: string, hinweis: string, fehlercode: string, anzeige?: Anzeige): Opt => ({ text: t, ...(anzeige ? { anzeige } : {}), hinweis, fehlercode });

/** Optionen mischen, ids vergeben; mehrere richtige Optionen ergeben eine Mehrfachauswahl */
function waehlen(z: Zufall, liste: readonly Opt[]): Pick<AufgabeS, "optionen" | "richtig" | "richtigMehrere"> {
  const gemischt = z.mischen(liste);
  const optionen = gemischt.map((o, i) => ({
    id: `o${i}`,
    anzeige: o.anzeige ?? text(o.text),
    text: o.text,
    ...(o.richtig ? {} : { hinweis: o.hinweis, fehlercode: o.fehlercode }),
  }));
  const ids = optionen.filter((_, i) => gemischt[i].richtig).map((o) => o.id);
  return { optionen, richtig: ids[0], ...(ids.length > 1 ? { richtigMehrere: ids } : {}) };
}

/** Eine Abfrage als Antwortkarte: SQL in Schreibmaschinenschrift, `text` einzeilig */
const abfrageAnzeige = (sql: string): Anzeige => ({ art: "code", sprache: "sql", text: sql, zeilennummern: false });
const abfrageOk = (sql: string): Opt => ok(einzeilig(sql), abfrageAnzeige(sql));
const abfrageNein = (sql: string, hinweis: string, fehlercode: string): Opt => nein(einzeilig(sql), hinweis, fehlercode, abfrageAnzeige(sql));

/** Elemente gemischt, nie schon in der Ausgangsreihenfolge */
function nichtSortiert<T>(z: Zufall, liste: readonly T[]): T[] {
  let m = z.mischen(liste);
  while (liste.length > 1 && m.every((x, i) => x === liste[i])) m = z.mischen(liste);
  return m;
}

/** Bis zu `n` Fehlversionen, erst mit verschiedenen Fehlercodes, dann aufgefüllt */
function waehleVerschieden<T extends { fehlercode: string }>(z: Zufall, liste: readonly T[], n: number): T[] {
  const gemischt = z.mischen(liste);
  const erste = gemischt.filter((m, i) => gemischt.findIndex((x) => x.fehlercode === m.fehlercode) === i);
  const rest = gemischt.filter((m) => !erste.includes(m));
  return [...erste, ...rest].slice(0, n);
}

const NAMEN = [
  "Lea", "Mia", "Emma", "Hanna", "Ida", "Lina", "Nele", "Zoe", "Ella", "Greta", "Fiona", "Bea", "Dana",
  "Tim", "Ole", "Finn", "Jonas", "Paul", "Noah", "Ben", "Milan", "Can", "Emil", "Anton", "Theo", "Ali", "Felix", "Leon",
] as const;

// ---------------------------------------------------------------------------------------------------------------------
// Die Datenbanken der Übungen

interface Welt {
  /** Name der Datenbank */
  db: string;
  kind: { tabelle: string; pk: string; name: string; kat: string; katWerte: readonly string[]; zahl: string; zahlVon: number; zahlBis: number; schritt: number; fk: string };
  eltern: { tabelle: string; pk: string; bez: string; bezWerte: readonly string[]; extra: string; extraWerte: readonly string[] };
  /** Statt Personennamen (z. B. Buchtitel) */
  titel?: readonly string[];
}

const WELTEN: readonly Welt[] = [
  {
    db: "Schule",
    kind: { tabelle: "Schueler", pk: "SchuelerID", name: "Name", kat: "Klasse", katWerte: ["10a", "10b", "11a", "11b"], zahl: "Punkte", zahlVon: 40, zahlBis: 100, schritt: 5, fk: "KursID" },
    eltern: { tabelle: "Kurs", pk: "KursID", bez: "Fach", bezWerte: ["Mathe", "Info", "Physik", "Kunst", "Musik", "Sport", "Chemie"], extra: "Raum", extraWerte: ["A1", "A2", "B1", "B2", "C3", "C4"] },
  },
  {
    db: "Tierheim",
    kind: { tabelle: "Tier", pk: "TierID", name: "Name", kat: "Art", katWerte: ["Hund", "Katze", "Hase", "Meerschwein"], zahl: "Alter", zahlVon: 1, zahlBis: 14, schritt: 1, fk: "GehegeID" },
    eltern: { tabelle: "Gehege", pk: "GehegeID", bez: "Bereich", bezWerte: ["Katzenhaus", "Hundehof", "Kleintiere", "Voliere", "Ponyweide", "Teich"], extra: "Standort", extraWerte: ["Nord", "Ost", "West", "Mitte", "Hof"] },
  },
  {
    db: "Verein",
    kind: { tabelle: "Mitglied", pk: "MitgliedID", name: "Name", kat: "Gruppe", katWerte: ["U12", "U14", "U16"], zahl: "Alter", zahlVon: 9, zahlBis: 17, schritt: 1, fk: "AbteilungID" },
    eltern: { tabelle: "Abteilung", pk: "AbteilungID", bez: "Sportart", bezWerte: ["Basketball", "Tennis", "Judo", "Turnen", "Schwimmen", "Handball", "Tischtennis"], extra: "Halle", extraWerte: ["H1", "H2", "H3", "Bad", "Platz"] },
  },
  {
    db: "Bibliothek",
    kind: { tabelle: "Buch", pk: "BuchID", name: "Titel", kat: "Sprache", katWerte: ["Deutsch", "Englisch", "Spanisch"], zahl: "Seiten", zahlVon: 100, zahlBis: 500, schritt: 20, fk: "RegalID" },
    eltern: { tabelle: "Regal", pk: "RegalID", bez: "Thema", bezWerte: ["Abenteuer", "Krimi", "Fantasy", "Sachbuch", "Comic", "Reisen"], extra: "Etage", extraWerte: ["EG", "OG1", "OG2", "OG3", "UG"] },
    titel: ["Sternenreise", "Nebelwald", "Mondlicht", "Tintenmeer", "Bergwacht", "Funkelstaub", "Echo", "Windland", "Uhrmacher", "Kupferstadt", "Schattenhafen", "Sommerblitz"],
  },
];

interface Daten {
  welt: Welt;
  kind: SqlTable;
  eltern: SqlTable;
  db: SqlDatabase;
  /** Bei `doppelterName`: Zeilen (ab 0) der beiden Datensätze mit demselben Namen */
  dup?: readonly [number, number];
}

function baue(z: Zufall, welt: Welt, o: { n?: number; m?: number; doppelterName?: boolean } = {}): Daten {
  const k = welt.kind;
  const e = welt.eltern;
  const n = o.n ?? z.int(6, 8);
  const m = o.m ?? z.int(3, 4);
  const bez = z.auswahl(e.bezWerte, m);
  const extra = z.auswahl(e.extraWerte, m);
  const elternZeilen: SqlValue[][] = bez.map((b, i) => [i + 1, b, extra[i]]);
  const namen = welt.titel ? z.auswahl(welt.titel, n) : z.auswahl(NAMEN, n);
  const katPool = z.auswahl(k.katWerte, Math.min(3, k.katWerte.length));
  const kats = Array.from({ length: n }, () => z.pick(katPool));
  let dup: [number, number] | undefined;
  if (o.doppelterName) {
    const i = z.int(0, n - 2);
    const j = z.int(i + 1, n - 1);
    namen[j] = namen[i];
    kats[j] = kats[i];
    dup = [i, j];
  }
  const ids = elternZeilen.map((r) => r[0] as number);
  const fks = z.mischen([...ids, ...Array.from({ length: n - m }, () => z.pick(ids))]);
  const schritte = Math.floor((k.zahlBis - k.zahlVon) / k.schritt);
  const kindZeilen: SqlValue[][] = namen.map((name, i) => [100 + i + 1, name, kats[i], k.zahlVon + z.int(0, schritte) * k.schritt, fks[i]]);
  const kind: SqlTable = {
    name: k.tabelle,
    columns: [k.pk, k.name, k.kat, k.zahl, k.fk],
    rows: kindZeilen,
    primaryKey: k.pk,
    foreignKeys: [{ column: k.fk, references: { table: e.tabelle, column: e.pk } }],
  };
  const eltern: SqlTable = { name: e.tabelle, columns: [e.pk, e.bez, e.extra], rows: elternZeilen, primaryKey: e.pk };
  return { welt, kind, eltern, db: { tables: [kind, eltern] }, ...(dup ? { dup } : {}) };
}

/** Die Tabelle des Kindes ohne Fremdschlüssel (Spalten pk, name, kat, zahl) */
function ohneFk(d: Daten): SqlTable {
  return { ...d.kind, columns: d.kind.columns.slice(0, 4), rows: d.kind.rows.map((r) => r.slice(0, 4)), foreignKeys: undefined };
}

/** Eine breite Tabelle ohne Zerlegung (Kind und Eltern in einer Tabelle): pk, name, kat, bez, extra */
function breit(d: Daten): SqlTable {
  const k = d.welt.kind;
  const e = d.welt.eltern;
  return {
    name: k.tabelle,
    columns: [k.pk, k.name, k.kat, e.bez, e.extra],
    rows: d.kind.rows.map((r) => {
      const el = d.eltern.rows.find((x) => x[0] === r[4])!;
      return [r[0], r[1], r[2], el[1], el[2]];
    }),
  };
}

const zeilenVon = (db: SqlDatabase, sql: string): string[][] => runSql(db, sql).rows.map((r) => r.map(str));
/** Ergebnis als Vergleichswert (Spalten und Zeilen, ohne Reihenfolge der Zeilen) */
const signatur = (db: SqlDatabase, sql: string): string => {
  try {
    const r = runSql(db, sql);
    return JSON.stringify([r.columns, r.rows.map((x) => JSON.stringify(x)).sort()]);
  } catch {
    return "Fehler";
  }
};
const anzahl = (liste: readonly unknown[]): string => String(liste.length);

const zahlEingabe = (label: string) => ({ label, platzhalter: "Zahl", art: "zahl" }) as const;
const textEingabe = (label: string, platzhalter = "Wert") => ({ label, platzhalter, art: "text" }) as const;

// ---------------------------------------------------------------------------------------------------------------------
// q1-2-1 Begriffe


// q1-2-1 · S: Zeile, Spalte oder Zelle? (Datensatz, Attribut, Attributwert)

export const Q1_TABELLENTEILE_ID = "q1-tabellenteil-benennen";

const TABELLEN: readonly { kopf: readonly string[]; zeile: (z: ReturnType<typeof zufall>, nr: number) => string[] }[] = [
  {
    kopf: ["Nr", "Name", "Klasse"],
    zeile: (z, nr) => [String(nr), z.pick(["Ali", "Bea", "Can", "Dana", "Emil", "Fiona", "Theo", "Esra"]), z.pick(["10a", "10b", "11a", "11b"])],
  },
  {
    kopf: ["Nr", "Titel", "Jahr"],
    zeile: (z, nr) => [String(nr), z.pick(["Momo", "Tintenherz", "Krabat", "Emil", "Wolke", "Der Hobbit", "Pi mal Daumen"]), String(z.int(1960, 2020))],
  },
  {
    kopf: ["Nr", "Tier", "Alter"],
    zeile: (z, nr) => [String(nr), z.pick(["Hund", "Katze", "Hase", "Pferd", "Meerschwein", "Wellensittich"]), String(z.int(1, 15))],
  },
];

type Teil = "Datensatz" | "Attribut" | "Attributwert" | "Tabelle";
const TEIL_HINWEIS: Record<Teil, string> = {
  Datensatz: "Ein Datensatz ist eine ganze Zeile, also alle Angaben zu einer Sache. Die Markierung ist keine ganze Zeile.",
  Attribut: "Ein Attribut ist eine Spalte, also eine Eigenschaft wie „Name“. Die Markierung ist keine ganze Spalte.",
  Attributwert: "Ein Attributwert ist der Inhalt einer einzelnen Zelle. Die Markierung ist mehr als eine einzelne Zelle.",
  Tabelle: "Die Tabelle ist das Ganze mit Kopfzeile und allen Zeilen. Markiert ist nur ein Teil davon.",
};

export function q1Tabellenteil(seed: number): AufgabeS {
  const z = zufall(seed);
  const vorlage = z.pick(TABELLEN);
  const zeilen = Array.from({ length: 4 }, (_, i) => vorlage.zeile(z, i + 1));
  const gesucht: Teil = z.pick(["Datensatz", "Attribut", "Attributwert"] as const);
  const r = z.int(0, zeilen.length - 1);
  const c = z.int(0, vorlage.kopf.length - 1);
  const hervor: [number, number][] =
    gesucht === "Datensatz" ? vorlage.kopf.map((_, s) => [r, s] as [number, number]) : gesucht === "Attribut" ? zeilen.map((_, k) => [k, c] as [number, number]) : [[r, c]];
  const teile: Teil[] = ["Datensatz", "Attribut", "Attributwert", "Tabelle"];
  const optionen = z.mischen(teile).map((name, i) => ({ id: `o${i}`, name }));
  const tabelle: Anzeige = { art: "tabelle", kopf: vorlage.kopf, zeilen, hervor };
  return {
    id: Q1_TABELLENTEILE_ID,
    seed,
    format: "S",
    ...kopf(ORT_BEGRIFFE),
    titel: "Wie heißt der markierte Teil?",
    auftrag: "Ein Teil der Tabelle ist hervorgehoben. Wie heißt er in der Sprache der Datenbanken?",
    info: {
      titel: "Aufbau einer Tabelle",
      absaetze: [
        "Eine Datenbank speichert ihre Daten in Tabellen. Jede Zeile ist ein Datensatz: alle Angaben zu einer Sache.",
        "Jede Spalte ist ein Attribut, eine Eigenschaft wie „Name“. Eine einzelne Zelle enthält einen Attributwert.",
      ],
    },
    tipps: [
      "Sieh dir an, welche Zellen hervorgehoben sind: eine einzelne, eine Reihe nebeneinander oder eine Reihe untereinander?",
      "Eine Reihe nebeneinander ist eine Zeile, eine Reihe untereinander ist eine Spalte.",
      gesucht === "Attributwert" ? "Hier ist genau eine Zelle hervorgehoben." : gesucht === "Datensatz" ? "Die Zellen stehen nebeneinander in einer Zeile." : "Die Zellen stehen untereinander in einer Spalte.",
    ],
    erklaerung:
      gesucht === "Datensatz"
        ? "Eine ganze Zeile heißt Datensatz. Sie enthält alle Angaben zu einer Sache."
        : gesucht === "Attribut"
          ? `Eine ganze Spalte heißt Attribut. Hier ist es das Attribut „${vorlage.kopf[c]}“.`
          : "Eine einzelne Zelle heißt Attributwert. Er gehört zu einem Datensatz und einem Attribut.",
    reiz: tabelle,
    optionen: optionen.map((o) => ({
      id: o.id,
      anzeige: { art: "text" as const, text: o.name },
      text: o.name,
      ...(o.name === gesucht ? {} : { hinweis: TEIL_HINWEIS[o.name], fehlercode: "tabellenbegriff-verwechselt" }),
    })),
    richtig: optionen.find((o) => o.name === gesucht)!.id,
  };
}



/** T: Datensätze, Attribute oder Attributwerte zählen */
export const Q1_ZAEHLEN_BEGRIFFE_ID = "q1-db-begriffe-zaehlen";

export function q1BegriffeZaehlen(seed: number): AufgabeT {
  const z = zufall(seed);
  const d = baue(z, z.pick(WELTEN), { n: z.int(4, 8) });
  const t = d.kind;
  const art = z.pick(["Datensätze", "Attribute", "Attributwerte"] as const);
  const n = t.rows.length;
  const c = t.columns.length;
  const erg = art === "Datensätze" ? n : art === "Attribute" ? c : n * c;
  const tipps: Record<typeof art, [string, string, string]> = {
    Datensätze: ["Ein Datensatz ist eine Zeile. Die Kopfzeile mit den Namen der Spalten zählt nicht mit.", "Zähle die Zeilen unter der Kopfzeile.", "Gehe von oben nach unten und mache bei jeder Zeile einen Strich."],
    Attribute: ["Ein Attribut ist eine Spalte. Du erkennst sie an der Überschrift.", "Zähle die Überschriften in der Kopfzeile.", "Gehe die Kopfzeile von links nach rechts durch und nummeriere die Spalten."],
    Attributwerte: ["Jede Zelle unter der Kopfzeile enthält einen Attributwert.", "Die Zahl der Zellen ergibt sich aus der Zahl der Zeilen und der Zahl der Spalten.", "Zähle erst die Datensätze, dann die Attribute und verbinde beide Zahlen durch eine Rechenart."],
  };
  return {
    id: Q1_ZAEHLEN_BEGRIFFE_ID,
    seed,
    format: "T",
    ...kopf(ORT_BEGRIFFE),
    titel: `${art} zählen`,
    auftrag: art === "Attributwerte" ? `Wie viele Attributwerte stehen in der Tabelle ${t.name}? Zähle nur die Zellen unter der Kopfzeile.` : `Wie viele ${art} hat die Tabelle ${t.name}?`,
    tipps: tipps[art],
    erklaerung:
      art === "Datensätze"
        ? `Jede Zeile unter der Kopfzeile ist ein Datensatz. Die Tabelle hat ${n} Datensätze.`
        : art === "Attribute"
          ? `Jede Spalte ist ein Attribut: ${t.columns.join(", ")}. Das sind ${c} Attribute.`
          : `${n} Datensätze mit je ${c} Attributen ergeben ${n} mal ${c} Attributwerte, also ${erg}.`,
    reiz: [tabelleAnzeige(t)],
    eingabe: zahlEingabe(art),
    erwartet: [String(erg)],
    hinweis: art === "Datensätze" ? "Datensätze sind Zeilen. Die Kopfzeile ist kein Datensatz." : art === "Attribute" ? "Attribute sind Spalten, nicht Zeilen." : "Zähle Zeilen und Spalten und denke an die Zellen unter der Kopfzeile.",
  };
}

/** T: Einen Attributwert ablesen, oder die ID eines Datensatzes finden */
export const Q1_WERT_LESEN_ID = "q1-db-wert-lesen";

export function q1WertLesen(seed: number): AufgabeT {
  const z = zufall(seed);
  const w = z.pick(WELTEN);
  const d = baue(z, w, { n: z.int(5, 8) });
  const t = d.kind;
  const k = w.kind;
  const r = z.pick(t.rows);
  const rueckwaerts = z.int(0, 1) === 1;
  if (rueckwaerts) {
    return {
      id: Q1_WERT_LESEN_ID,
      seed,
      format: "T",
      ...kopf(ORT_BEGRIFFE),
      titel: "Einen Datensatz finden",
      auftrag: `Welchen Wert hat das Attribut ${k.pk} im Datensatz, bei dem ${k.name} „${str(r[1])}“ steht?`,
      tipps: [
        `Suche in der Spalte ${k.name} die Zelle „${str(r[1])}“.`,
        "Alle Zellen derselben Zeile gehören zum selben Datensatz. Gehe von der gefundenen Zelle nach links oder rechts.",
        `Lies in dieser Zeile die Zelle unter der Überschrift ${k.pk} ab.`,
      ],
      erklaerung: `Der Datensatz mit ${k.name} „${str(r[1])}“ ist eine Zeile. In dieser Zeile steht unter ${k.pk} der Wert ${str(r[0])}.`,
      reiz: [tabelleAnzeige(t)],
      eingabe: zahlEingabe(k.pk),
      erwartet: [str(r[0])],
      hinweis: "Suche zuerst die Zeile und lies dann in derselben Zeile die gesuchte Spalte ab.",
    };
  }
  const spalte = z.pick([1, 2, 3]);
  const wert = str(r[spalte]);
  return {
    id: Q1_WERT_LESEN_ID,
    seed,
    format: "T",
    ...kopf(ORT_BEGRIFFE),
    titel: "Einen Attributwert ablesen",
    auftrag: `Welcher Attributwert steht im Attribut ${t.columns[spalte]} beim Datensatz mit ${k.pk} ${str(r[0])}?`,
    tipps: [
      `Suche in der Spalte ${k.pk} die Zahl ${str(r[0])}. Diese Zeile ist der gesuchte Datensatz.`,
      `Gehe in dieser Zeile zur Spalte ${t.columns[spalte]}.`,
      "Der Attributwert steht dort, wo Zeile und Spalte sich treffen. Schreibe ihn genau so ab.",
    ],
    erklaerung: `Der Datensatz mit ${k.pk} ${str(r[0])} ist eine Zeile. Das Attribut ${t.columns[spalte]} ist eine Spalte. Dort, wo sich beide treffen, steht der Attributwert ${wert}.`,
    reiz: [tabelleAnzeige(t)],
    eingabe: spalte === 3 ? zahlEingabe(t.columns[spalte]) : textEingabe(t.columns[spalte]),
    erwartet: [wert],
    hinweis: "Suche zuerst die Zeile und lies dann in derselben Zeile die gesuchte Spalte ab.",
  };
}

/** S (mehrere): Welche Aussagen über die Tabelle stimmen? */
export const Q1_AUSSAGEN_TABELLE_ID = "q1-db-aussagen-tabelle";

export function q1AussagenTabelle(seed: number): AufgabeS {
  const z = zufall(seed);
  const d = baue(z, z.pick(WELTEN), { n: z.int(4, 7) });
  const t = d.kind;
  const n = t.rows.length;
  const c = t.columns.length;
  const r = z.pick(t.rows);
  const spalte = z.pick(t.columns.slice(1));
  const zelle = str(r[1 + z.int(0, 2)]);
  const zeileName = str(r[1]);
  const ver = (w: string) => ({ hinweis: w, fehlercode: "tabellenbegriff-verwechselt" });
  const wahr: Opt[] = [
    ok(`„${spalte}“ ist ein Attribut der Tabelle.`),
    ok(`Die Zeile von ${zeileName} ist ein Datensatz.`),
    ok(`„${zelle}“ ist ein Attributwert.`),
    ok(`Die Tabelle hat ${n} Datensätze.`),
    ok(`Die Tabelle hat ${c} Attribute.`),
  ];
  const falsch: Opt[] = [
    { text: `„${zelle}“ ist ein Attribut der Tabelle.`, ...ver(`„${zelle}“ steht in einer Zelle, es ist ein Attributwert. Attribute sind die Namen der Spalten.`) },
    { text: `Die Spalte ${spalte} ist ein Datensatz.`, ...ver("Eine Spalte ist ein Attribut. Ein Datensatz ist eine Zeile.") },
    { text: `Die Zeile von ${zeileName} ist ein Attribut.`, ...ver("Eine Zeile ist ein Datensatz. Ein Attribut ist eine Spalte.") },
    ...(n !== c
      ? [
          nein(`Die Tabelle hat ${c} Datensätze.`, `Die Zahl ${c} gehört zu den Spalten, also zu den Attributen. Datensätze sind Zeilen.`, "db-datensaetze-attribute"),
          nein(`Die Tabelle hat ${n} Attribute.`, `Die Zahl ${n} gehört zu den Zeilen, also zu den Datensätzen. Attribute sind Spalten.`, "db-datensaetze-attribute"),
        ]
      : []),
  ];
  const anzahlWahr = z.int(2, 3);
  const gewaehlt = [...z.auswahl(wahr, anzahlWahr), ...z.auswahl(falsch, 5 - anzahlWahr)];
  return {
    id: Q1_AUSSAGEN_TABELLE_ID,
    seed,
    format: "S",
    ...kopf(ORT_BEGRIFFE),
    titel: "Welche Aussagen stimmen?",
    auftrag: "Welche Aussagen über die Tabelle stimmen? Wähle alle richtigen aus.",
    tipps: [
      "Prüfe jede Aussage einzeln. Frage dich: Ist das Genannte eine Zeile, eine Spalte oder eine einzelne Zelle?",
      "Zeilen sind Datensätze, Spalten sind Attribute, Zellen enthalten Attributwerte.",
      "Bei Aussagen mit einer Zahl: Zähle selbst nach, ob Zeilen oder Spalten gemeint sind.",
    ],
    erklaerung: `Eine Zeile ist ein Datensatz, eine Spalte ein Attribut und eine einzelne Zelle ein Attributwert. Die Tabelle hat ${n} Datensätze (Zeilen) und ${c} Attribute (Spalten).`,
    reiz: tabelleAnzeige(t),
    ...waehlen(z, gewaehlt),
    hinweis: "Wähle nur Aussagen, bei denen Zeile, Spalte oder Zelle richtig benannt ist.",
  };
}

/** O: Datenbank, Tabelle, Datensatz und Attributwert vom Großen zum Kleinen */
export const Q1_EBENEN_ID = "q1-db-ebenen-ordnen";

export function q1Ebenen(seed: number): AufgabeO {
  const z = zufall(seed);
  const w = z.pick(WELTEN);
  const d = baue(z, w, { n: z.int(4, 8) });
  const r = z.pick(d.kind.rows);
  const spalte = z.pick([1, 2, 3]);
  const teile = [
    `Die Datenbank „${w.db}“`,
    `Die Tabelle ${w.kind.tabelle}`,
    `Der Datensatz mit ${w.kind.pk} ${str(r[0])}`,
    `Der Attributwert ${str(r[spalte])} im Attribut ${d.kind.columns[spalte]}`,
  ];
  const gemischt = nichtSortiert(z, [0, 1, 2, 3]);
  const karten = gemischt.map((s, i) => ({ id: `k${i}`, anzeige: text(teile[s]) }));
  return {
    id: Q1_EBENEN_ID,
    seed,
    format: "O",
    ...kopf(ORT_BEGRIFFE),
    titel: "Was enthält was?",
    auftrag: "Ordne die Teile vom größten zum kleinsten. Der größte enthält den nächstkleineren.",
    tipps: [
      "Frage bei jeder Karte: Was steckt darin?",
      "Eine Datenbank besteht aus Tabellen. Eine Tabelle besteht aus Datensätzen. Ein Datensatz besteht aus Attributwerten.",
      "Der größte Teil ist die ganze Datenbank, der kleinste eine einzelne Zelle.",
    ],
    erklaerung: `Die Datenbank enthält Tabellen, eine Tabelle enthält Datensätze (Zeilen), ein Datensatz enthält Attributwerte (Zellen). Reihenfolge: ${teile.map((t, i) => (i === 0 ? t : t[0].toLowerCase() + t.slice(1))).join(", dann ")}.`,
    karten,
    loesung: [0, 1, 2, 3].map((s) => karten[gemischt.indexOf(s)].id),
    markeAnfang: "größter Teil",
    markeEnde: "kleinster Teil",
    hinweis: "Prüfe bei zwei Nachbarn, ob die untere Karte wirklich in der oberen steckt.",
  };
}

/** K: Beschreibung einem Begriff zuordnen (Datensatz, Attribut, Attributwert, Tabelle) */
export const Q1_BEGRIFFE_TABELLE_ID = "q1-db-begriffe-zuordnen";

export function q1BegriffeZuordnen(seed: number): AufgabeK {
  const z = zufall(seed);
  const d = baue(z, z.pick(WELTEN), { n: z.int(4, 7) });
  const t = d.kind;
  const r = z.pick(t.rows);
  const c1 = z.pick([1, 2, 3]);
  // Die Zelle muss eindeutig sein: ihr Wert steht in der ganzen Tabelle nur einmal, und nicht in der Zeile des Datensatzes
  const alleWerte = t.rows.flatMap((x) => x.map(str));
  const eindeutig = t.rows.flatMap((x) => (x === r ? [] : [1, 2, 3].map((c) => str(x[c])))).filter((v) => alleWerte.filter((y) => y === v).length === 1);
  const zelle = eindeutig.length ? z.pick(eindeutig) : str(t.rows.find((x) => x !== r)![0]);
  const reihen: { beschreibung: string; erwartet: string[]; wort: string }[] = [
    { beschreibung: `Die Zeile von ${str(r[1])}`, erwartet: ["Datensatz"], wort: "Datensatz" },
    { beschreibung: `Die Spalte ${t.columns[c1]}`, erwartet: ["Attribut"], wort: "Attribut" },
    { beschreibung: `Die Zelle mit „${zelle}“`, erwartet: ["Attributwert"], wort: "Attributwert" },
    { beschreibung: "Die ganze Übersicht mit Kopfzeile und allen Zeilen", erwartet: ["Tabelle"], wort: "Tabelle" },
  ];
  const gemischt = z.mischen(reihen);
  return {
    id: Q1_BEGRIFFE_TABELLE_ID,
    seed,
    format: "K",
    ...kopf(ORT_BEGRIFFE),
    titel: "Begriffe zuordnen",
    auftrag: "Wie heißt der beschriebene Teil der Tabelle? Schreibe Datensatz, Attribut, Attributwert oder Tabelle.",
    tipps: [
      "Eine Zeile, eine Spalte, eine Zelle oder das Ganze: Entscheide zuerst, was beschrieben wird.",
      "Zeile heißt Datensatz, Spalte heißt Attribut, einzelne Zelle heißt Attributwert.",
      "Das Ganze mit Kopfzeile und allen Zeilen ist die Tabelle.",
    ],
    erklaerung: gemischt.map((x) => `${x.beschreibung} heißt ${x.wort}.`).join("\n"),
    reiz: tabelleAnzeige(t),
    kopf: ["Beschreibung", "Begriff"],
    zeilen: gemischt.map((x): KZelle[] => [x.beschreibung, { erwartet: x.erwartet, platzhalter: "Begriff" }]),
    hinweis: "Zeile, Spalte, Zelle und ganze Tabelle haben vier verschiedene Namen.",
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// q1-2-2 Schlüssel

/** Spalten (Index) einer Tabelle, in denen ein Wert mehrfach vorkommt */
const doppelte = (t: SqlTable, spalte: number): string | undefined => {
  const gesehen = new Set<string>();
  for (const r of t.rows) {
    const v = str(r[spalte]);
    if (gesehen.has(v)) return v;
    gesehen.add(v);
  }
  return undefined;
};

/** S: Welches Attribut eignet sich als Primärschlüssel? (Erarbeitung) */
export const Q1_PK_WAEHLEN_ID = "q1-db-pk-waehlen";

export function q1PkWaehlen(seed: number): AufgabeS {
  const z = zufall(seed);
  const w = z.pick(WELTEN);
  for (;;) {
    const d = baue(z, w, { n: z.int(6, 8), doppelterName: true });
    const t = ohneFk(d);
    if (!doppelte(t, 2) || !doppelte(t, 3) || doppelte(t, 0)) continue;
    const [i] = d.dup!;
    const k = w.kind;
    const optionen: Opt[] = [
      ok(t.columns[0]),
      nein(t.columns[1], `In ${k.name} kommt „${str(t.rows[i][1])}“ mehrfach vor. Zwei Datensätze ließen sich dann nicht unterscheiden.`, "db-schluessel-name"),
      nein(t.columns[2], `In ${k.kat} kommt „${doppelte(t, 2)}“ mehrfach vor. Ein Primärschlüssel braucht in jedem Datensatz einen anderen Wert.`, "db-schluessel-wert"),
      nein(t.columns[3], `In ${k.zahl} kommt ${doppelte(t, 3)} mehrfach vor. Ein Primärschlüssel braucht in jedem Datensatz einen anderen Wert.`, "db-schluessel-wert"),
    ];
    return {
      id: Q1_PK_WAEHLEN_ID,
      seed,
      format: "S",
      ...kopf(ORT_SCHLUESSEL),
      titel: "Welches Attribut ist der Primärschlüssel?",
      auftrag: `Welches Attribut der Tabelle ${k.tabelle} eignet sich als Primärschlüssel?`,
      info: {
        titel: "Primärschlüssel",
        absaetze: [
          "Ein Primärschlüssel ist ein Attribut, dessen Wert jeden Datensatz eindeutig kennzeichnet. Kein Wert darf doppelt vorkommen.",
          "Darum nimmt man meist eine Nummer (ID) und keinen Namen. Namen können mehrfach vorkommen, Nummern vergibt man nur einmal.",
        ],
      },
      tipps: [
        "Ein Primärschlüssel muss jede Zeile eindeutig kennzeichnen.",
        "Prüfe jede Spalte: Kommt ein Wert mehr als einmal vor? Dann scheidet die Spalte aus.",
        "Gesucht ist die Spalte, in der alle Werte verschieden sind.",
      ],
      erklaerung: `In ${t.columns[0]} ist jeder Wert anders. In den anderen Spalten kommen Werte mehrfach vor (zum Beispiel „${str(t.rows[i][1])}“ in ${k.name}). Darum ist ${t.columns[0]} der Primärschlüssel.`,
      reiz: tabelleAnzeige(t),
      ...waehlen(z, optionen),
      hinweis: "Suche die Spalte, in der kein Wert zweimal vorkommt.",
    };
  }
}

/** K: In welchen Spalten kommen Werte doppelt vor? */
export const Q1_PK_EINDEUTIG_ID = "q1-db-pk-eindeutig";

export function q1PkEindeutig(seed: number): AufgabeK {
  const z = zufall(seed);
  const w = z.pick(WELTEN);
  const d = baue(z, w, { n: z.int(5, 8), doppelterName: z.int(0, 2) > 0 });
  const t = ohneFk(d);
  const reihen = t.columns.map((c, s) => ({ c, v: doppelte(t, s) }));
  const gemischt = z.mischen(reihen);
  return {
    id: Q1_PK_EINDEUTIG_ID,
    seed,
    format: "K",
    ...kopf(ORT_SCHLUESSEL),
    titel: "Doppelte Werte suchen",
    auftrag: "Kommt in der Spalte ein Wert mehr als einmal vor? Schreibe ja oder nein.",
    tipps: [
      "Gehe eine Spalte nach der anderen durch.",
      "Merke dir jeden Wert, den du in der Spalte schon gesehen hast. Siehst du ihn noch einmal, lautet die Antwort ja.",
      "Eine Spalte, in der kein Wert wiederkehrt, bekommt ein nein. Sie könnte ein Primärschlüssel sein.",
    ],
    erklaerung: reihen.map(({ c, v }) => `${c}: ${v ? `ja, „${v}“ kommt mehrfach vor` : "nein, alle Werte sind verschieden"}`).join("\n"),
    reiz: tabelleAnzeige(t),
    kopf: ["Attribut", "Wert doppelt?"],
    zeilen: gemischt.map(({ c, v }): KZelle[] => [c, { erwartet: [v ? "ja" : "nein"], platzhalter: "ja oder nein" }]),
    hinweis: "Prüfe die Spalte von oben nach unten auf gleiche Werte.",
  };
}

/** S: Zwei Datensätze mit demselben Namen: woran unterscheidet man sie? */
export const Q1_DOPPELTER_NAME_ID = "q1-db-doppelter-name";

export function q1DoppelterName(seed: number): AufgabeS {
  const z = zufall(seed);
  const w = z.pick(WELTEN);
  const d = baue(z, w, { n: z.int(5, 8), doppelterName: true });
  const t = ohneFk(d);
  const k = w.kind;
  const [i, j] = d.dup!;
  const name = str(t.rows[i][1]);
  const kat = str(t.rows[i][2]);
  const namenAkk = k.name === "Name" ? "Namen" : k.name;
  const zahlGleich = str(t.rows[i][3]) === str(t.rows[j][3]);
  const optionen: Opt[] = [
    ok(`am Primärschlüssel ${k.pk}`),
    nein(`am ${namenAkk}, also „${name}“`, `Beide Datensätze haben denselben ${namenAkk}. Er unterscheidet sie nicht.`, "db-schluessel-name"),
    nein(`am Attribut ${k.kat}`, `Beide Datensätze haben dieselbe ${k.kat} „${kat}“. So lassen sie sich nicht unterscheiden.`, "db-schluessel-wert"),
    nein("an der Reihenfolge der Zeilen", "Die Reihenfolge ändert sich zum Beispiel beim Sortieren oder Löschen. Sie gehört nicht zum Datensatz.", "db-reihenfolge-statt-schluessel"),
  ];
  return {
    id: Q1_DOPPELTER_NAME_ID,
    seed,
    format: "S",
    ...kopf(ORT_SCHLUESSEL),
    titel: "Zweimal derselbe Name",
    auftrag: `Zwei Datensätze haben ${k.name} „${name}“. Woran erkennt die Datenbank sicher, welcher gemeint ist?`,
    tipps: [
      "Schau dir die beiden markierten Zeilen an. Welche Zellen sind in beiden gleich, welche verschieden?",
      "Gesucht ist ein Merkmal, das garantiert nie doppelt vorkommt.",
      "Dafür gibt es ein eigenes Attribut, das jeden Datensatz eindeutig kennzeichnet.",
    ],
    erklaerung: `${k.name} und ${k.kat}${zahlGleich ? ` und ${k.zahl}` : ""} sind in beiden Zeilen gleich.${zahlGleich ? "" : ` ${k.zahl} ist hier nur zufällig verschieden und könnte auch gleich sein.`} Nur der Primärschlüssel ${k.pk} ist garantiert bei jedem Datensatz anders (${str(t.rows[i][0])} und ${str(t.rows[j][0])}). Darum braucht jede Tabelle einen Primärschlüssel.`,
    reiz: tabelleAnzeige(t, [[i, 1], [j, 1]]),
    ...waehlen(z, optionen),
    hinweis: "Suche ein Merkmal, das sich in den beiden Zeilen unterscheidet und nie doppelt vergeben wird.",
  };
}

/** K: Rollen der Attribute: Primärschlüssel, Fremdschlüssel, normales Attribut */
export const Q1_SCHLUESSEL_ROLLEN_ID = "q1-db-schluessel-rollen";

export function q1SchluesselRollen(seed: number): AufgabeK {
  const z = zufall(seed);
  const w = z.pick(WELTEN);
  const k = w.kind;
  const e = w.eltern;
  const normalKind = z.pick([k.name, k.kat, k.zahl]);
  const normalEltern = z.pick([e.bez, e.extra]);
  const reihen: { tabelle: string; attribut: string; rolle: "PK" | "FK" | "Attribut" }[] = [
    { tabelle: k.tabelle, attribut: k.pk, rolle: "PK" },
    { tabelle: k.tabelle, attribut: normalKind, rolle: "Attribut" },
    { tabelle: k.tabelle, attribut: k.fk, rolle: "FK" },
    { tabelle: e.tabelle, attribut: e.pk, rolle: "PK" },
    { tabelle: e.tabelle, attribut: normalEltern, rolle: "Attribut" },
  ];
  const erwartet = { PK: ["PK", "Primärschlüssel"], FK: ["FK", "Fremdschlüssel"], Attribut: ["Attribut", "normal", "kein Schlüssel"] } as const;
  const gemischt = z.mischen(reihen);
  return {
    id: Q1_SCHLUESSEL_ROLLEN_ID,
    seed,
    format: "K",
    ...kopf(ORT_SCHLUESSEL),
    titel: "Primär- oder Fremdschlüssel?",
    auftrag: "Welche Rolle hat jedes Attribut: PK (Primärschlüssel), FK (Fremdschlüssel) oder ein normales Attribut?",
    regel: {
      titel: "So erkennst du es",
      schritte: [
        "Der Primärschlüssel steht in jeder Tabelle ganz links. Sein Wert kennzeichnet jeden Datensatz eindeutig.",
        "Ein Fremdschlüssel zeigt auf den Primärschlüssel einer anderen Tabelle. Er heißt genauso wie dieser.",
        "Alle anderen Attribute sind normale Attribute.",
      ],
    },
    tipps: [
      "Lies die beiden Schemazeilen: Welche Tabelle steht oben, welche unten, und welche Attribute stehen in jeder?",
      "Ein Attribut, das in beiden Tabellen vorkommt, ist in einer der beiden der Primärschlüssel und in der anderen der Fremdschlüssel.",
      "Der Primärschlüssel steht in seiner eigenen Tabelle ganz links. Die Tabelle, in der das Attribut nicht ganz links steht, enthält den Fremdschlüssel.",
    ],
    erklaerung: `${k.pk} ist der Primärschlüssel von ${k.tabelle}, ${e.pk} der von ${e.tabelle}. In ${k.tabelle} steht ${k.fk}: Das ist ein Fremdschlüssel, er zeigt auf ${e.pk} in ${e.tabelle}. ${normalKind} und ${normalEltern} sind normale Attribute.`,
    reiz: schemaAnzeige([`${k.tabelle}(${[k.pk, k.name, k.kat, k.zahl, k.fk].join(", ")})`, `${e.tabelle}(${[e.pk, e.bez, e.extra].join(", ")})`]),
    kopf: ["Tabelle", "Attribut", "Rolle"],
    zeilen: gemischt.map((x): KZelle[] => [x.tabelle, x.attribut, { erwartet: erwartet[x.rolle], platzhalter: "PK, FK oder Attribut" }]),
    hinweis: "Ein Fremdschlüssel steht in einer Tabelle, in der er nicht der Primärschlüssel ist, und heißt wie ein Primärschlüssel einer anderen Tabelle.",
  };
}

/** T: Über den Fremdschlüssel nachschlagen */
export const Q1_FK_NACHSCHLAGEN_ID = "q1-db-fk-nachschlagen";

export function q1FkNachschlagen(seed: number): AufgabeT {
  const z = zufall(seed);
  const w = z.pick(WELTEN);
  const d = baue(z, w, { n: z.int(5, 8) });
  const k = w.kind;
  const e = w.eltern;
  const reiz = [tabelleAnzeige(d.kind), tabelleAnzeige(d.eltern)];
  if (z.int(0, 1) === 0) {
    const r = z.pick(d.kind.rows);
    const el = d.eltern.rows.find((x) => x[0] === r[4])!;
    const mitExtra = z.int(0, 1) === 1;
    const gesucht = mitExtra ? e.extra : e.bez;
    const wert = str(el[mitExtra ? 2 : 1]);
    return {
      id: Q1_FK_NACHSCHLAGEN_ID,
      seed,
      format: "T",
      ...kopf(ORT_SCHLUESSEL),
      titel: "Über den Schlüssel nachschlagen",
      auftrag: `Bei „${str(r[1])}“ steht ${k.fk} ${str(r[4])}. Welchen Wert hat ${gesucht} im zugehörigen Datensatz der Tabelle ${e.tabelle}?`,
      tipps: [
        `Der Fremdschlüssel ${k.fk} in ${k.tabelle} verweist auf eine Zeile in ${e.tabelle}.`,
        `Suche in ${e.tabelle} die Zeile, deren ${e.pk} gleich ${str(r[4])} ist.`,
        `Lies in dieser Zeile die Spalte ${gesucht} ab.`,
      ],
      erklaerung: `${k.fk} ${str(r[4])} zeigt auf den Datensatz mit ${e.pk} ${str(r[4])} in ${e.tabelle}. Dort steht bei ${gesucht} der Wert ${wert}.`,
      reiz,
      eingabe: textEingabe(gesucht),
      erwartet: [wert],
      hinweis: `Suche in der Tabelle ${e.tabelle} den Datensatz, dessen ${e.pk} zum Fremdschlüssel passt.`,
    };
  }
  const el = z.pick(d.eltern.rows);
  const treffer = d.kind.rows.filter((x) => x[4] === el[0]);
  return {
    id: Q1_FK_NACHSCHLAGEN_ID,
    seed,
    format: "T",
    ...kopf(ORT_SCHLUESSEL),
    titel: "Über den Schlüssel zählen",
    auftrag: `Wie viele Datensätze der Tabelle ${k.tabelle} gehören zum Datensatz mit ${e.bez} „${str(el[1])}“ in ${e.tabelle}?`,
    tipps: [
      `Suche zuerst in ${e.tabelle} den Datensatz mit ${e.bez} „${str(el[1])}“ und merke dir seinen Primärschlüssel ${e.pk}.`,
      `Schau in ${k.tabelle} in die Spalte ${k.fk}. Hier steht bei jedem Datensatz, zu welchem Datensatz in ${e.tabelle} er gehört.`,
      `Zähle die Zeilen, in denen ${k.fk} diesen Wert hat.`,
    ],
    erklaerung: `${e.bez} „${str(el[1])}“ hat in ${e.tabelle} den Primärschlüssel ${str(el[0])}. In ${k.tabelle} steht ${k.fk} ${str(el[0])} bei ${treffer.length} ${treffer.length === 1 ? "Datensatz" : "Datensätzen"}.`,
    reiz,
    eingabe: zahlEingabe("Anzahl"),
    erwartet: [anzahl(treffer)],
    hinweis: `Der Zusammenhang läuft über ${k.fk} und ${e.pk}, nicht über ${e.bez}.`,
  };
}

/** S: Beziehung zwischen zwei Tabellen: wo steht der Fremdschlüssel? */
export const Q1_BEZIEHUNG_ID = "q1-db-beziehung";

export function q1Beziehung(seed: number): AufgabeS {
  const z = zufall(seed);
  const w = z.pick(WELTEN);
  const k = w.kind;
  const e = w.eltern;
  const links = z.int(0, 1) === 0;
  const kn: GraphKnoten = { id: "k", x: links ? 80 : 300, y: 40, text: k.tabelle, form: "rechteck" };
  const en: GraphKnoten = { id: "e", x: links ? 300 : 80, y: 40, text: e.tabelle, form: "rechteck" };
  const kante: GraphKante = { von: "k", nach: "e", text: links ? "n : 1" : "1 : n" };
  const nichtSchluessel = (attr: string, tabelle: string, grund: string): Opt =>
    nein(`Attribut ${attr} in der Tabelle ${tabelle}`, `${attr} ist kein Schlüssel${grund}. Verknüpft wird über einen Schlüssel.`, "db-verknuepfung-wert");
  const falsche: Opt[] = [
    nein(`Attribut ${k.pk} in der Tabelle ${e.tabelle}`, `Dann müssten in einer Zelle mehrere Nummern stehen, denn zu einem Datensatz von ${e.tabelle} gehören viele von ${k.tabelle}. Der Fremdschlüssel gehört auf die „viele“-Seite.`, "db-fk-falsche-seite"),
    nichtSchluessel(e.bez, k.tabelle, `, sondern eine Angabe zu ${e.tabelle}. Sie gehört in die Tabelle ${e.tabelle}`),
    nichtSchluessel(e.extra, k.tabelle, `, sondern eine Angabe zu ${e.tabelle}. Sie gehört in die Tabelle ${e.tabelle}`),
    nichtSchluessel(k.name, e.tabelle, `, sondern eine Angabe zu ${k.tabelle}. Sie kann mehrfach vorkommen`),
    nichtSchluessel(k.kat, e.tabelle, `, sondern eine Angabe zu ${k.tabelle}. Sie kann mehrfach vorkommen`),
    nichtSchluessel(k.zahl, e.tabelle, `, sondern eine Angabe zu ${k.tabelle}. Sie kann mehrfach vorkommen`),
  ];
  const optionen: Opt[] = [ok(`Attribut ${k.fk} in der Tabelle ${k.tabelle}`), ...z.auswahl(falsche, 3)];
  return {
    id: Q1_BEZIEHUNG_ID,
    seed,
    format: "S",
    ...kopf(ORT_SCHLUESSEL),
    titel: "Wo steht der Fremdschlüssel?",
    auftrag: `Viele Datensätze der Tabelle ${k.tabelle} gehören zu je einem Datensatz der Tabelle ${e.tabelle}. Wo steht der Fremdschlüssel?`,
    tipps: [
      "Der Fremdschlüssel verweist auf genau einen Datensatz der anderen Tabelle.",
      "Eine Zelle kann nur einen Wert aufnehmen. Überlege, welche Seite „viele“ ist und deshalb jeweils auf genau einen Datensatz zeigt.",
      "Der Fremdschlüssel hat den Namen des Primärschlüssels der anderen Tabelle.",
    ],
    erklaerung: `Jeder Datensatz in ${k.tabelle} gehört zu genau einem Datensatz in ${e.tabelle}. Darum bekommt ${k.tabelle} das Attribut ${k.fk}, das auf den Primärschlüssel ${e.pk} zeigt. Umgekehrt würde eine Zelle viele Nummern brauchen.`,
    reiz: { art: "graph", knoten: [kn, en], kanten: [kante], unterschrift: "Beziehung der Tabellen" },
    ...waehlen(z, optionen),
    hinweis: "Der Fremdschlüssel steht auf der Seite, die zu genau einem Datensatz der anderen Tabelle gehört.",
  };
}

/** S: Welcher Fremdschlüsselwert ist erlaubt? */
export const Q1_FK_GUELTIG_ID = "q1-db-fk-gueltig";

export function q1FkGueltig(seed: number): AufgabeS {
  const z = zufall(seed);
  const w = z.pick(WELTEN);
  const d = baue(z, w, { n: z.int(5, 7), m: z.int(3, 4) });
  const k = w.kind;
  const e = w.eltern;
  const ids = d.eltern.rows.map((r) => r[0] as number);
  const zuViel = ids.length + 1;
  const kindId = 100 + z.int(1, 5);
  const zwei = z.int(0, 1) === 1;
  const richtigIds = zwei ? ids : [z.pick(ids)];
  const falsch = z.auswahl([0, zuViel, zuViel + 2, zuViel + 3, 9], 2);
  const optionen: Opt[] = [
    ...richtigIds.map((i) => ok(String(i))),
    nein(String(kindId), `${kindId} ist ein Wert von ${k.pk}, nicht von ${e.pk}. In der Tabelle ${e.tabelle} gibt es keinen Datensatz mit dieser Nummer.`, "db-fk-ohne-ziel"),
    ...falsch.map((i) => nein(String(i), `In der Tabelle ${e.tabelle} gibt es keinen Datensatz mit ${e.pk} ${i}. Der Fremdschlüssel würde ins Leere zeigen.`, "db-fk-ohne-ziel")),
  ];
  return {
    id: Q1_FK_GUELTIG_ID,
    seed,
    format: "S",
    ...kopf(ORT_SCHLUESSEL),
    titel: "Welcher Fremdschlüsselwert ist möglich?",
    auftrag: zwei ? `Ein neuer Datensatz kommt in die Tabelle ${k.tabelle}. Welche Werte darf sein ${k.fk} haben? Wähle alle möglichen.` : `Ein neuer Datensatz kommt in die Tabelle ${k.tabelle}. Welchen Wert darf sein ${k.fk} haben?`,
    tipps: [
      `Ein Fremdschlüssel muss auf einen vorhandenen Datensatz zeigen. Sieh dir die Spalte ${e.pk} in der Tabelle ${e.tabelle} an.`,
      `Erlaubt sind nur Zahlen, die dort in ${e.pk} wirklich vorkommen.`,
      `Achtung: Zahlen aus der Spalte ${k.pk} der anderen Tabelle gehören nicht dazu.`,
    ],
    erklaerung: `Ein Fremdschlüssel darf nur Werte haben, die als Primärschlüssel in ${e.tabelle} vorkommen. Das sind ${ids.join(", ")}.${zwei ? "" : " Von diesen steht hier einer zur Wahl."}`,
    reiz: tabelleAnzeige(d.eltern),
    ...waehlen(z, optionen),
    hinweis: `Vergleiche jede Zahl mit der Spalte ${e.pk} in der Tabelle ${e.tabelle}.`,
  };
}


// ---------------------------------------------------------------------------------------------------------------------
// q1-2-3 Anomalien und Redundanz: eine breite Tabelle, in der Angaben zum Eltern-Datensatz in jeder Zeile stehen

interface Breit {
  d: Daten;
  t: SqlTable;
  /** Je Eltern-Datensatz: Bezeichnung, Zusatz und Zahl der Zeilen in der breiten Tabelle */
  teile: { bez: string; extra: string; c: number }[];
  /** Eine unbenutzte Bezeichnung mit unbenutztem Zusatz (für „neu“) und ein anderer Zusatz (für „ändern“) */
  neuBez: string;
  neuExtra: string;
}

function baueBreit(z: Zufall, w: Welt): Breit {
  for (;;) {
    const d = baue(z, w, { n: z.int(6, 8), m: z.int(3, 4) });
    const teile = d.eltern.rows.map((r) => ({ bez: str(r[1]), extra: str(r[2]), c: d.kind.rows.filter((x) => x[4] === r[0]).length }));
    if (!teile.some((x) => x.c >= 2) || !teile.some((x) => x.c === 1)) continue;
    const freieBez = w.eltern.bezWerte.filter((b) => !teile.some((x) => x.bez === b));
    const freieExtra = w.eltern.extraWerte.filter((b) => !teile.some((x) => x.extra === b));
    if (!freieBez.length || !freieExtra.length) continue;
    return { d, t: breit(d), teile, neuBez: z.pick(freieBez), neuExtra: z.pick(freieExtra) };
  }
}

type Anomalie = "Einfügeanomalie" | "Änderungsanomalie" | "Löschanomalie";
const ANOMALIEN: readonly Anomalie[] = ["Einfügeanomalie", "Änderungsanomalie", "Löschanomalie"];
const ANOMALIE_WORT: Record<Anomalie, string> = {
  Einfügeanomalie: "Eine Angabe lässt sich nicht speichern, weil der passende Datensatz fehlt.",
  Änderungsanomalie: "Eine Angabe steht mehrfach, und beim Ändern wird nicht überall geändert. Die Daten widersprechen sich.",
  Löschanomalie: "Beim Löschen eines Datensatzes geht auch eine Angabe verloren, die man behalten wollte.",
};

/** S: Das mehrfache Speichern derselben Angabe heißt Redundanz (Erarbeitung) */
export const Q1_REDUNDANZ_ID = "q1-db-redundanz-erkennen";

export function q1RedundanzErkennen(seed: number): AufgabeS {
  const z = zufall(seed);
  const w = z.pick(WELTEN);
  const b = baueBreit(z, w);
  const e = w.eltern;
  const mehr = b.teile.filter((x) => x.c >= 2);
  const wahl = z.pick(mehr);
  const hervor: [number, number][] = [];
  b.t.rows.forEach((r, i) => {
    if (r[3] === wahl.bez) hervor.push([i, 3], [i, 4]);
  });
  const optionen: Opt[] = [
    ok("Redundanz"),
    nein("Fremdschlüssel", "Ein Fremdschlüssel verweist auf eine andere Tabelle. Hier steht dieselbe Angabe in mehreren Zeilen, das ist keine Verknüpfung.", "db-begriff-schluessel"),
    nein("Primärschlüssel", "Ein Primärschlüssel kommt in jeder Zeile nur einmal vor. Die markierten Angaben wiederholen sich.", "db-begriff-schluessel"),
    nein("Anomalie", "Eine Anomalie ist ein Fehler beim Einfügen, Ändern oder Löschen. Das mehrfache Speichern ist die Ursache davon und heißt anders.", "db-redundanz-anomalie"),
  ];
  return {
    id: Q1_REDUNDANZ_ID,
    seed,
    format: "S",
    ...kopf(ORT_ANOMALIEN),
    titel: "Dieselbe Angabe mehrfach",
    auftrag: "In der Tabelle sind Angaben hervorgehoben, die in mehreren Zeilen gleich stehen. Wie heißt dieses mehrfache Speichern?",
    info: {
      titel: "Redundanz und Anomalien",
      absaetze: [
        "Wenn dieselbe Information in einer Datenbank mehrfach gespeichert ist, nennt man das Redundanz.",
        "Redundanz kann zu Anomalien führen: Beim Einfügen, Ändern oder Löschen von Datensätzen entstehen Fehler oder Widersprüche. Darum teilt man solche Tabellen auf.",
      ],
    },
    tipps: [
      "Sieh dir die hervorgehobenen Zellen an. Was fällt dir an ihnen auf?",
      "Dieselbe Information steht in mehreren Zeilen. Ein Wort dafür beschreibt, dass etwas unnötig mehrfach vorhanden ist.",
      "Zwei der Begriffe sind Schlüssel. Von den anderen beiden beschreibt einer die Folge des mehrfachen Speicherns, der andere das Speichern selbst.",
    ],
    erklaerung: `${e.bez} „${wahl.bez}“ und ${e.extra} „${wahl.extra}“ stehen in ${wahl.c} Zeilen. Dieselbe Information mehrfach zu speichern heißt Redundanz.`,
    reiz: tabelleAnzeige(b.t, hervor),
    ...waehlen(z, optionen),
    hinweis: "Gesucht ist das Wort für unnötig mehrfach gespeicherte Information.",
  };
}

/** T: Wie viele Zeilen sind beim Ändern betroffen? */
export const Q1_AENDERUNG_ZAEHLEN_ID = "q1-db-aenderung-zaehlen";

export function q1AenderungZaehlen(seed: number): AufgabeT {
  const z = zufall(seed);
  const w = z.pick(WELTEN);
  const b = baueBreit(z, w);
  const e = w.eltern;
  const wahl = z.pick(b.teile.filter((x) => x.c >= 2));
  return {
    id: Q1_AENDERUNG_ZAEHLEN_ID,
    seed,
    format: "T",
    ...kopf(ORT_ANOMALIEN),
    titel: "Eine Angabe ändern",
    auftrag: `${e.extra} von ${e.bez} „${wahl.bez}“ ändert sich. In wie vielen Zeilen der Tabelle musst du das ändern?`,
    tipps: [
      `Die Angabe steht bei jedem Datensatz einzeln, nicht nur einmal. Suche alle Zeilen mit ${e.bez} „${wahl.bez}“.`,
      "Gehe die Spalte von oben nach unten durch und markiere jede passende Zeile.",
      "Vergisst du eine dieser Zeilen, widersprechen sich die Daten. Zähle alle markierten Zeilen.",
    ],
    erklaerung: `${e.bez} „${wahl.bez}“ steht in ${wahl.c} Zeilen. In jeder muss ${e.extra} geändert werden. Das ist die Gefahr einer Änderungsanomalie.`,
    reiz: [tabelleAnzeige(b.t)],
    eingabe: zahlEingabe("Anzahl der Zeilen"),
    erwartet: [String(wahl.c)],
    hinweis: `Zähle alle Zeilen mit ${e.bez} „${wahl.bez}“.`,
  };
}

/** S: Welche Anomalie ist das? */
export const Q1_ANOMALIE_ART_ID = "q1-db-anomalie-art";

export function q1AnomalieArt(seed: number): AufgabeS {
  const z = zufall(seed);
  const w = z.pick(WELTEN);
  const b = baueBreit(z, w);
  const e = w.eltern;
  const art = z.pick(ANOMALIEN);
  const mehr = z.pick(b.teile.filter((x) => x.c >= 2));
  const einzel = z.pick(b.teile.filter((x) => x.c === 1));
  const szene: Record<Anomalie, string> = {
    Einfügeanomalie: `${e.bez} „${b.neuBez}“ mit ${e.extra} „${b.neuExtra}“ ist neu, aber es gibt noch keinen Datensatz dazu. Sie lässt sich nicht speichern.`,
    Änderungsanomalie: `${e.extra} von ${e.bez} „${mehr.bez}“ ist jetzt „${b.neuExtra}“. Nur eine Zeile wird geändert, die anderen bleiben alt.`,
    Löschanomalie: `Der einzige Datensatz mit ${e.bez} „${einzel.bez}“ wird gelöscht. Damit ist auch ${e.extra} „${einzel.extra}“ verschwunden.`,
  };
  const optionen: Opt[] = [
    ...ANOMALIEN.map((a) => (a === art ? ok(a) : nein(a, `Das passt zu einer anderen Anomalie. Bei einer ${a} gilt: ${ANOMALIE_WORT[a]}`, "db-anomalie-art"))),
    nein("keine Anomalie, nur Redundanz", "Redundanz ist das mehrfache Speichern. Hier geht außerdem beim Einfügen, Ändern oder Löschen etwas schief. Das ist die Anomalie.", "db-redundanz-statt-anomalie"),
  ];
  return {
    id: Q1_ANOMALIE_ART_ID,
    seed,
    format: "S",
    ...kopf(ORT_ANOMALIEN),
    titel: "Welche Anomalie ist das?",
    auftrag: `${szene[art]} Welche Anomalie ist das?`,
    tipps: [
      "Unterscheide: Geht es um etwas Neues, um eine Änderung oder um das Entfernen eines Datensatzes?",
      "Einfügeanomalie: Etwas Neues lässt sich nicht speichern. Änderungsanomalie: Eine Angabe steht mehrfach und wird nicht überall geändert. Löschanomalie: Beim Löschen geht mehr verloren als gedacht.",
      "Überlege, welcher der drei Fälle im Beispiel eintritt.",
    ],
    erklaerung: `${art}: ${ANOMALIE_WORT[art]}`,
    reiz: tabelleAnzeige(b.t),
    ...waehlen(z, optionen),
    hinweis: "Entscheide zuerst: Wird etwas Neues eingefügt, etwas geändert oder etwas gelöscht?",
  };
}

/** S: Welcher Satz beschreibt diese Anomalie in der Tabelle? */
export const Q1_ANOMALIE_SATZ_ID = "q1-db-anomalie-satz";

export function q1AnomalieSatz(seed: number): AufgabeS {
  const z = zufall(seed);
  const w = z.pick(WELTEN);
  const b = baueBreit(z, w);
  const e = w.eltern;
  const k = w.kind;
  const art = z.pick(ANOMALIEN);
  const mehr = z.pick(b.teile.filter((x) => x.c >= 2));
  const einzel = z.pick(b.teile.filter((x) => x.c === 1));
  const zeile = z.pick(b.t.rows);
  const saetze: Record<Anomalie, string> = {
    Einfügeanomalie: `Der neue Eintrag ${e.bez} „${b.neuBez}“ mit ${e.extra} „${b.neuExtra}“ lässt sich nicht speichern, solange es keinen Datensatz dazu gibt.`,
    Änderungsanomalie: `Ändert sich ${e.extra} von ${e.bez} „${mehr.bez}“, müssen ${mehr.c} Zeilen geändert werden. Vergisst man eine, widersprechen sich die Daten.`,
    Löschanomalie: `Löscht man den einzigen Datensatz mit ${e.bez} „${einzel.bez}“, verschwindet auch ${e.extra} „${einzel.extra}“.`,
  };
  const harmlos = `Ändert sich ${k.kat} im Datensatz mit ${k.pk} ${str(zeile[0])}, wird genau eine Zeile geändert.`;
  const optionen: Opt[] = [
    ...ANOMALIEN.map((a) => (a === art ? ok(saetze[a]) : nein(saetze[a], `Dieser Satz beschreibt eine ${a}. Gesucht ist eine ${art}: ${ANOMALIE_WORT[art]}`, "db-anomalie-art"))),
    nein(harmlos, "Hier ändert sich nur eine Angabe in einer Zeile. Das ist unproblematisch und keine Anomalie.", "db-anomalie-harmlos"),
  ];
  return {
    id: Q1_ANOMALIE_SATZ_ID,
    seed,
    format: "S",
    ...kopf(ORT_ANOMALIEN),
    titel: "Anomalie beschreiben",
    auftrag: `Welcher Satz beschreibt eine ${art} in dieser Tabelle?`,
    tipps: [
      "Lies jeden Satz und frage dich, ob dabei etwas schiefgeht oder ob alles glatt läuft.",
      `Eine ${art} bedeutet: ${ANOMALIE_WORT[art]}`,
      "Suche den Satz, der genau dieses Problem für die Tabelle beschreibt.",
    ],
    erklaerung: `${saetze[art]} Das ist eine ${art}.`,
    reiz: tabelleAnzeige(b.t),
    ...waehlen(z, optionen),
    hinweis: "Prüfe, ob der Satz genau die gesuchte Anomalie beschreibt und nicht eine andere.",
  };
}

/** S (mehrere): Welche Attribute gehören in die neue Tabelle? */
export const Q1_ZERLEGEN_ID = "q1-db-schema-zerlegen";

export function q1SchemaZerlegen(seed: number): AufgabeS {
  const z = zufall(seed);
  const w = z.pick(WELTEN);
  const k = w.kind;
  const e = w.eltern;
  const eigene = z.auswahl([k.name, k.kat, k.zahl], 2);
  const optionen: Opt[] = [
    ok(e.bez),
    ok(e.extra),
    nein(k.pk, `${k.pk} kennzeichnet jeden Datensatz von ${k.tabelle}. Er bleibt dort.`, "db-zerlegen-attribut"),
    ...eigene.map((c) => nein(c, `${c} gehört zu jedem einzelnen Datensatz von ${k.tabelle}, nicht zu ${e.tabelle}. Der Wert wiederholt sich nicht wegen ${e.tabelle}.`, "db-zerlegen-attribut")),
  ];
  return {
    id: Q1_ZERLEGEN_ID,
    seed,
    format: "S",
    ...kopf(ORT_ANOMALIEN),
    titel: "Tabelle aufteilen",
    auftrag: `Angaben zu ${e.tabelle} stehen in vielen Zeilen mehrfach. Welche Attribute gehören in eine eigene Tabelle ${e.tabelle}? Wähle alle richtigen aus.`,
    tipps: [
      `Frage bei jedem Attribut: Gehört es zu jedem einzelnen Datensatz von ${k.tabelle} oder zu ${e.tabelle}, also zu einer ganzen Gruppe von Datensätzen?`,
      "Was sich wiederholt, wenn mehrere Datensätze zur selben Gruppe gehören, gehört in die neue Tabelle.",
      `Die Attribute, die nur beschreiben, worum es bei ${e.tabelle} geht, wandern in die neue Tabelle.`,
    ],
    erklaerung: `${e.bez} und ${e.extra} beschreiben ${e.tabelle} und stehen in vielen Zeilen gleich. Sie kommen in eine neue Tabelle ${e.tabelle}. In ${k.tabelle} kommt dafür ein Fremdschlüssel ${e.pk} hinzu, der darauf zeigt.`,
    reiz: schemaAnzeige([`${k.tabelle}(${[k.pk, ...z.mischen([...eigene, e.bez, e.extra])].join(", ")})`]),
    ...waehlen(z, optionen),
    hinweis: `Wähle die Attribute, die sich nur ändern, wenn sich ${e.tabelle} ändert.`,
  };
}

/** O: Schritte beim Aufteilen einer Tabelle */
export const Q1_ZERLEGEN_REIHENFOLGE_ID = "q1-db-zerlegen-reihenfolge";

export function q1ZerlegenReihenfolge(seed: number): AufgabeO {
  const z = zufall(seed);
  const w = z.pick(WELTEN);
  const k = w.kind;
  const e = w.eltern;
  const b = baueBreit(z, w);
  const wahl = z.pick(b.teile.filter((x) => x.c >= 2));
  const hervor: [number, number][] = [];
  b.t.rows.forEach((r, i) => {
    if (r[3] === wahl.bez) hervor.push([i, 3], [i, 4]);
  });
  const reihe = [
    `Erkennen: Zu ${e.bez} „${wahl.bez}“ steht ${e.extra} „${wahl.extra}“ in ${wahl.c} Zeilen.`,
    `Neue Tabelle ${e.tabelle} mit ${e.bez} und ${e.extra} anlegen.`,
    `In ${e.tabelle} den Primärschlüssel ${e.pk} vergeben.`,
    `In ${k.tabelle} den Fremdschlüssel ${e.pk} einfügen.`,
    `${e.bez} und ${e.extra} aus ${k.tabelle} entfernen.`,
  ];
  const gemischt = nichtSortiert(z, [0, 1, 2, 3, 4]);
  const karten = gemischt.map((s, i) => ({ id: `k${i}`, anzeige: text(reihe[s]) }));
  return {
    id: Q1_ZERLEGEN_REIHENFOLGE_ID,
    seed,
    format: "O",
    ...kopf(ORT_ANOMALIEN),
    titel: "Eine Tabelle aufteilen",
    auftrag: `Die Tabelle ${k.tabelle} wiederholt Angaben zu ${e.tabelle}. Bringe die Schritte zum Aufteilen in die richtige Reihenfolge.`,
    tipps: [
      "Welche Karte beschreibt das Problem in der Tabelle, und welche Karten beschreiben, was man dagegen tut?",
      "Ein Fremdschlüssel kann nur auf etwas zeigen, das schon einen Primärschlüssel hat.",
      "Etwas darf erst weg, wenn seine Information an anderer Stelle sicher steht.",
    ],
    erklaerung: `Erst die Redundanz erkennen, dann die neue Tabelle mit Primärschlüssel anlegen, dann den Fremdschlüssel in ${k.tabelle} einfügen. Zum Schluss fallen die doppelten Spalten weg, ohne dass Information verloren geht.`,
    reiz: tabelleAnzeige(b.t, hervor),
    karten,
    loesung: [0, 1, 2, 3, 4].map((s) => karten[gemischt.indexOf(s)].id),
    markeAnfang: "zuerst",
    markeEnde: "zuletzt",
    hinweis: "Die alten Spalten dürfen erst gestrichen werden, wenn die Angaben in der neuen Tabelle stehen.",
  };
}


// ---------------------------------------------------------------------------------------------------------------------
// q1-2-4 SQL lesen und schreiben

type Vergleich = "=" | ">" | ">=" | "<" | "<=";
interface BedTeil {
  spalte: string;
  op: Vergleich;
  wert: string | number;
}
interface Spec {
  sel: string;
  tab: string;
  teile: readonly BedTeil[];
  verb: "AND" | "OR";
}
const teilSql = (t: BedTeil): string => `${t.spalte} ${t.op} ${typeof t.wert === "string" ? `'${t.wert}'` : t.wert}`;
const OP_WORT: Record<Exclude<Vergleich, "=">, string> = { ">": "über", ">=": "ab", "<": "unter", "<=": "bis" };
const teilWort = (t: BedTeil): string => (t.op === "=" ? `${t.spalte} „${t.wert}“` : `${t.spalte} ${OP_WORT[t.op]} ${t.wert}`);
const sqlVon = (s: Spec): string => `SELECT ${s.sel}\nFROM ${s.tab}\nWHERE ${s.teile.map(teilSql).join(` ${s.verb} `)};`;

/** Eine zufällige Abfrage auf der Tabelle des Kindes: ein oder zwei Bedingungen (Kategorie gleich, Zahl verglichen) */
function zufallsSpec(z: Zufall, d: Daten, zwei: boolean, sel: string): Spec {
  const k = d.welt.kind;
  const katWerte = [...new Set(d.kind.rows.map((r) => str(r[2])))];
  const katTeil: BedTeil = { spalte: k.kat, op: "=", wert: z.pick(katWerte) };
  const zahlTeil: BedTeil = { spalte: k.zahl, op: z.pick([">", ">=", "<", "<="] as const), wert: z.pick(d.kind.rows.map((r) => r[3] as number)) };
  return { sel, tab: k.tabelle, teile: zwei ? z.mischen([katTeil, zahlTeil]) : [z.pick([katTeil, zahlTeil])], verb: zwei ? z.pick(["AND", "AND", "OR"] as const) : "AND" };
}

interface Mutation {
  sql: string;
  fehlercode: string;
  hinweis: string;
}

/** Typische Fehlversionen einer WHERE-Abfrage (Verknüpfung, Grenze, Richtung, fehlender Teil, falscher Wert) */
function mutationen(s: Spec, katWerte: readonly string[]): Mutation[] {
  const m: Mutation[] = [];
  const mit = (teile: readonly BedTeil[], verb = s.verb) => sqlVon({ ...s, teile, verb });
  if (s.teile.length === 2) {
    m.push({
      sql: mit(s.teile, s.verb === "AND" ? "OR" : "AND"),
      fehlercode: "db-where-und-oder",
      hinweis: s.verb === "AND" ? "Es müssen beide Bedingungen zugleich gelten. Das schreibt man mit AND, nicht mit OR." : "Es genügt, wenn eine der Bedingungen gilt. Das schreibt man mit OR, nicht mit AND.",
    });
    for (const i of [0, 1]) m.push({ sql: mit([s.teile[i]]), fehlercode: "db-bedingung-vergessen", hinweis: "Eine Bedingung der Aufgabe wurde nicht beachtet." });
  }
  s.teile.forEach((t, i) => {
    const ersetze = (neu: BedTeil) => mit(s.teile.map((x, j) => (j === i ? neu : x)));
    if (t.op === "=") {
      const anderer = katWerte.filter((x) => x !== t.wert);
      if (anderer.length) m.push({ sql: ersetze({ ...t, wert: anderer[(i + String(t.wert).length) % anderer.length] }), fehlercode: "db-wert-falsch", hinweis: "Der Wert hinter dem Gleichheitszeichen passt nicht zur Aufgabe." });
      return;
    }
    const grenze: Record<string, Vergleich> = { ">": ">=", ">=": ">", "<": "<=", "<=": "<" };
    const richtung: Record<string, Vergleich> = { ">": "<", ">=": "<=", "<": ">", "<=": ">=" };
    m.push({ sql: ersetze({ ...t, op: grenze[t.op] }), fehlercode: "db-where-grenze", hinweis: "Prüfe die Grenze: „über“ heißt >, „ab“ heißt >=, „unter“ heißt <, „bis“ heißt <=." });
    m.push({ sql: ersetze({ ...t, op: richtung[t.op] }), fehlercode: "db-vergleich-umgekehrt", hinweis: "Das Zeichen zeigt in die falsche Richtung. > heißt größer, < heißt kleiner." });
  });
  return m;
}

const beschreibung = (s: Spec): string => s.teile.map(teilWort).join(s.verb === "AND" ? " und " : " oder ");

/** S: Welche Spalten stehen im Ergebnis? (Erarbeitung) */
export const Q1_SQL_SPALTEN_ID = "q1-db-sql-spalten";

export function q1SqlSpalten(seed: number): AufgabeS {
  const z = zufall(seed);
  const w = z.pick(WELTEN);
  const d = baue(z, w);
  const k = w.kind;
  const alle = d.kind.columns;
  const art = z.pick(["stern", "eine", "zwei", "zwei"] as const);
  const gewaehlt = art === "stern" ? [0, 1, 2, 3, 4] : art === "eine" ? [z.int(0, 4)] : z.auswahl([0, 1, 2, 3, 4], 2);
  const wert = str(z.pick(d.kind.rows)[2]);
  const mitWhere = z.int(0, 1) === 1;
  const sql = `SELECT ${art === "stern" ? "*" : gewaehlt.map((i) => alle[i]).join(", ")}\nFROM ${k.tabelle}${mitWhere ? `\nWHERE ${k.kat} = '${wert}'` : ""};`;
  const erg = runSql(d.db, sql).columns;
  const wort = (idx: readonly number[]): string => (idx.length === 5 ? "alle Spalten" : idx.length === 1 ? `nur ${alle[idx[0]]}` : idx.map((i) => alle[i]).join(" und "));
  const schluessel = (idx: readonly number[]): string => [...idx].sort().join();
  const mengen: number[][] = [];
  for (let a = 0; a < 5; a++) {
    mengen.push([a]);
    for (let b = a + 1; b < 5; b++) {
      mengen.push([a, b]);
      for (let c = b + 1; c < 5; c++) mengen.push([a, b, c]);
    }
  }
  mengen.push([0, 1, 2, 3, 4]);
  const falsch = z.auswahl(mengen.filter((x) => schluessel(x) !== schluessel(gewaehlt)), 3);
  // Das Info-Beispiel nennt Spalten, die weder die Aufgabenabfrage noch eine der Antworten ergeben
  const belegt = new Set([gewaehlt, ...falsch].map(schluessel));
  const infoSpalten = ([[1, 3], [1, 2], [2, 3], [3, 4], [1, 4], [2, 4], [0, 1], [0, 3]] as const).find((x) => !belegt.has(schluessel(x)))!;
  const optionen: Opt[] = [
    ok(wort(gewaehlt)),
    ...falsch.map((x) =>
      nein(
        wort(x),
        x.length === 5 ? (art === "stern" ? "Das stimmt nicht ganz mit der Abfrage überein." : "Das Sternchen * würde alle Spalten liefern. Hier stehen aber einzelne Namen hinter SELECT.") : art === "stern" ? "Das Sternchen * heißt: alle Spalten der Tabelle." : "Im Ergebnis erscheinen nur die Spalten, die hinter SELECT stehen. Vergleiche Wort für Wort.",
        "db-select-spaltenwahl",
      ),
    ),
  ];
  return {
    id: Q1_SQL_SPALTEN_ID,
    seed,
    format: "S",
    ...kopf(ORT_SQL),
    titel: "Welche Spalten liefert die Abfrage?",
    auftrag: `Die Tabelle ${k.tabelle} wird mit dieser Abfrage abgefragt. Welche Spalten stehen im Ergebnis?`,
    info: {
      titel: "Eine Abfrage mit SELECT",
      absaetze: [
        "SELECT nennt die Spalten, die im Ergebnis stehen. Ein Stern * bedeutet: alle Spalten. FROM nennt die Tabelle.",
        "WHERE wählt aus, welche Zeilen im Ergebnis stehen. Ohne WHERE kommen alle Zeilen.",
      ],
      anzeige: sqlAnzeige(`SELECT ${infoSpalten.map((i) => alle[i]).join(", ")}\nFROM ${k.tabelle}\nWHERE ${k.kat} = '${d.kind.rows[0][2]}';`),
    },
    tipps: [
      "Schau auf die Zeile mit SELECT. Dort stehen die Spalten für das Ergebnis.",
      "WHERE entscheidet nur über Zeilen, nicht über Spalten. Beachte auch die Reihenfolge, in der die Spalten hinter SELECT stehen.",
      "Ein Stern hinter SELECT bedeutet alle Spalten, mehrere Namen mit Komma bedeuten genau diese Spalten.",
    ],
    erklaerung: `${art === "stern" ? "Das Sternchen hinter SELECT bedeutet alle Spalten." : "Hinter SELECT stehen genau die Spalten, die im Ergebnis erscheinen."}${mitWhere ? " WHERE entscheidet nur, welche Zeilen erscheinen." : ""} Das Ergebnis hat die Spalten ${erg.join(", ")}.`,
    reiz: sqlAnzeige(sql, [1]),
    ...waehlen(z, optionen),
    hinweis: "Die Spalten im Ergebnis stehen hinter SELECT.",
  };
}

// Die Übung „Wie viele Zeilen liefert die Abfrage?“ besteht seit der ersten Fassung und bleibt unverändert.

// q1-2-4 · T: Wie viele Zeilen liefert die SQL-Abfrage?

export const Q1_SQL_ZAEHLEN_ID = "q1-sql-zeilen-zaehlen";

const SCHUELER = ["Ali", "Bea", "Can", "Dana", "Emil", "Fiona", "Theo", "Esra", "Ida", "Jonas"] as const;

export function q1SqlZeilenZaehlen(seed: number): AufgabeT {
  const z = zufall(seed);
  for (;;) {
    const namen = z.auswahl(SCHUELER, 6);
    const klassen = z.pick([["10a", "10b"], ["11a", "11b"]] as const);
    const zeilen = namen.map((name) => [name, z.pick(klassen), z.int(40, 100)] as const);
    const klasse = z.pick(klassen);
    const grenze = z.pick([50, 60, 70, 80]);
    const art = z.int(0, 2);
    const passt = (zeile: readonly [string, string, number]): boolean =>
      art === 0 ? zeile[1] === klasse : art === 1 ? zeile[2] > grenze : zeile[1] === klasse && zeile[2] >= grenze;
    const treffer = zeilen.filter(passt).map((x) => x[0]);
    if (treffer.length < 1 || treffer.length > 4) continue;
    const bedingung = art === 0 ? `Klasse = '${klasse}'` : art === 1 ? `Punkte > ${grenze}` : `Klasse = '${klasse}' AND Punkte >= ${grenze}`;
    const code = `SELECT *\nFROM Schueler\nWHERE ${bedingung};`;
    return {
      id: Q1_SQL_ZAEHLEN_ID,
      seed,
      format: "T",
      ...kopf(ORT_SQL),
      titel: "Wie viele Zeilen liefert die Abfrage?",
      auftrag: "Die Tabelle Schueler wird mit der Abfrage unten abgefragt. Wie viele Zeilen enthält das Ergebnis?",
      tipps: [
        "Das Sternchen hinter SELECT heißt: alle Spalten. Wichtig ist die Zeile mit WHERE. Sie bestimmt, welche Zeilen übrig bleiben.",
        "Gehe die Tabelle Zeile für Zeile durch und prüfe jede Zeile gegen die Bedingung hinter WHERE.",
        art === 2
          ? "Bei AND müssen beide Teile der Bedingung stimmen. Notiere neben jede Zeile ein Ja oder Nein und zähle die Jas."
          : "Notiere neben jede Zeile ein Ja oder Nein und zähle die Jas.",
      ],
      erklaerung: `Die Bedingung stimmt bei: ${treffer.join(", ")}. Das Ergebnis hat also ${treffer.length} ${treffer.length === 1 ? "Zeile" : "Zeilen"}.`,
      reiz: [
        { art: "tabelle", kopf: ["Name", "Klasse", "Punkte"], zeilen: zeilen.map((x) => [x[0], x[1], String(x[2])]) },
        { art: "code", sprache: "sql", text: code, markiert: [3] },
      ],
      eingabe: { label: "Anzahl der Zeilen", platzhalter: "Zahl", art: "zahl" },
      erwartet: [String(treffer.length)],
      hinweis: "Prüfe jede Zeile der Tabelle einzeln gegen die Bedingung hinter WHERE.",
    };
  }
}



/** S: Welche Werte liefert die Abfrage? (Die Daten als Tabelle, die Abfrage darunter als SQL-Code) */
export const Q1_SQL_WERTE_ID = "q1-db-sql-werte";

export function q1SqlWerte(seed: number): AufgabeS {
  const z = zufall(seed);
  const w = z.pick(WELTEN);
  const k = w.kind;
  for (;;) {
    const d = baue(z, w, { n: z.int(6, 8) });
    const spec = zufallsSpec(z, d, z.int(0, 3) > 0, k.name);
    const richtig = zeilenVon(d.db, sqlVon(spec)).map((r) => r[0]);
    if (richtig.length < 1 || richtig.length > 4) continue;
    const text = (liste: readonly string[]): string => (liste.length ? liste.join(", ") : "kein Ergebnis");
    const gesehen = new Set([text(richtig)]);
    const falsche: Opt[] = [];
    for (const m of z.mischen(mutationen(spec, k.katWerte))) {
      const t = text(zeilenVon(d.db, m.sql).map((r) => r[0]));
      if (gesehen.has(t)) continue;
      gesehen.add(t);
      falsche.push(nein(t, `Dieses Ergebnis passt nicht zur Abfrage. ${m.hinweis}`, m.fehlercode));
    }
    if (falsche.length < 3) continue;
    const abfrage = sqlVon(spec);
    return {
      id: Q1_SQL_WERTE_ID,
      seed,
      format: "S",
      ...kopf(ORT_SQL),
      titel: "Welche Werte liefert die Abfrage?",
      auftrag: `Die Tabelle wird mit der Abfrage darunter abgefragt. Welche Werte von ${k.name} liefert sie?`,
      tipps: [
        "Gehe die Tabelle Zeile für Zeile durch und prüfe jede Zeile gegen die Bedingung hinter WHERE.",
        "Achte auf die Grenze: > schließt den genannten Wert aus, >= schließt ihn ein. Bei AND müssen beide Teile stimmen, bei OR genügt einer.",
        `Notiere die ${k.name}-Werte aller Zeilen, die passen, in der Reihenfolge der Tabelle.`,
      ],
      erklaerung: `Die Bedingung ${spec.teile.map(teilSql).join(` ${spec.verb} `)} trifft zu bei ${text(richtig)}.`,
      reiz: tabelleAnzeige(d.kind),
      zusatz: [{ art: "code", sprache: "sql", text: abfrage, markiert: [3] }],
      ...waehlen(z, [ok(text(richtig)), ...z.auswahl(falsche, 3)]),
      hinweis: "Prüfe jede Zeile einzeln gegen die Bedingung hinter WHERE.",
    };
  }
}

/** K: Ergebnistabelle einer Abfrage mit ORDER BY eintragen */
export const Q1_SQL_ERGEBNIS_ID = "q1-db-sql-ergebnis";

export function q1SqlErgebnis(seed: number): AufgabeK {
  const z = zufall(seed);
  const w = z.pick(WELTEN);
  const k = w.kind;
  for (;;) {
    const d = baue(z, w, { n: z.int(6, 8) });
    const spec0 = zufallsSpec(z, d, z.int(0, 1) === 1, k.name);
    const frei = [k.kat, k.zahl].filter((c) => !spec0.teile.some((t) => t.spalte === c));
    const zweite = frei.length ? z.pick(frei) : k.pk;
    const spec = { ...spec0, sel: `${k.name}, ${zweite}` };
    const richtung = z.pick(["ASC", "DESC"] as const);
    const sql = `${sqlVon(spec).replace(/;$/, "")}\nORDER BY ${k.name} ${richtung};`;
    const erg = zeilenVon(d.db, sql);
    if (erg.length < 2 || erg.length > 4) continue;
    return {
      id: Q1_SQL_ERGEBNIS_ID,
      seed,
      format: "K",
      ...kopf(ORT_SQL),
      titel: "Ergebnistabelle ausfüllen",
      auftrag: "Die Tabelle wird mit der Abfrage darunter abgefragt. Trage das Ergebnis in die Tabelle ein.",
      tipps: [
        "Wähle zuerst mit WHERE die passenden Zeilen aus. Streiche die anderen durch.",
        `Behalte nur die Spalten, die hinter SELECT stehen. Sortiere dann mit ORDER BY nach ${k.name}.`,
        richtung === "ASC" ? "ASC heißt aufsteigend: bei Wörtern nach dem Alphabet von A nach Z." : "DESC heißt absteigend: bei Wörtern gegen das Alphabet von Z nach A.",
      ],
      erklaerung: `Zuerst filtert WHERE die Zeilen, dann bleiben die Spalten ${k.name} und ${zweite}, am Ende sortiert ORDER BY ${k.name} ${richtung === "ASC" ? "aufsteigend" : "absteigend"}. Das Ergebnis hat ${erg.length} Zeilen.`,
      reiz: tabelleAnzeige(d.kind),
      zusatz: [{ art: "code", sprache: "sql", text: sql, markiert: [3, 4] }],
      kopf: [k.name, zweite],
      zeilen: erg.map((r): KZelle[] => [{ erwartet: [r[0]], platzhalter: k.name }, { erwartet: [r[1]], platzhalter: zweite }]),
      unterschrift: "Ergebnis der Abfrage",
      hinweis: "Beachte die Reihenfolge der Zeilen: ORDER BY sortiert das Ergebnis.",
    };
  }
}

/** T: Ein fehlendes Wort in der Abfrage ergänzen (ORDER BY, DISTINCT, Vergleich, AND/OR, Stern) */
export const Q1_SQL_KLAUSEL_ID = "q1-db-sql-klausel";

export function q1SqlKlausel(seed: number): AufgabeT {
  const z = zufall(seed);
  const w = z.pick(WELTEN);
  const k = w.kind;
  const d = baue(z, w, { n: z.int(6, 8) });
  const katWert = str(z.pick(d.kind.rows)[2]);
  const g = z.pick(d.kind.rows.map((r) => r[3] as number));
  const art = z.pick(["richtung", "distinct", "vergleich", "verknuepfung", "stern"] as const);
  let sql: string;
  let ziel: string;
  let antwort: string[];
  let tipps: [string, string, string];
  let erklaerung: string;
  if (art === "richtung") {
    const absteigend = z.int(0, 1) === 1;
    sql = `SELECT ${k.name}, ${k.zahl}\nFROM ${k.tabelle}\nORDER BY ${k.zahl} ____;`;
    ziel = absteigend ? `${k.zahl} soll vom größten zum kleinsten Wert sortiert sein.` : `${k.zahl} soll vom kleinsten zum größten Wert sortiert sein.`;
    antwort = absteigend ? ["DESC"] : ["ASC"];
    tipps = ["Hinter ORDER BY und dem Spaltennamen steht ein Wort für die Richtung.", "Es gibt zwei Wörter: eines für aufsteigend, eines für absteigend.", "Die beiden Wörter sind Kürzel der englischen Wörter „ascending“ und „descending“. Entscheide, was der Auftrag verlangt."];
    erklaerung = `${antwort[0]} steht für ${absteigend ? "absteigend, vom größten zum kleinsten Wert" : "aufsteigend, vom kleinsten zum größten Wert"}.`;
  } else if (art === "distinct") {
    sql = `SELECT ____ ${k.kat}\nFROM ${k.tabelle};`;
    ziel = `Jeder Wert von ${k.kat} soll im Ergebnis genau einmal vorkommen.`;
    antwort = ["DISTINCT"];
    tipps = ["Ohne Zusatz erscheint jeder Wert so oft, wie er in der Tabelle steht.", "Ein Schlüsselwort direkt hinter SELECT lässt doppelte Zeilen weg.", "Das englische Wort bedeutet „verschieden“ oder „unterschiedlich“."];
    erklaerung = `SELECT DISTINCT lässt doppelte Zeilen weg. So erscheint jeder Wert von ${k.kat} nur einmal.`;
  } else if (art === "vergleich") {
    const op = z.pick([">", ">=", "<", "<="] as const);
    sql = `SELECT ${k.name}\nFROM ${k.tabelle}\nWHERE ${k.zahl} ____ ${g};`;
    ziel = `Gesucht sind die Datensätze mit ${k.zahl} ${OP_WORT[op]} ${g}.`;
    antwort = [op];
    tipps = ["In die Lücke gehört ein Vergleichszeichen.", "Überlege, ob der Wert selbst dazugehören soll: über und unter schließen ihn aus, ab und bis schließen ihn ein.", "Mit > und < schließt du den Wert aus, mit >= und <= schließt du ihn ein."];
    erklaerung = `„${OP_WORT[op]}“ schreibt man in SQL als ${op}.`;
  } else if (art === "verknuepfung") {
    const und = z.int(0, 1) === 1;
    sql = `SELECT ${k.name}\nFROM ${k.tabelle}\nWHERE ${k.kat} = '${katWert}' ____ ${k.zahl} > ${g};`;
    ziel = und ? "Es sollen nur Datensätze erscheinen, bei denen beide Bedingungen zugleich gelten." : "Es sollen Datensätze erscheinen, bei denen mindestens eine der beiden Bedingungen gilt.";
    antwort = [und ? "AND" : "OR"];
    tipps = ["Zwischen zwei Bedingungen steht ein Wort, das sie verknüpft.", "Ein Wort verlangt beides zugleich, das andere lässt eines genügen.", "AND verlangt beides, OR lässt eines genügen."];
    erklaerung = und ? "AND verknüpft zwei Bedingungen so, dass beide gelten müssen." : "OR verknüpft zwei Bedingungen so, dass eine genügt.";
  } else {
    sql = `SELECT ____\nFROM ${k.tabelle};`;
    ziel = `Das Ergebnis soll alle Spalten der Tabelle ${k.tabelle} enthalten.`;
    antwort = ["*"];
    tipps = ["Alle Spalten einzeln aufzuzählen wäre lang. Dafür gibt es ein Kurzzeichen.", "Das Zeichen steht für „alles“ und ist kein Buchstabe.", "Das Zeichen ist kein Buchstabe und liegt auf der Plus-Taste, mit Shift."];
    erklaerung = "Der Stern * hinter SELECT steht für alle Spalten.";
  }
  return {
    id: Q1_SQL_KLAUSEL_ID,
    seed,
    format: "T",
    ...kopf(ORT_SQL),
    titel: "Die Lücke in der Abfrage füllen",
    auftrag: `${ziel} Was gehört in die Lücke?`,
    tipps,
    erklaerung,
    reiz: [tabelleAnzeige(d.kind), sqlAnzeige(sql)],
    eingabe: textEingabe("Fehlendes Wort", "Wort oder Zeichen"),
    erwartet: antwort,
    hinweis: "Lies den Auftrag noch einmal und suche das passende SQL-Wort.",
  };
}

/** O: Teile einer Abfrage in die richtige Reihenfolge */
export const Q1_SQL_ORDNEN_ID = "q1-db-sql-ordnen";

export function q1SqlOrdnen(seed: number): AufgabeO {
  const z = zufall(seed);
  const w = z.pick(WELTEN);
  const d = baue(z, w);
  const k = w.kind;
  const spec = zufallsSpec(z, d, true, z.pick([k.name, `${k.name}, ${k.zahl}`, `${k.name}, ${k.kat}`]));
  const verbV = z.pick(["AND", "OR"] as const);
  const mitOrder = z.int(0, 2) > 0;
  const ordnung = z.pick([k.name, k.zahl]);
  const teile = [`SELECT ${spec.sel}`, `FROM ${k.tabelle}`, `WHERE ${teilSql(spec.teile[0])}`, `${verbV} ${teilSql(spec.teile[1])}`, ...(mitOrder ? [`ORDER BY ${ordnung}`] : [])];
  const gemischt = nichtSortiert(z, teile.map((_, i) => i));
  const karten = gemischt.map((s, i) => ({ id: `k${i}`, anzeige: { art: "code" as const, sprache: "sql" as const, text: teile[s], zeilennummern: false } }));
  return {
    id: Q1_SQL_ORDNEN_ID,
    seed,
    format: "O",
    ...kopf(ORT_SQL),
    titel: "Die Abfrage zusammensetzen",
    auftrag: `Bringe die Teile in die richtige Reihenfolge. Gesucht: ${spec.sel === k.name ? k.name : spec.sel} der Datensätze mit ${teilWort(spec.teile[0])} ${verbV === "AND" ? "und" : "oder"} ${teilWort(spec.teile[1])}${mitOrder ? `, sortiert nach ${ordnung}` : ""}.`,
    tipps: [
      "Jede Karte hat eine Aufgabe: Spalten nennen, Tabelle nennen, Zeilen auswählen, Ergebnis sortieren. Welche Karte gehört zu welcher Aufgabe?",
      "AND und OR hängen eine Bedingung an eine andere an. Sie können nicht ohne eine Bedingung davor stehen.",
      "Lies die Abfrage als Satz: Zeige was? Woher? Unter welcher Bedingung? In welcher Ordnung?",
    ],
    erklaerung: `Die Reihenfolge ist fest: SELECT, FROM, WHERE (dann AND oder OR), am Ende ORDER BY.\n${teile.join("\n")}`,
    karten,
    loesung: teile.map((_, i) => karten[gemischt.indexOf(i)].id),
    markeAnfang: "zuerst",
    markeEnde: "zuletzt",
    hinweis: "SELECT steht ganz oben, ORDER BY ganz unten. AND oder OR gehört direkt hinter WHERE.",
  };
}

/** S: Welche Abfrage passt zur Frage? */
export const Q1_SQL_WAEHLEN_ID = "q1-db-sql-waehlen";

export function q1SqlWaehlen(seed: number): AufgabeS {
  const z = zufall(seed);
  const w = z.pick(WELTEN);
  const k = w.kind;
  for (;;) {
    const d = baue(z, w, { n: z.int(6, 8) });
    const spec0 = zufallsSpec(z, d, z.int(0, 3) > 0, k.name);
    const sel = z.pick([k.name, k.zahl, k.kat].filter((c) => !spec0.teile.some((t) => t.spalte === c)));
    const spec = { ...spec0, sel };
    const korrekt = sqlVon(spec);
    const soll = signatur(d.db, korrekt);
    const andere = [k.name, k.zahl, k.kat].filter((c) => c !== sel);
    const falsch: Mutation[] = [
      ...mutationen(spec, k.katWerte),
      { sql: sqlVon({ ...spec, sel: andere[spec.teile.length % 2] }), fehlercode: "db-select-falsche-spalte", hinweis: "Hinter SELECT steht eine andere Spalte als die, die gesucht ist." },
    ].filter((m) => signatur(d.db, m.sql) !== soll);
    if (runSql(d.db, korrekt).rows.length < 1 || falsch.length < 3) continue;
    const gewaehlt = waehleVerschieden(z, falsch, 3);
    return {
      id: Q1_SQL_WAEHLEN_ID,
      seed,
      format: "S",
      ...kopf(ORT_SQL),
      titel: "Die passende Abfrage wählen",
      auftrag: `Gesucht: ${sel} aller Datensätze mit ${beschreibung(spec)}. Welche Abfrage liefert das?`,
      tipps: [
        "Prüfe bei jeder Abfrage drei Dinge: Steht hinter SELECT die gesuchte Spalte? Ist die Tabelle richtig? Stimmt WHERE?",
        "Achte bei WHERE auf die Zeichen: „über“ heißt >, „ab“ heißt >=. Bei „und“ müssen beide Bedingungen stimmen (AND), bei „oder“ genügt eine (OR).",
        "Streiche Abfragen durch, bei denen eine Angabe der Frage fehlt oder anders ist.",
      ],
      erklaerung: `Richtig ist die Abfrage mit WHERE ${spec.teile.map(teilSql).join(` ${spec.verb} `)}. Hinter SELECT steht ${sel}.`,
      reiz: tabelleAnzeige(d.kind),
      ...waehlen(z, [abfrageOk(korrekt), ...gewaehlt.map((m) => abfrageNein(m.sql, m.hinweis, m.fehlercode))]),
      hinweis: "Vergleiche jede Abfrage Wort für Wort mit der Frage.",
    };
  }
}


// ---------------------------------------------------------------------------------------------------------------------
// q1-2-5 Verbund

type Stil = "komma" | "join";

interface VerbundTeile {
  sel: string;
  bed?: string | null;
  filter?: string;
  order?: string;
}

/** Verbundabfrage über Kind- und Eltern-Tabelle; `bed` ohne Angabe ist die richtige Bedingung, `null` lässt sie weg */
function verbundSql(w: Welt, stil: Stil, t: VerbundTeile): string {
  const k = w.kind;
  const e = w.eltern;
  const bed = t.bed === undefined ? `${k.tabelle}.${k.fk} = ${e.tabelle}.${e.pk}` : t.bed;
  const order = t.order ? `\nORDER BY ${t.order}` : "";
  if (stil === "komma") {
    const bedingungen = [...(bed ? [bed] : []), ...(t.filter ? [t.filter] : [])];
    return `SELECT ${t.sel}\nFROM ${k.tabelle}, ${e.tabelle}${bedingungen.length ? `\nWHERE ${bedingungen.join("\nAND ")}` : ""}${order};`;
  }
  return `SELECT ${t.sel}\nFROM ${k.tabelle}\nJOIN ${e.tabelle}\nON ${bed}${t.filter ? `\nWHERE ${t.filter}` : ""}${order};`;
}

/** Beispiel für einen Verbund aus einer anderen Datenbank (nie die Abfrage oder eine Antwort einer Übung) */
const verbundBeispiel = (stil: Stil): Anzeige =>
  sqlAnzeige(
    stil === "komma"
      ? "SELECT Kunde.Name, Bestellung.Datum\nFROM Bestellung, Kunde\nWHERE Bestellung.KundeID = Kunde.KundeID;"
      : "SELECT Kunde.Name, Bestellung.Datum\nFROM Bestellung\nJOIN Kunde\nON Bestellung.KundeID = Kunde.KundeID;",
  );
const verbundStilText = (stil: Stil): string =>
  stil === "komma"
    ? "Beispiel aus einer Bestelldatenbank: Beide Tabellen stehen hinter FROM, die Verbundbedingung steht hinter WHERE."
    : "Beispiel aus einer Bestelldatenbank: Hinter FROM steht die erste Tabelle, hinter JOIN die zweite, und hinter ON steht die Verbundbedingung.";

/** S: Welche Bedingung verbindet die Tabellen? (Erarbeitung) */
export const Q1_VERBUND_BEDINGUNG_ID = "q1-db-verbund-bedingung";

export function q1VerbundBedingung(seed: number): AufgabeS {
  const z = zufall(seed);
  const w = z.pick(WELTEN);
  const k = w.kind;
  const e = w.eltern;
  const stil = z.pick(["komma", "join"] as const);
  const [a, b] = z.pick([[k.name, e.bez], [k.name, e.extra], [k.kat, e.bez], [k.zahl, e.extra]]);
  const luecke = stil === "komma" ? `SELECT ${a}, ${b}\nFROM ${k.tabelle}, ${e.tabelle}\nWHERE ____;` : `SELECT ${a}, ${b}\nFROM ${k.tabelle}\nJOIN ${e.tabelle}\nON ____;`;
  const optionen: Opt[] = [
    ok(`${k.tabelle}.${k.fk} = ${e.tabelle}.${e.pk}`),
    ...z.auswahl(
      [
        nein(`${k.tabelle}.${k.pk} = ${e.tabelle}.${e.pk}`, "Hier werden zwei Primärschlüssel verglichen. Sie gehören zu verschiedenen Datensätzen und stimmen nur zufällig überein. Verbunden wird der Fremdschlüssel mit dem Primärschlüssel, auf den er zeigt.", "db-verbund-pk-pk"),
        nein(`${k.tabelle}.${k.fk} = ${e.tabelle}.${e.bez}`, `Der Fremdschlüssel stimmt, aber ${e.bez} ist kein Schlüssel. Er muss mit dem Primärschlüssel ${e.pk} verglichen werden, auf den er zeigt.`, "db-verbund-spalten"),
        nein(`${k.tabelle}.${k.kat} = ${e.tabelle}.${e.extra}`, "Diese Spalten sind keine Schlüssel. Die Tabellen hängen nur über den Fremdschlüssel zusammen.", "db-verbund-spalten"),
        nein(`${k.tabelle}.${k.zahl} = ${e.tabelle}.${e.pk}`, `${k.zahl} ist ein gewöhnliches Attribut und kein Fremdschlüssel. Es zeigt auf keinen Datensatz der anderen Tabelle.`, "db-verbund-spalten"),
        nein(`${k.tabelle}.${k.pk} = ${e.tabelle}.${e.extra}`, `Weder ${k.pk} noch ${e.extra} zeigt auf einen Datensatz der anderen Tabelle. Verbunden wird über Fremdschlüssel und Primärschlüssel.`, "db-verbund-spalten"),
      ],
      3,
    ),
  ];
  return {
    id: Q1_VERBUND_BEDINGUNG_ID,
    seed,
    format: "S",
    ...kopf(ORT_VERBUND),
    titel: "Die Verbundbedingung wählen",
    auftrag: `Die Abfrage soll ${a} und ${b} zusammen zeigen. Welche Bedingung verbindet ${k.tabelle} und ${e.tabelle} richtig?`,
    info: {
      titel: "Verbund: Tabellen verknüpfen",
      absaetze: [
        "Zusammengehörige Daten stehen oft in verschiedenen Tabellen. Ein Verbund setzt sie zusammen: Man nennt beide Tabellen und sagt, welche Spalten übereinstimmen müssen.",
        "Das sind immer der Fremdschlüssel der einen und der Primärschlüssel der anderen Tabelle. Vor die Spalte schreibt man den Tabellennamen mit Punkt, damit klar ist, woher sie kommt.",
        verbundStilText(stil),
      ],
      anzeige: verbundBeispiel(stil),
    },
    tipps: [
      "Die Tabellen gehören über einen Schlüssel zusammen. Welche Spalte der einen Tabelle zeigt auf die andere?",
      `Das ist der Fremdschlüssel. Er steht in der Tabelle, die „viele“ Datensätze hat, und heißt wie der Primärschlüssel der anderen Tabelle.`,
      "Gesucht ist die Gleichung, die diesen Fremdschlüssel mit seinem Primärschlüssel vergleicht.",
    ],
    erklaerung: `${k.tabelle}.${k.fk} ist der Fremdschlüssel und zeigt auf ${e.tabelle}.${e.pk}. Nur Zeilen, in denen beide gleich sind, gehören zusammen.`,
    reiz: sqlAnzeige(luecke),
    ...waehlen(z, optionen),
    hinweis: "Verbunden werden Fremdschlüssel und Primärschlüssel, auf den er zeigt.",
  };
}

/** T: Wie viele Zeilen liefert der Verbund? */
export const Q1_VERBUND_ZEILEN_ID = "q1-db-verbund-zeilen";

export function q1VerbundZeilen(seed: number): AufgabeT {
  const z = zufall(seed);
  const w = z.pick(WELTEN);
  const k = w.kind;
  const e = w.eltern;
  for (;;) {
    const d = baue(z, w, { n: z.int(5, 8) });
    const stil = z.pick(["komma", "join"] as const);
    const elternFilter = z.int(0, 1) === 0;
    const filter = elternFilter
      ? `${e.bez} = '${str(z.pick(d.eltern.rows)[1])}'`
      : `${k.zahl} ${z.pick([">", ">=", "<", "<="] as const)} ${z.pick(d.kind.rows.map((r) => r[3] as number))}`;
    const sql = verbundSql(w, stil, { sel: "*", filter });
    const n = runSql(d.db, sql).rows.length;
    if (n < 1 || n > 5 || n >= d.kind.rows.length) continue;
    return {
      id: Q1_VERBUND_ZEILEN_ID,
      seed,
      format: "T",
      ...kopf(ORT_VERBUND),
      titel: "Wie viele Zeilen liefert der Verbund?",
      auftrag: "Wie viele Zeilen enthält das Ergebnis dieser Abfrage?",
      tipps: [
        `Der Verbund setzt zu jeder Zeile von ${k.tabelle} die passende Zeile von ${e.tabelle} zusammen. Passend heißt: ${k.tabelle}.${k.fk} und ${e.tabelle}.${e.pk} sind gleich.`,
        "Zusätzlich muss die letzte Bedingung der Abfrage stimmen. Prüfe sie für jede zusammengesetzte Zeile.",
        `Gehe die Zeilen von ${k.tabelle} durch, suche jeweils die passende Zeile in ${e.tabelle} und zähle, wie viele die letzte Bedingung erfüllen.`,
      ],
      erklaerung: `Zuerst werden die Zeilen über ${k.tabelle}.${k.fk} = ${e.tabelle}.${e.pk} verbunden, dann behält die Bedingung ${filter} ${n} davon. Das Ergebnis hat ${n} Zeile${n === 1 ? "" : "n"}.`,
      reiz: [tabelleAnzeige(d.kind), tabelleAnzeige(d.eltern), sqlAnzeige(sql)],
      eingabe: zahlEingabe("Anzahl der Zeilen"),
      erwartet: [String(n)],
      hinweis: "Verbinde zuerst die Zeilen über den Schlüssel und wende dann die zusätzliche Bedingung an.",
    };
  }
}

/** K: Den Verbund von Hand ausführen: zu jedem Datensatz den passenden Wert der anderen Tabelle schreiben */
export const Q1_VERBUND_NACHSCHLAGEN_ID = "q1-db-verbund-nachschlagen";

export function q1VerbundNachschlagen(seed: number): AufgabeK {
  const z = zufall(seed);
  const w = z.pick(WELTEN);
  const k = w.kind;
  const e = w.eltern;
  const d = baue(z, w, { n: z.int(6, 8) });
  const mitExtra = z.int(0, 1) === 1;
  const gesucht = mitExtra ? e.extra : e.bez;
  const zeilen = z.auswahl(d.kind.rows, z.int(4, 5));
  const wert = (r: SqlValue[]): string => str(d.eltern.rows.find((x) => x[0] === r[4])![mitExtra ? 2 : 1]);
  return {
    id: Q1_VERBUND_NACHSCHLAGEN_ID,
    seed,
    format: "K",
    ...kopf(ORT_VERBUND),
    titel: "Den Verbund von Hand ausführen",
    auftrag: `Ergänze zu jedem Datensatz aus ${k.tabelle} den passenden Wert ${gesucht} aus der Tabelle ${e.tabelle}.`,
    tipps: [
      `Der Fremdschlüssel ${k.fk} sagt, welche Zeile in ${e.tabelle} gemeint ist.`,
      `Suche in ${e.tabelle} die Zeile, deren ${e.pk} gleich dem Wert in der Spalte ${k.fk} ist.`,
      `Lies in dieser Zeile den Wert unter ${gesucht} ab.`,
    ],
    erklaerung: `Genau das macht ein Verbund: Er setzt zu jeder Zeile von ${k.tabelle} die Zeile von ${e.tabelle} dazu, bei der ${k.tabelle}.${k.fk} und ${e.tabelle}.${e.pk} gleich sind.`,
    reiz: tabelleAnzeige(d.eltern),
    zusatz: [tabelleAnzeige(d.kind), sqlAnzeige(verbundSql(w, "komma", { sel: `${k.name}, ${k.tabelle}.${k.fk}, ${gesucht}` }))],
    kopf: [k.name, k.fk, gesucht],
    zeilen: zeilen.map((r): KZelle[] => [str(r[1]), str(r[4]), { erwartet: [wert(r)], platzhalter: gesucht }]),
    hinweis: `Suche zu jedem ${k.fk} die Zeile mit gleichem ${e.pk} in der Tabelle ${e.tabelle}.`,
  };
}

/** S: Welche Verbundabfrage passt zur Frage? */
export const Q1_VERBUND_WAEHLEN_ID = "q1-db-verbund-waehlen";

export function q1VerbundWaehlen(seed: number): AufgabeS {
  const z = zufall(seed);
  const w = z.pick(WELTEN);
  const k = w.kind;
  const e = w.eltern;
  for (;;) {
    const d = baue(z, w, { n: z.int(6, 8) });
    const stil = z.pick(["komma", "join"] as const);
    const zweite = z.pick([e.bez, e.extra]);
    const sel = `${k.name}, ${zweite}`;
    const mitFilter = z.int(0, 1) === 1;
    const x = str(z.pick(d.eltern.rows)[1]);
    const filter = mitFilter ? `${e.bez} = '${x}'` : undefined;
    const korrekt = verbundSql(w, stil, { sel, filter });
    const soll = signatur(d.db, korrekt);
    const pool: Mutation[] = [
      { sql: verbundSql(w, stil, { sel, filter, bed: `${k.tabelle}.${k.pk} = ${e.tabelle}.${e.pk}` }), fehlercode: "db-verbund-pk-pk", hinweis: "Hier werden zwei Primärschlüssel verglichen. Verbunden wird der Fremdschlüssel mit dem Primärschlüssel, auf den er zeigt." },
      { sql: verbundSql(w, stil, { sel, filter, bed: `${k.tabelle}.${k.kat} = ${e.tabelle}.${e.extra}` }), fehlercode: "db-verbund-spalten", hinweis: "Diese Spalten sind keine Schlüssel. Die Tabellen hängen über den Fremdschlüssel zusammen." },
      { sql: verbundSql(w, stil, { sel, filter, bed: `${k.tabelle}.${k.fk} = ${e.tabelle}.${e.bez}` }), fehlercode: "db-verbund-spalten", hinweis: `Der Fremdschlüssel stimmt, aber ${e.bez} ist kein Schlüssel. Er muss mit dem Primärschlüssel ${e.pk} verglichen werden.` },
    ];
    if (stil === "komma") pool.push({ sql: verbundSql(w, "komma", { sel, filter, bed: null }), fehlercode: "db-verbund-ohne-bedingung", hinweis: "Ohne Verbundbedingung wird jede Zeile der ersten Tabelle mit jeder der zweiten kombiniert. Das Ergebnis enthält viele unpassende Zeilen." });
    if (filter) pool.push({ sql: verbundSql(w, stil, { sel }), fehlercode: "db-verbund-filter-fehlt", hinweis: `Diese Abfrage verbindet richtig, zeigt aber alle ${k.tabelle}-Datensätze mit ihrem ${e.tabelle}-Eintrag. Die Frage verlangt nur ${e.bez} „${x}“.` });
    const gueltig = pool.filter((m) => signatur(d.db, m.sql) !== soll);
    if (runSql(d.db, korrekt).rows.length < 1 || gueltig.length < 3) continue;
    const gewaehlt = waehleVerschieden(z, gueltig, 3);
    return {
      id: Q1_VERBUND_WAEHLEN_ID,
      seed,
      format: "S",
      ...kopf(ORT_VERBUND),
      titel: "Die passende Verbundabfrage",
      auftrag: `Gesucht: ${k.name} und ${zweite} aller Datensätze${filter ? ` mit ${e.bez} „${x}“` : ""}. Welche Abfrage liefert das?`,
      reiz: schemaAnzeige([schemaZeile(d.kind), schemaZeile(d.eltern)]),
      info: {
        titel: "Die Schreibweisen des Verbunds",
        absaetze: ["Ein Verbund nennt beide Tabellen und sagt, welche Spalten übereinstimmen müssen: der Fremdschlüssel der einen und der Primärschlüssel der anderen Tabelle.", verbundStilText(stil)],
        anzeige: verbundBeispiel(stil),
      },
      tipps: [
        stil === "komma" ? "Prüfe, ob beide Tabellen hinter FROM stehen und ob hinter WHERE eine Verbundbedingung vorhanden ist." : "Prüfe, ob die zweite Tabelle hinter JOIN steht und ob hinter ON eine Verbundbedingung vorhanden ist.",
        `Die Bedingung muss den Fremdschlüssel ${k.tabelle}.${k.fk} mit dem Primärschlüssel ${e.tabelle}.${e.pk} verbinden.`,
        filter ? `Zusätzlich muss die Einschränkung auf ${e.bez} „${x}“ in der Abfrage stehen.` : "Prüfe auch, ob hinter SELECT genau die gesuchten Spalten stehen.",
      ],
      erklaerung: `Richtig ist die Abfrage, die ${k.tabelle} und ${e.tabelle} über ${k.tabelle}.${k.fk} = ${e.tabelle}.${e.pk} verbindet${filter ? ` und mit ${filter} einschränkt` : ""} und ${sel} ausgibt.`,
      ...waehlen(z, [abfrageOk(korrekt), ...gewaehlt.map((m) => abfrageNein(m.sql, m.hinweis, m.fehlercode))]),
      hinweis: "Vergleiche die Verbundbedingung und die Einschränkung in jeder Abfrage mit der Frage.",
    };
  }
}

/** O: Teile einer Verbundabfrage ordnen */
export const Q1_VERBUND_ORDNEN_ID = "q1-db-verbund-ordnen";

export function q1VerbundOrdnen(seed: number): AufgabeO {
  const z = zufall(seed);
  const w = z.pick(WELTEN);
  const k = w.kind;
  const e = w.eltern;
  const stil = z.pick(["komma", "join"] as const);
  const sel = `${k.name}, ${z.pick([e.bez, e.extra])}`;
  const bed = `${k.tabelle}.${k.fk} = ${e.tabelle}.${e.pk}`;
  const filter = `${e.bez} = '${z.pick(e.bezWerte)}'`;
  const order = z.int(0, 1) === 1 ? k.name : undefined;
  const teile =
    stil === "komma"
      ? [`SELECT ${sel}`, `FROM ${k.tabelle}, ${e.tabelle}`, `WHERE ${bed}`, `AND ${filter}`]
      : [`SELECT ${sel}`, `FROM ${k.tabelle}`, `JOIN ${e.tabelle}`, `ON ${bed}`, `WHERE ${filter}`];
  if (order) teile.push(`ORDER BY ${order}`);
  const gemischt = nichtSortiert(z, teile.map((_, i) => i));
  const karten = gemischt.map((s, i) => ({ id: `k${i}`, anzeige: { art: "code" as const, sprache: "sql" as const, text: teile[s], zeilennummern: false } }));
  return {
    id: Q1_VERBUND_ORDNEN_ID,
    seed,
    format: "O",
    ...kopf(ORT_VERBUND),
    titel: "Die Verbundabfrage zusammensetzen",
    auftrag: `Bringe die Teile der Verbundabfrage in die richtige Reihenfolge. Sie verbindet ${k.tabelle} und ${e.tabelle}.`,
    tipps: [
      "Jede Karte hat eine Aufgabe: Spalten nennen, Tabellen nennen, Tabellen verbinden, einschränken, sortieren. Welche Karte gehört zu welcher Aufgabe?",
      stil === "komma" ? "Beide Tabellen stehen auf einer Karte. Welche Karte sagt, wie sie zusammenpassen, und welche schränkt zusätzlich ein?" : "Die Tabellen stehen auf getrennten Karten. Welche Karte sagt, wie sie zusammenpassen, und welche schränkt zusätzlich ein?",
      "Lies die Abfrage als Satz: Zeige was? Aus welchen Tabellen? Wie passen sie zusammen? Was wird eingeschränkt?",
    ],
    erklaerung: `${stil === "komma" ? "Die Verbundbedingung steht in WHERE, die weitere Bedingung folgt mit AND." : "Die Verbundbedingung steht hinter ON, die weitere Einschränkung folgt mit WHERE."}\n${teile.join("\n")}`,
    karten,
    loesung: teile.map((_, i) => karten[gemischt.indexOf(i)].id),
    markeAnfang: "zuerst",
    markeEnde: "zuletzt",
    hinweis: stil === "komma" ? "AND hängt sich an die Bedingung hinter WHERE." : "Die Verbundbedingung gehört hinter ON, direkt nach JOIN.",
  };
}

/** T: Ohne Verbundbedingung: Wie viele Zeilen entstehen? */
export const Q1_VERBUND_KREUZ_ID = "q1-db-verbund-kreuz";

export function q1VerbundKreuz(seed: number): AufgabeT {
  const z = zufall(seed);
  const w = z.pick(WELTEN);
  const k = w.kind;
  const e = w.eltern;
  const d = baue(z, w, { n: z.int(4, 7), m: z.int(3, 4) });
  const sql = `SELECT *\nFROM ${k.tabelle}, ${e.tabelle};`;
  const n = runSql(d.db, sql).rows.length;
  return {
    id: Q1_VERBUND_KREUZ_ID,
    seed,
    format: "T",
    ...kopf(ORT_VERBUND),
    titel: "Verbund ohne Bedingung",
    auftrag: "Hier fehlt die Verbundbedingung. Wie viele Zeilen hat das Ergebnis?",
    tipps: [
      "Ohne WHERE fehlt die Bedingung, die zusammengehörige Zeilen verbindet.",
      "Dann wird jede Zeile der ersten Tabelle mit jeder Zeile der zweiten kombiniert.",
      "Die Zahl der Kombinationen ergibt sich aus den Zeilenzahlen beider Tabellen.",
    ],
    erklaerung: `${d.kind.rows.length} Zeilen in ${k.tabelle} und ${d.eltern.rows.length} Zeilen in ${e.tabelle} ergeben ${d.kind.rows.length} mal ${d.eltern.rows.length} Kombinationen, also ${n} Zeilen. Die meisten sind unsinnig. Darum braucht jeder Verbund eine Bedingung.`,
    reiz: [tabelleAnzeige(d.kind), tabelleAnzeige(d.eltern), sqlAnzeige(sql)],
    eingabe: zahlEingabe("Anzahl der Zeilen"),
    erwartet: [String(n)],
    hinweis: "Jede Zeile der einen Tabelle wird mit jeder Zeile der anderen kombiniert.",
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// q1-2-6 Aggregatfunktionen

type Funktion = "COUNT" | "SUM" | "AVG" | "MIN" | "MAX";
const FUNKTIONEN: readonly Funktion[] = ["COUNT", "SUM", "AVG", "MIN", "MAX"];
const aggAusdruck = (f: Funktion, spalte: string): string => (f === "COUNT" ? "COUNT(*)" : `${f}(${spalte})`);
const FUNKTION_WORT: Record<Funktion, string> = {
  COUNT: "zählt die Datensätze",
  SUM: "addiert alle Werte",
  AVG: "berechnet den Durchschnitt",
  MIN: "liefert den kleinsten Wert",
  MAX: "liefert den größten Wert",
};

/** Ergebnis der ersten Zelle einer Abfrage als Zahl-Text */
const erstesErgebnis = (db: SqlDatabase, sql: string): string | undefined => {
  const v = runSql(db, sql).rows[0]?.[0];
  return typeof v === "number" && Number.isInteger(v) ? String(v) : undefined;
};

/** S: Welche Funktion passt zur Frage? (Erarbeitung) */
export const Q1_AGGR_FUNKTION_ID = "q1-db-aggr-funktion";

export function q1AggrFunktion(seed: number): AufgabeS {
  const z = zufall(seed);
  const w = z.pick(WELTEN);
  const k = w.kind;
  const d = baue(z, w, { n: z.int(5, 8) });
  const f = z.pick(FUNKTIONEN);
  const frage: Record<Funktion, string> = {
    COUNT: `Wie viele Datensätze hat die Tabelle ${k.tabelle}?`,
    SUM: `Wie groß ist die Summe aller Werte von ${k.zahl}?`,
    AVG: `Wie groß ist der Durchschnitt aller Werte von ${k.zahl}?`,
    MIN: `Welcher Wert von ${k.zahl} ist der kleinste?`,
    MAX: `Welcher Wert von ${k.zahl} ist der größte?`,
  };
  const falsche = z.auswahl(FUNKTIONEN.filter((x) => x !== f), 3);
  const beispielF = z.pick(FUNKTIONEN.filter((x) => x !== f));
  const optionen: Opt[] = [ok(f), ...falsche.map((x) => nein(x, `${x} ${FUNKTION_WORT[x]}. Das beantwortet die Frage nicht.`, "db-aggregat-verwechselt"))];
  return {
    id: Q1_AGGR_FUNKTION_ID,
    seed,
    format: "S",
    ...kopf(ORT_AGGREGAT),
    titel: "Welche Funktion passt?",
    auftrag: `${frage[f]} Welche Aggregatfunktion brauchst du?`,
    info: {
      titel: "Aggregatfunktionen",
      absaetze: [
        "Eine Aggregatfunktion fasst viele Zeilen zu einem Wert zusammen. COUNT zählt Datensätze, SUM addiert, AVG bildet den Durchschnitt, MIN und MAX liefern den kleinsten und den größten Wert.",
        "Man schreibt sie hinter SELECT, die Spalte steht in Klammern. Das Ergebnis ist eine einzige Zeile.",
      ],
      anzeige: sqlAnzeige(`SELECT ${aggAusdruck(beispielF, k.zahl)}\nFROM ${k.tabelle};`),
    },
    tipps: [
      "Überlege, welche Art von Ergebnis gefragt ist: eine Anzahl, eine Summe, ein Durchschnitt, ein kleinster oder ein größter Wert?",
      "COUNT zählt, SUM addiert, AVG mittelt, MIN und MAX suchen den kleinsten und den größten Wert.",
      "Suche in der Frage das Schlüsselwort: „wie viele“, „Summe“, „Durchschnitt“, „kleinster“ oder „größter“.",
    ],
    erklaerung: `${f} ${FUNKTION_WORT[f]}. Die Abfrage lautet SELECT ${aggAusdruck(f, k.zahl)} FROM ${k.tabelle}.`,
    reiz: tabelleAnzeige(d.kind),
    ...waehlen(z, optionen),
    hinweis: "Vergleiche das Schlüsselwort der Frage mit der Wirkung jeder Funktion.",
  };
}

/** T: Ergebnis einer Abfrage mit einer Aggregatfunktion */
export const Q1_AGGR_ERGEBNIS_ID = "q1-db-aggr-ergebnis";

export function q1AggrErgebnis(seed: number): AufgabeT {
  const z = zufall(seed);
  const w = z.pick(WELTEN);
  const k = w.kind;
  for (;;) {
    const d = baue(z, w, { n: z.int(5, 8) });
    const f = z.pick(FUNKTIONEN);
    const katWerte = [...new Set(d.kind.rows.map((r) => str(r[2])))];
    const x = z.pick(katWerte);
    const mitWhere = z.int(0, 1) === 1;
    const sql = `SELECT ${aggAusdruck(f, k.zahl)}\nFROM ${k.tabelle}${mitWhere ? `\nWHERE ${k.kat} = '${x}'` : ""};`;
    const erg = erstesErgebnis(d.db, sql);
    const zeilen = mitWhere ? d.kind.rows.filter((r) => r[2] === x).length : d.kind.rows.length;
    if (erg === undefined || zeilen < 2) continue;
    return {
      id: Q1_AGGR_ERGEBNIS_ID,
      seed,
      format: "T",
      ...kopf(ORT_AGGREGAT),
      titel: `Ergebnis mit ${f}`,
      auftrag: "Welche Zahl liefert diese Abfrage?",
      tipps: [
        mitWhere ? "Wähle zuerst mit WHERE die passenden Zeilen aus. Nur diese zählen." : "Es zählen alle Zeilen der Tabelle.",
        `${f} ${FUNKTION_WORT[f]}.`,
        f === "COUNT" ? "Zähle die Zeilen, die übrig bleiben." : f === "SUM" ? "Addiere die Werte der übrig gebliebenen Zeilen." : f === "AVG" ? "Addiere die Werte und teile durch die Zahl der Zeilen." : `Suche unter den Werten den ${f === "MIN" ? "kleinsten" : "größten"}.`,
      ],
      erklaerung: `${mitWhere ? `WHERE behält ${zeilen} Zeilen. ` : ""}${f} ${FUNKTION_WORT[f]}. Das Ergebnis ist ${erg}.`,
      reiz: [tabelleAnzeige(d.kind), sqlAnzeige(sql)],
      eingabe: zahlEingabe("Ergebnis"),
      erwartet: [erg],
      hinweis: "Wähle zuerst die Zeilen aus und wende dann die Funktion an.",
    };
  }
}

/** K: Die fünf Funktionen auf dieselbe Spalte */
export const Q1_AGGR_TABELLE_ID = "q1-db-aggr-tabelle";

export function q1AggrTabelle(seed: number): AufgabeK {
  const z = zufall(seed);
  const w = z.pick(WELTEN);
  const k = w.kind;
  for (;;) {
    const d = baue(z, w, { n: z.int(4, 6) });
    const werte = d.kind.rows.map((r) => r[3] as number);
    const summe = werte.reduce((a, b) => a + b, 0);
    if (summe % werte.length !== 0 || Math.min(...werte) === Math.max(...werte)) continue;
    const erg: Record<Funktion, string> = { COUNT: String(werte.length), SUM: String(summe), AVG: String(summe / werte.length), MIN: String(Math.min(...werte)), MAX: String(Math.max(...werte)) };
    const reihe = z.mischen(FUNKTIONEN);
    return {
      id: Q1_AGGR_TABELLE_ID,
      seed,
      format: "K",
      ...kopf(ORT_AGGREGAT),
      titel: "Fünf Funktionen im Vergleich",
      auftrag: `Welche Zahl liefert jede Abfrage SELECT … FROM ${k.tabelle}? Trage die Ergebnisse ein.`,
      tipps: [
        "Alle fünf Abfragen laufen auf allen Zeilen der Tabelle. Behalte die Spalte im Blick, auf die sich die Funktion bezieht.",
        "COUNT zählt Zeilen, SUM addiert, AVG ist die Summe geteilt durch die Zahl der Zeilen, MIN und MAX sind der kleinste und der größte Wert.",
        "Berechne zuerst die Summe und die Anzahl. Dann ergibt sich der Durchschnitt, und MIN und MAX liest du an der Spalte ab.",
      ],
      erklaerung: `Die Spalte ${k.zahl} hat die Werte ${werte.join(", ")}.\nCOUNT: ${erg.COUNT}, SUM: ${erg.SUM}, AVG: ${erg.AVG}, MIN: ${erg.MIN}, MAX: ${erg.MAX}`,
      reiz: tabelleAnzeige(d.kind),
      kopf: ["Abfrage", "Ergebnis"],
      zeilen: reihe.map((f): KZelle[] => [`SELECT ${aggAusdruck(f, k.zahl)}`, { erwartet: [erg[f]], platzhalter: "Zahl" }]),
      hinweis: `Bei COUNT(*) zählst du Zeilen, bei den anderen Funktionen rechnest du mit den Werten von ${k.zahl}.`,
    };
  }
}

/** S: Welche Abfrage passt zur Frage? (Aggregatfunktion) */
export const Q1_AGGR_WAEHLEN_ID = "q1-db-aggr-waehlen";

export function q1AggrWaehlen(seed: number): AufgabeS {
  const z = zufall(seed);
  const w = z.pick(WELTEN);
  const k = w.kind;
  for (;;) {
    const d = baue(z, w, { n: z.int(6, 8) });
    const f = z.pick(FUNKTIONEN);
    const x = str(z.pick(d.kind.rows)[2]);
    const abfrage = (fn: Funktion, spalte: string, mitWhere = true): string => `SELECT ${aggAusdruck(fn, spalte)}\nFROM ${k.tabelle}${mitWhere ? `\nWHERE ${k.kat} = '${x}'` : ""};`;
    const korrekt = abfrage(f, k.zahl);
    const soll = signatur(d.db, korrekt);
    const andere = z.auswahl(FUNKTIONEN.filter((fn) => fn !== f), 3);
    const pool: Mutation[] = [
      ...andere.map((fn) => ({ sql: abfrage(fn, k.zahl), fehlercode: "db-aggregat-verwechselt", hinweis: `${fn} ${FUNKTION_WORT[fn]}. Das ist nicht, was gefragt ist.` })),
      { sql: abfrage(f, k.zahl, false), fehlercode: "db-aggregat-ohne-where", hinweis: `Diese Abfrage rechnet mit allen Datensätzen. Gefragt ist nur ${k.kat} „${x}“, dafür braucht man WHERE.` },
      ...(f === "COUNT" ? [] : [{ sql: abfrage(f, k.pk), fehlercode: "db-aggregat-spalte", hinweis: `Die Funktion rechnet mit ${k.pk}. Das ist eine Nummer zur Unterscheidung, nicht der gesuchte Wert ${k.zahl}.` }]),
    ];
    const gueltig = pool.filter((m) => signatur(d.db, m.sql) !== soll);
    const ohneWhere = gueltig.find((m) => m.fehlercode === "db-aggregat-ohne-where");
    if (gueltig.length < 3 || !ohneWhere) continue;
    const gewaehlt = [ohneWhere, ...waehleVerschieden(z, gueltig.filter((m) => m !== ohneWhere), 2)];
    const gesucht: Record<Funktion, string> = {
      COUNT: `die Anzahl der Datensätze mit ${k.kat} „${x}“`,
      SUM: `die Summe von ${k.zahl} bei ${k.kat} „${x}“`,
      AVG: `der Durchschnitt von ${k.zahl} bei ${k.kat} „${x}“`,
      MIN: `der kleinste Wert von ${k.zahl} bei ${k.kat} „${x}“`,
      MAX: `der größte Wert von ${k.zahl} bei ${k.kat} „${x}“`,
    };
    return {
      id: Q1_AGGR_WAEHLEN_ID,
      seed,
      format: "S",
      ...kopf(ORT_AGGREGAT),
      titel: "Die passende Abfrage mit Funktion",
      auftrag: `Gesucht ist ${gesucht[f]}. Welche Abfrage liefert das?`,
      tipps: [
        "Prüfe bei jeder Abfrage: Passt die Funktion zur Frage? Steht die richtige Spalte in der Klammer?",
        "Die Einschränkung auf einen Wert gehört in eine WHERE-Zeile. Ohne sie rechnet die Abfrage mit allen Zeilen.",
        "Streiche Abfragen durch, bei denen Funktion, Spalte oder Bedingung nicht zur Frage passen.",
      ],
      erklaerung: `Richtig ist ${aggAusdruck(f, k.zahl)} mit WHERE ${k.kat} = '${x}'. ${f} ${FUNKTION_WORT[f]}, WHERE beschränkt auf ${k.kat} „${x}“.`,
      reiz: tabelleAnzeige(d.kind),
      ...waehlen(z, [abfrageOk(korrekt), ...gewaehlt.map((m) => abfrageNein(m.sql, m.hinweis, m.fehlercode))]),
      hinweis: "Prüfe Funktion, Spalte in der Klammer und WHERE getrennt.",
    };
  }
}

/** K: Ergebnis mit GROUP BY eintragen */
export const Q1_AGGR_GRUPPE_ID = "q1-db-aggr-gruppe";

export function q1AggrGruppe(seed: number): AufgabeK {
  const z = zufall(seed);
  const w = z.pick(WELTEN);
  const k = w.kind;
  for (;;) {
    const d = baue(z, w, { n: z.int(6, 8) });
    const f = z.pick(["COUNT", "SUM", "MAX", "MIN"] as const);
    const ausdruck = aggAusdruck(f, k.zahl);
    const sql = `SELECT ${k.kat}, ${ausdruck}\nFROM ${k.tabelle}\nGROUP BY ${k.kat}\nORDER BY ${k.kat};`;
    const erg = zeilenVon(d.db, sql);
    if (erg.length < 2 || erg.length > 3) continue;
    return {
      id: Q1_AGGR_GRUPPE_ID,
      seed,
      format: "K",
      ...kopf(ORT_AGGREGAT),
      titel: "Ergebnis mit GROUP BY",
      auftrag: "Die Tabelle wird mit der Abfrage darunter abgefragt. Trage das Ergebnis in die Tabelle ein.",
      tipps: [
        `GROUP BY ${k.kat} bildet für jeden Wert von ${k.kat} eine Gruppe. Das Ergebnis hat eine Zeile je Gruppe.`,
        `Sortiere die Datensätze gedanklich nach ${k.kat} und rechne in jeder Gruppe für sich.`,
        f === "COUNT" ? "COUNT(*) zählt die Datensätze in der Gruppe." : f === "SUM" ? `SUM addiert in jeder Gruppe die Werte von ${k.zahl}.` : f === "MAX" ? `MAX sucht in jeder Gruppe den größten Wert von ${k.zahl}.` : `MIN sucht in jeder Gruppe den kleinsten Wert von ${k.zahl}.`,
      ],
      erklaerung: `Es gibt ${erg.length} Gruppen. In jeder Gruppe wird ${ausdruck} für sich berechnet, ORDER BY sortiert die Gruppen nach ${k.kat}.`,
      reiz: tabelleAnzeige(d.kind),
      zusatz: [{ art: "code", sprache: "sql", text: sql, markiert: [3] }],
      kopf: [k.kat, ausdruck],
      zeilen: erg.map((r): KZelle[] => [r[0], { erwartet: [r[1]], platzhalter: "Zahl" }]),
      unterschrift: "Ergebnis der Abfrage",
      hinweis: "Rechne jede Gruppe für sich: erst die Datensätze der Gruppe sammeln, dann die Funktion anwenden.",
    };
  }
}

/** S: Wonach gruppiert die Abfrage? */
export const Q1_AGGR_GRUPPIEREN_ID = "q1-db-aggr-gruppieren";

export function q1AggrGruppieren(seed: number): AufgabeS {
  const z = zufall(seed);
  const w = z.pick(WELTEN);
  const k = w.kind;
  const gruppe = z.pick([k.kat, k.kat, k.fk]);
  const f = z.pick(["COUNT", "SUM", "AVG", "MAX"] as const);
  const sql = `SELECT ${gruppe}, ${aggAusdruck(f, k.zahl)}\nFROM ${k.tabelle}\nGROUP BY ____;`;
  const ziel: Record<string, string> = {
    COUNT: `Es soll gezählt werden, wie viele Datensätze es je ${gruppe} gibt.`,
    SUM: `Es soll die Summe von ${k.zahl} je ${gruppe} berechnet werden.`,
    AVG: `Es soll der Durchschnitt von ${k.zahl} je ${gruppe} berechnet werden.`,
    MAX: `Es soll der größte Wert von ${k.zahl} je ${gruppe} gesucht werden.`,
  };
  const andere = [k.name, k.pk, k.zahl, ...[k.kat, k.fk].filter((c) => c !== gruppe)];
  const hinweisVon = (c: string): string =>
    c === k.kat || c === k.fk ? `Das gruppiert nach ${c}. Gefragt ist aber eine Zusammenfassung je ${gruppe}.` : `Nach ${c} zu gruppieren ergibt für fast jeden Datensatz eine eigene Gruppe. Es fehlt die Zusammenfassung je ${gruppe}.`;
  const falsche = z.auswahl(andere, 3);
  const optionen: Opt[] = [ok(gruppe), ...falsche.map((c) => nein(c, hinweisVon(c), "db-gruppe-falsch"))];
  return {
    id: Q1_AGGR_GRUPPIEREN_ID,
    seed,
    format: "S",
    ...kopf(ORT_AGGREGAT),
    titel: "Wonach wird gruppiert?",
    auftrag: `${ziel[f]} Was gehört hinter GROUP BY?`,
    tipps: [
      "GROUP BY bildet Gruppen: Alle Datensätze mit demselben Wert in der genannten Spalte kommen in eine Gruppe.",
      "Die Spalte hinter GROUP BY steht meist auch vorn hinter SELECT, damit man sieht, zu welcher Gruppe das Ergebnis gehört.",
      "Frage dich, nach welchem Merkmal die Aufgabe zusammenfassen will: „je …“ nennt es.",
    ],
    erklaerung: `„Je ${gruppe}“ heißt: eine Gruppe für jeden Wert von ${gruppe}. Darum steht GROUP BY ${gruppe}.`,
    reiz: sqlAnzeige(sql),
    ...waehlen(z, optionen),
    hinweis: "Das Wort „je“ in der Aufgabe nennt die Spalte, nach der gruppiert wird.",
  };
}

/** T: Aggregatfunktion mit Verbund und GROUP BY */
export const Q1_AGGR_VERBUND_ID = "q1-db-aggr-verbund";

export function q1AggrVerbund(seed: number): AufgabeT {
  const z = zufall(seed);
  const w = z.pick(WELTEN);
  const k = w.kind;
  const e = w.eltern;
  const d = baue(z, w, { n: z.int(5, 8) });
  const f = z.pick(["COUNT", "SUM", "MAX"] as const);
  const ausdruck = aggAusdruck(f, k.zahl);
  const sql = `SELECT ${e.bez}, ${ausdruck}\nFROM ${k.tabelle}, ${e.tabelle}\nWHERE ${k.tabelle}.${k.fk} = ${e.tabelle}.${e.pk}\nGROUP BY ${e.bez};`;
  const erg = zeilenVon(d.db, sql);
  const zeile = z.pick(erg);
  return {
    id: Q1_AGGR_VERBUND_ID,
    seed,
    format: "T",
    ...kopf(ORT_AGGREGAT),
    titel: "Verbund und Gruppen",
    auftrag: `Welche Zahl steht im Ergebnis in der Zeile mit ${e.bez} „${zeile[0]}“?`,
    tipps: [
      `Der Verbund setzt zu jedem Datensatz von ${k.tabelle} die passende Zeile von ${e.tabelle} dazu.`,
      `GROUP BY ${e.bez} sammelt dann alle Zeilen mit gleichem ${e.bez} in einer Gruppe. Suche die Gruppe „${zeile[0]}“.`,
      f === "COUNT" ? "Zähle die Datensätze dieser Gruppe." : f === "SUM" ? `Addiere die Werte von ${k.zahl} der Datensätze dieser Gruppe.` : `Suche den größten Wert von ${k.zahl} unter den Datensätzen dieser Gruppe.`,
    ],
    erklaerung: `Zur Gruppe „${zeile[0]}“ gehören alle Datensätze von ${k.tabelle}, deren ${k.fk} auf diesen Datensatz von ${e.tabelle} zeigt. ${ausdruck} ergibt ${zeile[1]}.`,
    reiz: [tabelleAnzeige(d.kind), tabelleAnzeige(d.eltern), sqlAnzeige(sql)],
    eingabe: zahlEingabe("Zahl im Ergebnis"),
    erwartet: [zeile[1]],
    hinweis: `Finde zuerst alle Datensätze von ${k.tabelle}, die zu „${zeile[0]}“ gehören, und rechne nur mit diesen.`,
  };
}


// ---------------------------------------------------------------------------------------------------------------------
// q1-2-7 DSGVO

const PERSONEN_ATTRIBUTE = ["Name", "Geburtsdatum", "Handynummer", "Mailadresse", "Wohnadresse"] as const;
const SACH_ATTRIBUTE = ["Kursname", "Raum", "Wochentag", "Kursgebühr"] as const;

/** S (mehrere): Welche Attribute sind personenbezogen? (Erarbeitung) */
export const Q1_DSGVO_PERSONEN_ID = "q1-db-dsgvo-personenbezogen";

export function q1DsgvoPersonen(seed: number): AufgabeS {
  const z = zufall(seed);
  const name = z.pick(NAMEN);
  const personen = z.auswahl(PERSONEN_ATTRIBUTE, 3);
  const sachen = z.auswahl(SACH_ATTRIBUTE, 2);
  const beispiel: Record<string, string> = {
    Name: name,
    Geburtsdatum: `${z.int(1, 28)}.${z.int(1, 12)}.${z.int(2008, 2013)}`,
    Handynummer: `0151 555 ${z.int(1000, 9999)}`,
    Mailadresse: `${name.toLowerCase()}@example.org`,
    Wohnadresse: `${z.pick(["Lindenweg", "Gartenstraße", "Ringstraße", "Bahnhofstraße"])} ${z.int(1, 40)}`,
    Kursname: z.pick(["Töpfern", "Chor", "Judo", "Schach"]),
    Raum: z.pick(["A12", "B3", "H1", "C7"]),
    Wochentag: z.pick(["Montag", "Dienstag", "Mittwoch", "Donnerstag"]),
    Kursgebühr: z.pick(["20 Euro", "35 Euro", "50 Euro"]),
  };
  const alle = z.mischen([...personen, ...sachen]);
  const optionen: Opt[] = alle.map((a) => (personen.includes(a as (typeof PERSONEN_ATTRIBUTE)[number]) ? ok(a) : nein(a, `${a} beschreibt den Kurs und sagt nichts über eine bestimmte Person. Es ist keine personenbezogene Angabe.`, "db-dsgvo-personenbezug")));
  return {
    id: Q1_DSGVO_PERSONEN_ID,
    seed,
    format: "S",
    ...kopf(ORT_DSGVO),
    titel: "Welche Daten sind personenbezogen?",
    auftrag: "Welche Attribute der Tabelle Anmeldung sind personenbezogene Daten? Wähle alle aus.",
    info: {
      titel: "Die DSGVO",
      absaetze: [
        "Die Datenschutz-Grundverordnung (DSGVO) schützt personenbezogene Daten. Das sind alle Angaben, die sich auf eine bestimmte Person beziehen oder sie erkennbar machen, zum Beispiel Name, Anschrift oder Geburtsdatum.",
        "Eine Datenbank mit solchen Daten muss sich an die Regeln der DSGVO halten. Das gilt auch für Vereine und Schulen.",
      ],
    },
    tipps: [
      "Personenbezogen ist eine Angabe, wenn man damit eine bestimmte Person erkennen oder erreichen kann.",
      "Frage bei jedem Attribut: Sagt es etwas über die Person oder nur über den Kurs?",
      "Mit Angaben, über die man jemanden anschreiben, anrufen oder erkennen kann, ist die Person bestimmbar.",
    ],
    erklaerung: `Personenbezogen sind ${personen.join(", ")}, denn sie führen zu einer bestimmten Person. ${sachen.join(" und ")} gehören zum Kurs.`,
    reiz: { art: "tabelle", kopf: alle, zeilen: [alle.map((a) => beispiel[a])], unterschrift: "Tabelle Anmeldung, ein Beispiel-Datensatz" },
    ...waehlen(z, optionen),
    hinweis: "Wähle die Angaben, mit denen man eine bestimmte Person erkennen oder erreichen kann.",
  };
}

const RECHTE = {
  Auskunft: { wort: "Recht auf Auskunft", def: "zu erfahren, welche Daten über einen gespeichert sind" },
  Berichtigung: { wort: "Recht auf Berichtigung", def: "falsche Daten korrigieren zu lassen" },
  Loeschung: { wort: "Recht auf Löschung", def: "gespeicherte Daten löschen zu lassen" },
  Uebertragbarkeit: { wort: "Recht auf Datenübertragbarkeit", def: "die eigenen Daten in einem gängigen Format zu erhalten und weiterzugeben" },
  Widerruf: { wort: "Widerruf der Einwilligung", def: "eine erteilte Zustimmung zurückzunehmen" },
} as const;
type Recht = keyof typeof RECHTE;

/** S: Welches Recht der betroffenen Person ist gemeint? */
export const Q1_DSGVO_RECHT_ID = "q1-db-dsgvo-recht";

export function q1DsgvoRecht(seed: number): AufgabeS {
  const z = zufall(seed);
  const n = z.pick(NAMEN);
  const szenen: Record<Recht, string[]> = {
    Auskunft: [`${n} fragt beim Verein nach, welche Daten zur eigenen Person gespeichert sind.`, `${n} möchte von der Bibliothek eine Übersicht aller gespeicherten Daten zur eigenen Person.`],
    Berichtigung: [`In der Datenbank steht bei ${n} eine veraltete Adresse. ${n} verlangt, sie zu korrigieren.`, `Der Name von ${n} ist in der Datenbank falsch geschrieben. ${n} verlangt eine Korrektur.`],
    Loeschung: [`${n} ist aus dem Verein ausgetreten und verlangt, die gespeicherten Daten zu löschen.`, `${n} hat das Konto gekündigt und verlangt, alle Daten dazu zu löschen.`],
    Uebertragbarkeit: [`${n} will die eigenen Daten in einem gängigen Dateiformat erhalten, um sie bei einem anderen Anbieter zu nutzen.`, `${n} wechselt den Anbieter und verlangt die eigenen Daten als Datei zur Mitnahme.`],
    Widerruf: [`${n} hatte der Veröffentlichung eines Fotos zugestimmt und nimmt die Zustimmung nun zurück.`, `${n} hatte zugestimmt, Werbemails zu bekommen, und möchte das nun nicht mehr.`],
  };
  const art = z.pick(Object.keys(RECHTE) as Recht[]);
  const andere = z.auswahl((Object.keys(RECHTE) as Recht[]).filter((r) => r !== art), 3);
  const optionen: Opt[] = [ok(RECHTE[art].wort), ...andere.map((r) => nein(RECHTE[r].wort, `${RECHTE[r].wort} bedeutet: ${RECHTE[r].def}. Der Fall hier ist ein anderer.`, "db-dsgvo-recht"))];
  return {
    id: Q1_DSGVO_RECHT_ID,
    seed,
    format: "S",
    ...kopf(ORT_DSGVO),
    titel: "Welches Recht ist gemeint?",
    auftrag: "Die DSGVO gibt Betroffenen Rechte. Welches Recht nutzt die Person in diesem Fall?",
    tipps: [
      "Überlege, was die Person von der Datenbank will: etwas wissen, etwas ändern, etwas löschen, etwas mitnehmen oder etwas zurücknehmen?",
      "Die Rechte tragen Namen wie Auskunft, Berichtigung, Löschung, Datenübertragbarkeit und Widerruf. Jedes beschreibt eine dieser Absichten.",
      "Suche das Recht, dessen Absicht genau zum Fall passt.",
    ],
    erklaerung: `${RECHTE[art].wort}: Gemeint ist, ${RECHTE[art].def}.`,
    reiz: text(szenen[art][z.int(0, 1)]),
    ...waehlen(z, optionen),
    hinweis: "Vergleiche, was die Person will, mit dem Sinn jedes Rechts.",
  };
}

const GRUNDSAETZE = {
  Zweckbindung: { def: "Daten dürfen nur für den Zweck verwendet werden, für den sie erhoben wurden.", szenen: ["Ein Verein erhebt Adressen für Einladungen und sagt das auch offen. Dann gibt er die Adressen an eine Firma für Werbung weiter.", "Eine Schule erhebt Handynummern für Notfälle und sagt das offen. Dann nutzt sie die Nummern für eine Umfrage eines Sponsors."] },
  Datenminimierung: { def: "Es werden nur die Daten erhoben, die für den Zweck wirklich nötig sind.", szenen: ["Zur Anmeldung beim Basteln fragt der Verein auch nach Religion und Augenfarbe.", "Für einen Bibliotheksausweis verlangt die Bibliothek das Einkommen der Eltern."] },
  Speicherbegrenzung: { def: "Daten werden nur so lange gespeichert, wie es für den Zweck nötig ist.", szenen: ["Die Daten ehemaliger Mitglieder bleiben auch nach zwanzig Jahren gespeichert.", "Die Schule hebt die Bewerbungen abgelehnter Bewerber für immer auf."] },
  Richtigkeit: { def: "Gespeicherte Daten müssen stimmen und bei Bedarf aktualisiert werden.", szenen: ["Die Datenbank enthält Adressen, die seit Jahren nicht mehr stimmen, und niemand korrigiert sie.", "Ein Tippfehler im Geburtsdatum bleibt jahrelang stehen, obwohl er gemeldet wurde."] },
  Vertraulichkeit: { def: "Daten müssen vor unbefugtem Zugriff und vor Verlust geschützt werden.", szenen: ["Die Mitgliederliste liegt ohne Passwort auf einem für alle offenen Laufwerk.", "Jeder Praktikant darf alle Gesundheitsdaten in der Datenbank ansehen."] },
  Transparenz: { def: "Betroffene müssen erfahren, was mit ihren Daten geschieht.", szenen: ["Der Verein sagt seinen Mitgliedern nicht, wofür er ihre Daten verwendet.", "Eine App sammelt Daten, ohne dass jemand erfährt, wer sie bekommt."] },
} as const;
type Grundsatz = keyof typeof GRUNDSAETZE;
const GRUNDSATZ_WORT: Record<Grundsatz, string> = {
  Zweckbindung: "Zweckbindung",
  Datenminimierung: "Datenminimierung",
  Speicherbegrenzung: "Speicherbegrenzung",
  Richtigkeit: "Richtigkeit",
  Vertraulichkeit: "Integrität und Vertraulichkeit",
  Transparenz: "Transparenz",
};

/** S: Gegen welchen Grundsatz verstößt dieser Fall? */
export const Q1_DSGVO_GRUNDSATZ_ID = "q1-db-dsgvo-grundsatz";

export function q1DsgvoGrundsatz(seed: number): AufgabeS {
  const z = zufall(seed);
  const alle = Object.keys(GRUNDSAETZE) as Grundsatz[];
  const art = z.pick(alle);
  const andere = z.auswahl(alle.filter((g) => g !== art), 3);
  const optionen: Opt[] = [ok(GRUNDSATZ_WORT[art]), ...andere.map((g) => nein(GRUNDSATZ_WORT[g], `${GRUNDSATZ_WORT[g]} heißt: ${GRUNDSAETZE[g].def} Das ist hier nicht verletzt.`, "db-dsgvo-grundsatz"))];
  return {
    id: Q1_DSGVO_GRUNDSATZ_ID,
    seed,
    format: "S",
    ...kopf(ORT_DSGVO),
    titel: "Gegen welchen Grundsatz verstößt der Fall?",
    auftrag: "Bei der Datenbank läuft etwas schief. Gegen welchen Grundsatz der DSGVO wird verstoßen?",
    tipps: [
      "Frage dich: Was passiert mit den Daten? Werden zu viele erhoben, zu lange aufbewahrt, falsch genutzt, schlecht geschützt oder falsch gespeichert?",
      "Die Grundsätze beschreiben, wie mit Daten umzugehen ist. Jeder betrifft eine dieser Fragen.",
      "Suche den Grundsatz, dessen Regel im Fall gebrochen wird.",
    ],
    erklaerung: `Hier wird gegen den Grundsatz der ${GRUNDSATZ_WORT[art]} verstoßen. ${GRUNDSAETZE[art].def}`,
    reiz: text(GRUNDSAETZE[art].szenen[z.int(0, 1)]),
    ...waehlen(z, optionen),
    hinweis: "Vergleiche den Fall mit der Regel jedes Grundsatzes.",
  };
}

const MINIMIERUNG = [
  { zweck: "den Mitgliedsbeitrag per Lastschrift einziehen", noetig: ["Name", "IBAN"], unnoetig: ["Religion", "Schuhgröße", "Lieblingsessen", "Augenfarbe"] },
  { zweck: "zum Training per E-Mail mit persönlicher Anrede einladen", noetig: ["Name", "Mailadresse"], unnoetig: ["IBAN", "Religion", "Schuhgröße", "Augenfarbe"] },
  { zweck: "die Mannschaften nach Alter einteilen", noetig: ["Name", "Geburtsdatum"], unnoetig: ["IBAN", "Mailadresse", "Religion", "Schuhgröße"] },
] as const;

/** K: Datenminimierung: Welche Angaben braucht der Verein? */
export const Q1_DSGVO_MINIMIERUNG_ID = "q1-db-dsgvo-minimierung";

export function q1DsgvoMinimierung(seed: number): AufgabeK {
  const z = zufall(seed);
  const m = z.pick(MINIMIERUNG);
  const nein3 = z.auswahl(m.unnoetig, 3);
  const reihen = z.mischen([...m.noetig.map((a) => ({ a, ja: true })), ...nein3.map((a) => ({ a, ja: false }))]);
  return {
    id: Q1_DSGVO_MINIMIERUNG_ID,
    seed,
    format: "K",
    ...kopf(ORT_DSGVO),
    titel: "Nur nötige Daten speichern",
    auftrag: `Der Verein will ${m.zweck}. Welche Angaben braucht er dafür wirklich? Schreibe ja oder nein.`,
    regel: {
      titel: "Datenminimierung",
      schritte: ["Es dürfen nur Daten gespeichert werden, die für den Zweck nötig sind.", "Frage bei jeder Angabe: Geht der Zweck auch ohne sie?", "Geht er ohne sie, ist sie nicht nötig."],
    },
    tipps: [
      "Der Zweck steht fest. Nur was dafür nötig ist, darf gespeichert werden.",
      "Prüfe jede Angabe einzeln und frage: Könnte der Verein den Zweck auch ohne sie erreichen?",
      "Angaben, die für den Zweck keine Rolle spielen, bekommen ein nein.",
    ],
    erklaerung: `Für diesen Zweck sind ${m.noetig.join(" und ")} nötig. ${nein3.join(", ")} spielen keine Rolle und dürfen nicht abgefragt werden, sonst verstößt der Verein gegen die Datenminimierung.`,
    kopf: ["Angabe", "Nötig?"],
    zeilen: reihen.map((r): KZelle[] => [r.a, { erwartet: [r.ja ? "ja" : "nein"], platzhalter: "ja oder nein" }]),
    hinweis: "Nötig ist nur, was der Zweck wirklich verlangt.",
  };
}

const WAHR = [
  { s: "Personenbezogene Daten dürfen nur für einen festgelegten Zweck erhoben werden.", h: "" },
  { s: "Betroffene Personen dürfen erfahren, welche Daten über sie gespeichert sind.", h: "" },
  { s: "Betroffene Personen können verlangen, dass falsche Daten berichtigt werden.", h: "" },
  { s: "Daten sollen nur so lange gespeichert werden, wie es für den Zweck nötig ist.", h: "" },
  { s: "Für die Verarbeitung personenbezogener Daten braucht man eine Rechtsgrundlage, zum Beispiel eine Einwilligung.", h: "" },
];
const FALSCH = [
  { s: "Mit einer Einwilligung dürfen Daten beliebig an Dritte weitergegeben werden.", h: "Die Einwilligung gilt nur für den Zweck, dem zugestimmt wurde." },
  { s: "Die DSGVO gilt nur für große Firmen, nicht für Vereine.", h: "Die DSGVO gilt für alle, die personenbezogene Daten verarbeiten, auch für Vereine und Schulen." },
  { s: "Daten dürfen vorsorglich unbegrenzt aufbewahrt werden.", h: "Daten müssen gelöscht werden, wenn sie für den Zweck nicht mehr gebraucht werden." },
  { s: "Eine erteilte Einwilligung kann nie zurückgenommen werden.", h: "Eine Einwilligung kann jederzeit widerrufen werden." },
  { s: "Namen und Adressen in einer Datenbank sind keine personenbezogenen Daten.", h: "Name und Adresse beziehen sich auf eine bestimmte Person und sind personenbezogen." },
];

/** S (mehrere): Welche Aussagen zur DSGVO stimmen? */
export const Q1_DSGVO_AUSSAGEN_ID = "q1-db-dsgvo-aussagen";

export function q1DsgvoAussagen(seed: number): AufgabeS {
  const z = zufall(seed);
  const t = z.int(2, 3);
  const wahr = z.auswahl(WAHR, t);
  const falsch = z.auswahl(FALSCH, 5 - t);
  const optionen: Opt[] = [...wahr.map((x) => ok(x.s)), ...falsch.map((x) => nein(x.s, x.h, "db-dsgvo-aussage"))];
  return {
    id: Q1_DSGVO_AUSSAGEN_ID,
    seed,
    format: "S",
    ...kopf(ORT_DSGVO),
    titel: "Welche Aussagen zur DSGVO stimmen?",
    auftrag: "Welche Aussagen zum Datenschutz in Datenbanken stimmen? Wähle alle richtigen aus.",
    tipps: [
      "Prüfe jede Aussage einzeln.",
      "Die DSGVO schützt Personen: Sie sollen wissen, was gespeichert ist, und mitbestimmen können, was damit geschieht.",
      "Aussagen mit „beliebig“, „nie“ oder „unbegrenzt“ sind in der DSGVO meist falsch.",
    ],
    erklaerung: `Richtig sind: ${wahr.map((x) => x.s).join(" ")}`,
    reiz: text("Datenschutz in Datenbanken"),
    ohneBuehne: true,
    ...waehlen(z, optionen),
    hinweis: "Die DSGVO setzt Grenzen: Zweck, Dauer und Rechte der Betroffenen.",
  };
}

/** T: Löschfrist anwenden */
export const Q1_DSGVO_LOESCHFRIST_ID = "q1-db-dsgvo-loeschfrist";

export function q1DsgvoLoeschfrist(seed: number): AufgabeT {
  const z = zufall(seed);
  for (;;) {
    const n = z.int(6, 8);
    const namen = z.auswahl(NAMEN, n);
    const rows: SqlValue[][] = namen.map((name, i) => [100 + i + 1, name, z.int(2018, 2025)]);
    const g = z.int(2020, 2023);
    const treffer = rows.filter((r) => (r[2] as number) <= g).length;
    if (treffer < 1 || treffer > n - 2) continue;
    const t: SqlTable = { name: "Mitglied", columns: ["MitgliedID", "Name", "Austritt"], rows };
    const sql = `DELETE FROM Mitglied\nWHERE Austritt <= ${g};`;
    return {
      id: Q1_DSGVO_LOESCHFRIST_ID,
      seed,
      format: "T",
      ...kopf(ORT_DSGVO),
      titel: "Löschfrist anwenden",
      auftrag: "Daten ausgetretener Mitglieder dürfen nicht ewig gespeichert werden. Wie viele Datensätze löscht diese Anweisung?",
      tipps: [
        "Die Bedingung hinter WHERE entscheidet, welche Datensätze gelöscht werden.",
        "Das Zeichen <= heißt kleiner oder gleich. Das genannte Jahr selbst gehört also dazu.",
        "Prüfe jede Zeile der Tabelle und zähle die, bei denen die Bedingung stimmt.",
      ],
      erklaerung: `Gelöscht werden alle Datensätze mit Austritt im Jahr ${g} oder früher. Das sind ${treffer}. So wird die Speicherbegrenzung der DSGVO umgesetzt: Daten bleiben nicht länger, als es nötig ist.`,
      reiz: [tabelleAnzeige(t), sqlAnzeige(sql)],
      eingabe: zahlEingabe("Anzahl der Datensätze"),
      erwartet: [String(treffer)],
      hinweis: "Prüfe für jede Zeile, ob das Austrittsjahr höchstens so groß ist wie die Grenze.",
    };
  }
}

/** S: Wie löscht man genau einen Datensatz? */
export const Q1_DSGVO_LOESCHEN_ID = "q1-db-dsgvo-loeschen";

export function q1DsgvoLoeschen(seed: number): AufgabeS {
  const z = zufall(seed);
  const w = z.pick(WELTEN);
  const k = w.kind;
  const d = baue(z, w, { n: z.int(5, 8), doppelterName: true });
  const t = ohneFk(d);
  const [i, j] = d.dup!;
  const ziel = z.int(0, 1) === 0 ? i : j;
  const anderer = ziel === i ? j : i;
  const name = str(t.rows[i][1]);
  const id = str(t.rows[ziel][0]);
  const optionen: Opt[] = [
    abfrageOk(`DELETE FROM ${k.tabelle}\nWHERE ${k.pk} = ${id};`),
    abfrageNein(`DELETE FROM ${k.tabelle}\nWHERE ${k.name} = '${name}';`, "Das löscht beide Datensätze mit diesem Namen, auch den der anderen Person.", "db-loeschen-name"),
    abfrageNein(`DELETE FROM ${k.tabelle};`, "Ohne WHERE werden alle Datensätze der Tabelle gelöscht.", "db-loeschen-alles"),
    abfrageNein(`DELETE FROM ${k.tabelle}\nWHERE ${k.pk} = ${str(t.rows[anderer][0])};`, "Diese Nummer gehört zum anderen Datensatz mit demselben Namen. Es würde der falsche gelöscht.", "db-loeschen-falsche-id"),
  ];
  return {
    id: Q1_DSGVO_LOESCHEN_ID,
    seed,
    format: "S",
    ...kopf(ORT_DSGVO),
    titel: "Genau einen Datensatz löschen",
    auftrag: `Eine Person verlangt die Löschung ihrer Daten (${k.pk} ${id}). Zwei Datensätze heißen „${name}“. Welche Anweisung löscht nur den richtigen?`,
    tipps: [
      "DELETE FROM löscht Datensätze. WHERE bestimmt, welche. Ohne WHERE werden alle gelöscht.",
      "Beide Datensätze haben denselben Namen. Welche Spalte unterscheidet sie sicher?",
      "Der Primärschlüssel ist bei jedem Datensatz anders. Benutze die Nummer der betroffenen Person.",
    ],
    erklaerung: `Der Primärschlüssel ${k.pk} unterscheidet die beiden Datensätze sicher. Mit WHERE ${k.pk} = ${id} wird genau der Datensatz der betroffenen Person gelöscht.`,
    reiz: tabelleAnzeige(t, [[i, 1], [j, 1]]),
    ...waehlen(z, optionen),
    hinweis: "Wähle die Bedingung, die genau einen Datensatz trifft, und zwar den richtigen.",
  };
}

// ---------------------------------------------------------------------------------------------------------------------

export const Q1_2_EINTRAEGE: readonly Katalogeintrag[] = [
  // q1-2-1 Begriffe
  eintrag(ORT_BEGRIFFE, { id: Q1_TABELLENTEILE_ID, format: "S", titel: "Wie heißt der markierte Teil?", generator: q1Tabellenteil }),
  eintrag(ORT_BEGRIFFE, { id: Q1_ZAEHLEN_BEGRIFFE_ID, format: "T", titel: "Datensätze, Attribute und Werte zählen", generator: q1BegriffeZaehlen }),
  eintrag(ORT_BEGRIFFE, { id: Q1_WERT_LESEN_ID, format: "T", titel: "Attributwerte ablesen", generator: q1WertLesen }),
  eintrag(ORT_BEGRIFFE, { id: Q1_BEGRIFFE_TABELLE_ID, format: "K", titel: "Begriffe zuordnen", generator: q1BegriffeZuordnen }),
  eintrag(ORT_BEGRIFFE, { id: Q1_AUSSAGEN_TABELLE_ID, format: "S", titel: "Welche Aussagen stimmen?", generator: q1AussagenTabelle }),
  eintrag(ORT_BEGRIFFE, { id: Q1_EBENEN_ID, format: "O", titel: "Was enthält was?", generator: q1Ebenen }),
  // q1-2-2 Schlüssel
  eintrag(ORT_SCHLUESSEL, { id: Q1_PK_WAEHLEN_ID, format: "S", titel: "Welches Attribut ist der Primärschlüssel?", generator: q1PkWaehlen }),
  eintrag(ORT_SCHLUESSEL, { id: Q1_PK_EINDEUTIG_ID, format: "K", titel: "Doppelte Werte suchen", generator: q1PkEindeutig }),
  eintrag(ORT_SCHLUESSEL, { id: Q1_DOPPELTER_NAME_ID, format: "S", titel: "Zweimal derselbe Name", generator: q1DoppelterName }),
  eintrag(ORT_SCHLUESSEL, { id: Q1_SCHLUESSEL_ROLLEN_ID, format: "K", titel: "Primär- oder Fremdschlüssel?", generator: q1SchluesselRollen }),
  eintrag(ORT_SCHLUESSEL, { id: Q1_FK_NACHSCHLAGEN_ID, format: "T", titel: "Über den Schlüssel nachschlagen", generator: q1FkNachschlagen }),
  eintrag(ORT_SCHLUESSEL, { id: Q1_BEZIEHUNG_ID, format: "S", titel: "Wo steht der Fremdschlüssel?", generator: q1Beziehung }),
  eintrag(ORT_SCHLUESSEL, { id: Q1_FK_GUELTIG_ID, format: "S", titel: "Welcher Fremdschlüsselwert ist möglich?", generator: q1FkGueltig }),
  // q1-2-3 Anomalien und Redundanz
  eintrag(ORT_ANOMALIEN, { id: Q1_REDUNDANZ_ID, format: "S", titel: "Dieselbe Angabe mehrfach", generator: q1RedundanzErkennen }),
  eintrag(ORT_ANOMALIEN, { id: Q1_AENDERUNG_ZAEHLEN_ID, format: "T", titel: "Eine Angabe ändern", generator: q1AenderungZaehlen }),
  eintrag(ORT_ANOMALIEN, { id: Q1_ANOMALIE_ART_ID, format: "S", titel: "Welche Anomalie ist das?", generator: q1AnomalieArt }),
  eintrag(ORT_ANOMALIEN, { id: Q1_ANOMALIE_SATZ_ID, format: "S", titel: "Anomalie beschreiben", generator: q1AnomalieSatz }),
  eintrag(ORT_ANOMALIEN, { id: Q1_ZERLEGEN_ID, format: "S", titel: "Tabelle aufteilen", generator: q1SchemaZerlegen }),
  eintrag(ORT_ANOMALIEN, { id: Q1_ZERLEGEN_REIHENFOLGE_ID, format: "O", titel: "Eine Tabelle aufteilen", generator: q1ZerlegenReihenfolge }),
  // q1-2-4 SQL lesen und schreiben
  eintrag(ORT_SQL, { id: Q1_SQL_SPALTEN_ID, format: "S", titel: "Welche Spalten liefert die Abfrage?", generator: q1SqlSpalten }),
  eintrag(ORT_SQL, { id: Q1_SQL_ZAEHLEN_ID, format: "T", titel: "Wie viele Zeilen liefert die Abfrage?", generator: q1SqlZeilenZaehlen }),
  eintrag(ORT_SQL, { id: Q1_SQL_WERTE_ID, format: "S", titel: "Welche Werte liefert die Abfrage?", generator: q1SqlWerte }),
  eintrag(ORT_SQL, { id: Q1_SQL_ERGEBNIS_ID, format: "K", titel: "Ergebnistabelle ausfüllen", generator: q1SqlErgebnis }),
  eintrag(ORT_SQL, { id: Q1_SQL_KLAUSEL_ID, format: "T", titel: "Die Lücke in der Abfrage füllen", generator: q1SqlKlausel }),
  eintrag(ORT_SQL, { id: Q1_SQL_ORDNEN_ID, format: "O", titel: "Die Abfrage zusammensetzen", generator: q1SqlOrdnen }),
  eintrag(ORT_SQL, { id: Q1_SQL_WAEHLEN_ID, format: "S", titel: "Die passende Abfrage wählen", generator: q1SqlWaehlen }),
  // q1-2-5 Verbund
  eintrag(ORT_VERBUND, { id: Q1_VERBUND_BEDINGUNG_ID, format: "S", titel: "Die Verbundbedingung wählen", generator: q1VerbundBedingung }),
  eintrag(ORT_VERBUND, { id: Q1_VERBUND_ZEILEN_ID, format: "T", titel: "Wie viele Zeilen liefert der Verbund?", generator: q1VerbundZeilen }),
  eintrag(ORT_VERBUND, { id: Q1_VERBUND_NACHSCHLAGEN_ID, format: "K", titel: "Den Verbund von Hand ausführen", generator: q1VerbundNachschlagen }),
  eintrag(ORT_VERBUND, { id: Q1_VERBUND_KREUZ_ID, format: "T", titel: "Verbund ohne Bedingung", generator: q1VerbundKreuz }),
  eintrag(ORT_VERBUND, { id: Q1_VERBUND_ORDNEN_ID, format: "O", titel: "Die Verbundabfrage zusammensetzen", generator: q1VerbundOrdnen }),
  eintrag(ORT_VERBUND, { id: Q1_VERBUND_WAEHLEN_ID, format: "S", titel: "Die passende Verbundabfrage", generator: q1VerbundWaehlen }),
  // q1-2-6 Aggregatfunktionen
  eintrag(ORT_AGGREGAT, { id: Q1_AGGR_FUNKTION_ID, format: "S", titel: "Welche Funktion passt?", generator: q1AggrFunktion }),
  eintrag(ORT_AGGREGAT, { id: Q1_AGGR_ERGEBNIS_ID, format: "T", titel: "Ergebnis mit einer Funktion", generator: q1AggrErgebnis }),
  eintrag(ORT_AGGREGAT, { id: Q1_AGGR_TABELLE_ID, format: "K", titel: "Fünf Funktionen im Vergleich", generator: q1AggrTabelle }),
  eintrag(ORT_AGGREGAT, { id: Q1_AGGR_WAEHLEN_ID, format: "S", titel: "Die passende Abfrage mit Funktion", generator: q1AggrWaehlen }),
  eintrag(ORT_AGGREGAT, { id: Q1_AGGR_GRUPPIEREN_ID, format: "S", titel: "Wonach wird gruppiert?", generator: q1AggrGruppieren }),
  eintrag(ORT_AGGREGAT, { id: Q1_AGGR_GRUPPE_ID, format: "K", titel: "Ergebnis mit GROUP BY", generator: q1AggrGruppe }),
  eintrag(ORT_AGGREGAT, { id: Q1_AGGR_VERBUND_ID, format: "T", titel: "Verbund und Gruppen", generator: q1AggrVerbund }),
  // q1-2-7 DSGVO
  eintrag(ORT_DSGVO, { id: Q1_DSGVO_PERSONEN_ID, format: "S", titel: "Welche Daten sind personenbezogen?", generator: q1DsgvoPersonen }),
  eintrag(ORT_DSGVO, { id: Q1_DSGVO_RECHT_ID, format: "S", titel: "Welches Recht ist gemeint?", generator: q1DsgvoRecht }),
  eintrag(ORT_DSGVO, { id: Q1_DSGVO_GRUNDSATZ_ID, format: "S", titel: "Gegen welchen Grundsatz verstößt der Fall?", generator: q1DsgvoGrundsatz }),
  eintrag(ORT_DSGVO, { id: Q1_DSGVO_MINIMIERUNG_ID, format: "K", titel: "Nur nötige Daten speichern", generator: q1DsgvoMinimierung }),
  eintrag(ORT_DSGVO, { id: Q1_DSGVO_AUSSAGEN_ID, format: "S", titel: "Welche Aussagen zur DSGVO stimmen?", generator: q1DsgvoAussagen }),
  eintrag(ORT_DSGVO, { id: Q1_DSGVO_LOESCHFRIST_ID, format: "T", titel: "Löschfrist anwenden", generator: q1DsgvoLoeschfrist }),
  eintrag(ORT_DSGVO, { id: Q1_DSGVO_LOESCHEN_ID, format: "S", titel: "Genau einen Datensatz löschen", generator: q1DsgvoLoeschen }),
];
