/**
 * Q1, Kapitel 1 Datenanalyse und KI (Unterkapitel q1-1-1 Daten strukturieren, q1-1-2 Filtern und sortieren, q1-1-3 Diagramme,
 * q1-1-4 Perzeptron, q1-1-5 Einfache KI-Verfahren, q1-1-6 Chancen und Risiken). Hilfen und ein Beispiel: hilfen.ts.
 *
 * Aufbau jedes Unterkapitels: zuerst eine Erarbeitung (Info-Kasten und eine leichte Frage), danach geführt vor frei.
 * Daten stehen als Tabelle (Anzeige „tabelle“), Diagramme als Anzeige „diagramm“, Perzeptron und Entscheidungsbaum als „graph“.
 * Was sich berechnen lässt (gefilterte Zeilen, Summen, Abstände, Ausgaben des Perzeptrons, Wege im Baum, Anteile), berechnen die
 * Generatoren selbst; nichts davon steht fest im Text. Personennamen stammen aus packages/kern/src/content/names.ts.
 */
import type { Anzeige, AufgabeK, AufgabeO, AufgabeS, AufgabeT, AufgabeZ, GraphKante, GraphKnoten, KZelle } from "../aufgaben";
import type { Katalogeintrag } from "../katalog";
import { zufall, type Zufall } from "../zufall";
import { eintrag, kopf } from "./hilfen";

const ORT_STRUKTUR = "q1-1-1";
const ORT_FILTER = "q1-1-2";
const ORT_DIAGRAMM = "q1-1-3";
const ORT_PERZEPTRON = "q1-1-4";
const ORT_VERFAHREN = "q1-1-5";
const ORT_RISIKEN = "q1-1-6";

// ---------------------------------------------------------------------------------------------------------------------
// Gemeinsame Hilfen

const text = (t: string): Anzeige => ({ art: "text", text: t });
const tab = (kopfZeile: readonly string[], zeilen: readonly (readonly string[])[], hervor?: readonly (readonly [number, number])[]): Anzeige => ({
  art: "tabelle",
  kopf: kopfZeile,
  zeilen,
  ...(hervor ? { hervor } : {}),
});

type Opt = { text: string; richtig: true } | { text: string; richtig?: false; hinweis: string; fehlercode: string };
const ok = (t: string): Opt => ({ text: t, richtig: true });
const nein = (t: string, hinweis: string, fehlercode: string): Opt => ({ text: t, hinweis, fehlercode });

/** Optionen mischen, ids vergeben; mehrere richtige Optionen ergeben eine Mehrfachauswahl */
function waehlen(z: Zufall, liste: readonly Opt[]): Pick<AufgabeS, "optionen" | "richtig" | "richtigMehrere"> {
  const gemischt = z.mischen(liste);
  const optionen = gemischt.map((o, i) => ({ id: `o${i}`, anzeige: text(o.text), text: o.text, ...(o.richtig ? {} : { hinweis: o.hinweis, fehlercode: o.fehlercode }) }));
  const ids = optionen.filter((_, i) => gemischt[i].richtig).map((o) => o.id);
  return { optionen, richtig: ids[0], ...(ids.length > 1 ? { richtigMehrere: ids } : {}) };
}

/** Elemente gemischt, nie schon in der Ausgangsreihenfolge */
function nichtSortiert<T>(z: Zufall, liste: readonly T[]): T[] {
  let m = z.mischen(liste);
  while (liste.length > 1 && m.every((x, i) => x === liste[i])) m = z.mischen(liste);
  return m;
}

/** Wie `z.auswahl`, aber die Elemente behalten die Reihenfolge der Liste */
const teilmenge = <T,>(z: Zufall, liste: readonly T[], anzahl: number): T[] => {
  const gewaehlt = z.auswahl(liste, anzahl);
  return liste.filter((x) => gewaehlt.includes(x));
};

const zahlEingabe = (label: string) => ({ label, platzhalter: "Zahl", art: "zahl" }) as const;
const textEingabe = (label: string, platzhalter: string) => ({ label, platzhalter, art: "text" }) as const;
/** Eingabezelle mit allen erlaubten Schreibweisen */
const feld = (erwartet: readonly string[], platzhalter?: string): KZelle => ({ erwartet, ...(platzhalter ? { platzhalter } : {}) });
/** Ganze Zahl als Eingabezelle (negative Zahlen auch mit Minuszeichen „−“) */
const ganz = (n: number, platzhalter = "Zahl"): KZelle => feld(n < 0 ? [String(n), String(n).replace("-", "−")] : [String(n)], platzhalter);
const mal = (a: number, b: number) => `${a} · ${b}`;

const NAMEN = [
  "Lea", "Mia", "Emma", "Hanna", "Mila", "Ida", "Lina", "Sophie", "Nele", "Zoe", "Ella", "Greta",
  "Tim", "Ole", "Finn", "Jonas", "Paul", "Noah", "Ben", "Milan", "Luca", "Emil", "Elias", "Anton", "Theo", "Leon",
] as const;
const KLASSEN = ["5a", "5b", "6a", "6c", "7a", "7b", "7d", "8a", "8c", "9b", "9d", "10a"] as const;
const FAECHER = ["Kunst", "Sport", "Musik", "Mathe", "Biologie", "Deutsch", "Informatik", "Englisch"] as const;
const VERKEHRSMITTEL = ["Bus", "Fahrrad", "Bahn", "Auto", "Roller"] as const;
const TAGE = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"] as const;

// =====================================================================================================================
// q1-1-1 · Daten strukturieren

const STRUKTUR_BEGRIFFE = { wert: "ein Wert", datensatz: "ein Datensatz", attribut: "ein Attribut" } as const;
const STRUKTUR_BESCHREIBUNG = { wert: "eine einzelne Zelle", datensatz: "eine ganze Zeile", attribut: "eine ganze Spalte" } as const;

/** Schulumfrage: Name plus Eigenschaften, jede Zelle ein Wert */
function umfrage(z: Zufall, zeilen: number, spalten: number): { kopf: string[]; zeilen: string[][] } {
  const namen = z.auswahl(NAMEN, zeilen);
  const eigenschaften: { titel: string; wert: () => string }[] = [
    { titel: "Klasse", wert: () => z.pick(KLASSEN) },
    { titel: "Lieblingsfach", wert: () => z.pick(FAECHER) },
    { titel: "Verkehrsmittel", wert: () => z.pick(VERKEHRSMITTEL) },
    { titel: "Fahrzeit in min", wert: () => String(z.int(5, 45)) },
    { titel: "Geschwister", wert: () => String(z.int(0, 3)) },
  ];
  const gewaehlt = teilmenge(z, eigenschaften, spalten - 1);
  return { kopf: ["Name", ...gewaehlt.map((e) => e.titel)], zeilen: namen.map((n) => [n, ...gewaehlt.map((e) => e.wert())]) };
}

export const Q1_STRUKTUR_BEGRIFFE_ID = "q1-daten-begriffe";
export const Q1_STRUKTUR_ZAEHLEN_ID = "q1-daten-zaehlen";
export const Q1_STRUKTUR_NOTIZ_ID = "q1-daten-notiz";
export const Q1_STRUKTUR_PROBLEM_ID = "q1-daten-problem";
export const Q1_STRUKTUR_SCHLUESSEL_ID = "q1-daten-schluessel";
export const Q1_STRUKTUR_TYPEN_ID = "q1-daten-typen";

/** S (Erarbeitung): Der markierte Teil einer Tabelle ist ein Wert, ein Datensatz oder ein Attribut */
export function q1DatenBegriffe(seed: number): AufgabeS {
  const z = zufall(seed);
  const t = umfrage(z, z.int(4, 6), z.int(3, 4));
  const modus = z.pick(["wert", "datensatz", "attribut"] as const);
  const r = z.int(0, t.zeilen.length - 1);
  const c = z.int(0, t.kopf.length - 1);
  const hervor: [number, number][] =
    modus === "wert" ? [[r, c]] : modus === "datensatz" ? t.kopf.map((_, s) => [r, s] as [number, number]) : t.zeilen.map((_, zeile) => [zeile, c] as [number, number]);
  const optionen: Opt[] = [
    ok(STRUKTUR_BEGRIFFE[modus]),
    ...(["wert", "datensatz", "attribut"] as const)
      .filter((m) => m !== modus)
      .map((m) => nein(STRUKTUR_BEGRIFFE[m], `${m === "wert" ? "Ein Wert" : m === "datensatz" ? "Ein Datensatz" : "Ein Attribut"} ist ${STRUKTUR_BESCHREIBUNG[m]}. Markiert ist hier ${STRUKTUR_BESCHREIBUNG[modus]}.`, "da-begriff-vertauscht")),
    nein("eine ganze Tabelle", "Die Tabelle ist das Ganze. Markiert ist nur ein Teil davon.", "da-begriff-tabelle"),
  ];
  return {
    id: Q1_STRUKTUR_BEGRIFFE_ID,
    seed,
    format: "S",
    ...kopf(ORT_STRUKTUR),
    titel: "Datensatz, Attribut, Wert",
    auftrag: "In der Tabelle ist ein Teil dick umrandet. Wie heißt dieser Teil?",
    info: {
      titel: "Daten in einer Tabelle",
      absaetze: [
        "Eine Tabelle ordnet Daten. Jede Zeile ist ein Datensatz: Sie beschreibt eine Person oder ein Ding vollständig.",
        "Jede Spalte ist ein Attribut, also eine Eigenschaft wie Klasse oder Lieblingsfach. Wo sich Zeile und Spalte kreuzen, steht ein Wert.",
      ],
      anzeige: tab(["Name", "Klasse", "Lieblingsfach"], [["Lea", "7a", "Kunst"], ["Tim", "7b", "Sport"]], [[1, 2]]),
    },
    tipps: [
      "Sieh dir an, wie viele Zellen dick umrandet sind und wie sie liegen.",
      "Eine einzelne Zelle ist etwas anderes als eine ganze Zeile oder eine ganze Spalte.",
      "Die Zeile beschreibt eine Person, die Spalte eine Eigenschaft für alle Personen.",
    ],
    erklaerung: `Markiert ist ${STRUKTUR_BESCHREIBUNG[modus]}. Das heißt ${STRUKTUR_BEGRIFFE[modus]}.\nEine Zeile ist ein Datensatz, eine Spalte ist ein Attribut, und eine einzelne Zelle enthält einen Wert.`,
    reiz: tab(t.kopf, t.zeilen, hervor),
    ...waehlen(z, optionen),
    hinweis: "Zähle, wie viele Zellen markiert sind und ob sie nebeneinander oder untereinander liegen.",
  };
}

/** T: Datensätze, Attribute oder Werte einer Tabelle zählen */
export function q1DatenZaehlen(seed: number): AufgabeT {
  const z = zufall(seed);
  const zeilen = z.int(4, 8);
  const spalten = z.int(3, 5);
  const t = umfrage(z, zeilen, spalten);
  const frage = z.pick(["datensaetze", "attribute", "werte"] as const);
  const antwort = frage === "datensaetze" ? zeilen : frage === "attribute" ? spalten : zeilen * spalten;
  const auftrag =
    frage === "datensaetze"
      ? "Wie viele Datensätze enthält die Tabelle? Die Kopfzeile ist kein Datensatz."
      : frage === "attribute"
        ? "Wie viele Attribute hat jeder Datensatz dieser Tabelle?"
        : "Wie viele Werte stehen insgesamt in der Tabelle? Die Kopfzeile zählt nicht.";
  return {
    id: Q1_STRUKTUR_ZAEHLEN_ID,
    seed,
    format: "T",
    ...kopf(ORT_STRUKTUR),
    titel: "Datensätze und Attribute zählen",
    auftrag,
    tipps: [
      "Ein Datensatz ist eine Zeile, ein Attribut ist eine Spalte. Die Kopfzeile nennt nur die Attribute.",
      frage === "werte" ? "Jede Zelle unter der Kopfzeile enthält genau einen Wert. Rechne Zeilen mal Spalten." : "Zähle sorgfältig: einmal die Zeilen unter der Kopfzeile, einmal die Spalten.",
      frage === "datensaetze" ? "Jede Person steht in genau einer Zeile." : frage === "attribute" ? "Die Spalte „Name“ ist auch ein Attribut." : "Du kannst auch alle Zellen einzeln zählen und so prüfen.",
    ],
    erklaerung:
      frage === "werte"
        ? `Die Tabelle hat ${zeilen} Datensätze und ${spalten} Attribute. Jeder Datensatz hat zu jedem Attribut einen Wert:\n${mal(zeilen, spalten)} = ${antwort}`
        : `Die Tabelle hat ${zeilen} Datensätze (Zeilen) und ${spalten} Attribute (Spalten). Gefragt ist: ${antwort}.`,
    reiz: [tab(t.kopf, t.zeilen)],
    eingabe: zahlEingabe("Anzahl"),
    erwartet: [String(antwort)],
    hinweis: "Zeilen sind Datensätze, Spalten sind Attribute. Die Kopfzeile mit den Namen der Attribute ist kein Datensatz.",
  };
}

/** K: Aus drei Notizen eine Tabelle machen */
export function q1DatenNotiz(seed: number): AufgabeK {
  const z = zufall(seed);
  const namen = z.auswahl(NAMEN, 3);
  const daten = namen.map((n) => ({ n, klasse: z.pick(KLASSEN), vm: z.pick(VERKEHRSMITTEL), min: z.int(5, 45) }));
  const vorlagen = [
    (d: (typeof daten)[number]) => `${d.n} geht in die ${d.klasse}, Schulweg: ${d.vm}, ${d.min} Minuten.`,
    (d: (typeof daten)[number]) => `${d.n}, ${d.klasse}, braucht ${d.min} Minuten, Verkehrsmittel: ${d.vm}.`,
    (d: (typeof daten)[number]) => `Schulweg mit ${d.vm} (${d.min} min): ${d.n} aus der ${d.klasse}.`,
  ];
  const notizen = daten.map((d) => z.pick(vorlagen)(d));
  return {
    id: Q1_STRUKTUR_NOTIZ_ID,
    seed,
    format: "K",
    ...kopf(ORT_STRUKTUR),
    titel: "Notizen in eine Tabelle bringen",
    auftrag: "Drei Notizen beschreiben je einen Schulweg. Trage die Werte in die Tabelle ein: ein Datensatz je Zeile.",
    tipps: [
      "Jede Notiz ist ein Datensatz. Die Spaltenüberschriften sagen dir, welche Eigenschaft gefragt ist.",
      "Suche in der Notiz zuerst die Klasse, dann das Verkehrsmittel, dann die Minuten.",
      "In die Spalte „Minuten“ gehört nur die Zahl ohne Einheit.",
    ],
    erklaerung: daten.map((d) => `${d.n}: Klasse ${d.klasse}, ${d.vm}, ${d.min} Minuten`).join("\n"),
    reiz: tab(["Notiz"], notizen.map((n) => [n])),
    kopf: ["Name", "Klasse", "Verkehrsmittel", "Minuten"],
    zeilen: daten.map((d) => [d.n, feld([d.klasse], "Klasse"), feld([d.vm], "Wort"), feld([String(d.min)], "Zahl")]),
    hinweis: "Jede Notiz nennt in anderer Reihenfolge dieselben vier Angaben. Ordne sie den Spalten zu.",
  };
}

type Problem = "mehrere" | "einheiten" | "schreibweise" | "fehlend";
const PROBLEM_TEXT: Record<Problem, string> = {
  mehrere: "In einer Zelle stehen mehrere Werte.",
  einheiten: "Die Werte einer Spalte haben verschiedene Einheiten.",
  schreibweise: "Derselbe Wert ist verschieden geschrieben.",
  fehlend: "Bei manchen Datensätzen fehlt ein Wert.",
};
const PROBLEM_HINWEIS: Record<Problem, string> = {
  mehrere: "Prüfe die Zellen einzeln: Steht irgendwo mehr als ein Wert? Hier ist jede Zelle eindeutig.",
  einheiten: "Vergleiche die Zahlen mit ihren Einheiten. Hier haben alle Werte derselben Spalte dieselbe Einheit.",
  schreibweise: "Vergleiche gleiche Werte untereinander. Hier ist jeder Wert immer gleich geschrieben.",
  fehlend: "Suche leere Zellen. Hier ist keine Zelle leer.",
};
const HOBBYS = ["Fußball", "Chor", "Lesen", "Schach", "Tanzen", "Zeichnen", "Judo", "Klavier"] as const;

/** S: Was ist an der Tabelle ungünstig strukturiert? */
export function q1DatenProblem(seed: number): AufgabeS {
  const z = zufall(seed);
  const problem = z.pick(["mehrere", "einheiten", "schreibweise", "fehlend"] as const);
  const n = z.int(4, 5);
  const namen = z.auswahl(NAMEN, n);
  let kopfZeile: string[];
  let zeilen: string[][];
  if (problem === "mehrere") {
    kopfZeile = ["Name", "Klasse", "Hobbys"];
    const doppelt = teilmenge(z, namen.map((_, i) => i), 2);
    zeilen = namen.map((nm, i) => {
      const hb = z.auswahl(HOBBYS, doppelt.includes(i) ? 2 : 1);
      return [nm, z.pick(KLASSEN), hb.join(", ")];
    });
  } else if (problem === "einheiten") {
    kopfZeile = ["Name", "Klasse", "Schulweg"];
    const stunden = teilmenge(z, namen.map((_, i) => i), 2);
    zeilen = namen.map((nm, i) => [nm, z.pick(KLASSEN), stunden.includes(i) ? z.pick(["0,5 h", "1 h", "0,75 h", "1,5 h"]) : `${z.int(5, 40)} min`]);
  } else if (problem === "schreibweise") {
    kopfZeile = ["Name", "Klasse", "Lieblingsfach"];
    const klassen = z.auswahl(KLASSEN, 2);
    const schreibweisen = [(k: string) => k, (k: string) => `Klasse ${k}`, (k: string) => k.toUpperCase().replace(/^(\d+)/, "$1 ")];
    // dieselbe Klasse muss mindestens zweimal verschieden geschrieben sein
    const verschieden = (w: string[]) => klassen.some((k) => new Set(w.filter((_, i) => klassen[i % 2] === k)).size > 1);
    for (;;) {
      zeilen = namen.map((nm, i) => [nm, z.pick(schreibweisen)(klassen[i % 2]), z.pick(FAECHER)]);
      if (verschieden(zeilen.map((r) => r[1]))) break;
    }
  } else {
    kopfZeile = ["Name", "Klasse", "Lieblingsfach"];
    const leer = teilmenge(z, namen.map((_, i) => i), 2);
    zeilen = namen.map((nm, i) => [nm, z.pick(KLASSEN), leer.includes(i) ? "" : z.pick(FAECHER)]);
  }
  const alle = ["mehrere", "einheiten", "schreibweise", "fehlend"] as const;
  const optionen: Opt[] = alle.map((p) => (p === problem ? ok(PROBLEM_TEXT[p]) : nein(PROBLEM_TEXT[p], PROBLEM_HINWEIS[p], `da-struktur-${p}`)));
  return {
    id: Q1_STRUKTUR_PROBLEM_ID,
    seed,
    format: "S",
    ...kopf(ORT_STRUKTUR),
    titel: "Was ist an der Tabelle ungünstig?",
    auftrag: "Was stört in dieser Tabelle?",
    tipps: [
      "Sieh dir zuerst die Kopfzeile an: Welche Eigenschaften stehen in den Spalten?",
      "Lies jede Spalte von oben nach unten und vergleiche die Zellen miteinander. Sehen sie gleich aufgebaut aus?",
      "Die Spalte „Name“ ist in Ordnung. Das Problem liegt in einer der beiden anderen Spalten.",
    ],
    erklaerung: `${PROBLEM_TEXT[problem]}\nSo lassen sich die Daten nur schwer filtern, sortieren oder auswerten. Gute Struktur heißt: ein Wert je Zelle, einheitliche Schreibweise und Einheit, keine Lücken.`,
    reiz: tab(kopfZeile, zeilen),
    ...waehlen(z, optionen),
    hinweis: "Lies jede Spalte von oben nach unten und vergleiche die Zellen.",
  };
}

/** S: Welches Attribut ist ein Schlüssel (jeder Wert nur einmal)? */
export function q1DatenSchluessel(seed: number): AufgabeS {
  const z = zufall(seed);
  const n = z.int(5, 6);
  const idTitel = z.pick(["Schülernummer", "Ausweisnummer", "Mitgliedsnummer", "Kennung"]);
  for (;;) {
    const vornamen = z.auswahl(NAMEN, n - 2);
    vornamen.push(vornamen[0], vornamen[1]);
    const klassen = Array.from({ length: n }, () => z.pick(["7a", "7b", "7c"]));
    const jahre = Array.from({ length: n }, () => String(z.int(2009, 2011)));
    const nummern = z.auswahl(Array.from({ length: 80 }, (_, i) => 100 + i * 7), n).map(String);
    const spalten: { titel: string; werte: string[] }[] = z.mischen([
      { titel: "Vorname", werte: vornamen },
      { titel: "Klasse", werte: klassen },
      { titel: "Geburtsjahr", werte: jahre },
      { titel: idTitel, werte: nummern },
    ]);
    const doppelt = (w: string[]) => {
      for (let i = 0; i < w.length; i++) for (let j = i + 1; j < w.length; j++) if (w[i] === w[j]) return [i, j] as const;
      return undefined;
    };
    const eindeutig = spalten.filter((s) => !doppelt(s.werte));
    if (eindeutig.length !== 1) continue;
    const zeilen = Array.from({ length: n }, (_, i) => spalten.map((s) => s.werte[i]));
    const optionen: Opt[] = spalten.map((s) => {
      const d = doppelt(s.werte);
      return d ? nein(s.titel, `In der Spalte „${s.titel}“ steht „${s.werte[d[0]]}“ in Zeile ${d[0] + 1} und in Zeile ${d[1] + 1}. Damit lassen sich diese Datensätze nicht unterscheiden.`, "da-schluessel-doppelt") : ok(s.titel);
    });
    return {
      id: Q1_STRUKTUR_SCHLUESSEL_ID,
      seed,
      format: "S",
      ...kopf(ORT_STRUKTUR),
      titel: "Welches Attribut ist eindeutig?",
      auftrag: "Welches Attribut unterscheidet jeden Datensatz von allen anderen? Jeder Wert darf nur einmal vorkommen.",
      tipps: [
        "Prüfe jede Spalte einzeln. Du suchst eine Spalte, in der kein Wert doppelt steht.",
        "Ein Name oder eine Klasse kann bei mehreren Kindern gleich sein.",
        "Steht in einer Spalte ein Wert doppelt, ist sie als Schlüssel ungeeignet.",
      ],
      erklaerung: `Nur in der Spalte „${eindeutig[0].titel}“ kommt jeder Wert genau einmal vor. Solch ein eindeutiges Attribut heißt Schlüssel: Mit ihm erkennst du einen Datensatz sicher wieder.`,
      reiz: tab(spalten.map((s) => s.titel), zeilen),
      ...waehlen(z, optionen),
      hinweis: "Suche in jeder Spalte nach Werten, die zweimal vorkommen.",
    };
  }
}

const DATENTYPEN: readonly { typ: string; beispiele: readonly string[] }[] = [
  { typ: "ganze Zahl", beispiele: ["Geschwister: 2", "Anzahl Haustiere: 3", "Schuhgröße: 38", "Punkte im Test: 17", "Klassengröße: 28", "Fehltage: 4"] },
  { typ: "Dezimalzahl", beispiele: ["Körpergröße in m: 1,62", "Gewicht in kg: 47,5", "Notendurchschnitt: 2,3", "Fahrzeit in h: 0,75", "Taschengeld in €: 12,50", "Temperatur in °C: 18,5"] },
  { typ: "Text", beispiele: ["Lieblingsfach: Kunst", "Wohnort: Bremen", "Lieblingsband: Rockwind", "Straße: Gartenweg", "Klasse: 7b", "Haustier: Hamster"] },
  { typ: "Datum", beispiele: ["Geburtstag: 14.03.2010", "Abgabe: 02.11.2026", "Klassenfahrt: 05.06.2027", "Einschulung: 12.08.2019", "Elternabend: 21.09.2026", "Test am: 30.01.2027"] },
  { typ: "Ja oder Nein", beispiele: ["Hat ein Handy: ja", "Fährt Rad: nein", "Ist im Chor: ja", "Spielt Fußball: nein", "Hat Geschwister: ja", "Isst in der Mensa: nein"] },
];

/** Z: Attribute mit ihrem Datentyp zusammenbringen */
export function q1DatenTypen(seed: number): AufgabeZ {
  const z = zufall(seed);
  const typen = z.auswahl(DATENTYPEN, 4);
  const paare = typen.map((t, i) => ({ nr: i, typ: t.typ, beispiel: z.pick(t.beispiele) }));
  const rechts = nichtSortiert(z, paare.map((p) => ({ id: `r${p.nr}`, anzeige: text(p.typ) })));
  return {
    id: Q1_STRUKTUR_TYPEN_ID,
    seed,
    format: "Z",
    ...kopf(ORT_STRUKTUR),
    titel: "Welcher Datentyp passt?",
    auftrag: "Jede Karte links zeigt ein Attribut mit einem Beispielwert. Ordne den passenden Datentyp zu.",
    tipps: [
      "Der Datentyp sagt, was für ein Wert in der Spalte steht und was man damit machen kann.",
      "Mit Zahlen kannst du rechnen. Ein Datum und ein Text sind keine Zahlen zum Rechnen, auch wenn Ziffern darin vorkommen.",
      "Ob eine Zahl ein Komma hat, entscheidet, ob es eine ganze Zahl oder eine Dezimalzahl ist.",
    ],
    erklaerung: paare.map((p) => `${p.beispiel} → ${p.typ}`).join("\n"),
    links: paare.map((p) => ({ id: `l${p.nr}`, anzeige: text(p.beispiel) })),
    rechts,
    loesung: Object.fromEntries(paare.map((p) => [`l${p.nr}`, `r${p.nr}`])),
    hinweis: "Achte auf die Form des Werts: Komma, Punkte als Datum, Wörter oder ja und nein.",
  };
}

// =====================================================================================================================
// q1-1-2 · Filtern und sortieren

/** Ein Datensatz-Satz zum Filtern: Bundesjugendspiele oder Wetterdaten. `num` sind die Spalten mit Zahlen. */
interface Satz {
  kopf: string[];
  zeilen: string[][];
  num: number[];
  /** Spalte mit einer Kategorie (nur Bundesjugendspiele: die Klasse) */
  kat?: number;
}

function satz(z: Zufall, n: number): Satz {
  if (z.next() < 0.5) {
    const namen = z.auswahl(NAMEN, n);
    const klassen = z.auswahl(KLASSEN, 2);
    return {
      kopf: ["Name", "Klasse", "Ballwurf in m", "Weitsprung in cm"],
      zeilen: namen.map((nm) => [nm, z.pick(klassen), String(z.int(15, 45)), String(z.int(25, 45) * 10)]),
      num: [2, 3],
      kat: 1,
    };
  }
  return {
    kopf: ["Tag", "Temperatur in °C", "Regen in mm", "Sonne in h"],
    zeilen: TAGE.slice(0, n).map((t) => [t, String(z.int(8, 30)), String(z.int(0, 12)), String(z.int(0, 12))]),
    num: [1, 2, 3],
  };
}

/** Eine Bedingung an einen Datensatz; `spalte` ist die Spalte, auf die sie sich bezieht */
interface Bed {
  text: string;
  spalte: number;
  /** Nur bei Zahlenvergleichen: Zeichen und Schwelle */
  op?: string;
  schwelle?: number;
  ok: (r: readonly string[]) => boolean;
}

const VERGLEICH: Record<string, (a: number, b: number) => boolean> = {
  ">": (a, b) => a > b,
  "<": (a, b) => a < b,
  "≥": (a, b) => a >= b,
  "≤": (a, b) => a <= b,
};

/** Vergleich mit einer Zahl der Tabelle (die Schwelle kommt in der Tabelle vor, damit „größer“ und „mindestens“ sich unterscheiden) */
function zahlBed(z: Zufall, s: Satz, spalte: number): Bed {
  const werte = s.zeilen.map((r) => Number(r[spalte])).sort((a, b) => a - b);
  const schwelle = werte[z.int(1, werte.length - 2)];
  const op = z.pick(Object.keys(VERGLEICH));
  return { text: `${s.kopf[spalte]} ${op} ${schwelle}`, spalte, op, schwelle, ok: (r) => VERGLEICH[op](Number(r[spalte]), schwelle) };
}

/** Zwei Bedingungen an verschiedenen Spalten */
function zweiBed(z: Zufall, s: Satz): [Bed, Bed] {
  const spalten = s.kat !== undefined && z.next() < 0.5 ? [s.kat, z.pick(s.num)] : z.auswahl(s.num, 2);
  const mach = (c: number): Bed => {
    if (c === s.kat) {
      const klasse = z.pick(s.zeilen.map((r) => r[c]));
      return { text: `${s.kopf[c]} = ${klasse}`, spalte: c, ok: (r) => r[c] === klasse };
    }
    return zahlBed(z, s, c);
  };
  return [mach(spalten[0]), mach(spalten[1])];
}

export const Q1_FILTER_ZAEHLEN_ID = "q1-filter-zaehlen";
export const Q1_FILTER_UND_ODER_ID = "q1-filter-und-oder";
export const Q1_FILTER_AUSWAHL_ID = "q1-filter-auswahl";
export const Q1_SORT_PLATZ_ID = "q1-sort-platz";
export const Q1_SORT_REIHENFOLGE_ID = "q1-sort-reihenfolge";
export const Q1_FORMEL_ERGEBNIS_ID = "q1-formel-ergebnis";
export const Q1_FORMEL_WAHL_ID = "q1-formel-wahl";

/** T (Erarbeitung): Wie viele Datensätze erfüllen eine Bedingung? */
export function q1FilterZaehlen(seed: number): AufgabeT {
  const z = zufall(seed);
  for (;;) {
    const s = satz(z, 7);
    const b = zahlBed(z, s, z.pick(s.num));
    const treffer = s.zeilen.filter(b.ok);
    if (treffer.length < 1 || treffer.length > 5) continue;
    const mitSchwelle = b.op === "≥" || b.op === "≤";
    const schwellenSatz = `Bei „${b.op}“ zählt der Wert ${b.schwelle} ${mitSchwelle ? "mit" : "nicht mit"}.`;
    return {
      id: Q1_FILTER_ZAEHLEN_ID,
      seed,
      format: "T",
      ...kopf(ORT_FILTER),
      titel: "Filtern: Wie viele bleiben?",
      auftrag: `Du filterst die Tabelle mit der Bedingung „${b.text}“. Wie viele Datensätze bleiben übrig?`,
      info: {
        titel: "Filtern",
        absaetze: [
          "Beim Filtern zeigt die Tabelle nur die Datensätze, die eine Bedingung erfüllen. Alle anderen Zeilen werden ausgeblendet.",
          "Eine Bedingung vergleicht ein Attribut mit einem Wert, zum Beispiel „Temperatur > 20“. Mit „≥“ gehört auch der Wert 20 selbst dazu, mit „>“ nicht.",
        ],
        anzeige: tab(["Tag", "Temperatur in °C"], [["Montag", "18"], ["Dienstag", "21"], ["Mittwoch", "25"]], [[1, 1], [2, 1]]),
      },
      tipps: [
        "Gehe die Tabelle Zeile für Zeile durch und prüfe nur die Spalte aus der Bedingung.",
        "Zähle jede Zeile, bei der die Bedingung stimmt. Die anderen lässt du weg.",
        `Achte auf das Zeichen „${b.op}“. ${schwellenSatz}`,
      ],
      erklaerung: `Die Bedingung „${b.text}“ trifft bei diesen Datensätzen zu: ${treffer.map((r) => r[0]).join(", ")}.\nDas sind ${treffer.length} Datensätze.`,
      reiz: [tab(s.kopf, s.zeilen)],
      eingabe: zahlEingabe("Anzahl"),
      erwartet: [String(treffer.length)],
      hinweis: `Prüfe jede Zeile einzeln. ${schwellenSatz}`,
    };
  }
}

/** T: Zwei Bedingungen mit UND oder ODER */
export function q1FilterUndOder(seed: number): AufgabeT {
  const z = zufall(seed);
  for (;;) {
    const s = satz(z, 7);
    const [b1, b2] = zweiBed(z, s);
    const und = s.zeilen.filter((r) => b1.ok(r) && b2.ok(r));
    const oder = s.zeilen.filter((r) => b1.ok(r) || b2.ok(r));
    const verknuepfung = z.pick(["UND", "ODER"] as const);
    const treffer = verknuepfung === "UND" ? und : oder;
    if (und.length === oder.length || treffer.length < 1 || treffer.length > 6) continue;
    return {
      id: Q1_FILTER_UND_ODER_ID,
      seed,
      format: "T",
      ...kopf(ORT_FILTER),
      titel: "Filtern mit UND und ODER",
      auftrag: `Filtere mit der Bedingung „${b1.text} ${verknuepfung} ${b2.text}“. Wie viele Datensätze bleiben?`,
      tipps: [
        "UND heißt: Beide Bedingungen müssen stimmen. ODER heißt: Mindestens eine muss stimmen.",
        "Prüfe zuerst jede Zeile auf die erste Bedingung, dann auf die zweite. Markiere dir, wo welche stimmt.",
        verknuepfung === "UND" ? "Zähle nur die Zeilen, bei denen beide Markierungen gesetzt sind." : "Zähle alle Zeilen, bei denen mindestens eine Markierung gesetzt ist.",
      ],
      erklaerung: `${verknuepfung === "UND" ? "Beide" : "Mindestens eine der"} Bedingungen ${verknuepfung === "UND" ? "gelten" : "gilt"} bei: ${treffer.map((r) => r[0]).join(", ")}.\nDas sind ${treffer.length} Datensätze. Mit ${verknuepfung === "UND" ? "ODER" : "UND"} wären es ${(verknuepfung === "UND" ? oder : und).length}.`,
      reiz: [tab(s.kopf, s.zeilen)],
      eingabe: zahlEingabe("Anzahl"),
      erwartet: [String(treffer.length)],
      hinweis: "UND verlangt, dass beide Bedingungen in derselben Zeile zutreffen. ODER genügt eine von beiden.",
    };
  }
}

/** S (mehrere richtig): Welche Datensätze bleiben nach dem Filter? */
export function q1FilterAuswahl(seed: number): AufgabeS {
  const z = zufall(seed);
  for (;;) {
    const s = satz(z, 6);
    const [b1, b2] = zweiBed(z, s);
    const verknuepfung = z.pick(["UND", "ODER"] as const);
    const passt = (r: readonly string[]) => (verknuepfung === "UND" ? b1.ok(r) && b2.ok(r) : b1.ok(r) || b2.ok(r));
    const treffer = s.zeilen.filter(passt);
    if (treffer.length < 2 || treffer.length > 4) continue;
    const liste: Opt[] = s.zeilen.map((r) => {
      if (passt(r)) return ok(r[0]);
      const grund =
        verknuepfung === "UND"
          ? (b1.ok(r) ? b2 : b1)
          : b1;
      const text =
        verknuepfung === "UND"
          ? `Bei ${r[0]} steht in „${s.kopf[grund.spalte]}“ der Wert ${r[grund.spalte]}. Die Bedingung „${grund.text}“ trifft nicht zu, und bei UND müssen beide stimmen.`
          : `Bei ${r[0]} stimmt weder „${b1.text}“ (Wert ${r[b1.spalte]}) noch „${b2.text}“ (Wert ${r[b2.spalte]}). Bei ODER muss mindestens eine stimmen.`;
      return nein(r[0], text, "da-filter-nicht-erfuellt");
    });
    return {
      id: Q1_FILTER_AUSWAHL_ID,
      seed,
      format: "S",
      ...kopf(ORT_FILTER),
      titel: "Welche Datensätze bleiben?",
      auftrag: `Filter: „${b1.text} ${verknuepfung} ${b2.text}“. Welche Datensätze bleiben sichtbar? Wähle alle aus.`,
      tipps: [
        "Prüfe jede Zeile für sich: Stimmt die erste Bedingung? Stimmt die zweite?",
        verknuepfung === "UND" ? "Bei UND bleibt eine Zeile nur, wenn beide Bedingungen stimmen." : "Bei ODER bleibt eine Zeile, wenn mindestens eine Bedingung stimmt.",
        "Gehe die Namen der Reihe nach durch. Du musst mehrere Datensätze auswählen.",
      ],
      erklaerung: `Es bleiben ${treffer.map((r) => r[0]).join(", ")}. Bei allen anderen ${verknuepfung === "UND" ? "fehlt mindestens eine der beiden Bedingungen" : "trifft keine der beiden Bedingungen zu"}.`,
      reiz: tab(s.kopf, s.zeilen),
      ...waehlen(z, liste),
      hinweis: "Prüfe die Zeilen einzeln gegen beide Bedingungen.",
    };
  }
}

/** T: Wer steht nach dem Sortieren auf Platz k? */
export function q1SortPlatz(seed: number): AufgabeT {
  const z = zufall(seed);
  for (;;) {
    const s = satz(z, 6);
    const c = z.pick(s.num);
    const werte = s.zeilen.map((r) => Number(r[c]));
    if (new Set(werte).size < werte.length) continue;
    const aufsteigend = z.next() < 0.5;
    const platz = z.int(2, 4);
    const sortiert = [...s.zeilen].sort((a, b) => (aufsteigend ? Number(a[c]) - Number(b[c]) : Number(b[c]) - Number(a[c])));
    const antwort = sortiert[platz - 1][0];
    return {
      id: Q1_SORT_PLATZ_ID,
      seed,
      format: "T",
      ...kopf(ORT_FILTER),
      titel: "Sortieren: Wer steht auf Platz?",
      auftrag: `Sortiere nach „${s.kopf[c]}“ ${aufsteigend ? "aufsteigend (kleinster Wert zuerst)" : "absteigend (größter Wert zuerst)"}. Was steht in „${s.kopf[0]}“ auf Platz ${platz}?`,
      tipps: [
        aufsteigend ? "Aufsteigend heißt: Der kleinste Wert steht oben, der größte unten." : "Absteigend heißt: Der größte Wert steht oben, der kleinste unten.",
        "Schreibe dir die Werte der Spalte der Größe nach auf und merke dir, wohin jeder Datensatz gehört.",
        `Zähle die Plätze von oben: Platz 1 ist der erste Datensatz der sortierten Liste. Gesucht ist Platz ${platz}.`,
      ],
      erklaerung: `Sortierte Reihenfolge: ${sortiert.map((r, i) => `${i + 1}. ${r[0]} (${r[c]})`).join(", ")}.\nAuf Platz ${platz} steht ${antwort}.`,
      reiz: [tab(s.kopf, s.zeilen)],
      eingabe: textEingabe(s.kopf[0], "Wort"),
      erwartet: [antwort],
      hinweis: aufsteigend ? "Aufsteigend: kleinster Wert zuerst. Zähle die Plätze von oben." : "Absteigend: größter Wert zuerst. Zähle die Plätze von oben.",
    };
  }
}

/** O: Datensätze sortieren (nach einer Zahl oder alphabetisch) */
export function q1SortReihenfolge(seed: number): AufgabeO {
  const z = zufall(seed);
  for (;;) {
    const s = satz(z, 5);
    const alphabetisch = z.next() < 0.3;
    const c = z.pick(s.num);
    const werte = s.zeilen.map((r) => Number(r[c]));
    if (!alphabetisch && new Set(werte).size < werte.length) continue;
    const reihe = alphabetisch ? [...s.zeilen].sort((a, b) => a[0].localeCompare(b[0], "de")) : [...s.zeilen].sort((a, b) => Number(a[c]) - Number(b[c]));
    const beschriftung = (r: string[]) => (alphabetisch ? r[0] : `${r[0]}: ${r[c]}`);
    const gemischt = nichtSortiert(z, reihe);
    const karten = gemischt.map((r, i) => ({ id: `k${i}`, anzeige: text(beschriftung(r)) }));
    return {
      id: Q1_SORT_REIHENFOLGE_ID,
      seed,
      format: "O",
      ...kopf(ORT_FILTER),
      titel: "Datensätze sortieren",
      auftrag: alphabetisch ? `Sortiere diese ${s.kopf[0] === "Name" ? "Namen" : "Wochentage"} alphabetisch von A bis Z.` : `Sortiere die Karten nach „${s.kopf[c]}“ aufsteigend: Der kleinste Wert kommt nach oben.`,
      tipps: alphabetisch
        ? ["Alphabetisch heißt: nach dem Anfangsbuchstaben, dann nach dem zweiten Buchstaben und so weiter.", "Suche zuerst den Eintrag, dessen Anfangsbuchstabe im Alphabet am weitesten vorn steht.", "Haben zwei Einträge denselben Anfangsbuchstaben, entscheidet der zweite."]
        : ["Aufsteigend heißt: vom kleinsten zum größten Wert.", "Suche zuerst die Karte mit der kleinsten Zahl und lege sie nach oben.", "Mache so weiter, bis die größte Zahl ganz unten steht."],
      erklaerung: `Richtige Reihenfolge: ${reihe.map(beschriftung).join(", ")}.`,
      karten,
      loesung: reihe.map((r) => karten[gemischt.indexOf(r)].id),
      markeAnfang: "oben",
      markeEnde: "unten",
      hinweis: alphabetisch ? "Vergleiche die Anfangsbuchstaben im Alphabet." : "Vergleiche die Zahlen: kleiner kommt weiter nach oben.",
    };
  }
}

// --- Tabellenkalkulation

type KalkFunktion = "SUMME" | "MITTELWERT" | "MAX" | "MIN" | "ZÄHLENWENN";
const KALK_BEDEUTUNG: Record<KalkFunktion, string> = {
  SUMME: "die Summe",
  MITTELWERT: "den Durchschnitt",
  MAX: "den größten Wert",
  MIN: "den kleinsten Wert",
  ZÄHLENWENN: "wie viele Werte größer als die Schwelle sind",
};

/** Eine Tabellenkalkulation: Zeile 1 mit Überschriften, die Spalten A, B, C. `zahlen` sind die Spalten mit Werten (B und C). */
function kalkTabelle(s: Satz, spalten: readonly number[]): { tabelle: Anzeige; spaltenBuchstaben: string[] } {
  const buchstaben = ["A", "B", "C"];
  const cols = [0, ...spalten];
  return {
    tabelle: tab(
      ["", ...buchstaben.slice(0, cols.length)],
      [["1", ...cols.map((c) => s.kopf[c])], ...s.zeilen.map((r, i) => [String(i + 2), ...cols.map((c) => r[c])])],
    ),
    spaltenBuchstaben: buchstaben.slice(0, cols.length),
  };
}

/** T: Ergebnis einer Formel wie =SUMME(B2:B6) */
export function q1FormelErgebnis(seed: number): AufgabeT {
  const z = zufall(seed);
  for (;;) {
    const s = satz(z, 6);
    const spalten = z.auswahl(s.num, 2).sort();
    const nr = z.int(1, 2); // B oder C
    const c = spalten[nr - 1];
    const buchstabe = ["", "B", "C"][nr];
    const von = z.int(0, 2);
    const bis = z.int(von + 2, 5);
    const fn = z.pick(["SUMME", "MITTELWERT", "MAX", "MIN", "ZÄHLENWENN"] as const);
    if (fn === "MITTELWERT") {
      // der Durchschnitt soll eine ganze Zahl sein: den letzten Wert des Bereichs anpassen
      const anzahl = bis - von + 1;
      const summe = s.zeilen.slice(von, bis + 1).reduce((a, r) => a + Number(r[c]), 0);
      s.zeilen[bis][c] = String(Number(s.zeilen[bis][c]) + ((anzahl - (summe % anzahl)) % anzahl));
    }
    const bereich = s.zeilen.slice(von, bis + 1).map((r) => Number(r[c]));
    let schwelle = 0;
    let ergebnis: number;
    if (fn === "SUMME") ergebnis = bereich.reduce((a, b) => a + b, 0);
    else if (fn === "MITTELWERT") ergebnis = bereich.reduce((a, b) => a + b, 0) / bereich.length;
    else if (fn === "MAX") ergebnis = Math.max(...bereich);
    else if (fn === "MIN") ergebnis = Math.min(...bereich);
    else {
      schwelle = [...bereich].sort((a, b) => a - b)[z.int(1, bereich.length - 2)];
      ergebnis = bereich.filter((w) => w > schwelle).length;
      if (ergebnis < 1) continue;
    }
    const bereichText = `${buchstabe}${von + 2}:${buchstabe}${bis + 2}`;
    const formel = fn === "ZÄHLENWENN" ? `=ZÄHLENWENN(${bereichText};">${schwelle}")` : `=${fn}(${bereichText})`;
    const { tabelle } = kalkTabelle(s, spalten);
    return {
      id: Q1_FORMEL_ERGEBNIS_ID,
      seed,
      format: "T",
      ...kopf(ORT_FILTER),
      titel: "Was rechnet die Formel?",
      auftrag: `Welche Zahl zeigt die Zelle mit der Formel ${formel}?`,
      info: {
        titel: "Formeln in der Tabellenkalkulation",
        absaetze: [
          "Eine Formel beginnt mit „=“ und rechnet mit einem Bereich von Zellen. B2:B6 sind die Zellen der Spalte B von Zeile 2 bis Zeile 6.",
          "SUMME addiert die Werte, MITTELWERT bildet den Durchschnitt, MAX und MIN suchen den größten und kleinsten Wert. ZÄHLENWENN zählt, wie viele Werte eine Bedingung erfüllen.",
        ],
      },
      tipps: [
        `Schau zuerst, welche Zellen ${bereichText} umfasst: Spalte ${buchstabe}, Zeile ${von + 2} bis Zeile ${bis + 2}. Die Überschrift in Zeile 1 gehört nicht dazu.`,
        "Schreibe dir die Werte dieses Bereichs untereinander auf.",
        fn === "MITTELWERT" ? "Der Durchschnitt ist die Summe geteilt durch die Anzahl der Werte." : fn === "ZÄHLENWENN" ? "Prüfe jeden Wert einzeln und zähle, bei wie vielen die Bedingung stimmt." : "Wende die Funktion auf genau diese Werte an.",
      ],
      erklaerung: `Der Bereich ${bereichText} enthält: ${bereich.join(", ")}.\n${
        fn === "MITTELWERT" ? `Durchschnitt:\n${bereich.join(" + ")} = ${bereich.reduce((a, b) => a + b, 0)}, geteilt durch ${bereich.length} ergibt ${ergebnis}.` : `${fn} ergibt ${ergebnis}.`
      }`,
      reiz: [tabelle, text(formel)],
      eingabe: zahlEingabe("Ergebnis"),
      erwartet: [String(ergebnis)],
      hinweis: "Nimm nur die Zellen des Bereichs. Die Überschrift in Zeile 1 und die Spalte A gehören nicht dazu.",
    };
  }
}

/** S: Welche Formel berechnet das Gewünschte? */
export function q1FormelWahl(seed: number): AufgabeS {
  const z = zufall(seed);
  const s = satz(z, 6);
  const spalten = z.auswahl(s.num, 2).sort();
  const nr = z.int(1, 2);
  const c = spalten[nr - 1];
  const buchstabe = ["", "B", "C"][nr];
  const von = z.int(0, 2);
  const bis = z.int(von + 2, 5);
  const bereichText = `${buchstabe}${von + 2}:${buchstabe}${bis + 2}`;
  const funktionen: KalkFunktion[] = ["SUMME", "MITTELWERT", "MAX", "MIN"];
  const gesucht = z.pick(funktionen);
  const wert = (fn: KalkFunktion) => `=${fn}(${bereichText})`;
  const wirkung: Record<string, string> = {
    SUMME: "SUMME addiert alle Werte.",
    MITTELWERT: "MITTELWERT berechnet den Durchschnitt.",
    MAX: "MAX liefert den größten Wert.",
    MIN: "MIN liefert den kleinsten Wert.",
  };
  const { tabelle } = kalkTabelle(s, spalten);
  const optionen: Opt[] = funktionen.map((fn) => (fn === gesucht ? ok(wert(fn)) : nein(wert(fn), `${wirkung[fn]} Gesucht ist aber ${KALK_BEDEUTUNG[gesucht]}.`, "da-formel-andere-funktion")));
  return {
    id: Q1_FORMEL_WAHL_ID,
    seed,
    format: "S",
    ...kopf(ORT_FILTER),
    titel: "Die passende Formel wählen",
    auftrag: `Welche Formel berechnet ${KALK_BEDEUTUNG[gesucht]} der Werte in ${bereichText} (Spalte „${s.kopf[c]}“)?`,
    tipps: [
      "Die Formeln unterscheiden sich nur im Namen der Funktion. Der Bereich ist überall gleich.",
      "Überlege, was jede Funktion tut: addieren, den Durchschnitt bilden, den größten oder den kleinsten Wert suchen.",
      "Frage dich bei jeder Formel: Liefert sie genau das, was in der Aufgabe gesucht ist?",
    ],
    erklaerung: `Gesucht ist ${KALK_BEDEUTUNG[gesucht]}. Dafür passt die Funktion ${gesucht}.\nSUMME addiert, MITTELWERT bildet den Durchschnitt, MAX liefert den größten, MIN den kleinsten Wert.`,
    reiz: tabelle,
    ...waehlen(z, optionen),
    hinweis: "Schau dir den Namen der Funktion an: Was berechnet sie?",
  };
}

// =====================================================================================================================
// q1-1-3 · Diagramme

type Diagramm = Extract<Anzeige, { art: "diagramm" }>;
type DiagrammTyp = Diagramm["typ"];

export const Q1_DIAGRAMM_TYP_ID = "q1-diagramm-typ";
export const Q1_DIAGRAMM_ABLESEN_ID = "q1-diagramm-ablesen";
export const Q1_DIAGRAMM_TABELLE_ID = "q1-diagramm-tabelle";
export const Q1_DIAGRAMM_LINIE_ID = "q1-diagramm-linie";
export const Q1_DIAGRAMM_KREIS_ID = "q1-diagramm-kreis";
export const Q1_DIAGRAMM_AUSSAGEN_ID = "q1-diagramm-aussagen";
export const Q1_DIAGRAMM_ACHSE_ID = "q1-diagramm-achse";

const TYP_NAME: Record<DiagrammTyp, string> = { saeulen: "Säulendiagramm", linie: "Liniendiagramm", kreis: "Kreisdiagramm" };

/** `unterschrift` steht unter dem Diagramm, `zeigt` ergänzt den Satz „Das Diagramm zeigt …“ (Akkusativ): so ist jede Frage aus dem Bild beantwortbar */
const SAEULEN_THEMEN: readonly { achse: string; unterschrift: string; zeigt: string; rubriken: readonly string[]; frage: (r: string) => string; kopfSpalte: string }[] = [
  { achse: "Kinder", unterschrift: "Kinder im Chor je Klasse", zeigt: "die Kinder im Chor je Klasse", rubriken: ["5a", "5b", "6a", "6b", "7a", "7b", "8a"], frage: (r) => `Wie viele Kinder der ${r} singen im Chor?`, kopfSpalte: "Klasse" },
  { achse: "Bücher", unterschrift: "Gelesene Bücher im Lesewettbewerb je Klasse", zeigt: "die gelesenen Bücher im Lesewettbewerb je Klasse", rubriken: ["5a", "6c", "7b", "8a", "9d", "10a"], frage: (r) => `Wie viele Bücher hat die ${r} im Lesewettbewerb gelesen?`, kopfSpalte: "Klasse" },
  { achse: "Stimmen", unterschrift: "Stimmen je Fach", zeigt: "die Stimmen je Fach", rubriken: ["Kunst", "Sport", "Musik", "Mathe", "Biologie", "Deutsch"], frage: (r) => `Wie viele Stimmen hat das Fach ${r} bekommen?`, kopfSpalte: "Fach" },
  { achse: "verkauft", unterschrift: "In der Pause verkaufte Stücke je Angebot", zeigt: "die in der Pause verkauften Stücke je Angebot", rubriken: ["Apfel", "Banane", "Brezel", "Brötchen", "Müsli", "Joghurt"], frage: (r) => `Wie oft wurde ${r} in der Pause verkauft?`, kopfSpalte: "Angebot" },
  { achse: "Tore", unterschrift: "Geschossene Tore je Team", zeigt: "die geschossenen Tore je Team", rubriken: ["Rot", "Blau", "Grün", "Gelb", "Weiß", "Schwarz"], frage: (r) => `Wie viele Tore hat das Team ${r} geschossen?`, kopfSpalte: "Team" },
];

/** Ein Säulendiagramm mit verschiedenen Werten in Fünferschritten (5 bis 40), Achsenlinien alle 5 */
function saeulenDaten(z: Zufall, anzahl: number): { thema: (typeof SAEULEN_THEMEN)[number]; daten: { rubrik: string; wert: number }[]; anzeige: Diagramm } {
  const thema = z.pick(SAEULEN_THEMEN);
  const rubriken = teilmenge(z, thema.rubriken, anzahl);
  const werte = z.auswahl([5, 10, 15, 20, 25, 30, 35, 40], anzahl);
  const daten = rubriken.map((r, i) => ({ rubrik: r, wert: werte[i] }));
  return { thema, daten, anzeige: { art: "diagramm", typ: "saeulen", daten, schritt: 5, achse: thema.achse, unterschrift: thema.unterschrift } };
}

const TYP_HINWEIS: Record<DiagrammTyp, Record<DiagrammTyp, string>> = {
  saeulen: {
    saeulen: "",
    linie: "Säulen vergleichen einzelne Werte. Hier geht es um einen Verlauf über die Zeit, und den zeigt eine Linie besser.",
    kreis: "Säulen vergleichen Werte miteinander. Hier geht es um Anteile an einem Ganzen, und die zeigt ein Kreis.",
  },
  linie: {
    saeulen: "Eine Linie verbindet Werte, die aufeinander folgen. Hier werden getrennte Gruppen verglichen, dafür passen Säulen besser.",
    linie: "",
    kreis: "Eine Linie zeigt einen Verlauf. Hier geht es um Teile eines Ganzen, und die zeigt ein Kreis.",
  },
  kreis: {
    saeulen: "Ein Kreis zeigt Anteile am Ganzen. Hier geht es um den direkten Vergleich der Zahlen, dafür passen Säulen besser.",
    linie: "Ein Kreis zeigt keinen Verlauf über die Zeit. Dafür brauchst du eine Linie.",
    kreis: "",
  },
};

/** Eine Situation je Diagrammtyp. Gruppen und Maße, Größen und Zeiträume, Ganzes und Teile passen immer zusammen. */
function typSituation(z: Zufall, typ: DiagrammTyp): string {
  if (typ === "saeulen") {
    const mass = {
      K: (p: string) => `wie viele Kinder ${p} hat`,
      B: (p: string) => `wie viele Bücher ${p} gelesen hat`,
      G: (p: string) => `wie viel Geld ${p} gesammelt hat`,
      P: (p: string) => `wie viele Punkte ${p} erreicht hat`,
      T: (p: string) => `wie viele Tore ${p} geschossen hat`,
      M: (p: string) => `wie viele Mitglieder ${p} hat`,
      V: (p: string) => `wie oft ${p} verkauft wurde`,
    };
    const gruppen: readonly (readonly [string, string, string])[] = [
      ["die fünf Klassen des Jahrgangs 7", "jede", "KBGP"],
      ["die Klassen der Jahrgangsstufe 6", "jede", "KBGP"],
      ["die Klassen der Schule", "jede", "KBGP"],
      ["die Jahrgänge 5 bis 8", "jeder", "KBGP"],
      ["vier Schulen der Stadt", "jede", "KBGP"],
      ["die Mannschaften des Schulturniers", "jede", "TPM"],
      ["die Teams der Handball-AG", "jedes", "TPM"],
      ["die Sportvereine im Ort", "jeder", "MTPG"],
      ["die Kurse der Arbeitsgemeinschaften", "jeder", "KG"],
      ["die Gruppen der Klassenfahrt", "jede", "KGP"],
      ["sechs Obstsorten im Pausenverkauf", "jede", "VG"],
      ["die Chöre der Stadt", "jeder", "MG"],
      ["die Klassen beim Sponsorenlauf", "jede", "KG"],
    ];
    const [name, p, ms] = z.pick(gruppen);
    const m = z.pick([...ms]) as keyof typeof mass;
    return `Du willst ${name} direkt miteinander vergleichen und zeigen, ${mass[m](p)}.`;
  }
  if (typ === "linie") {
    const zeiten = { T: "im Laufe eines Tages", W: "Woche für Woche", F: "von Montag bis Freitag", M: "von Monat zu Monat", J: "von Jahr zu Jahr", Z: "über die letzten zehn Jahre" };
    const faelle: readonly (readonly [string, string])[] = [
      ["die Temperatur", "TWFM"],
      ["die Zahl der Besucher im Freibad", "TFMJZ"],
      ["die Schülerzahl der Schule", "JZ"],
      ["der Wasserstand eines Flusses", "TWFM"],
      ["das Guthaben auf deinem Konto", "WMJ"],
      ["die Zahl der verkauften Eintrittskarten", "WFMJ"],
      ["die Höhe einer Sonnenblume", "WM"],
      ["der Stromverbrauch der Schule", "TFMJZ"],
      ["die Zahl der Mitglieder im Sportverein", "MJZ"],
      ["die Luftfeuchtigkeit im Klassenraum", "TF"],
      ["die Zahl der Krankmeldungen in der Schule", "WFMJ"],
    ];
    const [was, zs] = z.pick(faelle);
    const zeit = zeiten[z.pick([...zs]) as keyof typeof zeiten];
    return `Du zeigst, wie sich ${was} ${zeit} entwickelt.`;
  }
  const faelle: readonly (readonly [string, string, string])[] = [
    ["die Klasse", "verteilt", "Bus, Bahn, Rad und zu Fuß"],
    ["die Klasse", "verteilt", "Fußball, Schwimmen, Handball und Turnen"],
    ["die Klasse", "verteilt", "vier Lieblingsfächer"],
    ["das Taschengeld", "verteilt", "Essen, Kino, Sparen und Sonstiges"],
    ["das Taschengeld", "verteilt", "Spiele, Süßigkeiten, Sparen und Sonstiges"],
    ["das Taschengeld einer Klasse", "verteilt", "vier Ausgabenarten"],
    ["der Müll der Schule", "verteilt", "Papier, Plastik, Restmüll und Bio"],
    ["der Müll der Schule", "verteilt", "vier Müllarten"],
    ["die Stimmen der Wahl", "verteilen", "vier Kandidatinnen"],
    ["die Stimmen der Wahl", "verteilen", "vier Gruppen"],
    ["der Stundenplan", "verteilt", "vier Fächer"],
    ["der Stundenplan", "verteilt", "Mathe, Deutsch, Englisch und Sonstiges"],
    ["der Wochenplan", "verteilt", "Schule, Sport, Freizeit und Schlaf"],
    ["die Pausenzeit", "verteilt", "Essen, Spielen, Reden und Sonstiges"],
    ["das Schulgelände", "verteilt", "Hof, Gebäude, Sportplatz und Grünfläche"],
    ["die Besucher des Schulfests", "verteilen", "Kinder, Eltern, Lehrkräfte und Gäste"],
    ["die Teilnehmer des Sponsorenlaufs", "verteilen", "vier Klassenstufen"],
    ["die Bücher der Schulbibliothek", "verteilen", "Romane, Sachbücher, Comics und Zeitschriften"],
  ];
  const [ganzes, verb, teile] = z.pick(faelle);
  return `Du zeigst, wie sich ${ganzes} auf ${teile} ${verb}.`;
}

/** S (Erarbeitung): Welcher Diagrammtyp passt zur Aufgabe? */
export function q1DiagrammTyp(seed: number): AufgabeS {
  const z = zufall(seed);
  const typ = z.pick(["saeulen", "linie", "kreis"] as const);
  const situation = typSituation(z, typ);
  const optionen: Opt[] = (["saeulen", "linie", "kreis"] as const).map((t) => (t === typ ? ok(TYP_NAME[t]) : nein(TYP_NAME[t], TYP_HINWEIS[t][typ], `da-dg-typ-${t}`)));
  return {
    id: Q1_DIAGRAMM_TYP_ID,
    seed,
    format: "S",
    ...kopf(ORT_DIAGRAMM),
    titel: "Welches Diagramm passt?",
    auftrag: "Welcher Diagrammtyp stellt die Daten dieser Aufgabe am besten dar?",
    info: {
      titel: "Diagrammtypen",
      absaetze: [
        "Ein Säulendiagramm vergleicht Werte verschiedener Gruppen. Ein Liniendiagramm zeigt, wie sich ein Wert über die Zeit verändert.",
        "Ein Kreisdiagramm zeigt, wie ein Ganzes in Anteile aufgeteilt ist. Alle Stücke zusammen ergeben 100 Prozent.",
      ],
      anzeige: { art: "diagramm", typ: "saeulen", daten: [{ rubrik: "Rot", wert: 15 }, { rubrik: "Blau", wert: 25 }, { rubrik: "Grün", wert: 10 }], schritt: 5, werteZeigen: true, unterschrift: "Beispiel: Säulendiagramm" },
    },
    tipps: [
      "Frage dich, was in der Aufgabe verglichen oder gezeigt werden soll.",
      "Gruppen miteinander vergleichen, einen Verlauf über die Zeit zeigen oder ein Ganzes aufteilen: Das sind drei verschiedene Ziele.",
      "Lies die Aufgabe noch einmal genau: Wird nach Gruppen, nach der Zeit oder nach Teilen eines Ganzen gefragt?",
    ],
    erklaerung: `Hier passt das ${TYP_NAME[typ]}.\nSäulen vergleichen Gruppen, eine Linie zeigt einen Verlauf über die Zeit, ein Kreis zeigt Anteile eines Ganzen.`,
    reiz: text(situation),
    ...waehlen(z, optionen),
    hinweis: "Überlege, ob Gruppen verglichen werden, ein Verlauf gezeigt wird oder ein Ganzes aufgeteilt wird.",
  };
}

/** T: Einen Wert aus einem Säulendiagramm ablesen */
export function q1DiagrammAblesen(seed: number): AufgabeT {
  const z = zufall(seed);
  const { thema, daten, anzeige } = saeulenDaten(z, 5);
  const ziel = z.pick(daten);
  return {
    id: Q1_DIAGRAMM_ABLESEN_ID,
    seed,
    format: "T",
    ...kopf(ORT_DIAGRAMM),
    titel: "Wert im Säulendiagramm ablesen",
    auftrag: thema.frage(ziel.rubrik),
    tipps: [
      "Suche unter dem Diagramm die Säule, die zu der Frage gehört.",
      "Gehe von der Oberkante der Säule waagerecht nach links bis zur Zahlenachse.",
      "Die gestrichelten Linien helfen dir. Zwischen zwei Linien liegen 5 Einheiten.",
    ],
    erklaerung: `Die Säule „${ziel.rubrik}“ reicht bis zur Linie bei ${ziel.wert}.\nAntwort: ${ziel.wert}.`,
    reiz: [anzeige],
    eingabe: zahlEingabe("Wert"),
    erwartet: [String(ziel.wert)],
    hinweis: "Lies die Höhe der Säule an der Zahlenachse ab, genau dort, wo die Oberkante die Linie trifft.",
  };
}

/** K: Alle Werte eines Säulendiagramms in eine Tabelle übertragen und addieren */
export function q1DiagrammTabelle(seed: number): AufgabeK {
  const z = zufall(seed);
  const { thema, daten, anzeige } = saeulenDaten(z, 4);
  const summe = daten.reduce((a, d) => a + d.wert, 0);
  return {
    id: Q1_DIAGRAMM_TABELLE_ID,
    seed,
    format: "K",
    ...kopf(ORT_DIAGRAMM),
    titel: "Diagramm in Tabelle übertragen",
    auftrag: "Lies die Werte aus dem Diagramm ab und trage sie ein. In die letzte Zeile kommt die Summe.",
    tipps: [
      "Lies jede Säule einzeln ab, von der Oberkante waagerecht zur Zahlenachse.",
      "Die gestrichelten Linien liegen im Abstand von 5.",
      "Die Summe ist alle abgelesenen Werte zusammengezählt.",
    ],
    erklaerung: `${daten.map((d) => `${d.rubrik}: ${d.wert}`).join(", ")}.\nSumme:\n${daten.map((d) => d.wert).join(" + ")} = ${summe}`,
    reiz: anzeige,
    kopf: [thema.kopfSpalte, `Wert (${thema.achse})`],
    zeilen: [...daten.map((d) => [d.rubrik, feld([String(d.wert)], "Zahl")]), ["Summe", feld([String(summe)], "Zahl")]],
    hinweis: "Lies zuerst jede Säule ab. Die Summe rechnest du erst danach aus den abgelesenen Zahlen.",
  };
}

const LINIEN_THEMEN: readonly { was: string; titel: string; einheit: string; rubriken: readonly string[]; min: number; max: number; schritt: number }[] = [
  { was: "die Temperatur", titel: "Temperatur im Laufe des Tages", einheit: "°C", rubriken: ["8 Uhr", "10 Uhr", "12 Uhr", "14 Uhr", "16 Uhr"], min: 0, max: 30, schritt: 2 },
  { was: "die Zahl der Besucher im Freibad", titel: "Besucher im Freibad je Monat", einheit: "Besucher", rubriken: ["Mai", "Juni", "Juli", "August", "September"], min: 0, max: 200, schritt: 20 },
  { was: "den Wasserstand des Flusses", titel: "Wasserstand des Flusses je Wochentag", einheit: "cm", rubriken: ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag"], min: 100, max: 200, schritt: 10 },
];

/** T: Den Unterschied zweier Punkte eines Liniendiagramms bestimmen */
export function q1DiagrammLinie(seed: number): AufgabeT {
  const z = zufall(seed);
  const t = z.pick(LINIEN_THEMEN);
  const stufen = Array.from({ length: (t.max - t.min) / t.schritt + 1 }, (_, i) => t.min + i * t.schritt).filter((w) => w > t.min && w < t.max);
  let werte: number[];
  let i: number;
  let j: number;
  do {
    werte = t.rubriken.map(() => z.pick(stufen));
    i = z.int(0, 2);
    j = z.int(i + 1, 4);
  } while (werte[i] === werte[j]);
  const unterschied = Math.abs(werte[j] - werte[i]);
  const daten = t.rubriken.map((r, k) => ({ rubrik: r, wert: werte[k] }));
  return {
    id: Q1_DIAGRAMM_LINIE_ID,
    seed,
    format: "T",
    ...kopf(ORT_DIAGRAMM),
    titel: "Veränderung im Liniendiagramm",
    auftrag: `Das Diagramm zeigt ${t.was}. Wie groß ist der Unterschied zwischen „${t.rubriken[i]}“ und „${t.rubriken[j]}“ (in ${t.einheit})?`,
    tipps: [
      "Lies zuerst beide Punkte an der Zahlenachse ab. Jeder Punkt gehört zu einer Beschriftung unter dem Diagramm.",
      `Die gestrichelten Linien liegen ${t.schritt} auseinander. Sieh nach, auf welcher Linie der Punkt liegt.`,
      "Der Unterschied ist der größere Wert minus der kleinere Wert.",
    ],
    erklaerung: `Bei „${t.rubriken[i]}“ liegt der Punkt bei ${werte[i]}, bei „${t.rubriken[j]}“ bei ${werte[j]}.\nUnterschied:\n${Math.max(werte[i], werte[j])} − ${Math.min(werte[i], werte[j])} = ${unterschied}`,
    reiz: [{ art: "diagramm", typ: "linie", daten, einheit: t.einheit, achse: t.einheit, min: t.min, max: t.max, schritt: t.schritt, unterschrift: t.titel }],
    eingabe: zahlEingabe(`Unterschied in ${t.einheit}`),
    erwartet: [String(unterschied)],
    hinweis: "Lies beide Punkte einzeln ab und ziehe dann den kleineren Wert vom größeren ab.",
  };
}

const KREIS_THEMEN: readonly { ganzes: string; teile: readonly string[] }[] = [
  { ganzes: "Wie kommen sie zur Schule?", teile: ["Bus", "Bahn", "Rad", "Zu Fuß"] },
  { ganzes: "Wofür geben sie ihr Taschengeld aus?", teile: ["Essen", "Kino", "Sparen", "Sonstiges"] },
  { ganzes: "Welchen Müll sammeln sie?", teile: ["Papier", "Plastik", "Restmüll", "Bio"] },
  { ganzes: "Welchen Sport mögen sie am liebsten?", teile: ["Fußball", "Schwimmen", "Handball", "Turnen"] },
  { ganzes: "Welches Pausenbrot haben sie dabei?", teile: ["Brot", "Obst", "Müsli", "Nichts"] },
  { ganzes: "Welche Sprache lernen sie als zweite?", teile: ["Französisch", "Spanisch", "Latein", "Russisch"] },
];

/** Vier Anteile in Prozent, Fünferschritte, alle verschieden, Summe 100 */
function anteile(z: Zufall): number[] {
  for (;;) {
    const w = [z.int(2, 8) * 5, z.int(2, 8) * 5, z.int(2, 8) * 5];
    const letzter = 100 - w.reduce((a, b) => a + b, 0);
    const alle = [...w, letzter];
    if (letzter >= 10 && letzter <= 40 && new Set(alle).size === 4) return alle;
  }
}

/** T: Aus Prozentangaben im Kreisdiagramm die Anzahl berechnen */
export function q1DiagrammKreis(seed: number): AufgabeT {
  const z = zufall(seed);
  const t = z.pick(KREIS_THEMEN);
  const prozent = anteile(z);
  const gesamt = z.int(2, 10) * 20;
  const i = z.int(0, 3);
  const antwort = (gesamt * prozent[i]) / 100;
  const daten = t.teile.map((r, k) => ({ rubrik: r, wert: prozent[k] }));
  return {
    id: Q1_DIAGRAMM_KREIS_ID,
    seed,
    format: "T",
    ...kopf(ORT_DIAGRAMM),
    titel: "Anteile im Kreisdiagramm",
    auftrag: `${gesamt} Kinder wurden gefragt: ${t.ganzes} Wie viele von ihnen haben „${t.teile[i]}“ gewählt?`,
    tipps: [
      "Das ganze Diagramm sind alle befragten Kinder, also 100 Prozent.",
      "Lies den Anteil für diese Antwort in Prozent ab. Ein Prozent sind der hundertste Teil aller Kinder.",
      "Teile die Anzahl aller Kinder durch 100 und nimm das Ergebnis mal den abgelesenen Prozentwert.",
    ],
    erklaerung: `Für „${t.teile[i]}“ steht im Diagramm ${prozent[i]} %.\n${prozent[i]} % von ${gesamt} sind:\n${gesamt} : 100 · ${prozent[i]} = ${antwort}`,
    reiz: [{ art: "diagramm", typ: "kreis", daten, einheit: "%", unterschrift: "Anteile in Prozent" }],
    eingabe: zahlEingabe("Anzahl der Kinder"),
    erwartet: [String(antwort)],
    hinweis: "Prozent sind Hundertstel. Berechne erst, wie viel ein Prozent ist, und nimm das dann mal den abgelesenen Prozentwert.",
  };
}

/** S (mehrere richtig): Welche Aussagen passen zum Säulendiagramm? */
export function q1DiagrammAussagen(seed: number): AufgabeS {
  const z = zufall(seed);
  for (;;) {
    const { thema, daten, anzeige } = saeulenDaten(z, 5);
    const sortiert = [...daten].sort((a, b) => b.wert - a.wert);
    const hoechster = sortiert[0];
    const niedrigster = sortiert[4];
    const paare: [typeof daten[number], typeof daten[number]][] = [];
    for (const a of daten) for (const b of daten) if (a.wert > b.wert && a !== hoechster && b !== niedrigster) paare.push([a, b]);
    if (paare.length < 3) continue;
    const gewaehlt = z.auswahl(paare, 3);
    const wahre: string[] = [
      `„${hoechster.rubrik}“ hat den höchsten Wert.`,
      `„${niedrigster.rubrik}“ hat den niedrigsten Wert.`,
      ...gewaehlt.slice(0, 2).map(([a, b]) => `„${a.rubrik}“ hat einen höheren Wert als „${b.rubrik}“.`),
    ];
    const richtigeTexte = z.auswahl(wahre, z.int(2, 3));
    const nichtHoechster = z.pick(daten.filter((d) => d !== hoechster));
    const [fa, fb] = gewaehlt[2];
    const falsche: Opt[] = [
      nein(`„${nichtHoechster.rubrik}“ hat den höchsten Wert.`, `Vergleiche die Säulenhöhen. Die Säule „${nichtHoechster.rubrik}“ ist nicht die höchste.`, "da-dg-aussage-falsch"),
      nein(`„${fb.rubrik}“ hat einen höheren Wert als „${fa.rubrik}“.`, `Die Säule „${fa.rubrik}“ ist höher als die Säule „${fb.rubrik}“, nicht umgekehrt.`, "da-dg-aussage-falsch"),
      nein(`„${fa.rubrik}“ und „${fb.rubrik}“ haben gleich viel.`, "Die beiden Säulen sind verschieden hoch. Lies beide an der Achse ab.", "da-dg-aussage-falsch"),
    ];
    const liste: Opt[] = [...richtigeTexte.map(ok), ...z.auswahl(falsche, 2)];
    const texte = liste.map((o) => o.text);
    if (new Set(texte).size !== texte.length) continue;
    return {
      id: Q1_DIAGRAMM_AUSSAGEN_ID,
      seed,
      format: "S",
      ...kopf(ORT_DIAGRAMM),
      titel: "Welche Aussagen stimmen?",
      auftrag: `Das Diagramm zeigt ${thema.zeigt}. Welche Aussagen passen zum Diagramm? Wähle alle aus.`,
      tipps: [
        "Lies zuerst jede Säule an der Zahlenachse ab und schreibe die Werte auf.",
        "Prüfe dann jede Aussage einzeln gegen deine Werte.",
        "Eine Aussage über „höher“ oder „niedriger“ stimmt nur, wenn der Zahlenwert wirklich größer oder kleiner ist.",
      ],
      erklaerung: `Die Werte sind: ${daten.map((d) => `${d.rubrik} ${d.wert}`).join(", ")}.\nRichtig sind: ${richtigeTexte.join(" ")}`,
      reiz: anzeige,
      ...waehlen(z, liste),
      hinweis: "Lies die Werte der Säulen ab und prüfe jede Aussage mit Zahlen.",
    };
  }
}

/** S: Warum wirkt der Unterschied so groß? (Achse beginnt nicht bei 0) */
export function q1DiagrammAchse(seed: number): AufgabeS {
  const z = zufall(seed);
  const themen = [
    { frage: "Punkte im Mathetest", zeigt: "die Punkte im Mathetest", einheit: "Punkte", rubriken: ["Gruppe A", "Gruppe B", "Gruppe C"] },
    { frage: "Pflanzenhöhe in cm", zeigt: "die Pflanzenhöhe in cm", einheit: "cm", rubriken: ["Sorte A", "Sorte B", "Sorte C"] },
    { frage: "Akkulaufzeit in Minuten", zeigt: "die Akkulaufzeit in Minuten", einheit: "min", rubriken: ["Gerät A", "Gerät B", "Gerät C"] },
    { frage: "Preis in Euro", zeigt: "den Preis in Euro", einheit: "€", rubriken: ["Laden A", "Laden B", "Laden C"] },
  ];
  const t = z.pick(themen);
  const min = z.pick([50, 60, 70, 80, 90, 100]);
  const hB = z.int(2, 6);
  const k = z.pick([2, 3]);
  const vB = min + hB;
  const vA = min + k * hB;
  const vC = min + z.int(hB + 1, k * hB - 1);
  const daten = [{ rubrik: t.rubriken[0], wert: vA }, { rubrik: t.rubriken[1], wert: vB }, { rubrik: t.rubriken[2], wert: vC }];
  const vielfaches = k === 2 ? "doppelt" : "dreimal";
  const optionen: Opt[] = [
    ok("Die Achse beginnt nicht bei 0. Deshalb wirkt der Unterschied größer, als er ist."),
    nein(`${t.rubriken[0]} hat ${vielfaches} so viel wie ${t.rubriken[1]}, denn die Säule ist ${vielfaches} so hoch.`, `Lies die Zahlen an der Achse: ${t.rubriken[0]} hat ${vA}, ${t.rubriken[1]} hat ${vB}. Das ist weit weniger als ${vielfaches} so viel.`, "da-dg-achse-saeulenhoehe"),
    nein(`${t.rubriken[1]} hat fast nichts, denn die Säule ist ganz klein.`, `Die Säule ist klein, weil die Achse erst bei ${min} beginnt. ${t.rubriken[1]} hat ${vB}.`, "da-dg-achse-saeulenhoehe"),
  ];
  return {
    id: Q1_DIAGRAMM_ACHSE_ID,
    seed,
    format: "S",
    ...kopf(ORT_DIAGRAMM),
    titel: "Wenn ein Diagramm täuscht",
    auftrag: `Das Diagramm zeigt ${t.zeigt}. Welche Aussage stimmt?`,
    tipps: [
      "Sieh dir zuerst die Zahlen an der Achse an. Wo beginnt die Achse?",
      "Lies die Werte der Säulen ab und vergleiche die Zahlen, nicht nur die Höhen.",
      "Eine Säule ist nur dann doppelt so hoch wie eine andere, wenn die Achse bei 0 beginnt.",
    ],
    erklaerung: `Die Werte sind ${t.rubriken[0]} ${vA}, ${t.rubriken[1]} ${vB} und ${t.rubriken[2]} ${vC}. Die Achse beginnt erst bei ${min}.\nSo wirkt der Unterschied größer, als er ist. Ehrliche Säulendiagramme beginnen bei 0 oder weisen deutlich auf einen anderen Anfang hin.`,
    reiz: { art: "diagramm", typ: "saeulen", daten, einheit: t.einheit, min, max: min + 20, schritt: 5, werteZeigen: false, unterschrift: t.frage },
    ...waehlen(z, optionen),
    hinweis: "Lies die Zahlen an der Achse ab. Wo beginnt die Achse?",
  };
}

// =====================================================================================================================
// q1-1-4 · Perzeptron

export const Q1_PERZ_SUMME_ID = "q1-perz-summe";
export const Q1_PERZ_RECHNEN_ID = "q1-perz-rechnen";
export const Q1_PERZ_LOGIK_ID = "q1-perz-logik";
export const Q1_PERZ_LERNEN_ID = "q1-perz-lernen";
export const Q1_PERZ_TEST_ID = "q1-perz-test";
export const Q1_PERZ_AUSSAGEN_ID = "q1-perz-aussagen";

/** Zahl mit richtigem Minuszeichen für den Text */
const minus = (n: number) => (n < 0 ? `−${-n}` : String(n));
/** Faktor für eine Rechnung: negative Zahlen in Klammern */
const klammer = (n: number) => (n < 0 ? `(${minus(n)})` : String(n));
const gewichtSumme = (w: readonly number[], x: readonly number[]) => w.reduce((a, wi, i) => a + wi * x[i], 0);
const perzAusgabe = (w: readonly number[], theta: number, x: readonly number[]) => (gewichtSumme(w, x) >= theta ? 1 : 0);
/** Die Rechnung hinter der gewichteten Summe: „2 · 1 + 3 · 0“ */
const summeText = (w: readonly number[], x: readonly number[]) => w.map((wi, i) => `${klammer(wi)} · ${x[i]}`).join(" + ");

/** Skizze eines Perzeptrons: Eingaben links, Gewichte an den Pfeilen, Schwellenwert im Rechteck, Ausgabe rechts */
function perzSkizze(w: readonly number[], theta: number, x?: readonly number[]): Anzeige {
  const n = w.length;
  const mitte = 50 + ((n - 1) * 80) / 2;
  const knoten: GraphKnoten[] = [
    ...w.map((_, k): GraphKnoten => ({ id: `i${k}`, x: 80, y: 50 + k * 80, text: x ? `x${k + 1} = ${x[k]}` : `x${k + 1}`, form: "rechteck" })),
    { id: "p", x: 340, y: mitte, text: `Σ ≥ ${theta}`, form: "rechteck", hervor: true },
    { id: "y", x: 580, y: mitte, text: "y", form: "kreis" },
  ];
  const kanten: GraphKante[] = [
    ...w.map((wi, k): GraphKante => ({ von: `i${k}`, nach: "p", gerichtet: true, text: `w${k + 1} = ${minus(wi)}` })),
    { von: "p", nach: "y", gerichtet: true },
  ];
  return { art: "graph", knoten, kanten };
}

const PERZ_REGEL = {
  titel: "So rechnet ein Perzeptron",
  schritte: [
    "Jede Eingabe x mit ihrem Gewicht w malnehmen.",
    "Alle Ergebnisse addieren. Das ist die gewichtete Summe.",
    "Ist die Summe mindestens so groß wie der Schwellenwert, ist die Ausgabe y = 1, sonst y = 0.",
  ],
};

/** K (Erarbeitung): Gewichtete Summe und Ausgabe für drei Eingaben */
export function q1PerzSumme(seed: number): AufgabeK {
  const z = zufall(seed);
  for (;;) {
    const w = [z.int(1, 4), z.int(1, 4)];
    const theta = z.int(2, 6);
    const kombis = teilmenge(z, [[0, 0], [0, 1], [1, 0], [1, 1]], 3);
    const aus = kombis.map((x) => perzAusgabe(w, theta, x));
    if (!aus.includes(0) || !aus.includes(1)) continue;
    return {
      id: Q1_PERZ_SUMME_ID,
      seed,
      format: "K",
      ...kopf(ORT_PERZEPTRON),
      titel: "Gewichtete Summe und Ausgabe",
      auftrag: "Berechne für jede Eingabe die gewichtete Summe und die Ausgabe y des Perzeptrons.",
      regel: PERZ_REGEL,
      info: {
        titel: "Das Perzeptron",
        absaetze: [
          "Ein Perzeptron ist das einfachste künstliche Neuron. Es bekommt Eingaben, und jede Eingabe hat ein Gewicht, das ihre Wichtigkeit angibt.",
          "Es addiert alle Eingaben mal Gewicht. Erreicht diese Summe den Schwellenwert, gibt es 1 aus, sonst 0.",
        ],
        anzeige: perzSkizze([2, 1], 3),
      },
      tipps: [
        "Lies in der Skizze die Gewichte an den Pfeilen und den Schwellenwert im Rechteck ab.",
        "Rechne für jede Zeile: x1 mal w1 plus x2 mal w2.",
        "Vergleiche die Summe mit dem Schwellenwert: gleich oder größer ergibt 1, kleiner ergibt 0.",
      ],
      erklaerung: kombis.map((x, i) => `x1 = ${x[0]}, x2 = ${x[1]}:\n${summeText(w, x)} = ${gewichtSumme(w, x)}. ${gewichtSumme(w, x)} ${aus[i] ? "≥" : "<"} ${theta}, also y = ${aus[i]}.`).join("\n"),
      reiz: perzSkizze(w, theta),
      kopf: ["x1", "x2", "gewichtete Summe", "Ausgabe y"],
      zeilen: kombis.map((x, i) => [String(x[0]), String(x[1]), ganz(gewichtSumme(w, x)), feld([String(aus[i])], "0 oder 1")]),
      hinweis: "Rechne x1 mal w1 plus x2 mal w2. Die Ausgabe ist 1, wenn die Summe den Schwellenwert erreicht.",
    };
  }
}

/** T: Gewichtete Summe mit drei Eingaben und negativen Gewichten */
export function q1PerzRechnen(seed: number): AufgabeT {
  const z = zufall(seed);
  for (;;) {
    const w = [0, 1, 2].map(() => z.pick([-3, -2, -1, 1, 2, 3, 4]));
    const x = [0, 1, 2].map(() => z.int(0, 1));
    if (!w.some((wi) => wi < 0) || x.reduce((a, b) => a + b, 0) < 2) continue;
    const s = gewichtSumme(w, x);
    const theta = z.int(1, 3);
    return {
      id: Q1_PERZ_RECHNEN_ID,
      seed,
      format: "T",
      ...kopf(ORT_PERZEPTRON),
      titel: "Negative Gewichte",
      auftrag: "Das Perzeptron bekommt die Eingaben aus dem Bild. Wie groß ist die gewichtete Summe?",
      tipps: [
        "Rechne jede Eingabe mal ihr Gewicht. Eine Eingabe 0 ergibt immer 0.",
        "Ein negatives Gewicht macht den Beitrag kleiner: Wird es mit 1 malgenommen, wird es abgezogen.",
        "Zähle am Ende alle Beiträge zusammen. Das Ergebnis kann auch negativ sein.",
      ],
      erklaerung: `${summeText(w, x)} = ${minus(s)}\nDie Ausgabe wäre ${s >= theta ? 1 : 0}, weil ${minus(s)} ${s >= theta ? "≥" : "<"} ${theta}.`,
      reiz: [perzSkizze(w, theta, x)],
      eingabe: zahlEingabe("Summe"),
      erwartet: s < 0 ? [String(s), String(s).replace("-", "−")] : [String(s)],
      hinweis: "Rechne jede Eingabe mal ihr Gewicht und addiere die Beiträge. Negative Gewichte ziehen etwas ab.",
    };
  }
}

type Gatter = "UND" | "ODER";
const gatterWert = (g: Gatter, a: number, b: number) => (g === "UND" ? (a && b ? 1 : 0) : a || b ? 1 : 0);
const KOMBIS: readonly (readonly [number, number])[] = [[0, 0], [0, 1], [1, 0], [1, 1]];

/** Schwellenwert, mit dem ein Perzeptron mit den Gewichten w1, w2 das Gatter ergibt */
function gatterTheta(z: Zufall, g: Gatter, w1: number, w2: number): number {
  return g === "UND" ? z.int(Math.max(w1, w2) + 1, w1 + w2) : z.int(1, Math.min(w1, w2));
}

/** S: Welche Einstellung macht das Perzeptron zu UND (oder ODER)? */
export function q1PerzLogik(seed: number): AufgabeS {
  const z = zufall(seed);
  for (;;) {
    const ziel = z.pick(["UND", "ODER"] as const);
    const anderes: Gatter = ziel === "UND" ? "ODER" : "UND";
    const dreier = (g: Gatter | "immer1" | "immer0") => {
      const w1 = z.int(1, 3);
      const w2 = z.int(1, 3);
      return { w1, w2, theta: g === "immer1" ? 0 : g === "immer0" ? w1 + w2 + 1 : gatterTheta(z, g, w1, w2) };
    };
    const kandidaten = [dreier(ziel), dreier(anderes), dreier("immer1"), dreier("immer0")];
    const text3 = (d: { w1: number; w2: number; theta: number }) => `w1 = ${d.w1}, w2 = ${d.w2}, Schwellenwert ${d.theta}`;
    if (new Set(kandidaten.map(text3)).size < 4) continue;
    const ausD = (d: { w1: number; w2: number; theta: number }, k: readonly [number, number]) => perzAusgabe([d.w1, d.w2], d.theta, k);
    const liste: Opt[] = kandidaten.map((d, i) => {
      if (i === 0) return ok(text3(d));
      const fehlerZeile = KOMBIS.find((k) => ausD(d, k) !== gatterWert(ziel, k[0], k[1]))!;
      return nein(text3(d), `Bei x1 = ${fehlerZeile[0]} und x2 = ${fehlerZeile[1]} gibt dieses Perzeptron ${ausD(d, fehlerZeile)}, gewünscht ist ${gatterWert(ziel, fehlerZeile[0], fehlerZeile[1])}.`, "da-perz-falsches-gatter");
    });
    const richtig = kandidaten[0];
    return {
      id: Q1_PERZ_LOGIK_ID,
      seed,
      format: "S",
      ...kopf(ORT_PERZEPTRON),
      titel: `Ein Perzeptron als ${ziel}`,
      auftrag: `Ein Perzeptron mit zwei Eingaben soll das logische ${ziel} berechnen. Welche Einstellung funktioniert?`,
      info: {
        titel: "Logische Gatter mit einem Perzeptron",
        absaetze: [
          "UND gibt 1 aus, wenn beide Eingaben 1 sind. ODER gibt 1 aus, wenn mindestens eine Eingabe 1 ist.",
          "Ein Perzeptron kann beides, wenn Gewichte und Schwellenwert passen. Du prüfst es, indem du alle vier Eingabepaare durchrechnest.",
        ],
        anzeige: tab(["x1", "x2", "UND", "ODER"], KOMBIS.map((k) => [String(k[0]), String(k[1]), String(gatterWert("UND", ...k)), String(gatterWert("ODER", ...k))])),
      },
      tipps: [
        "Rechne für jede Einstellung alle vier Eingabepaare durch und vergleiche mit der Tabelle.",
        ziel === "UND" ? "Beim UND darf ein einzelnes Gewicht den Schwellenwert nicht erreichen. Erst beide zusammen schaffen es." : "Beim ODER muss schon ein einzelnes Gewicht den Schwellenwert erreichen.",
        "Prüfe zuerst die Paare (1, 0) und (0, 1), dann (1, 1). Bei (0, 0) ist die Summe immer 0.",
      ],
      erklaerung: `Mit ${text3(richtig)} ergibt sich:\n${KOMBIS.map((k) => `x1 = ${k[0]}, x2 = ${k[1]}: Summe ${k[0] * richtig.w1 + k[1] * richtig.w2}, Ausgabe ${ausD(richtig, k)}`).join("\n")}\nDas ist genau ${ziel}.`,
      reiz: tab(["x1", "x2", `gewünscht: ${ziel}`], KOMBIS.map((k) => [String(k[0]), String(k[1]), String(gatterWert(ziel, k[0], k[1]))])),
      ...waehlen(z, liste),
      hinweis: "Rechne alle vier Eingabepaare durch und suche das Paar, bei dem die Ausgabe nicht stimmt.",
    };
  }
}

/** K: Ein Lernschritt des Perzeptrons (Gewichte nach der Lernregel anpassen) */
export function q1PerzLernen(seed: number): AufgabeK {
  const z = zufall(seed);
  for (;;) {
    const x = [z.int(0, 1), z.int(0, 1)];
    if (x[0] + x[1] === 0) continue;
    const w = [z.int(-2, 3), z.int(-2, 3)];
    const theta = z.int(1, 3);
    const soll = z.int(0, 1);
    const s = gewichtSumme(w, x);
    const y = s >= theta ? 1 : 0;
    const fehler = soll - y;
    if (fehler === 0) continue;
    const neu = w.map((wi, i) => wi + fehler * x[i]);
    return {
      id: Q1_PERZ_LERNEN_ID,
      seed,
      format: "K",
      ...kopf(ORT_PERZEPTRON),
      titel: "Ein Lernschritt",
      auftrag: "Das Perzeptron lernt aus einem Beispiel. Rechne Summe, Ausgabe und Fehler aus und passe beide Gewichte an.",
      regel: {
        titel: "Die Lernregel",
        schritte: [
          "Gewichtete Summe berechnen und die Ausgabe y bestimmen.",
          "Fehler = Sollwert − y.",
          "Jedes Gewicht neu: neues w = altes w + Fehler · x, mit dem x, das zu diesem Gewicht gehört.",
        ],
      },
      tipps: [
        "Rechne zuerst wie immer: Eingaben mal Gewichte, addieren, mit dem Schwellenwert vergleichen.",
        "Der Fehler ist der Sollwert minus die Ausgabe. Er kann 1, 0 oder −1 sein.",
        "Ist x = 0, ändert sich das zugehörige Gewicht nicht. Bei x = 1 kommt der Fehler dazu.",
      ],
      erklaerung: `${summeText(w, x)} = ${minus(s)}. Ausgabe y = ${y}, weil ${minus(s)} ${y ? "≥" : "<"} ${theta}.\nFehler = Sollwert − y = ${soll} − ${y} = ${minus(fehler)}\nNeues w1 = ${minus(w[0])} + ${klammer(fehler)} · ${x[0]} = ${minus(neu[0])}\nNeues w2 = ${minus(w[1])} + ${klammer(fehler)} · ${x[1]} = ${minus(neu[1])}`,
      reiz: perzSkizze(w, theta, x),
      kopf: ["Größe", "Wert"],
      zeilen: [
        ["Sollwert", String(soll)],
        ["gewichtete Summe", ganz(s)],
        ["Ausgabe y", feld([String(y)], "0 oder 1")],
        ["Fehler (Sollwert − y)", ganz(fehler)],
        ["neues w1", ganz(neu[0])],
        ["neues w2", ganz(neu[1])],
      ],
      hinweis: "Arbeite von oben nach unten: erst die Summe, dann y, dann der Fehler, dann die neuen Gewichte.",
    };
  }
}

/** K: Ein Perzeptron mit festen Gewichten gegen das gewünschte UND oder ODER testen */
export function q1PerzTest(seed: number): AufgabeK {
  const z = zufall(seed);
  for (;;) {
    const ziel = z.pick(["UND", "ODER"] as const);
    const w = [z.int(1, 3), z.int(1, 3)];
    const theta = z.int(1, 5);
    const falsch = KOMBIS.filter((k) => perzAusgabe(w, theta, k) !== gatterWert(ziel, k[0], k[1])).length;
    if (falsch < 1 || falsch > 2) continue;
    const reihe = z.mischen(KOMBIS);
    return {
      id: Q1_PERZ_TEST_ID,
      seed,
      format: "K",
      ...kopf(ORT_PERZEPTRON),
      titel: "Ist das Perzeptron schon gut?",
      auftrag: `Das Perzeptron soll ${ziel} berechnen. Trage die Ausgabe y ein und schreibe ja, wenn sie zum Sollwert passt, sonst nein.`,
      tipps: [
        "Die Summe steht schon in der Tabelle. Vergleiche sie mit dem Schwellenwert im Rechteck.",
        "Die Summe muss mindestens so groß sein wie der Schwellenwert, damit y = 1 ist.",
        "Vergleiche dann y mit der Spalte „Soll“. Sind beide gleich, schreibst du ja.",
      ],
      erklaerung: `${reihe.map((k) => `x1 = ${k[0]}, x2 = ${k[1]}: Summe ${gewichtSumme(w, k)}, y = ${perzAusgabe(w, theta, k)}, Soll ${gatterWert(ziel, k[0], k[1])}`).join("\n")}\nIn ${falsch} Zeile${falsch === 1 ? "" : "n"} stimmt die Ausgabe nicht. Dort müsste das Perzeptron noch lernen.`,
      reiz: perzSkizze(w, theta),
      kopf: ["x1", "x2", "Soll", "Summe", "Ausgabe y", "passt?"],
      zeilen: reihe.map((k) => [String(k[0]), String(k[1]), String(gatterWert(ziel, k[0], k[1])), String(gewichtSumme(w, k)), feld([String(perzAusgabe(w, theta, k))], "0 oder 1"), feld([perzAusgabe(w, theta, k) === gatterWert(ziel, k[0], k[1]) ? "ja" : "nein"], "ja oder nein")]),
      hinweis: "y ist 1, wenn die Summe den Schwellenwert erreicht. Danach vergleichst du y mit dem Sollwert.",
    };
  }
}

const PERZ_WAHR: readonly string[] = [
  "Ein Perzeptron multipliziert jede Eingabe mit einem Gewicht und addiert die Ergebnisse.",
  "Ist die gewichtete Summe kleiner als der Schwellenwert, gibt das Perzeptron 0 aus.",
  "Beim Lernen werden die Gewichte angepasst, wenn die Ausgabe falsch war.",
  "Ein einzelnes Perzeptron kann zum Beispiel UND und ODER darstellen.",
  "Die Ausgabe eines einfachen Perzeptrons ist entweder 0 oder 1.",
  "Je größer ein Gewicht, desto stärker beeinflusst die zugehörige Eingabe die Summe.",
];
const PERZ_FALSCH: readonly { text: string; hinweis: string }[] = [
  { text: "Ein Perzeptron bekommt seine Gewichte fest vom Programmierer und lernt nie dazu.", hinweis: "Gerade das Lernen aus Beispielen ist die Besonderheit: Die Gewichte werden angepasst." },
  { text: "Das Gewicht legt fest, wie viele Eingaben das Perzeptron hat.", hinweis: "Das Gewicht gibt an, wie wichtig eine Eingabe ist, nicht wie viele es gibt." },
  { text: "War die Ausgabe richtig, werden die Gewichte trotzdem stark verändert.", hinweis: "Bei richtiger Ausgabe ist der Fehler 0, und die Gewichte bleiben gleich." },
  { text: "Die Ausgabe des Perzeptrons ist immer die gewichtete Summe selbst.", hinweis: "Die Summe wird mit dem Schwellenwert verglichen. Ausgegeben wird nur 0 oder 1." },
  { text: "Der Schwellenwert wird mit den Eingaben malgenommen.", hinweis: "Mit den Eingaben werden die Gewichte malgenommen. Der Schwellenwert ist die Grenze, mit der die Summe verglichen wird." },
];

/** S (mehrere richtig): Aussagen über das Perzeptron */
export function q1PerzAussagen(seed: number): AufgabeS {
  const z = zufall(seed);
  const wahre = z.auswahl(PERZ_WAHR, z.int(2, 3));
  const falsche = z.auswahl(PERZ_FALSCH, 2);
  const liste: Opt[] = [...wahre.map(ok), ...falsche.map((f) => nein(f.text, f.hinweis, "da-perz-aussage-falsch"))];
  return {
    id: Q1_PERZ_AUSSAGEN_ID,
    seed,
    format: "S",
    ...kopf(ORT_PERZEPTRON),
    titel: "Wie funktioniert ein Perzeptron?",
    auftrag: "Welche Aussagen über das Perzeptron stimmen? Wähle alle aus.",
    tipps: [
      "Erinnere dich an die drei Schritte: gewichten, addieren, mit dem Schwellenwert vergleichen.",
      "Überlege bei jeder Aussage, ob sie zu diesen drei Schritten oder zum Lernen mit der Lernregel passt.",
      "Entscheide bei jeder Aussage einzeln, ob sie stimmt. Es können mehrere richtig sein.",
    ],
    erklaerung: `Richtig sind:\n${wahre.join("\n")}\nEin Perzeptron gewichtet, addiert, vergleicht mit dem Schwellenwert und gibt 0 oder 1 aus. Beim Lernen ändert es seine Gewichte nur, wenn die Ausgabe falsch war.`,
    reiz: text("Perzeptron: Eingaben, Gewichte, Schwellenwert, Ausgabe"),
    ...waehlen(z, liste),
    ohneBuehne: true,
    hinweis: "Prüfe jede Aussage gegen die drei Schritte des Perzeptrons.",
  };
}

// =====================================================================================================================
// q1-1-5 · Einfache KI-Verfahren

export const Q1_KNN_KLASSE_ID = "q1-knn-klasse";
export const Q1_KNN_ABSTAND_ID = "q1-knn-abstand";
export const Q1_KNN_NACHBARN_ID = "q1-knn-nachbarn";
export const Q1_BAUM_AUSFUEHREN_ID = "q1-baum-ausfuehren";
export const Q1_TEST_AUSWERTEN_ID = "q1-test-auswerten";
export const Q1_TRAIN_TEST_ID = "q1-train-test";
export const Q1_REGELN_LERNEN_ID = "q1-regeln-oder-lernen";

interface Pkt {
  x: number;
  y: number;
}
/** In allen k-NN-Übungen dieselbe Abstandsart: Unterschied in x plus Unterschied in y */
const manhattan = (a: Pkt, b: Pkt) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const ABSTAND_SATZ = "Abstand: Unterschied in x plus Unterschied in y.";

/** S (Erarbeitung): Klasse eines neuen Punktes nach den k nächsten Nachbarn, gezeichnet in einem Gitter */
export function q1KnnKlasse(seed: number): AufgabeS {
  const z = zufall(seed);
  for (;;) {
    const k = z.pick([1, 3]);
    const zellen: Pkt[] = [];
    for (let x = 0; x <= 8; x++) for (let y = 0; y <= 4; y++) zellen.push({ x, y });
    const punkte = z.auswahl(zellen, 8);
    const neu = punkte[7];
    const klassen = z.mischen(["A", "A", "A", "B", "B", "B", z.pick(["A", "B"])]);
    const training = punkte.slice(0, 7).map((p, i) => ({ ...p, klasse: klassen[i], d: manhattan(p, neu) }));
    const nah = [...training].sort((a, b) => a.d - b.d);
    if (nah[k].d === nah[k - 1].d) continue;
    const zaehle = (liste: readonly { klasse: string }[], c: string) => liste.filter((p) => p.klasse === c).length;
    const ergebnis = zaehle(nah.slice(0, k), "A") > k / 2 ? "A" : "B";
    const insgesamt = zaehle(training, "A") > 3 ? "A" : "B";
    if (ergebnis === insgesamt) continue;
    const abstand = 76;
    const knoten: GraphKnoten[] = [
      ...training.map((p, i): GraphKnoten => ({ id: `p${i}`, x: 60 + p.x * abstand, y: 40 + p.y * abstand, text: p.klasse, form: p.klasse === "A" ? "kreis" : "rechteck" })),
      { id: "neu", x: 60 + neu.x * abstand, y: 40 + neu.y * abstand, text: "?", form: "kreis", hervor: true },
    ];
    const nachbarn = nah.slice(0, k).map((p) => p.klasse).join(", ");
    const optionen: Opt[] = (["A", "B"] as const).map((c) =>
      c === ergebnis ? ok(`Klasse ${c}`) : nein(`Klasse ${c}`, `Zähle nur ${k === 1 ? "den einen nächsten Punkt" : `die ${k} nächsten Punkte`}, nicht alle Punkte im Bild. Dort liegt die Mehrheit sonst bei Klasse ${c}.`, "da-knn-alle-gezaehlt"),
    );
    return {
      id: Q1_KNN_KLASSE_ID,
      seed,
      format: "S",
      ...kopf(ORT_VERFAHREN),
      titel: "Zu welcher Klasse gehört der Punkt?",
      auftrag: `Der neue Punkt „?“ bekommt die Klasse ${k === 1 ? "seines nächsten Nachbarn" : `seiner ${k} nächsten Nachbarn`} (k = ${k}). ${ABSTAND_SATZ} Welche Klasse bekommt er?`,
      info: {
        titel: "k nächste Nachbarn",
        absaetze: [
          "Bei bekannten Beispielen ist die Klasse schon bekannt, hier A (Kreis) und B (Rechteck). Ein neuer Punkt soll nun auch eine Klasse bekommen.",
          "Dazu sucht man die k Punkte, die ihm am nächsten liegen. Die Klasse, die unter diesen Nachbarn am häufigsten vorkommt, bekommt der neue Punkt.",
          "Wie nah ein Punkt liegt, misst man hier mit dem Abstand: Unterschied in x plus Unterschied in y. Im Gitter sind das die Schritte nach rechts oder links plus die Schritte nach oben oder unten.",
        ],
      },
      tipps: [
        "Zähle für die Punkte im Gitter die Schritte waagerecht plus die Schritte senkrecht bis zum Fragezeichen. Je weniger Schritte, desto näher.",
        `Suche ${k === 1 ? "den einen Punkt, der dem Fragezeichen am nächsten liegt" : `die ${k} Punkte, die dem Fragezeichen am nächsten liegen`}. Die weit entfernten Punkte zählen nicht.`,
        k === 1 ? "Die Klasse dieses einen Punktes bekommt der neue Punkt." : "Zähle unter den nächsten Nachbarn, welche Klasse häufiger vorkommt. Sie bekommt der neue Punkt.",
      ],
      erklaerung: `Gemessen wird der Abstand als Unterschied in x plus Unterschied in y. ${k === 1 ? "Der nächste Nachbar gehört" : `Die ${k} nächsten Nachbarn gehören`} zu: ${nachbarn}.\nDie häufigste Klasse unter ihnen ist ${ergebnis}. Darum bekommt der neue Punkt die Klasse ${ergebnis}.`,
      reiz: { art: "graph", knoten, kanten: [], unterschrift: "Kreis: Klasse A, Rechteck: Klasse B, ?: neuer Punkt. Abstand: Unterschied in x plus Unterschied in y" },
      ...waehlen(z, optionen),
      hinweis: `Zähle nur ${k === 1 ? "den nächsten Punkt" : `die ${k} nächsten Punkte`}.`,
    };
  }
}

/** K: Abstände eines neuen Punktes zu vier bekannten Punkten berechnen */
export function q1KnnAbstand(seed: number): AufgabeK {
  const z = zufall(seed);
  const zellen: Pkt[] = [];
  for (let x = 0; x <= 9; x++) for (let y = 0; y <= 9; y++) zellen.push({ x, y });
  const punkte = z.auswahl(zellen, 5);
  const neu = punkte[4];
  const training = punkte.slice(0, 4).map((p) => ({ ...p, klasse: z.pick(["A", "B"]), d: manhattan(p, neu) }));
  return {
    id: Q1_KNN_ABSTAND_ID,
    seed,
    format: "K",
    ...kopf(ORT_VERFAHREN),
    titel: "Abstände berechnen",
    auftrag: `Berechne den Abstand jedes Punktes zum neuen Punkt N (x = ${neu.x}, y = ${neu.y}). Abstand: Unterschied in x plus Unterschied in y.`,
    regel: {
      titel: "Abstand zweier Punkte",
      schritte: ["Unterschied der x-Werte bestimmen, ohne Vorzeichen.", "Unterschied der y-Werte bestimmen, ohne Vorzeichen.", "Beide Unterschiede addieren. Das ist der Abstand."],
    },
    tipps: [
      "Du brauchst nur die x- und die y-Werte des Punktes und von N.",
      "Der Unterschied zweier Zahlen ist immer die größere minus die kleinere.",
      "Zum Beispiel zählt der Unterschied zwischen 2 und 7 als 5, egal in welche Richtung.",
    ],
    erklaerung: training.map((p, i) => `P${i + 1}:\n|${p.x} − ${neu.x}| + |${p.y} − ${neu.y}| = ${Math.abs(p.x - neu.x)} + ${Math.abs(p.y - neu.y)} = ${p.d}`).join("\n"),
    reiz: tab(["Punkt", "x", "y", "Klasse"], [...training.map((p, i) => [`P${i + 1}`, String(p.x), String(p.y), p.klasse]), ["N", String(neu.x), String(neu.y), "?"]]),
    kopf: ["Punkt", "Abstand zu N"],
    zeilen: training.map((p, i) => [`P${i + 1}`, ganz(p.d)]),
    hinweis: "Bilde den Unterschied der x-Werte und den der y-Werte, jeweils ohne Vorzeichen, und addiere beide.",
  };
}

const KLASSENPAARE: readonly (readonly [string, string])[] = [
  ["Hund", "Katze"], ["Apfel", "Birne"], ["Fußball", "Handball"], ["Rose", "Tulpe"], ["Bus", "Bahn"], ["Tee", "Kakao"], ["Eiche", "Buche"], ["Geige", "Flöte"],
];

/** T: Klasse eines neuen Punktes nach den drei nächsten Nachbarn, mit Abständen aus der Tabelle */
export function q1KnnNachbarn(seed: number): AufgabeT {
  const z = zufall(seed);
  for (;;) {
    const zellen: Pkt[] = [];
    for (let x = 0; x <= 9; x++) for (let y = 0; y <= 9; y++) zellen.push({ x, y });
    const punkte = z.auswahl(zellen, 8);
    const neu = punkte[7];
    const paar = z.pick(KLASSENPAARE);
    const klassen = z.mischen([paar[0], paar[0], paar[0], paar[1], paar[1], paar[1], z.pick(paar)]);
    const training = punkte.slice(0, 7).map((p, i) => ({ ...p, klasse: klassen[i], d: manhattan(p, neu) }));
    const nah = [...training].sort((a, b) => a.d - b.d);
    if (nah[2].d === nah[3].d) continue;
    const ergebnis = nah.slice(0, 3).filter((p) => p.klasse === paar[0]).length >= 2 ? paar[0] : paar[1];
    return {
      id: Q1_KNN_NACHBARN_ID,
      seed,
      format: "T",
      ...kopf(ORT_VERFAHREN),
      titel: "Nächste Nachbarn finden",
      auftrag: `Zu welcher Klasse gehört der neue Punkt N (x = ${neu.x}, y = ${neu.y}) bei k = 3? Abstand: Unterschied in x plus Unterschied in y.`,
      tipps: [
        "Berechne für jeden bekannten Punkt den Abstand zu N und schreibe ihn dazu.",
        "Die drei Punkte mit den kleinsten Abständen sind die drei nächsten Nachbarn.",
        "Zähle, welche Klasse unter diesen drei Nachbarn öfter vorkommt.",
      ],
      erklaerung: `Abstände: ${training.map((p, i) => `P${i + 1} ${p.d}`).join(", ")}.\nDie drei nächsten Nachbarn sind ${nah.slice(0, 3).map((p) => `P${training.indexOf(p) + 1} (${p.klasse})`).join(", ")}.\nAm häufigsten kommt ${ergebnis} vor.`,
      reiz: [tab(["Punkt", "x", "y", "Klasse"], training.map((p, i) => [`P${i + 1}`, String(p.x), String(p.y), p.klasse]))],
      eingabe: textEingabe("Klasse", "Wort"),
      erwartet: [ergebnis],
      hinweis: "Nur die drei kleinsten Abstände zählen. Schreibe die Klasse mit ihrem Namen.",
    };
  }
}

type Merkmal = { q: string; art: "zahl"; grenze: number; einheit: string } | { q: string; art: "ja-nein" };

const ENTSCHEIDUNG_BLAETTER = ["Draußen spielen", "Schwimmen gehen", "Drinnen bleiben", "Rad fahren", "Ins Kino gehen", "Lesen"] as const;

/** S: Ein Entscheidungsbaum wird für einen Fall durchlaufen */
export function q1BaumAusfuehren(seed: number): AufgabeS {
  const z = zufall(seed);
  for (;;) {
    const temperatur = { q: "Temperatur", art: "zahl", grenze: z.int(14, 24), einheit: "°C" } as const;
    const wind = { q: "Wind", art: "zahl", grenze: z.int(4, 8) * 5, einheit: "km/h" } as const;
    const regen: Merkmal = { q: "Regen", art: "ja-nein" };
    const reihe: Merkmal[] = z.mischen([temperatur, wind, regen]);
    const [wurzel, linksFrage, rechtsFrage] = reihe;
    const fall = { Temperatur: z.int(8, 30), Wind: z.int(10, 45), Regen: z.int(0, 1) === 1 };
    const wert = (m: Merkmal) => (m.q === "Temperatur" ? fall.Temperatur : m.q === "Wind" ? fall.Wind : fall.Regen ? 1 : 0);
    if (reihe.some((m) => m.art === "zahl" && wert(m) === m.grenze)) continue;
    const ja = (m: Merkmal) => (m.art === "ja-nein" ? fall.Regen : wert(m) > m.grenze);
    const frage = (m: Merkmal) => (m.art === "ja-nein" ? "Regnet es?" : `${m.q} > ${m.grenze}?`);
    const blaetter = z.auswahl(ENTSCHEIDUNG_BLAETTER, 3);
    const blatt = [blaetter[0], blaetter[1], blaetter[1], blaetter[2]];
    const mischung = z.mischen(blatt);
    if (new Set(mischung).size < 3) continue;
    // Blätter von links nach rechts: (ja, nein) unter der linken Frage, dann (ja, nein) unter der rechten Frage
    const weg = ja(wurzel) ? (ja(linksFrage) ? 0 : 1) : ja(rechtsFrage) ? 2 : 3;
    const ergebnis = mischung[weg];
    const knoten: GraphKnoten[] = [
      { id: "w", x: 360, y: 50, text: frage(wurzel), form: "rechteck" },
      { id: "l", x: 180, y: 160, text: frage(linksFrage), form: "rechteck" },
      { id: "r", x: 540, y: 160, text: frage(rechtsFrage), form: "rechteck" },
      ...mischung.map((b, i): GraphKnoten => ({ id: `b${i}`, x: 90 + i * 180, y: 270, text: b, form: "rechteck", ende: true })),
    ];
    const kanten: GraphKante[] = [
      { von: "w", nach: "l", text: "ja", gerichtet: true },
      { von: "w", nach: "r", text: "nein", gerichtet: true },
      { von: "l", nach: "b0", text: "ja", gerichtet: true },
      { von: "l", nach: "b1", text: "nein", gerichtet: true },
      { von: "r", nach: "b2", text: "ja", gerichtet: true },
      { von: "r", nach: "b3", text: "nein", gerichtet: true },
    ];
    const antwortJa = ja(wurzel);
    const zweite = antwortJa ? linksFrage : rechtsFrage;
    /** Was heute zu einer Frage gilt, als Satz für den Hinweis */
    const heute = (m: Merkmal): string =>
      m.art === "ja-nein"
        ? `Bei „${frage(m)}“ lautet die Antwort heute ${fall.Regen ? "ja, denn es regnet" : "nein, denn es regnet nicht"}.`
        : `Bei „${frage(m)}“ gilt heute ${wert(m)} ${m.einheit}, die Antwort ist also ${ja(m) ? "ja" : "nein"}.`;
    // Je falscher Option: der Knoten, an dem ihr Weg vom richtigen abbiegt (bei zwei Blättern mit demselben Ergebnis das nähere)
    const optionen: Opt[] = blaetter.map((b) => {
      if (b === ergebnis) return ok(b);
      const plaetze = mischung.map((x, i) => (x === b ? i : -1)).filter((i) => i >= 0);
      const nah = plaetze.find((i) => i >> 1 === weg >> 1) ?? plaetze[0];
      const knotenFalsch = nah >> 1 === weg >> 1 ? zweite : wurzel;
      return nein(b, `${heute(knotenFalsch)} Der Pfeil zu diesem Ergebnis gehört zur anderen Antwort.`, "da-baum-falscher-ast");
    });
    const fallText = `${fall.Temperatur} °C, ${fall.Regen ? "es regnet" : "es regnet nicht"}, Wind ${fall.Wind} km/h`;
    return {
      id: Q1_BAUM_AUSFUEHREN_ID,
      seed,
      format: "S",
      ...kopf(ORT_VERFAHREN),
      titel: "Den Entscheidungsbaum durchlaufen",
      auftrag: `Heute: ${fallText}. Was empfiehlt der Entscheidungsbaum?`,
      info: {
        titel: "Entscheidungsbaum",
        absaetze: [
          "Ein Entscheidungsbaum besteht aus Fragen. An jeder Frage folgst du dem Pfeil „ja“ oder „nein“, bis du bei einem Ergebnis ankommst.",
          "Er wird aus Beispieldaten gebaut. Ein fertiger Baum kann neue Fälle schnell entscheiden, indem er nur diesen einen Weg abgeht.",
        ],
      },
      tipps: [
        "Beginne ganz oben bei der ersten Frage. Vergleiche sie mit den Werten von heute.",
        "Folge dem Pfeil, der zur Antwort passt. Bei „>“ musst du prüfen, ob der Wert wirklich größer ist.",
        "Gehe weiter, bis du ein Ergebnis mit doppeltem Rand erreichst. Dort endet der Weg.",
      ],
      erklaerung: `Erste Frage: ${frage(wurzel)} Antwort: ${antwortJa ? "ja" : "nein"}.\nZweite Frage: ${frage(zweite)} Antwort: ${ja(zweite) ? "ja" : "nein"}.\nDas Ergebnis ist: ${ergebnis}.`,
      reiz: { art: "graph", knoten, kanten },
      ...waehlen(z, optionen),
      hinweis: "Gehe die Fragen der Reihe nach durch und vergleiche jede mit den Werten von heute.",
    };
  }
}

/** K (Erarbeitung): Testdaten auswerten, Treffer zählen, Genauigkeit */
export function q1TestAuswerten(seed: number): AufgabeK {
  const z = zufall(seed);
  const paar = z.pick(KLASSENPAARE);
  const fehler = z.int(1, 3);
  const falschNr = z.auswahl([0, 1, 2, 3, 4], fehler);
  const zeilen = Array.from({ length: 5 }, (_, i) => {
    const wirklich = z.pick(paar);
    const andere = wirklich === paar[0] ? paar[1] : paar[0];
    return { nr: i + 1, wirklich, modell: falschNr.includes(i) ? andere : wirklich };
  });
  const treffer = 5 - fehler;
  return {
    id: Q1_TEST_AUSWERTEN_ID,
    seed,
    format: "K",
    ...kopf(ORT_VERFAHREN),
    titel: "Das Modell mit Testdaten prüfen",
    auftrag: "Das Modell hat fünf neue Testbeispiele beurteilt. Trage ein, ob es getroffen hat, und berechne die Genauigkeit.",
    info: {
      titel: "Trainingsdaten und Testdaten",
      absaetze: [
        "Mit den Trainingsdaten lernt ein Modell. Danach prüft man es mit Testdaten, also mit Beispielen, die es noch nie gesehen hat.",
        "Die Genauigkeit sagt, welcher Anteil der Testbeispiele richtig war: Treffer geteilt durch alle Beispiele, in Prozent.",
      ],
    },
    tipps: [
      "Ein Treffer liegt vor, wenn „Wirklich“ und „Modell sagt“ übereinstimmen.",
      "Zähle alle Treffer. Alle fünf Beispiele zusammen sind 100 Prozent.",
      "Jedes der fünf Beispiele zählt gleich viel. Teile 100 Prozent durch 5 und nimm das Ergebnis mal die Zahl der Treffer.",
    ],
    erklaerung: `Treffer: ${treffer} von 5.\nJedes Beispiel zählt 20 Prozent, also ${treffer} · 20 = ${treffer * 20}. Die Genauigkeit beträgt ${treffer * 20} Prozent.`,
    kopf: ["Beispiel", "Wirklich", "Modell sagt", "Treffer?"],
    zeilen: [
      ...zeilen.map((r) => [String(r.nr), r.wirklich, r.modell, feld([r.wirklich === r.modell ? "ja" : "nein"], "ja oder nein")]),
      ["Treffer", "", "", ganz(treffer)],
      ["Genauigkeit in %", "", "", ganz(treffer * 20)],
    ],
    hinweis: "Vergleiche in jeder Zeile „Wirklich“ und „Modell sagt“. Sind beide gleich, ist es ein Treffer.",
  };
}

/** S: Warum ist ein Test mit den Trainingsdaten wertlos? */
export function q1TrainTest(seed: number): AufgabeS {
  const z = zufall(seed);
  const n = z.int(4, 160) * 5;
  const dinge = [
    { was: "Hundefotos und Katzenfotos", art: "Fotos" },
    { was: "handgeschriebene Ziffern", art: "Bilder" },
    { was: "Spam-Mails und normale Mails", art: "Mails" },
    { was: "Apfelsorten", art: "Fotos" },
    { was: "Blätter verschiedener Bäume", art: "Fotos" },
    { was: "Sprachaufnahmen mit Befehlen", art: "Aufnahmen" },
    { was: "Wetterlagen", art: "Messreihen" },
    { was: "Vogelstimmen", art: "Aufnahmen" },
  ];
  const d = z.pick(dinge);
  const optionen: Opt[] = [
    ok("Die Testdaten müssen neu sein. Das Modell kann die Trainingsbeispiele auswendig kennen."),
    nein(`${n} ${d.art} sind zu wenig. Mit mehr Trainingsdaten wäre der Test aussagekräftig.`, "Es kommt nicht auf die Menge an. Entscheidend ist, dass die Testbeispiele dem Modell neu sind.", "da-test-menge-gedacht"),
    nein("Ein Ergebnis von 100 Prozent ist unmöglich, es müssen immer Fehler dabei sein.", "Ein Modell kann auf Testdaten durchaus alles richtig haben. Das Problem ist hier ein anderes: Die Beispiele kannte es schon.", "da-test-fehler-noetig"),
    nein("Die Testdaten dürfen nur halb so viele sein wie die Trainingsdaten.", "Wie viele Testbeispiele es sind, ist nicht das Problem. Sie dürfen nur nicht schon im Training vorgekommen sein.", "da-test-menge-gedacht"),
  ];
  return {
    id: Q1_TRAIN_TEST_ID,
    seed,
    format: "S",
    ...kopf(ORT_VERFAHREN),
    titel: "Trainieren und testen",
    auftrag: `Ein Modell lernt mit ${n} ${d.art} von ${d.was}. Zum Testen werden dieselben ${n} ${d.art} benutzt, es erreicht 100 %. Was ist das Problem?`,
    tipps: [
      "Überlege: Was soll der Test herausfinden? Ob das Modell auch neue Fälle richtig beurteilt.",
      "Stell dir eine Klassenarbeit vor, die genau die Aufgaben vom Üben enthält. Was sagt eine gute Note dann aus?",
      "Vergleiche die Beispiele beim Training mit denen beim Test. Was fällt dir auf?",
    ],
    erklaerung: "Testdaten müssen vom Training getrennt bleiben. Nur mit neuen Beispielen zeigt sich, ob das Modell wirklich etwas gelernt hat oder nur die Trainingsbeispiele kennt.",
    reiz: text(`Training: ${n} ${d.art}. Test: dieselben ${n} ${d.art}. Ergebnis: 100 %.`),
    ...waehlen(z, optionen),
    ohneBuehne: true,
    hinweis: "Überlege, ob das Modell die Testbeispiele schon aus dem Training kennt.",
  };
}

const REGEL_BEISPIELE: readonly string[] = [
  "Ein Taschenrechner addiert zwei Zahlen nach der Rechenregel.",
  "Eine Ampel schaltet nach einem festen Zeitplan von Rot auf Grün.",
  "Ein Programm prüft, ob ein Passwort mindestens acht Zeichen hat.",
  "Ein Programm sortiert eine Namensliste alphabetisch.",
  "Ein Wecker klingelt zur eingestellten Uhrzeit.",
  "Eine Waschmaschine folgt dem gewählten Programm Schritt für Schritt.",
];
const LERN_BEISPIELE: readonly string[] = [
  "Ein Spamfilter hat aus vielen Mails gelernt, welche unerwünscht sind.",
  "Eine Kamera erkennt Gesichter, weil sie mit vielen Fotos trainiert wurde.",
  "Ein Videoportal schlägt Filme vor, die zu deinen bisherigen Vorlieben passen.",
  "Ein Sprachassistent versteht gesprochene Sätze durch Training mit vielen Aufnahmen.",
  "Ein Übersetzer hat aus vielen Texten gelernt, wie Sätze in anderen Sprachen klingen.",
  "Eine App erkennt Pflanzen auf Fotos, weil sie Tausende Beispiele gesehen hat.",
];

/** S (mehrere richtig): Welche Beispiele lernen aus Daten? */
export function q1RegelnOderLernen(seed: number): AufgabeS {
  const z = zufall(seed);
  const lernen = z.auswahl(LERN_BEISPIELE, z.int(2, 3));
  const regeln = z.auswahl(REGEL_BEISPIELE, 2);
  const liste: Opt[] = [
    ...lernen.map(ok),
    ...regeln.map((r) => nein(r, "Hier folgt das Programm festen Regeln, die ein Mensch vorher aufgeschrieben hat. Es lernt nichts aus Beispielen.", "da-regel-statt-lernen")),
  ];
  return {
    id: Q1_REGELN_LERNEN_ID,
    seed,
    format: "S",
    ...kopf(ORT_VERFAHREN),
    titel: "Feste Regeln oder aus Daten gelernt?",
    auftrag: "Welche Beispiele lernen aus Daten, also maschinelles Lernen? Wähle alle aus.",
    tipps: [
      "Frage bei jedem Beispiel: Hat ein Mensch die Regel aufgeschrieben, oder hat das System sie aus vielen Beispielen gefunden?",
      "Rechnen, Sortieren und Zeitpläne folgen festen Regeln, die man genau angeben kann.",
      "Wenn ein System Dinge erkennt, die man kaum in Regeln fassen kann, hat es meist aus Daten gelernt.",
    ],
    erklaerung: `Aus Daten lernen:\n${lernen.join("\n")}\nDie anderen Beispiele folgen festen Regeln. Maschinelles Lernen findet Muster in Trainingsdaten, statt dass jemand jede Regel einzeln aufschreibt.`,
    reiz: text("Beispiele aus dem Alltag"),
    ...waehlen(z, liste),
    ohneBuehne: true,
    hinweis: "Prüfe bei jedem Beispiel, ob jemand eine feste Regel aufgeschrieben hat.",
  };
}

// =====================================================================================================================
// q1-1-6 · Chancen und Risiken

export const Q1_RISIKO_HALLUZINATION_ID = "q1-risiko-halluzination";
export const Q1_RISIKO_DATENSCHUTZ_ID = "q1-risiko-datenschutz";
export const Q1_RISIKO_UMGANG_ID = "q1-risiko-umgang";
export const Q1_BIAS_ZAEHLEN_ID = "q1-bias-zaehlen";
export const Q1_BIAS_ERKENNEN_ID = "q1-bias-erkennen";
export const Q1_CHANCEN_RISIKEN_ID = "q1-chancen-risiken";

const THEMEN_CHAT = ["Vulkane", "Bienen", "Das Römische Reich", "Raumfahrt", "Regenwälder", "Dinosaurier", "Erneuerbare Energien", "Schach", "Wale", "Das Mittelalter"] as const;
const AUFGABEN_CHAT: readonly ((t: string) => string)[] = [
  (t) => `nach drei Buchquellen mit Seitenzahlen zum Thema „${t}“`,
  (t) => `nach wichtigen Jahreszahlen zum Thema „${t}“`,
  (t) => `nach einem wörtlichen Zitat einer Forscherin zum Thema „${t}“`,
  (t) => `nach genauen Zahlen und Statistiken zum Thema „${t}“`,
  (t) => `nach dem Namen der Person, die „${t}“ zuerst beschrieben hat`,
  (t) => `nach einer Internetadresse mit Belegen zum Thema „${t}“`,
];

/** S (Erarbeitung): Halluzination eines Sprachmodells */
export function q1RisikoHalluzination(seed: number): AufgabeS {
  const z = zufall(seed);
  const name = z.pick(NAMEN);
  const anfrage = z.pick(AUFGABEN_CHAT)(z.pick(THEMEN_CHAT));
  const optionen: Opt[] = [
    ok("Die Angaben in verlässlichen Quellen gegenprüfen, bevor ich sie benutze."),
    nein("Die Antwort übernehmen, weil sie so sicher und genau klingt.", "Ein Chatbot klingt immer sicher, auch wenn er etwas erfindet. Der Ton sagt nichts über die Richtigkeit.", "da-halluz-sicher-klingt"),
    nein("Dieselbe Frage noch einmal stellen. Kommt dieselbe Antwort, stimmt sie.", "Auch eine Antwort, die sich wiederholt, kann erfunden sein. Prüfe sie in einer Quelle außerhalb des Chatbots.", "da-halluz-wiederholung"),
    nein("Den Chatbot bitten, ehrlich zu sein. Dann stimmt alles.", "Ein Chatbot kann nicht prüfen, ob etwas wahr ist. Er bildet Sätze, die wahrscheinlich klingen.", "da-halluz-ehrlich-bitten"),
  ];
  return {
    id: Q1_RISIKO_HALLUZINATION_ID,
    seed,
    format: "S",
    ...kopf(ORT_RISIKEN),
    titel: "Wenn der Chatbot etwas erfindet",
    auftrag: `${name} bekommt eine Antwort mit vielen Einzelheiten. Wie sollte ${name} damit umgehen?`,
    info: {
      titel: "Sprachmodelle und Halluzinationen",
      absaetze: [
        "Ein Sprachmodell hat aus riesigen Textmengen gelernt, welche Wörter wahrscheinlich aufeinander folgen. Es sucht keine Fakten nach, sondern bildet passende Sätze.",
        "Deshalb kann es überzeugend klingende Dinge erfinden: Quellen, Zahlen oder Zitate, die es nicht gibt. Das nennt man Halluzination.",
      ],
    },
    tipps: [
      "Überlege, woher ein Sprachmodell seine Sätze nimmt: aus gelernten Wahrscheinlichkeiten, nicht aus einem Faktenbuch.",
      "Ob eine Antwort sicher klingt, sagt nichts darüber, ob sie stimmt.",
      "Überlege, wie du eine Angabe überprüfen kannst.",
    ],
    erklaerung: "Sprachmodelle können Halluzinationen erzeugen: Sätze, die glaubwürdig klingen, aber erfunden sind. Darum prüfst du wichtige Angaben, besonders Quellen, Zahlen und Zitate, in verlässlichen Quellen.",
    reiz: text(`${name} fragt einen Chatbot ${anfrage}. Er antwortet sehr sicher und mit vielen Einzelheiten.`),
    ...waehlen(z, optionen),
    hinweis: "Ein Chatbot kann Dinge erfinden, die glaubwürdig klingen. Wie lässt sich das prüfen?",
  };
}

export const Q1_EINGABEN_KRITISCH: readonly string[] = [
  "Dein Passwort für das Schulkonto",
  "Name, Adresse und Handynummer einer Mitschülerin",
  "Ein Foto deiner Klasse mit allen Gesichtern",
  "Dein Zeugnis mit allen Noten und deinem Namen",
  "Die Krankheit deines Opas mit seinem Namen",
  "Deine Wohnadresse mit Straße und Hausnummer",
  "Ein Streit mit deiner besten Freundin mit vollen Namen",
];
const EINGABEN_HARMLOS: readonly string[] = [
  "Eine allgemeine Frage, wie Vulkane entstehen",
  "Ein Rechenbeispiel ohne Namen und persönliche Angaben",
  "Die Bitte, einen Satz ohne Namen sprachlich zu verbessern",
  "Eine Frage zu einer Rezeptidee für vier Personen",
  "Die Frage, wie ein Perzeptron funktioniert",
  "Ein Gedicht ohne persönliche Angaben, das du besprechen willst",
];

/** S (mehrere richtig): Welche Eingaben gehören nicht in einen Chatbot? */
export function q1RisikoDatenschutz(seed: number): AufgabeS {
  const z = zufall(seed);
  const kritisch = z.auswahl(Q1_EINGABEN_KRITISCH, z.int(2, 3));
  const harmlos = z.auswahl(EINGABEN_HARMLOS, 2);
  const liste: Opt[] = [...kritisch.map(ok), ...harmlos.map((h) => nein(h, "Hier steht nichts, was dich oder andere erkennbar macht. Solche Eingaben sind unkritisch.", "da-datenschutz-harmlos"))];
  return {
    id: Q1_RISIKO_DATENSCHUTZ_ID,
    seed,
    format: "S",
    ...kopf(ORT_RISIKEN),
    titel: "Was gehört nicht in den Chat?",
    auftrag: "Welche Eingaben solltest du lieber nicht in einen Chatbot schreiben? Wähle alle aus.",
    info: {
      titel: "Datenschutz bei KI-Diensten",
      absaetze: [
        "Was du in einen Chatbot schreibst, wird oft gespeichert. Anbieter können Eingaben auch nutzen, um ihre Modelle weiter zu verbessern.",
        "Persönliche Daten wie Passwörter, Adressen, Fotos oder Gesundheitsdaten gehören deshalb nicht hinein, auch nicht die von anderen Menschen.",
      ],
    },
    tipps: [
      "Frage dich bei jeder Eingabe: Wer könnte erkennen, um wen es geht?",
      "Passwörter, Adressen, Gesichter, Zeugnisse und Krankheiten sind persönliche Daten.",
      "Allgemeine Fragen ohne Namen und ohne persönliche Angaben sind unkritisch.",
    ],
    erklaerung: `Nicht in den Chat gehören:\n${kritisch.join("\n")}\nDiese Angaben machen dich oder andere erkennbar. Allgemeine Fragen ohne persönliche Daten sind dagegen unkritisch.`,
    reiz: text("Eingaben an einen Chatbot"),
    ...waehlen(z, liste),
    ohneBuehne: true,
    hinweis: "Frage dich, ob die Eingabe dich oder andere erkennbar macht.",
  };
}

export const Q1_UMGANG_FAELLE: readonly { links: readonly string[]; rechts: string }[] = [
  { links: ["Der Chatbot nennt eine Zahl, die du für dein Referat brauchst.", "Du willst eine Statistik aus dem Chat in dein Plakat übernehmen.", "Der Chatbot gibt dir ein Zitat mit Quelle."], rechts: "Die Angabe in einer verlässlichen Quelle prüfen." },
  { links: ["Du willst Fotos deiner Klasse in eine KI-App laden.", "Du willst das Foto eines Mitschülers in einer Bild-App verändern.", "Du möchtest ein Gruppenfoto in einen Chatbot hochladen."], rechts: "Erst alle Abgebildeten um Erlaubnis fragen." },
  { links: ["Ein Teil deines Textes stammt von einer KI.", "Der Chatbot hat dir den Anfang deines Aufsatzes geschrieben.", "Eine KI hat dir die Gliederung deines Vortrags gemacht."], rechts: "Die Hilfe der KI angeben." },
  { links: ["Ein Bild aus dem Netz soll auf dein Plakat.", "Du willst ein Foto einer Fotografin in dein Referat einbauen.", "Für die Präsentation suchst du ein Titelbild im Internet."], rechts: "Quelle und Lizenz des Bildes prüfen." },
  { links: ["Eine KI soll Bewerbungen vorsortieren.", "Ein Programm soll entscheiden, wer einen Kredit bekommt.", "Eine KI wählt aus, wer zum Vorstellungsgespräch kommt."], rechts: "Prüfen, ob die Trainingsdaten einseitig sind." },
  { links: ["Du hast aus Versehen dein Passwort in den Chat getippt.", "Dein Passwort steht in einer Nachricht an den Chatbot.", "Du hast deine Zugangsdaten in ein KI-Formular eingegeben."], rechts: "Das Passwort sofort ändern." },
  { links: ["Eine KI soll dein ganzes Referat schreiben.", "Du lässt dir die Hausaufgabe komplett vom Chatbot lösen.", "Der Chatbot soll deinen Aufsatz für dich schreiben."], rechts: "Selbst verstehen und in eigenen Worten arbeiten." },
];

/** Z: Fall und richtiges Verhalten im Umgang mit KI */
export function q1RisikoUmgang(seed: number): AufgabeZ {
  const z = zufall(seed);
  const gewaehlt = z.auswahl(Q1_UMGANG_FAELLE, 4).map((f, i) => ({ nr: i, fall: z.pick(f.links), verhalten: f.rechts }));
  const rechts = nichtSortiert(z, gewaehlt.map((g) => ({ id: `r${g.nr}`, anzeige: text(g.verhalten) })));
  return {
    id: Q1_RISIKO_UMGANG_ID,
    seed,
    format: "Z",
    ...kopf(ORT_RISIKEN),
    titel: "Richtig mit KI umgehen",
    auftrag: "Ordne jedem Fall das richtige Verhalten zu.",
    tipps: [
      "Überlege bei jedem Fall, was schiefgehen kann: Etwas kann erfunden sein, Fotos oder Daten von Menschen sind betroffen, fremde Werke werden benutzt, eine KI hat für dich gearbeitet, oder sie entscheidet über Menschen.",
      "Das passende Verhalten schützt genau vor dieser Gefahr. Lies die Verhaltensweisen rechts noch einmal und frage dich, zu welchem Fall jede passt.",
      "Ordne zuerst die Fälle zu, bei denen du dir sicher bist. Die übrigen Karten ergeben sich dann.",
    ],
    erklaerung: gewaehlt.map((g) => `${g.fall}\n→ ${g.verhalten}`).join("\n"),
    links: gewaehlt.map((g) => ({ id: `l${g.nr}`, anzeige: text(g.fall) })),
    rechts,
    loesung: Object.fromEntries(gewaehlt.map((g) => [`l${g.nr}`, `r${g.nr}`])),
    hinweis: "Welche Gefahr steckt in dem Fall? Das passende Verhalten schützt davor.",
  };
}

const BIAS_KONTEXTE = [
  { thema: "Bewerbungen", gruppen: ["Frauen", "Männer"], spalte: "Einladung", ki: "Eine KI lernt aus früheren Bewerbungen, wer eingeladen wurde." },
  { thema: "Kredite", gruppen: ["Stadtteil Nord", "Stadtteil Süd"], spalte: "Kredit bewilligt", ki: "Eine KI lernt aus früheren Anträgen, wer einen Kredit bekam." },
  { thema: "Praktikumsplätze", gruppen: ["Schule A", "Schule B"], spalte: "Praktikum zugesagt", ki: "Eine KI lernt aus früheren Fällen, wer einen Platz bekam." },
  { thema: "Wohnungen", gruppen: ["Familien", "Alleinstehende"], spalte: "Wohnung zugesagt", ki: "Eine KI lernt aus früheren Besichtigungen, wer eine Wohnung bekam." },
] as const;

/** Trainingsdaten mit zwei Gruppen und einem deutlich verschiedenen Anteil an Ja */
function biasDaten(z: Zufall) {
  for (;;) {
    const k = z.pick(BIAS_KONTEXTE);
    const groessen = [z.int(4, 5), z.int(4, 5)];
    const ja = [z.int(0, groessen[0]), z.int(0, groessen[1])];
    if (Math.abs(ja[0] / groessen[0] - ja[1] / groessen[1]) < 0.4) continue;
    const zeilen = z.mischen(
      k.gruppen.flatMap((g, gi) => Array.from({ length: groessen[gi] }, (_, i) => ({ gruppe: g, ja: i < ja[gi], erfahrung: z.int(1, 8) }))),
    );
    return { k, groessen, ja, tabelle: tab(["Nr", "Gruppe", "Erfahrung in Jahren", k.spalte], zeilen.map((r, i) => [String(i + 1), r.gruppe, String(r.erfahrung), r.ja ? "ja" : "nein"])) };
  }
}

/** K (Erarbeitung): Anteile je Gruppe in den Trainingsdaten berechnen */
export function q1BiasZaehlen(seed: number): AufgabeK {
  const z = zufall(seed);
  const d = biasDaten(z);
  const prozent = d.ja.map((j, i) => (j * 100) / d.groessen[i]);
  return {
    id: Q1_BIAS_ZAEHLEN_ID,
    seed,
    format: "K",
    ...kopf(ORT_RISIKEN),
    titel: "Anteile in den Trainingsdaten",
    auftrag: `Das sind Trainingsdaten zu Entscheidungen über ${d.k.thema}. Zähle je Gruppe die Datensätze und die Ja-Entscheidungen und berechne deren Anteil.`,
    info: {
      titel: "Bias in Trainingsdaten",
      absaetze: [
        "Eine KI lernt aus Beispielen. Waren die früheren Entscheidungen unfair, lernt die KI diese Unfairness mit. Das nennt man Bias, eine Verzerrung.",
        "Um sie zu erkennen, vergleichst du, wie oft die Entscheidung „ja“ für jede Gruppe ausfiel.",
      ],
    },
    tipps: [
      "Zähle die Zeilen jeder Gruppe in der Spalte „Gruppe“.",
      `Zähle dann in jeder Gruppe, wie oft in der Spalte „${d.k.spalte}“ ja steht.`,
      "Der Anteil ist die Zahl der Ja geteilt durch die Zahl der Datensätze der Gruppe, in Prozent. Bei 4 oder 5 Datensätzen geht das glatt auf.",
    ],
    erklaerung: d.k.gruppen.map((g, i) => `${g}: ${d.groessen[i]} Datensätze, davon ${d.ja[i]} ja. ${d.ja[i]} von ${d.groessen[i]} sind ${prozent[i]} %.`).join("\n"),
    reiz: d.tabelle,
    kopf: ["Gruppe", "Datensätze", "davon ja", "Anteil ja in %"],
    zeilen: d.k.gruppen.map((g, i) => [g, ganz(d.groessen[i]), ganz(d.ja[i]), ganz(prozent[i])]),
    hinweis: "Zähle jede Gruppe für sich. Der Anteil ist ja geteilt durch alle Datensätze der Gruppe.",
  };
}

/** S: Welche Gruppe wird die KI nach diesen Trainingsdaten bevorzugen? */
export function q1BiasErkennen(seed: number): AufgabeS {
  const z = zufall(seed);
  const d = biasDaten(z);
  const favorit = d.ja[0] / d.groessen[0] > d.ja[1] / d.groessen[1] ? 0 : 1;
  const zaehlt = `Zähle die Ja je Gruppe: ${d.k.gruppen[0]} ${d.ja[0]} von ${d.groessen[0]}, ${d.k.gruppen[1]} ${d.ja[1]} von ${d.groessen[1]}.`;
  const optionen: Opt[] = [
    ...d.k.gruppen.map((g, i) => (i === favorit ? ok(g) : nein(g, `${zaehlt} Bei ${g} fiel die Entscheidung seltener positiv aus.`, "da-bias-gruppe-verwechselt"))),
    nein("Keine, die Daten sind ausgewogen.", `${zaehlt} Das sind deutlich verschiedene Anteile.`, "da-bias-gleich"),
  ];
  return {
    id: Q1_BIAS_ERKENNEN_ID,
    seed,
    format: "S",
    ...kopf(ORT_RISIKEN),
    titel: "Welche Gruppe wird bevorzugt?",
    auftrag: `${d.k.ki} Welche Gruppe bevorzugt sie danach vermutlich?`,
    tipps: [
      "Vergleiche, wie oft die Entscheidung „ja“ in jeder Gruppe vorkommt.",
      "Die KI übernimmt, was in den Daten häufig vorkommt. Eine Gruppe mit vielen Ja erscheint ihr als „erfolgreicher“.",
      "Zähle die Ja je Gruppe und setze sie ins Verhältnis zur Größe der Gruppe.",
    ],
    erklaerung: `${d.k.gruppen.map((g, i) => `${g}: ${d.ja[i]} von ${d.groessen[i]} ja`).join(". ")}.\nDie KI lernt dieses Muster und bevorzugt vermutlich ${d.k.gruppen[favorit]}. Das ist ein Bias: Die Verzerrung steckt schon in den Trainingsdaten.`,
    reiz: d.tabelle,
    ...waehlen(z, optionen),
    hinweis: "Zähle in jeder Gruppe die Ja und vergleiche die Anteile.",
  };
}

export const Q1_CHANCEN: readonly string[] = [
  "Eine KI erkennt auf Röntgenbildern Auffälligkeiten schneller.",
  "Ein Übersetzungsprogramm hilft, fremde Sprachen zu verstehen.",
  "Ein Chatbot erklärt dir eine Aufgabe in einfachen Worten.",
  "Ein Vorleseprogramm hilft blinden Menschen im Alltag.",
  "Eine KI sortiert Spam-Mails automatisch aus.",
  "Eine Lern-App passt die Aufgaben an dein Tempo an.",
  "Eine KI findet Muster in sehr großen Datenmengen.",
  "Sprachassistenten helfen bei der Bedienung mit freien Händen.",
];
export const Q1_RISIKEN: readonly string[] = [
  "Ein Chatbot erfindet eine Quelle, die es nicht gibt.",
  "Eine KI lernt aus einseitigen Daten und benachteiligt eine Gruppe.",
  "Persönliche Eingaben werden gespeichert und weiterverwendet.",
  "Täuschend echte gefälschte Videos (Deepfakes) verbreiten Falschmeldungen.",
  "Man verlässt sich zu sehr auf die KI und denkt nicht mehr selbst nach.",
  "Das Training großer Modelle verbraucht sehr viel Strom.",
  "Erzeugte Texte und Bilder können Urheberrechte verletzen.",
  "Ein Bewerbungsfilter sortiert Menschen unfair aus.",
];

/** K: Aussagen als Chance oder Risiko einordnen */
export function q1ChancenRisiken(seed: number): AufgabeK {
  const z = zufall(seed);
  const anzahlChancen = z.int(2, 3);
  const eintraege = z.mischen([...z.auswahl(Q1_CHANCEN, anzahlChancen).map((t) => ({ t, chance: true })), ...z.auswahl(Q1_RISIKEN, 5 - anzahlChancen).map((t) => ({ t, chance: false }))]);
  return {
    id: Q1_CHANCEN_RISIKEN_ID,
    seed,
    format: "K",
    ...kopf(ORT_RISIKEN),
    titel: "Chance oder Risiko?",
    auftrag: "Ordne jede Aussage über KI ein. Schreibe Chance oder Risiko.",
    tipps: [
      "Eine Chance ist ein Vorteil, den KI bringt. Ein Risiko ist eine Gefahr oder ein Nachteil.",
      "Frage dich: Hilft die Anwendung Menschen, oder kann sie schaden, wenn man ihr blind vertraut?",
      "Lass dich nicht vom Wort „KI“ täuschen: Entscheidend ist, ob die Aussage einen Nutzen oder einen möglichen Schaden beschreibt.",
    ],
    erklaerung: eintraege.map((e) => `${e.t} → ${e.chance ? "Chance" : "Risiko"}`).join("\n"),
    kopf: ["Aussage", "Chance oder Risiko?"],
    zeilen: eintraege.map((e) => [e.t, feld([e.chance ? "Chance" : "Risiko"], "Chance oder Risiko")]),
    hinweis: "Hilft die Anwendung den Menschen, oder kann sie schaden? Schreibe genau Chance oder Risiko.",
  };
}

// =====================================================================================================================
// Katalog

export const Q1_1_EINTRAEGE: readonly Katalogeintrag[] = [
  eintrag(ORT_STRUKTUR, { id: Q1_STRUKTUR_BEGRIFFE_ID, format: "S", titel: "Datensatz, Attribut, Wert", generator: q1DatenBegriffe }),
  eintrag(ORT_STRUKTUR, { id: Q1_STRUKTUR_ZAEHLEN_ID, format: "T", titel: "Datensätze und Attribute zählen", generator: q1DatenZaehlen }),
  eintrag(ORT_STRUKTUR, { id: Q1_STRUKTUR_NOTIZ_ID, format: "K", titel: "Notizen in eine Tabelle bringen", generator: q1DatenNotiz }),
  eintrag(ORT_STRUKTUR, { id: Q1_STRUKTUR_TYPEN_ID, format: "Z", titel: "Welcher Datentyp passt?", generator: q1DatenTypen }),
  eintrag(ORT_STRUKTUR, { id: Q1_STRUKTUR_SCHLUESSEL_ID, format: "S", titel: "Welches Attribut ist eindeutig?", generator: q1DatenSchluessel }),
  eintrag(ORT_STRUKTUR, { id: Q1_STRUKTUR_PROBLEM_ID, format: "S", titel: "Was ist an der Tabelle ungünstig?", generator: q1DatenProblem }),

  eintrag(ORT_FILTER, { id: Q1_FILTER_ZAEHLEN_ID, format: "T", titel: "Filtern: Wie viele bleiben?", generator: q1FilterZaehlen }),
  eintrag(ORT_FILTER, { id: Q1_FILTER_UND_ODER_ID, format: "T", titel: "Filtern mit UND und ODER", generator: q1FilterUndOder }),
  eintrag(ORT_FILTER, { id: Q1_FILTER_AUSWAHL_ID, format: "S", titel: "Welche Datensätze bleiben?", generator: q1FilterAuswahl }),
  eintrag(ORT_FILTER, { id: Q1_SORT_REIHENFOLGE_ID, format: "O", titel: "Datensätze sortieren", generator: q1SortReihenfolge }),
  eintrag(ORT_FILTER, { id: Q1_SORT_PLATZ_ID, format: "T", titel: "Sortieren: Wer steht auf Platz?", generator: q1SortPlatz }),
  eintrag(ORT_FILTER, { id: Q1_FORMEL_ERGEBNIS_ID, format: "T", titel: "Was rechnet die Formel?", generator: q1FormelErgebnis }),
  eintrag(ORT_FILTER, { id: Q1_FORMEL_WAHL_ID, format: "S", titel: "Die passende Formel wählen", generator: q1FormelWahl }),

  eintrag(ORT_DIAGRAMM, { id: Q1_DIAGRAMM_TYP_ID, format: "S", titel: "Welches Diagramm passt?", generator: q1DiagrammTyp }),
  eintrag(ORT_DIAGRAMM, { id: Q1_DIAGRAMM_ABLESEN_ID, format: "T", titel: "Wert im Säulendiagramm ablesen", generator: q1DiagrammAblesen }),
  eintrag(ORT_DIAGRAMM, { id: Q1_DIAGRAMM_TABELLE_ID, format: "K", titel: "Diagramm in Tabelle übertragen", generator: q1DiagrammTabelle }),
  eintrag(ORT_DIAGRAMM, { id: Q1_DIAGRAMM_LINIE_ID, format: "T", titel: "Veränderung im Liniendiagramm", generator: q1DiagrammLinie }),
  eintrag(ORT_DIAGRAMM, { id: Q1_DIAGRAMM_KREIS_ID, format: "T", titel: "Anteile im Kreisdiagramm", generator: q1DiagrammKreis }),
  eintrag(ORT_DIAGRAMM, { id: Q1_DIAGRAMM_AUSSAGEN_ID, format: "S", titel: "Welche Aussagen stimmen?", generator: q1DiagrammAussagen }),
  eintrag(ORT_DIAGRAMM, { id: Q1_DIAGRAMM_ACHSE_ID, format: "S", titel: "Wenn ein Diagramm täuscht", generator: q1DiagrammAchse }),

  eintrag(ORT_PERZEPTRON, { id: Q1_PERZ_SUMME_ID, format: "K", titel: "Gewichtete Summe und Ausgabe", generator: q1PerzSumme }),
  eintrag(ORT_PERZEPTRON, { id: Q1_PERZ_RECHNEN_ID, format: "T", titel: "Negative Gewichte", generator: q1PerzRechnen }),
  eintrag(ORT_PERZEPTRON, { id: Q1_PERZ_LOGIK_ID, format: "S", titel: "Ein Perzeptron als UND oder ODER", generator: q1PerzLogik }),
  eintrag(ORT_PERZEPTRON, { id: Q1_PERZ_TEST_ID, format: "K", titel: "Ist das Perzeptron schon gut?", generator: q1PerzTest }),
  eintrag(ORT_PERZEPTRON, { id: Q1_PERZ_LERNEN_ID, format: "K", titel: "Ein Lernschritt", generator: q1PerzLernen }),
  eintrag(ORT_PERZEPTRON, { id: Q1_PERZ_AUSSAGEN_ID, format: "S", titel: "Wie funktioniert ein Perzeptron?", generator: q1PerzAussagen }),

  eintrag(ORT_VERFAHREN, { id: Q1_KNN_KLASSE_ID, format: "S", titel: "Zu welcher Klasse gehört der Punkt?", generator: q1KnnKlasse }),
  eintrag(ORT_VERFAHREN, { id: Q1_KNN_ABSTAND_ID, format: "K", titel: "Abstände berechnen", generator: q1KnnAbstand }),
  eintrag(ORT_VERFAHREN, { id: Q1_KNN_NACHBARN_ID, format: "T", titel: "Nächste Nachbarn finden", generator: q1KnnNachbarn }),
  eintrag(ORT_VERFAHREN, { id: Q1_BAUM_AUSFUEHREN_ID, format: "S", titel: "Den Entscheidungsbaum durchlaufen", generator: q1BaumAusfuehren }),
  eintrag(ORT_VERFAHREN, { id: Q1_TEST_AUSWERTEN_ID, format: "K", titel: "Das Modell mit Testdaten prüfen", generator: q1TestAuswerten }),
  eintrag(ORT_VERFAHREN, { id: Q1_TRAIN_TEST_ID, format: "S", titel: "Trainieren und testen", generator: q1TrainTest }),
  eintrag(ORT_VERFAHREN, { id: Q1_REGELN_LERNEN_ID, format: "S", titel: "Feste Regeln oder aus Daten gelernt?", generator: q1RegelnOderLernen }),

  eintrag(ORT_RISIKEN, { id: Q1_RISIKO_HALLUZINATION_ID, format: "S", titel: "Wenn der Chatbot etwas erfindet", generator: q1RisikoHalluzination }),
  eintrag(ORT_RISIKEN, { id: Q1_RISIKO_DATENSCHUTZ_ID, format: "S", titel: "Was gehört nicht in den Chat?", generator: q1RisikoDatenschutz }),
  eintrag(ORT_RISIKEN, { id: Q1_RISIKO_UMGANG_ID, format: "Z", titel: "Richtig mit KI umgehen", generator: q1RisikoUmgang }),
  eintrag(ORT_RISIKEN, { id: Q1_BIAS_ZAEHLEN_ID, format: "K", titel: "Anteile in den Trainingsdaten", generator: q1BiasZaehlen }),
  eintrag(ORT_RISIKEN, { id: Q1_BIAS_ERKENNEN_ID, format: "S", titel: "Welche Gruppe wird bevorzugt?", generator: q1BiasErkennen }),
  eintrag(ORT_RISIKEN, { id: Q1_CHANCEN_RISIKEN_ID, format: "K", titel: "Chance oder Risiko?", generator: q1ChancenRisiken }),
];
