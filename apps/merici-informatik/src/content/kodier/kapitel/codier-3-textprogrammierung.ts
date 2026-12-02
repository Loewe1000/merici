/**
 * Einführungsphase, Kapitel 3 Textbasierte Programmierung (Unterkapitel codier-3-1 Grundbausteine in Python, codier-3-2
 * Variablen und Tracetabellen, codier-3-3 Operationen und Funktionen, codier-3-4 Programme vervollständigen). Wer dieses
 * Kapitel füllt, ergänzt nur diese Datei (Hilfen und ein Beispiel: hilfen.ts).
 *
 * Aufbau: Je Unterkapitel zuerst Erarbeitung (Info-Kasten, leichte Frage), dann geführt vor frei; die Reihenfolge steht in
 * CODIER_3_EINTRAEGE am Ende. Alle Programme sind Python-Text. Lösungen und falsche Antworten werden nie festgeschrieben,
 * sondern mit dem kleinen Auswerter in codier-3-python.ts berechnet: Das richtige Programm wird ausgeführt, falsche Antworten
 * sind die Ausgaben leicht veränderter Programme (typische Denkfehler) und tragen Hinweis und Fehlercode. Reihenfolge-Aufgaben
 * (O) prüfen, dass genau eine Anordnung der Karten das gesagte Ergebnis liefert.
 * Tests: server/tests/kodier-codier-3.test.ts (Ausgaben und Fehlerarten werden mit python3 gegengeprüft).
 */
import type { Anzeige, AufgabeK, AufgabeO, AufgabeS, AufgabeT, AufgabeZ, Karte, KZelle, StruktoKnoten } from "../aufgaben";
import type { Katalogeintrag } from "../katalog";
import { zufall, type Zufall } from "../zufall";
import { eintrag, kopf } from "./hilfen";
import { laufe, lese, PyFehler, reprWert, typName, wertVon, type Anw } from "./codier-3-python";

const ORT_BAUSTEINE = "codier-3-1";
const ORT_TRACE = "codier-3-2";
const ORT_FUNKTION = "codier-3-3";
const ORT_VERVOLLSTAENDIGEN = "codier-3-4";

// ---------------------------------------------------------------------------
// Beispielübung (Tracetabelle mit Schleife), bleibt unverändert

export const CODIER_TRACE_ID = "codier-tracetabelle";

interface Rumpf {
  /** zwei Zeilen im Schleifenrumpf; `u` und `v` sind die Namen der Variablen */
  zeilen: (u: string, v: string) => [string, string];
  /** neuer Wert von u, dann von v (v darf den neuen Wert von u benutzen) */
  schritt: (u: number, v: number) => [number, number];
}

const RUMPF: readonly Rumpf[] = [
  { zeilen: (u, v) => [`${u} = ${u} + ${v}`, `${v} = ${v} - 1`], schritt: (u, v) => [u + v, v - 1] },
  { zeilen: (u, v) => [`${u} = ${u} * 2`, `${v} = ${v} + ${u}`], schritt: (u, v) => { const nu = u * 2; return [nu, v + nu]; } },
  { zeilen: (u, v) => [`${u} = ${u} - ${v}`, `${v} = ${v} * 2`], schritt: (u, v) => [u - v, v * 2] },
];

const NAMEN: readonly (readonly [string, string])[] = [["a", "b"], ["x", "y"], ["m", "n"]];

/** Tracetabelle zu einer Schleife: Die Werte nach jedem Durchlauf eintragen */
export function codierTracetabelle(seed: number): AufgabeK {
  const z = zufall(seed);
  const [u, v] = z.pick(NAMEN);
  const rumpf = z.pick(RUMPF);
  const start: [number, number] = [z.int(1, 9), z.int(2, 6)];
  const durchlaeufe = z.int(3, 4);
  const stand: [number, number][] = [start];
  for (let i = 0; i < durchlaeufe; i++) stand.push(rumpf.schritt(...stand[i]));
  const [z1, z2] = rumpf.zeilen(u, v);
  const code = [`${u} = ${start[0]}`, `${v} = ${start[1]}`, `for i in range(${durchlaeufe}):`, `    ${z1}`, `    ${z2}`].join("\n");
  const zeilen: KZelle[][] = [
    ["Am Anfang", String(start[0]), String(start[1])],
    ...stand.slice(1).map((s, i): KZelle[] => [`Nach Durchlauf ${i + 1}`, { erwartet: [String(s[0])] }, { erwartet: [String(s[1])] }]),
  ];
  return {
    id: CODIER_TRACE_ID,
    seed,
    format: "K",
    ...kopf(ORT_TRACE),
    titel: "Die Tracetabelle ausfüllen",
    auftrag: "Führe das Programm Schritt für Schritt aus. Trage die Werte der Variablen nach jedem Durchlauf ein.",
    info: {
      titel: "Die Tracetabelle",
      absaetze: [
        "Ein Programm läuft Schritt für Schritt ab. Eine Tracetabelle hält fest, welche Werte die Variablen dabei haben.",
        "Jede Zeile der Tabelle ist ein Zeitpunkt, jede Spalte eine Variable. Ändert das Programm eine Variable, trägst du den neuen Wert ein. Alle anderen Variablen behalten ihren Wert.",
      ],
    },
    tipps: [
      "Die Tabelle zeigt, welche Werte die Variablen nach jedem Durchlauf der Schleife haben.",
      "Die Schleife wiederholt die zwei eingerückten Zeilen. Führe sie der Reihe nach aus, immer mit den Werten aus der Zeile darüber.",
      `Im ersten Durchlauf rechnest du zuerst ${z1}, danach ${z2}. Setze die Werte aus der Zeile „Am Anfang“ ein. Die zweite Zeile rechnet mit den Werten, die nach der ersten Zeile gelten.`,
    ],
    erklaerung: `Jeder Durchlauf führt beide Zeilen der Reihe nach aus:\n${stand
      .slice(1)
      .map((s, i) => `Nach Durchlauf ${i + 1}: ${u} = ${s[0]}, ${v} = ${s[1]}`)
      .join("\n")}`,
    reiz: { art: "code", sprache: "python", text: code, markiert: [4, 5] },
    kopf: ["Zeitpunkt", u, v],
    zeilen,
    hinweis: "Rechne die Zeilen der Schleife nacheinander, die zweite mit dem Ergebnis der ersten.",
  };
}

// ---------------------------------------------------------------------------
// Gemeinsame Hilfen

/** Python-Text als Anzeige; `markiert` zählt ab 1 */
const py = (t: string, markiert?: readonly number[], nummern = true): Anzeige => ({
  art: "code",
  sprache: "python",
  text: t,
  ...(markiert && markiert.length ? { markiert } : {}),
  ...(nummern ? {} : { zeilennummern: false }),
});

/** Ausgabe eines Programms als Auswahlantwort: eine Zeile je print */
const ausgabeAnzeige = (zeilen: readonly string[]): Anzeige =>
  zeilen.length ? { art: "code", sprache: "pseudocode", text: zeilen.join("\n"), zeilennummern: false } : { art: "text", text: "keine Ausgabe" };
const ausgabeText = (zeilen: readonly string[]): string => (zeilen.length ? zeilen.join(", ") : "keine Ausgabe");
const textKarte = (t: string): Anzeige => ({ art: "text", text: t });

/** Ausgabe eines Programms, das laufen muss (sonst ist der Generator falsch) */
function ausgabe(programm: string): string[] {
  const l = laufe(programm);
  if (l.fehler) throw new Error(`Programm bricht ab (${l.fehler.meldung}):\n${programm}`);
  return l.out;
}
/** Ausgabe eines veränderten Programms; null, wenn es abbricht */
function ausgabeOderNull(programm: string): string[] | null {
  const l = laufe(programm);
  return l.fehler ? null : l.out;
}

interface Wahl {
  text: string;
  anzeige: Anzeige;
  hinweis?: string;
  fehlercode?: string;
}

interface Kandidat {
  text: string;
  anzeige: Anzeige;
  hinweis: string;
  fehlercode: string;
}

const ausgabeKandidat = (zeilen: readonly string[], fehlercode: string, hinweis: string): Kandidat => ({ text: ausgabeText(zeilen), anzeige: ausgabeAnzeige(zeilen), hinweis, fehlercode });

/** Falsche Antworten aus Kandidaten: erst je Fehlercode eine, dann der Rest, nie dieselbe Antwort doppelt oder die richtige */
function falscheAus(z: Zufall, richtigeTexte: readonly string[], kandidaten: readonly Kandidat[], anzahl = 3): Kandidat[] {
  const gesehen = new Set(richtigeTexte);
  const gewaehlt: Kandidat[] = [];
  const gemischt = z.mischen(kandidaten);
  for (const nurNeueCodes of [true, false]) {
    for (const k of gemischt) {
      if (gewaehlt.length >= anzahl || gesehen.has(k.text)) continue;
      if (nurNeueCodes && gewaehlt.some((g) => g.fehlercode === k.fehlercode)) continue;
      gesehen.add(k.text);
      gewaehlt.push(k);
    }
  }
  if (gewaehlt.length < anzahl) throw new Error(`Zu wenige falsche Antworten (${gewaehlt.length}): ${[...richtigeTexte].join(" | ")}`);
  return gewaehlt;
}

/** Optionen mischen: `richtige` (mindestens eine) und `falsche` mit Hinweis und Fehlercode */
function optionenAus(z: Zufall, richtige: readonly Wahl[], falsche: readonly Kandidat[]): Pick<AufgabeS, "optionen" | "richtig" | "richtigMehrere"> {
  const alle = z.mischen([...richtige.map((w) => ({ w, r: true })), ...falsche.map((w) => ({ w, r: false }))]);
  const optionen = alle.map(({ w, r }, i) => ({
    id: `o${i}`,
    anzeige: w.anzeige,
    text: w.text,
    ...(r ? {} : { hinweis: w.hinweis, fehlercode: w.fehlercode }),
  }));
  const ids = alle.flatMap(({ r }, i) => (r ? [`o${i}`] : []));
  return { optionen, richtig: ids[0], ...(richtige.length > 1 ? { richtigMehrere: ids } : {}) };
}

/** Zeilen eines Programms, die mit `nr` (ab 1) nummeriert werden: nur die Zeile selbst, ohne Einrückung */
const zeileOhne = (zeilen: readonly string[], nr: number): string => zeilen[nr - 1].trim();

// ---------------------------------------------------------------------------
// Struktogramm aus einem Python-Programm (nur die Teilsprache der Übungen)

const bedingungStrukto = (q: string): string => q.replace(/==/g, "=").replace(/!=/g, "≠").replace(/>=/g, "≥").replace(/<=/g, "≤");
const textStrukto = (q: string): string => q.replace(/"([^"]*)"/g, "„$1“");

function anweisungStrukto(a: Anw): StruktoKnoten {
  if (a.k === "zuw") return { typ: "anweisung", text: textStrukto(a.quelle.replace(/\s*=\s*/, " ← ")) };
  if (a.k === "aug") return { typ: "anweisung", text: textStrukto(a.quelle.replace(/^(\w+)\s*(\+|-|\*|\/\/|\/|%)=\s*/, "$1 ← $1 $2 ")) };
  if (a.k === "ausdruck") {
    const m = /^print\((.*)\)$/.exec(a.quelle);
    return m ? { typ: "anweisung", text: `gib ${textStrukto(m[1])} aus` } : { typ: "anweisung", text: textStrukto(a.quelle), aufruf: true };
  }
  throw new Error(`Keine Anweisung für das Struktogramm: ${a.k}`);
}

function folgeStrukto(liste: readonly Anw[]): StruktoKnoten {
  const knoten = liste.map(zuStrukto);
  return knoten.length === 1 ? knoten[0] : { typ: "sequenz", schritte: knoten };
}

function zuStrukto(a: Anw): StruktoKnoten {
  switch (a.k) {
    case "zuw":
    case "aug":
    case "ausdruck":
      return anweisungStrukto(a);
    case "fuer": {
      const m = /^for\s+(\w+)\s+in\s+range\((.*)\)\s*:$/.exec(a.quelle);
      if (!m) throw new Error("Nur for mit range");
      const teile = m[2].split(",").map((t) => t.trim());
      const von = teile.length === 1 ? "0" : teile[0];
      const bisRoh = teile.length === 1 ? teile[0] : teile[1];
      const bis = /^\d+$/.test(bisRoh) ? String(Number(bisRoh) - 1) : `${bisRoh} - 1`;
      return { typ: "zaehlschleife", kopf: `für ${m[1]} von ${von} bis ${bis}`, rumpf: folgeStrukto(a.body) };
    }
    case "solange":
      return { typ: "schleife", bedingung: bedingungStrukto(a.quelle.replace(/^while\s+/, "").replace(/\s*:$/, "")), rumpf: folgeStrukto(a.body) };
    case "wenn": {
      const [ja, ...rest] = a.zweige;
      const bed = bedingungStrukto(ja.quelle.replace(/^if\s+/, "").replace(/\s*:$/, ""));
      const nein = rest.length ? folgeStrukto(rest[0].body) : undefined;
      return { typ: "verzweigung", bedingung: bed, ja: folgeStrukto(ja.body), ...(nein ? { nein } : {}) };
    }
    default:
      throw new Error(`Nicht darstellbar: ${a.k}`);
  }
}

/** Pseudocode (Zeilen mit Einrückung, zwei Leerzeichen je Stufe) aus einem Struktogramm-Baum */
function pseudoZeilen(k: StruktoKnoten, ein = 0): string[] {
  const pad = "  ".repeat(ein);
  switch (k.typ) {
    case "anweisung":
      return [pad + k.text];
    case "sequenz":
      return k.schritte.flatMap((x) => pseudoZeilen(x, ein));
    case "verzweigung":
      return [`${pad}wenn ${k.bedingung}`, ...pseudoZeilen(k.ja, ein + 1), ...(k.nein ? [`${pad}sonst`, ...pseudoZeilen(k.nein, ein + 1)] : [])];
    case "zaehlschleife":
      return [`${pad}${k.kopf}`, ...pseudoZeilen(k.rumpf, ein + 1)];
    case "schleife":
      return [`${pad}solange ${k.bedingung}`, ...pseudoZeilen(k.rumpf, ein + 1)];
  }
}
const pseudoAnzeige = (programm: string): Anzeige => ({ art: "code", sprache: "pseudocode", text: pseudoZeilen(struktogramm(programm)).join("\n"), zeilennummern: false });

/** Struktogramm eines Programmtexts */
const struktogramm = (programm: string): StruktoKnoten => folgeStrukto(lese(programm));
const struktoAnzeige = (programm: string): Anzeige => ({ art: "struktogramm", baum: struktogramm(programm) });
/** Eindeutiger Text eines Struktogramms (zum Vergleichen von Antworten) */
const struktoSchluessel = (programm: string): string => JSON.stringify(struktogramm(programm));

// ===========================================================================
// codier-3-1 Grundbausteine in Python

export const CODIER_BAUSTEINE_ID = "codier-py-bausteine";

type Baustein = "Anweisung" | "Sequenz" | "Schleife" | "Verzweigung";

interface Szenario {
  zeilen: string[];
  /** je Baustein die möglichen Markierungen (Zeilennummern ab 1) */
  marken: Partial<Record<Baustein, number[][]>>;
}

function szenarioBausteine(z: Zufall): Szenario {
  switch (z.int(0, 2)) {
    case 0:
      return {
        zeilen: ["summe = 0", `grenze = ${z.int(8, 40)}`, `for i in range(1, ${z.int(4, 8)}):`, "    summe = summe + i", "if summe > grenze:", '    print("zu viel")', "else:", '    print("passt")'],
        marken: { Sequenz: [[1, 2]], Schleife: [[3, 4]], Verzweigung: [[5, 6, 7, 8]], Anweisung: [[1], [2], [4], [6], [8]] },
      };
    case 1:
      return {
        zeilen: [`wasser = ${z.int(20, 60)}`, "tage = 0", "while wasser > 0:", `    wasser = wasser - ${z.int(4, 9)}`, "    tage = tage + 1", "print(tage)"],
        marken: { Sequenz: [[1, 2]], Schleife: [[3, 4, 5]], Anweisung: [[1], [2], [4], [5], [6]] },
      };
    default:
      return {
        zeilen: [`punkte = ${z.int(10, 40)}`, `bonus = ${z.int(2, 9)}`, `if punkte >= ${z.int(15, 35)}:`, "    punkte = punkte + bonus", "print(punkte)"],
        marken: { Sequenz: [[1, 2]], Verzweigung: [[3, 4]], Anweisung: [[1], [4], [5]] },
      };
  }
}

const BAUSTEIN_ERKLAERUNG: Record<Baustein, string> = {
  Anweisung: "Eine Anweisung ist ein einzelner Befehl, zum Beispiel eine Zuweisung oder ein print. Sie wird einmal ausgeführt, wenn die Zeile an der Reihe ist.",
  Sequenz: "Eine Sequenz sind mehrere Anweisungen nacheinander. Python führt sie von oben nach unten aus.",
  Schleife: "Eine Schleife (for oder while) wiederholt die eingerückten Zeilen darunter. Zur Schleife gehört der Kopf mit for oder while und alles, was darunter eingerückt steht.",
  Verzweigung: "Eine Verzweigung beginnt mit if. Die eingerückten Zeilen laufen nur, wenn die Bedingung stimmt. Mit else (oder elif) steht dabei, was sonst geschieht.",
};

const BAUSTEIN_FALSCH: Record<Baustein, string> = {
  Anweisung: "Eine Anweisung ist ein einzelner Befehl, der einfach ausgeführt wird. Besteht die Markierung aus mehr als so einem Befehl?",
  Sequenz: "Eine Sequenz ist eine Folge einfacher Anweisungen, die nacheinander laufen, ohne dass etwas wiederholt oder entschieden wird. Passt das zur Markierung?",
  Schleife: "Eine Schleife wiederholt Zeilen und beginnt mit for oder while. Beginnt die Markierung so?",
  Verzweigung: "Eine Verzweigung beginnt mit if und wählt mit einer Bedingung, was geschieht. Steht in der Markierung ein if?",
};

/** Programm mit einer markierten Stelle: Welcher Grundbaustein ist das? (S; Erarbeitung) */
export function codierPyBausteine(seed: number): AufgabeS {
  const z = zufall(seed);
  const s = szenarioBausteine(z);
  const arten = Object.keys(s.marken) as Baustein[];
  const gesucht = z.pick(arten);
  const markiert = z.pick(s.marken[gesucht]!);
  const erstes = zeileOhne(s.zeilen, markiert[0]);
  const erstesWort = erstes.split(/[\s(=]/)[0];
  const programm = s.zeilen.join("\n");
  const falsche: Kandidat[] = (["Anweisung", "Sequenz", "Schleife", "Verzweigung"] as Baustein[])
    .filter((b) => b !== gesucht)
    .map((b) => ({ text: b, anzeige: textKarte(b), hinweis: BAUSTEIN_FALSCH[b], fehlercode: "py-baustein-verwechselt" }));
  return {
    id: CODIER_BAUSTEINE_ID,
    seed,
    format: "S",
    ...kopf(ORT_BAUSTEINE),
    titel: "Welcher Baustein ist markiert?",
    auftrag: "Im Python-Programm ist eine Stelle markiert. Welcher Grundbaustein ist das?",
    info: {
      titel: "Die Grundbausteine in Python",
      absaetze: [
        "Eine Anweisung ist ein einzelner Befehl, zum Beispiel zahl = 3 oder print(zahl). Mehrere Anweisungen nacheinander heißen Sequenz: Python führt sie von oben nach unten aus.",
        "Eine Schleife (for oder while) wiederholt Zeilen. Eine Verzweigung (if, dazu else oder elif) führt Zeilen nur aus, wenn eine Bedingung stimmt. In Python zeigt die Einrückung, welche Zeilen dazugehören.",
      ],
      anzeige: py(["zahl = 3", "for i in range(2):", "    print(zahl)", "if zahl > 2:", '    print("groß")'].join("\n")),
    },
    tipps: [
      "Vergleiche die vier Bausteine: Eine Anweisung ist ein einzelner Befehl. Eine Sequenz sind mehrere Befehle nacheinander. Schleife und Verzweigung haben einen Kopf mit Doppelpunkt und eingerückte Zeilen darunter.",
      markiert.length === 1
        ? `Die markierte Zeile beginnt mit „${erstesWort}“. Ist das ein einzelner Befehl, oder der Kopf von etwas Größerem?`
        : `Die erste markierte Zeile beginnt mit „${erstesWort}“. Stehen die markierten Zeilen einfach untereinander, oder gehören sie zu einem Kopf?`,
      "Zählt nur die markierte Zeile, oder gehören eingerückte Zeilen darunter mit dazu? Eingerückte Zeilen gehören zu dem Kopf darüber.",
    ],
    erklaerung: `Die markierte Stelle ist eine ${gesucht === "Sequenz" ? "Sequenz" : gesucht === "Anweisung" ? "Anweisung" : gesucht}. ${BAUSTEIN_ERKLAERUNG[gesucht]}`,
    reiz: py(programm, markiert),
    ...optionenAus(z, [{ text: gesucht, anzeige: textKarte(gesucht) }], falsche),
  };
}

// ---------------------------------------------------------------------------

export const CODIER_EINRUECKUNG_ID = "codier-py-einrueckung";

interface EinrueckVorlage {
  zeilen: string[];
  /** Nummern (ab 1) der Zeilen, die die Frage nennen */
  richtig: number[];
  /** Kopfzeilen, die keine Antwort sind */
  koepfe: number[];
  frage: string;
  art: "schleife" | "wenn";
  /** Zeilen, die zu else gehören */
  sonst?: number[];
}

function vorlageEinrueckung(z: Zufall): EinrueckVorlage {
  switch (z.int(0, 4)) {
    case 0:
      return {
        zeilen: ["summe = 0", `for i in range(1, ${z.int(4, 8)}):`, "    summe = summe + i", "    print(summe)", 'print("fertig")'],
        richtig: [3, 4],
        koepfe: [2],
        frage: "Welche Zeilen werden von der for-Schleife wiederholt?",
        art: "schleife",
      };
    case 1:
      return {
        zeilen: [`wasser = ${z.int(20, 50)}`, "tage = 0", "while wasser > 0:", `    wasser = wasser - ${z.int(4, 9)}`, "    tage = tage + 1", "print(tage)"],
        richtig: [4, 5],
        koepfe: [3],
        frage: "Welche Zeilen werden von der while-Schleife wiederholt?",
        art: "schleife",
      };
    case 2:
      return {
        zeilen: ["summe = 0", `for i in range(1, ${z.int(4, 7)}):`, "    quadrat = i * i", "    summe = summe + quadrat", "    print(summe)", 'print("Ende")'],
        richtig: [3, 4, 5],
        koepfe: [2],
        frage: "Welche Zeilen gehören zum Rumpf der for-Schleife?",
        art: "schleife",
      };
    case 3:
      return {
        zeilen: ['wort = "Haus"', "zaehler = 0", "for buchstabe in wort:", "    zaehler = zaehler + 1", "    print(buchstabe)", "print(zaehler)"],
        richtig: [4, 5],
        koepfe: [3],
        frage: "Welche Zeilen werden für jeden Buchstaben ausgeführt?",
        art: "schleife",
      };
    default:
      return {
        zeilen: [`punkte = ${z.int(20, 60)}`, `if punkte >= ${z.int(30, 50)}:`, '    print("bestanden")', "    punkte = punkte + 5", "else:", '    print("noch nicht")', 'print("Ende")'],
        richtig: [3, 4],
        koepfe: [2, 5],
        sonst: [6],
        frage: "Welche Zeilen werden nur ausgeführt, wenn die Bedingung nach if stimmt?",
        art: "wenn",
      };
  }
}

/** Welche Zeilen gehören zur Schleife oder zum if? Die Einrückung entscheidet (S mit mehreren richtigen) */
export function codierPyEinrueckung(seed: number): AufgabeS {
  const z = zufall(seed);
  const v = vorlageEinrueckung(z);
  const programm = v.zeilen.join("\n");
  const nummern = v.zeilen.map((_, i) => i + 1).filter((n) => !v.koepfe.includes(n));
  const wahl = (n: number): Wahl => ({ text: `Zeile ${n}: ${zeileOhne(v.zeilen, n)}`, anzeige: py(v.zeilen[n - 1].trim(), undefined, false) });
  const falsche: Kandidat[] = nummern
    .filter((n) => !v.richtig.includes(n))
    .map((n) => {
      const vorher = n < v.richtig[0];
      const sonst = !!v.sonst?.includes(n);
      const hinweis = sonst
        ? "Diese Zeile steht nach else eingerückt. Sie läuft nur, wenn die Bedingung nach if nicht stimmt."
        : vorher
          ? "Diese Zeile steht vor dem Kopf und ist nicht eingerückt. Sie läuft nur einmal, bevor es losgeht."
          : "Diese Zeile steht ganz links, ohne Einrückung. Sie gehört nicht mehr dazu und läuft erst danach.";
      return { ...wahl(n), hinweis, fehlercode: "py-einrueckung" };
    });
  return {
    id: CODIER_EINRUECKUNG_ID,
    seed,
    format: "S",
    ...kopf(ORT_BAUSTEINE),
    titel: "Die Einrückung zeigt, was dazugehört",
    auftrag: `${v.frage} Wähle alle richtigen Zeilen.`,
    info: {
      titel: "Einrückung in Python",
      absaetze: [
        "Python braucht keine Klammern für Schleifen und Verzweigungen. Der Kopf endet mit einem Doppelpunkt, und alle Zeilen, die dazugehören, stehen darunter eingerückt, meist mit vier Leerzeichen.",
        "Sobald eine Zeile wieder ganz links beginnt, gehört sie nicht mehr dazu. Eine fehlende oder falsche Einrückung ändert also, was das Programm tut.",
      ],
      anzeige: py(["for i in range(3):", "    print(i)", 'print("fertig")'].join("\n")),
    },
    tipps: [
      "Schau dir an, wie weit die Zeilen von links eingerückt sind. Nur eingerückte Zeilen unter dem Kopf gehören dazu.",
      v.art === "schleife"
        ? "Der Kopf der Schleife endet mit einem Doppelpunkt. Darunter stehen die eingerückten Zeilen, die sich wiederholen. Zeilen davor und danach beginnen ganz links."
        : "Der Kopf mit if endet mit einem Doppelpunkt. Darunter stehen die eingerückten Zeilen. Beim else beginnt ein neuer, eigener Block.",
      "Gehe die Zeilen von oben nach unten durch und frage bei jeder: Ist sie eingerückt unter dem Kopf, oder beginnt sie ganz links?",
    ],
    erklaerung: `Zum ${v.art === "schleife" ? "Rumpf der Schleife" : "if-Block"} gehören die eingerückten Zeilen direkt unter dem Kopf: ${v.richtig.map((n) => `Zeile ${n}`).join(" und ")}. ${v.art === "schleife" ? "Zeilen ohne Einrückung laufen nur einmal, vor oder nach der Schleife." : "Der else-Block und Zeilen ohne Einrückung gehören nicht dazu."}`,
    reiz: py(programm),
    ...optionenAus(z, v.richtig.map(wahl), falsche),
  };
}

// ---------------------------------------------------------------------------
// Ausgabe bestimmen: for, if, while

export const CODIER_AUSGABE_FOR_ID = "codier-py-ausgabe-for";

interface ForP {
  v: string;
  start: number;
  stop: number;
  schritt: number;
  art: "ausgeben" | "summe" | "laufend";
  w: "plain" | "mal" | "plus" | "quadrat";
  f: number;
}

function forText(p: ForP): string {
  const bereich = p.schritt === 1 ? `range(${p.start}, ${p.stop})` : `range(${p.start}, ${p.stop}, ${p.schritt})`;
  const wert = p.w === "plain" ? p.v : p.w === "mal" ? `${p.v} * ${p.f}` : p.w === "plus" ? `${p.v} + ${p.f}` : `${p.v} * ${p.v}`;
  const kopfZeile = `for ${p.v} in ${bereich}:`;
  if (p.art === "ausgeben") return [kopfZeile, `    print(${wert})`].join("\n");
  const rechnung = `    summe = summe + ${wert}`;
  return p.art === "summe" ? ["summe = 0", kopfZeile, rechnung, "print(summe)"].join("\n") : ["summe = 0", kopfZeile, rechnung, "    print(summe)"].join("\n");
}

const forWerte = (p: ForP): number[] => {
  const w: number[] = [];
  for (let x = p.start; x < p.stop; x += p.schritt) w.push(x);
  return w;
}

/** Was gibt die for-Schleife aus? (S) */
export function codierPyAusgabeFor(seed: number): AufgabeS {
  const z = zufall(seed);
  const schritt = z.pick([1, 1, 1, 2, 3]);
  const start = z.pick([0, 1, 1, 2, 3]);
  const n = schritt === 1 ? z.int(3, 5) : z.int(3, 4);
  const p: ForP = {
    v: z.pick(["i", "i", "k", "n"]),
    start,
    stop: start + n * schritt - z.int(0, schritt - 1),
    schritt,
    art: z.pick(["ausgeben", "ausgeben", "summe", "laufend"] as const),
    w: z.pick(["plain", "plain", "mal", "plus", "quadrat"] as const),
    f: z.int(2, 4),
  };
  if (p.art !== "ausgeben" && p.w === "quadrat") p.w = "plain";
  const programm = forText(p);
  const soll = ausgabe(programm);
  const werte = forWerte(p);
  const kandidaten: Kandidat[] = [];
  const probiere = (q: ForP, code: string, hinweis: string) => {
    const a = ausgabeOderNull(forText(q));
    if (a) kandidaten.push(ausgabeKandidat(a, code, hinweis));
  };
  const hZuViele = `${p.v} nimmt nur Werte an, die kleiner als ${p.stop} sind. Prüfe, ob in deiner Antwort ein Durchlauf mit einem größeren Wert von ${p.v} vorkommt.`;
  const hZuWenige = `${p.v} nimmt alle Werte an, die kleiner als ${p.stop} sind und zur Schrittweite passen. Prüfe, ob in deiner Antwort der letzte Durchlauf fehlt.`;
  const hRechnung = p.art === "ausgeben" ? `Lies die Zeile mit print noch einmal genau: Was wird dort mit ${p.v} gemacht, bevor der Wert ausgegeben wird?` : "Lies die Rechnung in der Schleife noch einmal genau: Was genau wird in jedem Durchlauf zu summe dazugerechnet?";
  probiere({ ...p, stop: p.stop + p.schritt }, "py-range-ende", hZuViele);
  probiere({ ...p, stop: p.stop + 1 }, "py-range-ende", hZuViele);
  probiere({ ...p, start: p.start === 0 ? 1 : p.start - 1, stop: p.stop }, "py-range-start", "Prüfe, bei welcher Zahl range anfängt. Der erste Wert ist der Startwert, nicht eine Zahl davor oder danach.");
  probiere({ ...p, start: p.start + 1 }, "py-range-start", "Prüfe, bei welcher Zahl range anfängt. Der erste Wert ist der Startwert, nicht eine Zahl davor oder danach.");
  if (p.schritt > 1) probiere({ ...p, schritt: 1 }, "py-range-schritt", "Die dritte Zahl in range ist die Schrittweite. Der Zähler wird in jedem Durchlauf um so viel größer.");
  if (p.w !== "plain") probiere({ ...p, w: "plain" }, "py-koerper-uebersehen", hRechnung);
  if (p.stop - 1 > p.start) probiere({ ...p, stop: p.stop - 1 }, "py-range-ende", hZuWenige);
  if (p.w !== "mal") probiere({ ...p, w: "mal", f: 2 }, "py-koerper-uebersehen", hRechnung);
  if (p.w !== "plus") probiere({ ...p, w: "plus", f: 1 }, "py-koerper-uebersehen", hRechnung);
  if (p.art === "summe") probiere({ ...p, art: "laufend" }, "py-schleife-rumpf", "Prüfe die Einrückung von print. Steht es in der Schleife, läuft es in jedem Durchlauf, sonst nur einmal danach.");
  if (p.art === "laufend") probiere({ ...p, art: "summe" }, "py-schleife-rumpf", "Prüfe die Einrückung von print. Steht es in der Schleife, läuft es in jedem Durchlauf, sonst nur einmal danach.");
  const falsche = falscheAus(z, [ausgabeText(soll)], kandidaten);
  return {
    id: CODIER_AUSGABE_FOR_ID,
    seed,
    format: "S",
    ...kopf(ORT_BAUSTEINE),
    titel: "Was gibt die for-Schleife aus?",
    auftrag: "Verfolge das Python-Programm. Welche Ausgabe erzeugt es? Jedes print schreibt eine neue Zeile.",
    tipps: [
      `Gehe die Schleife Durchlauf für Durchlauf durch. Schreibe auf, welchen Wert ${p.v} in jedem Durchlauf hat.`,
      "range(a, b) beginnt bei a und hört vor b auf, b ist nicht mehr dabei. Mit einer dritten Zahl wächst der Zähler in größeren Schritten.",
      p.art === "ausgeben"
        ? `Rechne für jeden Wert von ${p.v} aus, was print ausgibt, und schreibe die Zeilen untereinander.`
        : p.art === "summe"
          ? "Die Variable summe wächst in jedem Durchlauf. Beachte, ob print in der Schleife steht (eingerückt) oder erst danach."
          : "Die Variable summe wächst in jedem Durchlauf. print steht in der Schleife: Schreibe nach jedem Durchlauf eine Zeile auf.",
    ],
    erklaerung: `Die Schleife läuft für ${p.v} = ${werte.join(", ")} (range hört vor ${p.stop} auf). ${
      p.art === "ausgeben" ? "In jedem Durchlauf gibt print einen Wert aus, also eine Zeile je Durchlauf." : p.art === "summe" ? "summe wächst in jedem Durchlauf, print steht erst nach der Schleife und gibt nur das Endergebnis einmal aus." : "summe wächst in jedem Durchlauf, und print steht in der Schleife: Es gibt nach jedem Durchlauf die Zwischensumme aus."
    } Ausgabe: ${ausgabeText(soll)}.`,
    reiz: py(programm),
    ...optionenAus(z, [{ text: ausgabeText(soll), anzeige: ausgabeAnzeige(soll) }], falsche),
  };
}

// ---------------------------------------------------------------------------

export const CODIER_AUSGABE_IF_ID = "codier-py-ausgabe-if";

interface Bereich {
  name: string;
  marken: [string, string, string];
  unter: string;
  schwellen: (z: Zufall) => [number, number, number];
  niedrig: number;
  hoch: number;
}

const BEREICHE: readonly Bereich[] = [
  { name: "punkte", marken: ["bestanden", "gut", "sehr gut"], unter: "nicht bestanden", schwellen: (z) => [z.int(40, 55), z.int(60, 75), z.int(80, 95)], niedrig: 20, hoch: 100 },
  { name: "temperatur", marken: ["mild", "warm", "heiß"], unter: "kalt", schwellen: (z) => [z.int(10, 16), z.int(18, 24), z.int(26, 32)], niedrig: 0, hoch: 38 },
  { name: "taschengeld", marken: ["Eis kaufen", "Buch kaufen", "Spiel kaufen"], unter: "sparen", schwellen: (z) => [z.int(3, 5), z.int(10, 15), z.int(20, 30)], niedrig: 0, hoch: 40 },
];

/** if/elif/else und getrennte ifs: Was wird ausgegeben? (S) */
export function codierPyAusgabeIf(seed: number): AufgabeS {
  const z = zufall(seed);
  const b = z.pick(BEREICHE);
  const [t1, t2, t3] = b.schwellen(z);
  const t = [t1, t2, t3];
  const kette = z.next() < 0.6;
  // Zweig: 0 unter t1, 1 ab t1, 2 ab t2, 3 ab t3
  const zweig = z.int(0, 3);
  const unten = zweig === 0 ? b.niedrig : t[zweig - 1];
  const oben = zweig === 3 ? b.hoch : t[zweig] - 1;
  const wert = zweig > 0 && z.next() < 0.35 ? t[zweig - 1] : z.int(unten, oben);
  const kopfZeile = `${b.name} = ${wert}`;
  const ketteText = (vgl: string): string =>
    [kopfZeile, `if ${b.name} ${vgl} ${t3}:`, `    print("${b.marken[2]}")`, `elif ${b.name} ${vgl} ${t2}:`, `    print("${b.marken[1]}")`, `elif ${b.name} ${vgl} ${t1}:`, `    print("${b.marken[0]}")`, "else:", `    print("${b.unter}")`].join("\n");
  const getrennt = (vgl: string): string =>
    [kopfZeile, `if ${b.name} ${vgl} ${t1}:`, `    print("${b.marken[0]}")`, `if ${b.name} ${vgl} ${t2}:`, `    print("${b.marken[1]}")`, `if ${b.name} ${vgl} ${t3}:`, `    print("${b.marken[2]}")`].join("\n");
  const programm = kette ? ketteText(">=") : getrennt(">=");
  const soll = ausgabe(programm);
  const kandidaten: Kandidat[] = [];
  const grenze = ausgabeOderNull(kette ? ketteText(">") : getrennt(">"));
  if (grenze) kandidaten.push(ausgabeKandidat(grenze, "py-bedingung-grenze", "Bei >= zählt der Grenzwert selbst mit, bei > nicht. Prüfe, ob der Wert genau auf einer Grenze liegt."));
  if (kette) {
    for (const m of [...b.marken, b.unter]) {
      kandidaten.push(
        ausgabeKandidat([m], "py-zweig-falsch", "Prüfe die Bedingungen von oben nach unten. Die erste, die stimmt, wird ausgeführt. Danach werden die übrigen Zweige nicht mehr geprüft."),
      );
    }
  } else {
    for (let j = 0; j <= 3; j++) {
      const zeilen = b.marken.slice(0, j);
      kandidaten.push(
        j === 0 && soll.length > 0
          ? ausgabeKandidat(zeilen, "py-bedingung-falsch", `Setze den Wert von ${b.name} in die Bedingungen ein. Mindestens eine davon stimmt, und jede, die stimmt, schreibt eine Zeile.`)
          : j < soll.length
            ? ausgabeKandidat(zeilen, "py-elif-alle", "Hier hat jede Bedingung ihr eigenes if, kein elif. Auch wenn schon eine Bedingung gestimmt hat, wird die nächste noch geprüft.")
            : ausgabeKandidat(zeilen, "py-bedingung-falsch", "Prüfe jede Bedingung einzeln mit dem Wert der Variablen. Nicht jede Bedingung stimmt."),
      );
    }
  }
  const falsche = falscheAus(z, [ausgabeText(soll)], kandidaten);
  return {
    id: CODIER_AUSGABE_IF_ID,
    seed,
    format: "S",
    ...kopf(ORT_BAUSTEINE),
    titel: "Was gibt die Verzweigung aus?",
    auftrag: "Verfolge das Python-Programm. Welche Ausgabe erzeugt es? Jedes print schreibt eine neue Zeile.",
    tipps: [
      `Setze den Wert von ${b.name} in jede Bedingung ein und prüfe, ob sie stimmt.`,
      kette
        ? "Bei if, elif, else gehört alles zu einer Entscheidung: Python prüft von oben nach unten und führt nur den ersten Zweig aus, dessen Bedingung stimmt."
        : "Hier steht dreimal ein eigenes if. Python prüft jede Bedingung einzeln, es können also mehrere Zeilen ausgegeben werden oder keine.",
      `Achte auf das Zeichen in den Bedingungen: Bei >= darf ${b.name} genau so groß sein wie die Zahl, bei > muss es größer sein.`,
    ],
    erklaerung: kette
      ? `${b.name} ist ${wert}. Python prüft von oben nach unten und führt den ersten Zweig aus, dessen Bedingung stimmt:\n${[t3, t2, t1]
          .slice(0, [t3, t2, t1].findIndex((x) => wert >= x) === -1 ? 3 : [t3, t2, t1].findIndex((x) => wert >= x) + 1)
          .map((x) => `${wert} >= ${x} ${wert >= x ? "stimmt" : "stimmt nicht"}`)
          .join("\n")}${wert >= t1 ? "" : "\nKeine Bedingung stimmt, also läuft else."}\nAusgabe: ${ausgabeText(soll)}.`
      : `${b.name} ist ${wert}. Jedes if wird einzeln geprüft:\n${[t1, t2, t3].map((x) => `${wert} >= ${x} ${wert >= x ? "stimmt" : "stimmt nicht"}`).join("\n")}\nAusgabe: ${ausgabeText(soll)}.`,
    reiz: py(programm),
    ...optionenAus(z, [{ text: ausgabeText(soll), anzeige: ausgabeAnzeige(soll) }], falsche),
  };
}

// ---------------------------------------------------------------------------

export const CODIER_AUSGABE_WHILE_ID = "codier-py-ausgabe-while";

interface WhileP {
  art: "minus" | "halb" | "mal" | "zaehler";
  start: number;
  d: number;
  grenze: number;
  /** Vergleich in der Bedingung */
  gleich: boolean;
  /** print vor der Änderung statt danach */
  tauschen: boolean;
  /** print nach der Schleife */
  aussen: boolean;
  zaehlerStart: number;
}

function whileText(p: WhileP): string {
  if (p.art === "zaehler") {
    return [`geld = ${p.start}`, `tage = ${p.zaehlerStart}`, `while geld ${p.gleich ? ">=" : ">"} ${p.grenze}:`, `    geld = geld - ${p.d}`, "    tage = tage + 1", "print(tage)"].join("\n");
  }
  const name = p.art === "mal" ? "n" : "zahl";
  const aendern = p.art === "minus" ? `    zahl = zahl - ${p.d}` : p.art === "halb" ? "    zahl = zahl // 2" : `    n = n * ${p.d}`;
  const ausgeben = `    print(${name})`;
  const vgl = p.art === "mal" ? (p.gleich ? "<=" : "<") : p.gleich ? ">=" : ">";
  const rumpf = p.aussen ? [aendern] : p.tauschen ? [ausgeben, aendern] : [aendern, ausgeben];
  return [`${name} = ${p.start}`, `while ${name} ${vgl} ${p.grenze}:`, ...rumpf, ...(p.aussen ? [`print(${name})`] : [])].join("\n");
}

/** while-Schleife: Was wird ausgegeben? (S) */
export function codierPyAusgabeWhile(seed: number): AufgabeS {
  const z = zufall(seed);
  let p: WhileP;
  let soll: string[];
  for (let versuch = 0; ; versuch++) {
    const art = z.pick(["minus", "minus", "halb", "mal", "zaehler"] as const);
    p = {
      art,
      start: art === "mal" ? 1 : art === "halb" ? z.pick([40, 48, 64, 80, 100]) : z.int(30, 90),
      d: art === "mal" ? z.int(2, 3) : z.int(7, 16),
      grenze: art === "mal" ? z.pick([20, 30, 50, 100]) : art === "halb" ? z.int(2, 8) : z.int(0, 20),
      gleich: false,
      tauschen: false,
      aussen: false,
      zaehlerStart: 0,
    };
    if (art === "zaehler") p.grenze = 0;
    soll = ausgabe(whileText(p));
    const durchlaeufe = art === "zaehler" ? Number(soll[0]) : soll.length;
    if (durchlaeufe >= 3 && durchlaeufe <= 6) break;
    if (versuch > 200) throw new Error("kein while-Programm gefunden");
  }
  const programm = whileText(p);
  const kandidaten: Kandidat[] = [];
  const probiere = (q: WhileP, code: string, hinweis: string) => {
    const a = ausgabeOderNull(whileText(q));
    if (a) kandidaten.push(ausgabeKandidat(a, code, hinweis));
  };
  probiere({ ...p, gleich: true }, "py-bedingung-grenze", "Prüfe die Bedingung genau: Läuft die Schleife auch noch, wenn der Wert genau so groß ist wie die Grenze? Das hängt vom Zeichen ab.");
  for (const g of [p.grenze + 1, p.grenze + p.d, p.grenze - 1, p.grenze - p.d, p.grenze + 2 * p.d]) {
    probiere({ ...p, grenze: p.art === "mal" ? p.grenze * p.d : g }, "py-while-ende", "Zähle genau mit: Die Schleife läuft, solange die Bedingung stimmt, und prüft sie vor jedem Durchlauf neu.");
  }
  if (p.art !== "zaehler") {
    probiere({ ...p, tauschen: true }, "py-zeilen-reihenfolge", "Die Reihenfolge der Zeilen im Rumpf zählt: Was wird zuerst gerechnet, was zuerst ausgegeben?");
    probiere({ ...p, aussen: true }, "py-schleife-rumpf", "Prüfe die Einrückung von print. Steht es in der Schleife, läuft es in jedem Durchlauf, sonst nur einmal danach.");
  } else {
    probiere({ ...p, zaehlerStart: 1 }, "py-startwert-falsch", "Prüfe, mit welchem Wert der Zähler vor der Schleife beginnt, und rechne von dort aus.");
  }
  const falsche = falscheAus(z, [ausgabeText(soll)], kandidaten);
  const name = p.art === "mal" ? "n" : p.art === "zaehler" ? "geld" : "zahl";
  return {
    id: CODIER_AUSGABE_WHILE_ID,
    seed,
    format: "S",
    ...kopf(ORT_BAUSTEINE),
    titel: "Was gibt die while-Schleife aus?",
    auftrag: "Verfolge das Python-Programm. Welche Ausgabe erzeugt es? Jedes print schreibt eine neue Zeile.",
    tipps: [
      `Notiere dir den Wert von ${name} vor der Schleife und nach jedem Durchlauf.`,
      "Eine while-Schleife prüft ihre Bedingung vor jedem Durchlauf. Stimmt sie nicht mehr, endet die Schleife, und es geht nach den eingerückten Zeilen weiter.",
      p.art === "zaehler"
        ? "Zähle mit, wie oft die Schleife läuft. Jeder Durchlauf erhöht den Zähler tage um 1. print steht erst nach der Schleife."
        : "Achte darauf, ob print vor oder nach der Änderung des Werts steht und ob es in der Schleife steht. Das bestimmt, welche Werte ausgegeben werden.",
    ],
    erklaerung: `Die Schleife läuft, solange die Bedingung stimmt, und prüft sie vor jedem Durchlauf neu. ${p.art === "zaehler" ? `Der Zähler tage wird bei jedem Durchlauf um 1 größer. Nach der Schleife gibt print ihn aus.` : `Der Wert von ${name} ändert sich in jedem Durchlauf, print gibt ihn jedes Mal aus.`} Ausgabe: ${ausgabeText(soll)}.`,
    reiz: py(programm),
    ...optionenAus(z, [{ text: ausgabeText(soll), anzeige: ausgabeAnzeige(soll) }], falsche),
  };
}

// ---------------------------------------------------------------------------

export const CODIER_STRUKTO_ID = "codier-py-struktogramm";

/** Kurze Beschreibung eines Struktogramms (Antworttext, Bildschirmleser) */
function struktoText(k: StruktoKnoten): string {
  switch (k.typ) {
    case "anweisung":
      return k.text;
    case "sequenz":
      return k.schritte.map(struktoText).join(" / ");
    case "verzweigung":
      return `wenn ${k.bedingung}: ${struktoText(k.ja)}${k.nein ? ` / sonst: ${struktoText(k.nein)}` : ""}`;
    case "zaehlschleife":
      return `${k.kopf}: ${struktoText(k.rumpf)}`;
    case "schleife":
      return `solange ${k.bedingung}: ${struktoText(k.rumpf)}`;
  }
}

interface Variante {
  programm: string;
  fehlercode: string;
  hinweis: string;
}

const HINWEIS_RUMPF = "Prüfe, welche Zeilen im Python-Programm eingerückt sind. Nur eingerückte Zeilen gehören in den Kasten der Schleife oder der Verzweigung.";
const HINWEIS_SCHLEIFE = "Prüfe den Kopf der Schleife. Bei range(a, b) läuft die Zählvariable von a bis b - 1.";
const HINWEIS_ZWEIG = "Prüfe, was im Ja-Zweig und was im Nein-Zweig steht: Der if-Teil gehört zu Ja, der else-Teil zu Nein.";
const HINWEIS_ANWEISUNG = "Vergleiche die Rechnung im Kasten genau mit der Zeile im Programm: Rechenzeichen und Zahlen müssen übereinstimmen.";
const HINWEIS_BEDINGUNG = "Vergleiche die Bedingung im Struktogramm genau mit der im Programm: Zeichen und Zahlen müssen übereinstimmen.";

/** Ein Python-Programm und abgewandelte Programme (je ein Denkfehler) für Struktogramm-Aufgaben */
function strukturFamilie(z: Zufall): { programm: string; varianten: Variante[] } {
  const n = z.int(4, 8);
  switch (z.int(0, 3)) {
    case 0: {
      const m = z.pick([2, 3]);
      const zeilen = (stop: number, vgl: string, rest: number, druckInnen: boolean, add: "innen" | "aussen"): string =>
        [
          "summe = 0",
          `for i in range(1, ${stop}):`,
          `    if i % ${m} ${vgl} ${rest}:`,
          ...(add === "innen" ? ["        summe = summe + i"] : ["    summe = summe + i"]),
          ...(druckInnen ? ["    print(summe)"] : ["print(summe)"]),
        ].join("\n");
      return {
        programm: zeilen(n, "==", 0, false, "innen"),
        varianten: [
          { programm: zeilen(n + 1, "==", 0, false, "innen"), fehlercode: "py-strukto-schleife", hinweis: HINWEIS_SCHLEIFE },
          { programm: zeilen(n, "==", 0, true, "innen"), fehlercode: "py-strukto-rumpf", hinweis: HINWEIS_RUMPF },
          { programm: zeilen(n, "==", 0, false, "innen").replace(`% ${m}`, `% ${m + 1}`), fehlercode: "py-strukto-bedingung", hinweis: HINWEIS_BEDINGUNG },
          { programm: zeilen(n, "==", 1, false, "innen"), fehlercode: "py-strukto-bedingung", hinweis: HINWEIS_BEDINGUNG },
          { programm: zeilen(n - 1, "==", 0, false, "innen"), fehlercode: "py-strukto-schleife", hinweis: HINWEIS_SCHLEIFE },
        ],
      };
    }
    case 1: {
      const zeilen = (stop: number, tausch: boolean, druckInnen: boolean, sonstAussen: boolean): string => {
        const ja = tausch ? "ungerade = ungerade + 1" : "gerade = gerade + 1";
        const nein = tausch ? "gerade = gerade + 1" : "ungerade = ungerade + 1";
        return [
          "gerade = 0",
          "ungerade = 0",
          `for i in range(1, ${stop}):`,
          "    if i % 2 == 0:",
          `        ${ja}`,
          ...(sonstAussen ? ["else:", `    ${nein}`] : ["    else:", `        ${nein}`]),
          ...(druckInnen ? ["    print(gerade)"] : ["print(gerade)"]),
        ].join("\n");
      };
      return {
        programm: zeilen(n, false, false, false),
        varianten: [
          { programm: zeilen(n, true, false, false), fehlercode: "py-strukto-zweig", hinweis: HINWEIS_ZWEIG },
          { programm: zeilen(n + 1, false, false, false), fehlercode: "py-strukto-schleife", hinweis: HINWEIS_SCHLEIFE },
          { programm: zeilen(n, false, true, false), fehlercode: "py-strukto-rumpf", hinweis: HINWEIS_RUMPF },
          { programm: zeilen(n - 1, false, false, false), fehlercode: "py-strukto-schleife", hinweis: HINWEIS_SCHLEIFE },
        ],
      };
    }
    case 2: {
      const start = z.int(40, 90);
      const d = z.int(5, 12);
      const g = z.int(0, 15);
      const zeilen = (vgl: string, grenze: number, druckInnen: boolean): string =>
        [`zahl = ${start}`, `while zahl ${vgl} ${grenze}:`, `    zahl = zahl - ${d}`, ...(druckInnen ? ["    print(zahl)"] : []), ...(druckInnen ? [] : ["print(zahl)"])].join("\n");
      return {
        programm: zeilen(">", g, false),
        varianten: [
          { programm: zeilen(">=", g, false), fehlercode: "py-strukto-bedingung", hinweis: HINWEIS_BEDINGUNG },
          { programm: zeilen(">", g, true), fehlercode: "py-strukto-rumpf", hinweis: HINWEIS_RUMPF },
          { programm: zeilen(">", g + 5, false), fehlercode: "py-strukto-bedingung", hinweis: HINWEIS_BEDINGUNG },
          { programm: zeilen(">", g, false).replace(`zahl - ${d}`, `zahl - ${d + 1}`), fehlercode: "py-strukto-anweisung", hinweis: HINWEIS_ANWEISUNG },
        ],
      };
    }
    default: {
      const p = z.int(30, 80);
      const t = z.int(40, 60);
      const zeilen = (vgl: string, tausch: boolean): string =>
        [`punkte = ${p}`, `if punkte ${vgl} ${t}:`, `    print("${tausch ? "nicht bestanden" : "bestanden"}")`, "else:", `    print("${tausch ? "bestanden" : "nicht bestanden"}")`].join("\n");
      return {
        programm: zeilen(">=", false),
        varianten: [
          { programm: zeilen(">=", true), fehlercode: "py-strukto-zweig", hinweis: HINWEIS_ZWEIG },
          { programm: zeilen(">", false), fehlercode: "py-strukto-bedingung", hinweis: HINWEIS_BEDINGUNG },
          { programm: zeilen("<", false), fehlercode: "py-strukto-bedingung", hinweis: HINWEIS_BEDINGUNG },
          { programm: zeilen("<=", false), fehlercode: "py-strukto-bedingung", hinweis: HINWEIS_BEDINGUNG },
        ],
      };
    }
  }
}

/** Welche Bausteine kommen im Struktogramm vor? (für Tipps, die nur Vorhandenes nennen) */
function strukturMerkmale(k: StruktoKnoten): { zaehl: boolean; solange: boolean; wenn: boolean; sonst: boolean } {
  const m = { zaehl: false, solange: false, wenn: false, sonst: false };
  const besuche = (x: StruktoKnoten): void => {
    switch (x.typ) {
      case "sequenz":
        x.schritte.forEach(besuche);
        break;
      case "zaehlschleife":
        m.zaehl = true;
        besuche(x.rumpf);
        break;
      case "schleife":
        m.solange = true;
        besuche(x.rumpf);
        break;
      case "verzweigung":
        m.wenn = true;
        if (x.nein) m.sonst = true;
        besuche(x.ja);
        if (x.nein) besuche(x.nein);
        break;
      default:
        break;
    }
  };
  besuche(k);
  return m;
}

/** Hinweis eines Denkfehlers, passend zur Darstellung (Struktogramm: Kasten, Ja und Nein; Pseudocode: eingerückt, wenn und sonst) */
const hinweisDarstellung = (h: string, pseudo: boolean): string =>
  !pseudo
    ? h
    : h
        .replace("Nur eingerückte Zeilen gehören in den Kasten der Schleife oder der Verzweigung.", "Nur eingerückte Zeilen stehen im Pseudocode unter der Schleife oder der Verzweigung.")
        .replace("Prüfe, was im Ja-Zweig und was im Nein-Zweig steht: Der if-Teil gehört zu Ja, der else-Teil zu Nein.", "Prüfe, was unter wenn und was unter sonst steht: Der if-Teil gehört zu wenn, der else-Teil zu sonst.")
        .replace("Vergleiche die Rechnung im Kasten genau", "Vergleiche die Rechnung im Pseudocode genau")
        .replace("Vergleiche die Bedingung im Struktogramm genau", "Vergleiche die Bedingung im Pseudocode genau");

/** Python-Programm und vier Struktogramme: Welches gehört dazu? (S) */
export function codierPyStruktogramm(seed: number): AufgabeS {
  const z = zufall(seed);
  const f = strukturFamilie(z);
  const soll = struktogramm(f.programm);
  const sollSchluessel = struktoSchluessel(f.programm);
  const pseudo = z.next() < 0.4;
  const darstellung = (programm: string): Anzeige => (pseudo ? pseudoAnzeige(programm) : struktoAnzeige(programm));
  const kandidaten: Kandidat[] = f.varianten
    .filter((v) => struktoSchluessel(v.programm) !== sollSchluessel)
    .map((v) => ({ text: struktoText(struktogramm(v.programm)), anzeige: darstellung(v.programm), hinweis: hinweisDarstellung(v.hinweis, pseudo), fehlercode: v.fehlercode }));
  const falsche = falscheAus(z, [struktoText(soll)], kandidaten);
  const merk = strukturMerkmale(soll);
  const pruefen = [
    ...(merk.zaehl ? ["den Kopf der Schleife (von … bis …)"] : []),
    ...(merk.solange ? ["die Bedingung der Schleife"] : []),
    ...(merk.wenn ? ["die Bedingung der Verzweigung"] : []),
    ...(merk.sonst ? [pseudo ? "ob der wenn-Teil und der sonst-Teil richtig liegen" : "ob Ja-Zweig und Nein-Zweig richtig liegen"] : []),
    ...(merk.zaehl || merk.solange ? [pseudo ? "welche Zeilen eingerückt unter der Schleife stehen und welche danach folgen" : "welche Zeilen im Kasten der Schleife stehen und welche danach folgen"] : []),
  ];
  const pruefenText = pruefen.length > 1 ? `${pruefen.slice(0, -1).join(", ")} und ${pruefen[pruefen.length - 1]}` : pruefen[0];
  return {
    id: CODIER_STRUKTO_ID,
    seed,
    format: "S",
    ...kopf(ORT_BAUSTEINE),
    titel: "Python, Struktogramm und Pseudocode",
    auftrag: pseudo ? "Welcher Pseudocode stellt das Python-Programm dar? Vergleiche Schleifen, Bedingungen und Einrückung." : "Welches Struktogramm stellt das Python-Programm dar? Vergleiche Schleifen, Bedingungen und Einrückung.",
    tipps: [
      pseudo
        ? "Pseudocode zeigt dieselben Grundbausteine wie das Programm in Worten: Anweisungen untereinander, Schleifen und Verzweigungen mit eingerückten Zeilen darunter."
        : "Ein Struktogramm zeigt dieselben Grundbausteine wie das Programm: Anweisungen untereinander, Schleifen und Verzweigungen als Kästen.",
      `Suche zuerst die Schleife oder die Verzweigung im Programm. Was gehört eingerückt dazu? Das steht ${pseudo ? "im Pseudocode ebenfalls eingerückt darunter" : "im Struktogramm innerhalb des Kastens"}.`,
      `Prüfe bei jeder Antwort ${pruefenText}.`,
    ],
    erklaerung: `Jede Zeile des Programms hat in der Darstellung ihren Platz: Anweisungen stehen untereinander, eingerückte Zeilen gehören zur Schleife oder zur Verzweigung. Die richtige Darstellung lautet:\n${struktoText(soll)}`,
    reiz: py(f.programm),
    ...optionenAus(z, [{ text: struktoText(soll), anzeige: darstellung(f.programm) }], falsche),
  };
}

// ---------------------------------------------------------------------------
// Zeilen ordnen (O): genau eine Anordnung liefert das gesagte Ergebnis

const ANORDNUNGEN = new Map<string, number>();

/** Wie viele Anordnungen der Zeilen laufen ohne Fehler und liefern die gesuchte Ausgabe (höchstens `grenze` gezählt)? */
function passendeAnordnungen(zeilen: readonly string[], soll: readonly string[], grenze = 2): number {
  const schluessel = JSON.stringify([zeilen, soll]);
  const bekannt = ANORDNUNGEN.get(schluessel);
  if (bekannt !== undefined) return bekannt;
  let treffer = 0;
  const benutzt = new Array(zeilen.length).fill(false) as boolean[];
  const aktuell: string[] = [];
  /** Ein Anfang, der schon vor seinem Ende nicht lesbar ist (falsche Einrückung, else am Anfang), lässt sich nicht mehr retten */
  const unrettbar = (): boolean => {
    try {
      lese(aktuell.join("\n"));
      return false;
    } catch (f) {
      return f instanceof PyFehler && f.zeile !== undefined && f.zeile <= aktuell.length;
    }
  };
  const rec = () => {
    if (treffer >= grenze) return;
    if (aktuell.length > 0 && unrettbar()) return;
    if (aktuell.length === zeilen.length) {
      const a = ausgabeOderNull(aktuell.join("\n"));
      if (a && a.length === soll.length && a.every((x, i) => x === soll[i])) treffer++;
      return;
    }
    const gesehen = new Set<string>();
    for (let i = 0; i < zeilen.length; i++) {
      if (benutzt[i] || gesehen.has(zeilen[i])) continue;
      gesehen.add(zeilen[i]);
      benutzt[i] = true;
      aktuell.push(zeilen[i]);
      rec();
      aktuell.pop();
      benutzt[i] = false;
    }
  };
  rec();
  ANORDNUNGEN.set(schluessel, treffer);
  return treffer;
}

/** Karten aus Programmzeilen: Einrückung bleibt erhalten; gemischt, nie schon richtig */
function kartenAusZeilen(z: Zufall, zeilen: readonly string[]): { karten: Karte[]; loesung: string[] } {
  const ids = zeilen.map((_, i) => `k${i}`);
  let ordnung = z.mischen(ids);
  while (ordnung.every((id, i) => id === ids[i])) ordnung = z.mischen(ids);
  return { karten: ordnung.map((id) => ({ id, anzeige: py(zeilen[ids.indexOf(id)], undefined, false) })), loesung: ids };
}

/** Programmvorschlag, dessen Zeilen eine eindeutige Reihenfolge haben (sonst nächster Versuch) */
function eindeutigesProgramm(z: Zufall, bau: (z: Zufall) => string[]): { zeilen: string[]; soll: string[] } {
  for (let versuch = 0; versuch < 60; versuch++) {
    const zeilen = bau(z);
    if (new Set(zeilen).size !== zeilen.length) continue;
    const soll = ausgabe(zeilen.join("\n"));
    if (passendeAnordnungen(zeilen, soll) === 1) return { zeilen, soll };
  }
  throw new Error("Kein eindeutig ordenbares Programm gefunden");
}

const ausgabeSatz = (soll: readonly string[]): string => (soll.length === 1 ? `Das Programm soll ${soll[0]} ausgeben.` : `Das Programm soll nacheinander ${soll.join(", ")} ausgeben (${soll.length} Zeilen).`);

export const CODIER_ZEILEN_ORDNEN_ID = "codier-py-zeilen-ordnen";

function bauOrdnenSchleife(z: Zufall): string[] {
  switch (z.int(0, 3)) {
    case 0:
      return ["summe = 0", `for i in range(1, ${z.int(4, 8)}):`, "    summe = summe + i", "print(summe)"];
    case 1:
      return [`zahl = ${z.int(1, 5)}`, `for i in range(${z.int(3, 4)}):`, `    zahl = zahl * ${z.int(2, 3)}`, "    print(zahl)"];
    case 2:
      return [`preis = ${z.int(20, 60)}`, `preis = preis - ${z.int(2, 9)}`, `preis = preis * ${z.int(2, 3)}`, "print(preis)"];
    default:
      return [`zahl = ${z.int(1, 3)}`, `while zahl < ${z.pick([20, 30, 50, 100])}:`, `    zahl = zahl * ${z.int(2, 3)}`, "print(zahl)"];
  }
}

/** Programmzeilen mit Einrückung in die richtige Reihenfolge bringen (O) */
export function codierPyZeilenOrdnen(seed: number): AufgabeO {
  const z = zufall(seed);
  const { zeilen, soll } = eindeutigesProgramm(z, bauOrdnenSchleife);
  const { karten, loesung } = kartenAusZeilen(z, zeilen);
  const mitSchleife = zeilen.some((x) => /^(for|while)\b/.test(x));
  return {
    id: CODIER_ZEILEN_ORDNEN_ID,
    seed,
    format: "O",
    ...kopf(ORT_BAUSTEINE),
    titel: "Das Programm zusammensetzen",
    auftrag: `Bringe die Zeilen in die richtige Reihenfolge. ${ausgabeSatz(soll)}`,
    tipps: [
      "Eine Variable muss einen Wert haben, bevor das Programm sie benutzt. Überlege, welche Zeile deshalb ganz oben stehen muss.",
      mitSchleife
        ? "Eine Zeile mit Einrückung gehört zum Kopf darüber (for oder while). Sie darf nicht vor ihrem Kopf stehen."
        : "Hier ist keine Zeile eingerückt. Alle Zeilen laufen von oben nach unten, und jede Rechnung benutzt den Wert, den die Zeile davor hinterlassen hat.",
      mitSchleife
        ? "Das print gibt einen Wert aus. Steht es in der Schleife, ist es eingerückt und kommt nach den Zeilen, die den Wert ändern. Steht es ganz links, läuft es erst nach der Schleife."
        : "Das print gibt einen Wert aus. Probiere die Reihenfolge der Rechnungen aus und vergleiche mit der gewünschten Ausgabe.",
    ],
    erklaerung: `Zuerst bekommt die Variable ihren Startwert, ${mitSchleife ? "dann folgt die Schleife" : "dann folgen die Rechnungen"}, ${mitSchleife ? "und print gibt den Wert aus" : "und am Ende steht print"}. So sieht das Programm aus:\n${zeilen.join("\n")}`,
    karten,
    loesung,
    markeAnfang: "zuerst",
    markeEnde: "zuletzt",
    hinweis: mitSchleife ? "Eingerückte Zeilen gehören direkt unter ihren Kopf mit for oder while." : "Rechne die Zeilen von oben nach unten durch und vergleiche mit der gewünschten Ausgabe.",
  };
}

// ===========================================================================
// codier-3-2 Variablen und Tracetabellen

/** Zufällige Zuweisungen mit zwei Variablen; Werte bleiben klein und nicht negativ */
function bauZuweisungen(z: Zufall, anzahl: number, [u, v]: readonly [string, string]): string[] {
  for (let versuch = 0; versuch < 200; versuch++) {
    const zeilen = [`${u} = ${z.int(2, 9)}`, `${v} = ${z.int(2, 9)}`];
    let ziel = z.pick([u, v]);
    while (zeilen.length < anzahl) {
      // abwechselnd, damit eine Variable mehrfach überschrieben wird
      const quelle = ziel === u ? v : u;
      const formen = [
        `${ziel} = ${ziel} + ${quelle}`,
        `${ziel} = ${ziel} - ${quelle}`,
        `${ziel} = ${quelle} * ${z.int(2, 3)}`,
        `${ziel} = ${quelle} + ${z.int(1, 9)}`,
        `${ziel} = ${ziel} * 2`,
        `${ziel} = ${quelle}`,
      ];
      const zeile = z.pick(formen);
      if (zeile === zeilen[zeilen.length - 1]) continue;
      zeilen.push(zeile);
      ziel = z.next() < 0.7 ? quelle : ziel;
    }
    const l = laufe(zeilen.join("\n"));
    if (l.fehler) continue;
    const werte = l.spur.flatMap((s) => Object.values(s.vars).map(Number));
    const letzte = zeilen[zeilen.length - 1];
    if (werte.every((w) => w >= 0 && w <= 120) && !zeilen.slice(2).every((x) => x === letzte) && new Set(l.spur[l.spur.length - 1] ? Object.values(l.spur[l.spur.length - 1].vars) : []).size >= 2) return zeilen;
  }
  throw new Error("keine Zuweisungen gefunden");
}

const VARIABLEN_NAMEN: readonly (readonly [string, string])[] = [["a", "b"], ["x", "y"], ["m", "n"], ["alt", "neu"], ["preis", "menge"], ["punkte", "bonus"]];

export const CODIER_VARIABLE_WERT_ID = "codier-py-variable-wert";

/** Welchen Wert hat die Variable am Ende? (S; Erarbeitung zu Variablen) */
export function codierPyVariableWert(seed: number): AufgabeS {
  const z = zufall(seed);
  const [u, v] = z.pick(VARIABLEN_NAMEN);
  const zeilen = bauZuweisungen(z, 4, [u, v]);
  const programm = zeilen.join("\n");
  const l = laufe(programm);
  // gefragt: die Variable, die in den letzten beiden Zeilen vorkommt und am Ende einen anderen Wert hat als am Anfang
  // gefragt wird nach einer Variablen, die nach ihrer ersten Zeile noch verändert wird (sonst wäre der Startwert die Lösung)
  const veraendert = [u, v].filter((n) => zeilen.slice(2).some((x) => x.startsWith(`${n} =`)));
  const ziel = z.pick(veraendert.length ? veraendert : [u, v]);
  const anderes = ziel === u ? v : u;
  const soll = l.vars[ziel];
  const kandidaten: Kandidat[] = [];
  const einzel = (w: string, code: string, hinweis: string) => kandidaten.push({ text: w, anzeige: textKarte(w), hinweis, fehlercode: code });
  for (const s of l.spur.slice(0, -1)) einzel(s.vars[ziel] ?? "", "py-zuweisung-alt", "Eine Zuweisung überschreibt den alten Wert. Es gilt immer der Wert der letzten Zuweisung an diese Variable.");
  for (const s of l.spur) einzel(s.vars[anderes] ?? "", "py-variable-verwechselt", "Prüfe, nach welcher Variablen gefragt ist. Jede Variable hat ihren eigenen Wert.");
  for (const d of [1, -1, 2]) einzel(String(Number(soll) + d), "py-rechenfehler", "Rechne Schritt für Schritt und schreibe dir nach jeder Zeile beide Werte auf.");
  const falsche = falscheAus(z, [soll], kandidaten.filter((k) => k.text !== "" && Number(k.text) >= 0));
  return {
    id: CODIER_VARIABLE_WERT_ID,
    seed,
    format: "S",
    ...kopf(ORT_TRACE),
    titel: "Welchen Wert hat die Variable?",
    auftrag: `Das Programm läuft Zeile für Zeile. Welchen Wert hat ${ziel} nach der letzten Zeile?`,
    info: {
      titel: "Variablen und Zuweisung",
      absaetze: [
        "Eine Variable ist ein Speicherplatz mit einem Namen. Mit = legst du einen Wert dort ab. Die Zeile zahl = 5 heißt „zahl bekommt den Wert 5“. Das Gleichheitszeichen ist hier keine Gleichung, sondern eine Zuweisung.",
        "Rechts vom = steht, was berechnet wird, links der Name, unter dem das Ergebnis gespeichert wird. Bei zahl = zahl + 1 liest Python erst den alten Wert, addiert 1 und überschreibt damit den alten Wert.",
      ],
      anzeige: py(["zahl = 5", "zahl = zahl + 1"].join("\n")),
    },
    tipps: [
      "Führe die Zeilen der Reihe nach aus. Schreibe dir nach jeder Zeile auf, welche Werte die Variablen haben.",
      "Bei einer Zeile wie x = x + y wird zuerst die rechte Seite mit den aktuellen Werten ausgerechnet. Das Ergebnis überschreibt dann den alten Wert links.",
      `Es kommt nur der Wert nach der letzten Zeile in Frage, und nur von ${ziel}. Der Wert von ${anderes} ist nicht gefragt, auch wenn er in der Rechnung vorkommt.`,
    ],
    erklaerung: `Nach jeder Zeile gelten diese Werte:\n${l.spur.map((s, i) => `Zeile ${i + 1}: ${Object.entries(s.vars).map(([k, w]) => `${k} = ${w}`).join(", ")}`).join("\n")}\nAm Ende ist ${ziel} = ${soll}.`,
    reiz: py(programm),
    ...optionenAus(z, [{ text: soll, anzeige: textKarte(soll) }], falsche),
  };
}

// ---------------------------------------------------------------------------

export const CODIER_ZUWEISUNG_ID = "codier-py-zuweisung";

const ZUW_NAMEN = ["preis", "anzahl", "punkte", "tempo", "alter", "hoehe", "laenge", "zeit", "summe", "kosten"] as const;

/** Welche Zeile ist keine gültige Zuweisung? (S) */
export function codierPyZuweisung(seed: number): AufgabeS {
  const z = zufall(seed);
  const [n1, n2, n3, n4] = z.auswahl(ZUW_NAMEN, 4);
  const k = () => z.int(2, 9);
  const gueltige: string[] = z.auswahl(
    [`${n1} = ${k()}`, `${n2} = ${n1} * ${k()}`, `${n3} = ${n3} + ${k()}`, `${n4} = "${z.pick(["Eis", "Kino", "Haus", "Obst"])}"`, `${n1} = ${k()}.5`, `${n2} = ${n2} - ${n1}`, `${n3} = True`],
    3,
  );
  const fehler: { zeile: string; grund: string }[] = [
    { zeile: `${k()} = ${n1}`, grund: "Links vom = muss der Name einer Variablen stehen, keine Zahl. Gespeichert wird in einer Variablen." },
    { zeile: `${n2} + 1 = ${k() + 5}`, grund: "Links vom = darf keine Rechnung stehen. Die Rechnung gehört auf die rechte Seite, links steht nur der Name." },
    { zeile: `${k()}${n3} = ${k()}`, grund: "Ein Variablenname darf nicht mit einer Ziffer beginnen." },
    { zeile: `mein ${n4} = ${k()}`, grund: "Ein Variablenname darf kein Leerzeichen enthalten. Nimm einen Unterstrich, zum Beispiel mein_name." },
  ];
  const f = z.pick(fehler);
  const falsche: Kandidat[] = gueltige.map((zeile) => ({
    text: zeile,
    anzeige: py(zeile, undefined, false),
    hinweis: "In dieser Zeile steht links ein Name und rechts ein Wert oder eine Rechnung. So ist eine Zuweisung aufgebaut, sie ist gültig.",
    fehlercode: "py-zuweisung-form",
  }));
  return {
    id: CODIER_ZUWEISUNG_ID,
    seed,
    format: "S",
    ...kopf(ORT_TRACE),
    titel: "Welche Zeile ist keine Zuweisung?",
    auftrag: "Eine dieser Zeilen kann Python nicht als Zuweisung lesen. Welche?",
    tipps: [
      "Eine Zuweisung hat links vom = den Namen einer Variablen und rechts einen Wert oder eine Rechnung.",
      "Prüfe bei jeder Zeile die linke Seite: Ist es nur ein Variablenname? Fängt er mit einem Buchstaben an und hat er keine Leerzeichen?",
      "Drei Zeilen sind in Ordnung. Suche die Zeile, bei der die linke Seite etwas anderes ist als ein einfacher, gültiger Variablenname.",
    ],
    erklaerung: `${f.grund} Die anderen drei Zeilen haben links einen gültigen Variablennamen und rechts einen Wert oder eine Rechnung.`,
    reiz: { art: "text", text: "Zuweisungen speichern einen Wert unter einem Namen." },
    ohneBuehne: true,
    ...optionenAus(z, [{ text: f.zeile, anzeige: py(f.zeile, undefined, false) }], falsche),
  };
}

// ---------------------------------------------------------------------------

export const CODIER_DATENTYP_ID = "codier-py-datentyp";

const TYP_NAMEN: Record<string, string> = { int: "int (ganze Zahl)", float: "float (Kommazahl)", str: "str (Text)", bool: "bool (Wahrheitswert)" };
const TYP_POOL: Record<string, readonly string[]> = {
  int: ["42", "7 // 2", "10 % 3", 'len("Haus")', "3 * 4", 'int("8")', "2 ** 5", "abs(-9)"],
  float: ["3.14", "7 / 2", "2.5 * 2", "4 / 2", "float(3)", "0.5 + 1", "10 / 5"],
  str: ['"Hallo"', '"7" + "2"', '"5"', "str(8)", '"ab" * 3', '"3.14"'],
  bool: ["True", "7 > 2", "3 == 4", '"a" in "Haus"', "10 % 2 == 0", "not False", "5 <= 2"],
};

/** Vier Ausdrücke, vier Datentypen: Zuordnen (Z) */
export function codierPyDatentyp(seed: number): AufgabeZ {
  const z = zufall(seed);
  const typen = ["int", "float", "str", "bool"];
  const ausdruecke = typen.map((t) => ({ t, a: z.pick(TYP_POOL[t]) }));
  for (const { t, a } of ausdruecke) if (typName(wertVon(a)) !== t) throw new Error(`Datentyp von ${a} ist ${typName(wertVon(a))}, nicht ${t}`);
  const links = z.mischen(ausdruecke).map((x, i) => ({ ...x, id: `l${i}` }));
  const rechts = z.mischen(typen).map((t, i) => ({ t, id: `r${i}` }));
  return {
    id: CODIER_DATENTYP_ID,
    seed,
    format: "Z",
    ...kopf(ORT_TRACE),
    titel: "Datentypen erkennen",
    auftrag: "Jeder Ausdruck hat ein Ergebnis. Ordne ihm den Datentyp seines Ergebnisses zu.",
    info: {
      titel: "Datentypen",
      absaetze: [
        "Jeder Wert in Python hat einen Datentyp. Ganze Zahlen sind int, Zahlen mit Komma float, Texte in Anführungszeichen str und die Werte True und False bool.",
        "Der Typ eines Ergebnisses hängt von der Rechnung ab. 7 / 2 ergibt 3.5 und ist ein float. Auch 4 / 2 ergibt einen float, nämlich 2.0. Ein Text bleibt ein Text, auch wenn er wie eine Zahl aussieht. Zum Beispiel ist \"5\" ein str.",
      ],
      anzeige: py(['zahl = 7', 'preis = 2.5', 'wort = "Haus"', "fertig = True"].join("\n")),
    },
    tipps: [
      "Rechne jeden Ausdruck zuerst aus, wenn nötig. Der Typ gehört zum Ergebnis.",
      "Anführungszeichen machen einen Text (str). Ein Vergleich wie 7 > 2 ergibt True oder False (bool).",
      "Bei / ist das Ergebnis immer ein float, auch wenn es aufgeht. Bei // und % mit ganzen Zahlen bleibt es ein int.",
    ],
    erklaerung: links.map((x) => `${x.a} ergibt ${wertText(x.a)} und ist ein ${x.t}`).join("\n"),
    links: links.map((x): Karte => ({ id: x.id, anzeige: py(x.a, undefined, false) })),
    rechts: rechts.map((x): Karte => ({ id: x.id, anzeige: textKarte(TYP_NAMEN[x.t]) })),
    loesung: Object.fromEntries(links.map((x) => [x.id, rechts.find((r) => r.t === x.t)!.id])),
    hinweis: "Rechne den Ausdruck aus und schau, ob das Ergebnis eine ganze Zahl, eine Kommazahl, ein Text oder True/False ist.",
  };
}

/** Das Ergebnis eines Ausdrucks als Python-Darstellung (für Erklärungen) */
const wertText = (ausdruck: string): string => reprWert(wertVon(ausdruck));

// ---------------------------------------------------------------------------

export const CODIER_TRACE_ZEILEN_ID = "codier-py-trace-zeilen";

const KEIN_WERT = "kein Wert";

/** Tracetabelle nach jeder Zeile: Zeilen aus fertigen Spurdaten (K) */
export function codierPyTraceZeilen(seed: number): AufgabeK {
  const z = zufall(seed);
  const tausch = z.next() < 0.5;
  let zeilen: string[];
  let namen: string[];
  if (tausch) {
    namen = z.pick([["a", "b", "hilf"], ["x", "y", "tmp"], ["links", "rechts", "platz"]]);
    zeilen = [`${namen[0]} = ${z.int(2, 9)}`, `${namen[1]} = ${z.int(10, 19)}`, `${namen[2]} = ${namen[0]}`, `${namen[0]} = ${namen[1]}`, `${namen[1]} = ${namen[2]}`];
  } else {
    namen = z.pick([["a", "b", "c"], ["x", "y", "z"], ["m", "n", "k"]]);
    const [u, v, w] = namen;
    for (let versuch = 0; ; versuch++) {
      zeilen = [
        `${u} = ${z.int(2, 9)}`,
        `${v} = ${z.pick([`${u} + ${z.int(1, 6)}`, `${u} * ${z.int(2, 3)}`])}`,
        `${w} = ${z.pick([`${u} + ${v}`, `${v} - ${u}`, `${u} * ${v}`])}`,
        `${z.pick([u, v])} = ${z.pick([`${w} - ${z.int(1, 4)}`, `${w} // 2`, `${w} + ${v}`])}`,
        `${z.pick([v, w])} = ${z.pick([`${u} + ${v}`, `${w} * 2`, `${u} + ${w}`])}`,
      ];
      const l = laufe(zeilen.join("\n"));
      if (!l.fehler && l.spur.every((s) => Object.values(s.vars).every((x) => Number(x) >= 0 && Number(x) <= 99))) break;
      if (versuch > 300) throw new Error("keine Tracetabelle gefunden");
    }
  }
  const programm = zeilen.join("\n");
  const l = laufe(programm);
  const zellen: KZelle[][] = [
    ["Am Anfang", ...namen.map(() => KEIN_WERT)],
    ...l.spur.map((s, i): KZelle[] => [`Nach Zeile ${i + 1}`, ...namen.map((n): KZelle => (s.vars[n] === undefined ? KEIN_WERT : { erwartet: [s.vars[n]] }))]),
  ];
  return {
    id: CODIER_TRACE_ZEILEN_ID,
    seed,
    format: "K",
    ...kopf(ORT_TRACE),
    titel: "Tracetabelle Zeile für Zeile",
    auftrag: `Führe das Programm Zeile für Zeile aus. Trage nach jeder Zeile die Werte der Variablen ein. ${zellen.some((r) => r.includes(KEIN_WERT)) ? `„${KEIN_WERT}“ heißt: Die Variable gibt es noch nicht.` : ""}`.trim(),
    tipps: [
      "Jede Zeile der Tabelle gilt nach einer Zeile des Programms. Eine Variable ändert sich nur, wenn die Zeile ihr einen neuen Wert zuweist.",
      "Alle Variablen, die in dieser Zeile nicht auf der linken Seite stehen, behalten ihren Wert aus der Zeile darüber. Schreibe ihn trotzdem wieder hin.",
      "Bei einer Zeile mit Rechnung rechnest du die rechte Seite mit den Werten aus der Zeile darüber aus. Das Ergebnis gehört in die Spalte der Variablen links vom =.",
    ],
    erklaerung: `Nach jeder Zeile gelten diese Werte:\n${l.spur.map((s, i) => `Nach Zeile ${i + 1} (${zeilen[i]}): ${namen.filter((n) => s.vars[n] !== undefined).map((n) => `${n} = ${s.vars[n]}`).join(", ")}`).join("\n")}`,
    reiz: py(programm),
    kopf: ["Zeitpunkt", ...namen],
    zeilen: zellen,
    hinweis: "Rechne Zeile für Zeile. Eine Zeile ändert nur die Variable links vom =.",
  };
}

// ---------------------------------------------------------------------------

export const CODIER_TRACE_SCHLEIFE_ID = "codier-py-trace-schleife";

interface SchleifenFamilie {
  programm: string;
  spalten: string[];
  /** Markierte Zeilen (Schleife) */
  markiert: number[];
  schleife: "while" | "for";
}

function familieTraceSchleife(z: Zufall): SchleifenFamilie {
  for (let versuch = 0; versuch < 200; versuch++) {
    let f: SchleifenFamilie;
    switch (z.int(0, 3)) {
      case 0:
        f = {
          programm: [`zahl = ${z.pick([20, 24, 28, 36, 40, 48, 50, 56, 60, 64])}`, "schritte = 0", `while zahl > ${z.int(1, 3)}:`, "    zahl = zahl // 2", "    schritte = schritte + 1"].join("\n"),
          spalten: ["zahl", "schritte"],
          markiert: [3, 4, 5],
          schleife: "while",
        };
        break;
      case 1:
        f = {
          programm: [`geld = ${z.int(20, 60)}`, "woche = 0", `while geld < ${z.int(80, 130)}:`, `    geld = geld + ${z.int(12, 25)}`, "    woche = woche + 1"].join("\n"),
          spalten: ["geld", "woche"],
          markiert: [3, 4, 5],
          schleife: "while",
        };
        break;
      case 2:
        f = {
          programm: ["summe = 0", "produkt = 1", `for i in range(1, ${z.int(4, 6)}):`, "    summe = summe + i", "    produkt = produkt * i"].join("\n"),
          spalten: ["i", "summe", "produkt"],
          markiert: [3, 4, 5],
          schleife: "for",
        };
        break;
      default:
        f = {
          programm: ["a = 1", "b = 1", `for i in range(${z.int(3, 5)}):`, "    c = a + b", "    a = b", "    b = c"].join("\n"),
          spalten: ["a", "b", "c"],
          markiert: [3, 4, 5, 6],
          schleife: "for",
        };
    }
    const durchlaeufe = laufe(f.programm).spur.filter((s) => s.art === "durchlauf").length;
    if (!laufe(f.programm).fehler && durchlaeufe >= 3 && durchlaeufe <= 5) return f;
  }
  throw new Error("keine Schleife gefunden");
}

/** Tracetabelle einer Schleife mit zwei oder drei Variablen (K) */
export function codierPyTraceSchleife(seed: number): AufgabeK {
  const z = zufall(seed);
  const f = familieTraceSchleife(z);
  const l = laufe(f.programm);
  const durchlaeufe = l.spur.filter((s) => s.art === "durchlauf");
  const kopfZeile = Math.min(...l.spur.filter((s) => s.art === "durchlauf").map((s) => s.zeile));
  const anfang = [...l.spur].reverse().find((s) => s.art === "anweisung" && s.zeile < kopfZeile)!;
  const zellen: KZelle[][] = [
    ["Am Anfang", ...f.spalten.map((n) => (anfang.vars[n] === undefined ? KEIN_WERT : anfang.vars[n]))],
    ...durchlaeufe.map((s, i): KZelle[] => [`Nach Durchlauf ${i + 1}`, ...f.spalten.map((n): KZelle => ({ erwartet: [s.vars[n]] }))]),
  ];
  return {
    id: CODIER_TRACE_SCHLEIFE_ID,
    seed,
    format: "K",
    ...kopf(ORT_TRACE),
    titel: "Tracetabelle einer Schleife",
    auftrag: `Führe die Schleife durch und trage die Werte nach jedem Durchlauf ein. ${zellen.some((r) => r.includes(KEIN_WERT)) ? `„${KEIN_WERT}“ heißt: Die Variable gibt es noch nicht.` : ""}`.trim(),
    tipps: [
      "Die Tabelle zeigt die Werte der Variablen am Ende jedes Durchlaufs. Die Zeile „Am Anfang“ ist schon ausgefüllt.",
      "In jedem Durchlauf führst du die eingerückten Zeilen der Reihe nach aus. Starte mit den Werten aus der Zeile darüber und halte dich an die Reihenfolge der Zeilen.",
      f.schleife === "while"
        ? "Nach jedem Durchlauf prüfst du die Bedingung der while-Schleife mit den neuen Werten. Sie entscheidet, ob es einen weiteren Durchlauf gibt."
        : "Die Zählvariable i bekommt zu Beginn jedes Durchlaufs den nächsten Wert aus range. Danach laufen die eingerückten Zeilen.",
    ],
    erklaerung: `Jeder Durchlauf führt die eingerückten Zeilen der Reihe nach aus:\n${durchlaeufe.map((s, i) => `Nach Durchlauf ${i + 1}: ${f.spalten.map((n) => `${n} = ${s.vars[n]}`).join(", ")}`).join("\n")}`,
    reiz: py(f.programm, f.markiert),
    kopf: ["Zeitpunkt", ...f.spalten],
    zeilen: zellen,
    hinweis: "Rechne einen Durchlauf nach dem anderen, immer mit den Werten aus der Zeile darüber.",
  };
}

// ---------------------------------------------------------------------------

export const CODIER_ZEICHENKETTEN_ID = "codier-py-zeichenketten";

const WORT_A = ["Sonne", "Schul", "Fuß", "Wasser", "Apfel", "Obst", "Hand", "Wind"] as const;
const WORT_B = ["blume", "tasche", "ball", "baum", "kuchen", "saft", "tuch", "rad"] as const;

interface Mutation {
  von: string;
  nach: string;
  code: string;
  hinweis: string;
}

const H_INDEX = "Das erste Zeichen einer Zeichenkette hat den Index 0, das zweite den Index 1. Mit negativen Zahlen zählst du von hinten, -1 ist das letzte Zeichen.";
const H_LETZTER_INDEX = "len gibt die Anzahl der Zeichen an, nicht den Index des letzten Zeichens. Gezählt wird ab 1, der Index beginnt bei 0.";
const H_VARIABLE_BLEIBT = "Prüfe, ob die Variable zwischen den Zeilen verändert wird. Ein print mit * oder + zeigt einen neuen Text nur an, speichert ihn aber nicht in der Variablen.";
const H_PLUS = "Mit + hängt Python zwei Texte direkt aneinander, ohne Leerzeichen dazwischen.";
const H_ALT = "Nach einer Zuweisung steht in der Variablen der neue Wert. Der alte ist überschrieben.";

/** Zeichenketten: + zusammenfügen, len, Index, * wiederholen: Was gibt das Programm aus? (S) */
export function codierPyZeichenketten(seed: number): AufgabeS {
  const z = zufall(seed);
  const a = z.pick(WORT_A);
  const b = z.pick(WORT_B);
  let programm: string;
  let mutationen: Mutation[];
  const form = z.int(0, 2);
  if (form === 0) {
    const index = z.int(0, 2);
    programm = [`wort = "${a}"`, `wort = wort + "${b}"`, "print(wort)", "print(len(wort))", `print(wort[${index}])`].join("\n");
    mutationen = [
      { von: `wort[${index}]`, nach: `wort[${index + 1}]`, code: "py-index-null", hinweis: H_INDEX },
      { von: `wort[${index}]`, nach: `wort[${index === 0 ? 1 : index - 1}]`, code: "py-index-null", hinweis: H_INDEX },
      { von: "print(len(wort))", nach: `print(len("${a}"))`, code: "py-zeichenkette-alt", hinweis: H_ALT },
      { von: `wort + "${b}"`, nach: `wort + " " + "${b}"`, code: "py-plus-leerzeichen", hinweis: H_PLUS },
      { von: "print(len(wort))", nach: "print(len(wort) - 1)", code: "py-laenge-falsch", hinweis: H_LETZTER_INDEX },
    ];
  } else if (form === 1) {
    const n = z.int(2, 4);
    programm = [`ton = "${z.pick(["la", "ha", "ab", "hu", "ti"])}"`, `print(ton * ${n})`, "print(len(ton))", `print(ton + ton)`].join("\n");
    const ton = programm.split('"')[1];
    mutationen = [
      { von: `ton * ${n}`, nach: `ton * ${n + 1}`, code: "py-wiederholung-zaehlen", hinweis: "Mit * wiederholt Python eine Zeichenkette genau so oft, wie die Zahl sagt." },
      { von: `ton * ${n}`, nach: `ton * ${n - 1}`, code: "py-wiederholung-zaehlen", hinweis: "Mit * wiederholt Python eine Zeichenkette genau so oft, wie die Zahl sagt." },
      { von: "print(len(ton))", nach: `print(len(ton * ${n}))`, code: "py-laenge-falsch", hinweis: H_VARIABLE_BLEIBT },
      { von: "print(ton + ton)", nach: `print(ton + " " + ton)`, code: "py-plus-leerzeichen", hinweis: H_PLUS },
      { von: `print(ton * ${n})`, nach: `print("${ton}${n}")`, code: "py-wiederholung-zaehlen", hinweis: "Mit * wiederholt Python eine Zeichenkette. Die Zahl wird nicht angehängt." },
    ];
  } else {
    const wort = z.pick(["Schule", "Garten", "Brot", "Wolke", "Sommer", "Fenster"]);
    const i = z.int(1, 2);
    programm = [`satz = "${wort}"`, `print(satz[${i}])`, "print(satz[-1])", "print(len(satz))"].join("\n");
    mutationen = [
      { von: `satz[${i}]`, nach: `satz[${i + 1}]`, code: "py-index-null", hinweis: H_INDEX },
      { von: `satz[${i}]`, nach: `satz[${i - 1}]`, code: "py-index-null", hinweis: H_INDEX },
      { von: "satz[-1]", nach: "satz[-2]", code: "py-index-negativ", hinweis: "Mit -1 beginnt Python hinten: -1 ist das letzte Zeichen, -2 das vorletzte." },
      { von: "satz[-1]", nach: "satz[0]", code: "py-index-negativ", hinweis: "Mit -1 beginnt Python hinten: -1 ist das letzte Zeichen, -2 das vorletzte." },
      { von: "print(len(satz))", nach: "print(len(satz) - 1)", code: "py-laenge-falsch", hinweis: H_LETZTER_INDEX },
    ];
  }
  const soll = ausgabe(programm);
  const kandidaten: Kandidat[] = [];
  for (const m of mutationen) {
    if (!programm.includes(m.von)) continue;
    const ausg = ausgabeOderNull(programm.replace(m.von, m.nach));
    if (ausg) kandidaten.push(ausgabeKandidat(ausg, m.code, m.hinweis));
  }
  const falsche = falscheAus(z, [ausgabeText(soll)], kandidaten);
  return {
    id: CODIER_ZEICHENKETTEN_ID,
    seed,
    format: "S",
    ...kopf(ORT_TRACE),
    titel: "Zeichenketten im Programm",
    auftrag: "Verfolge das Programm. Welche Ausgabe erzeugt es? Jedes print schreibt eine neue Zeile.",
    tipps: [
      "Eine Zeichenkette ist eine Folge von Zeichen. Mit + fügst du Texte zusammen, mit * wiederholst du sie, und len zählt die Zeichen.",
      "Mit eckigen Klammern holst du ein Zeichen: Das erste hat den Index 0. Ein negativer Index zählt von hinten.",
      "Gehe Zeile für Zeile vor. Schreibe auf, was in der Variablen steht, bevor du einen Index oder len anwendest.",
    ],
    erklaerung: `Die Zeilen laufen nacheinander. Die Ausgabe lautet: ${ausgabeText(soll)}.`,
    reiz: py(programm),
    ...optionenAus(z, [{ text: ausgabeText(soll), anzeige: ausgabeAnzeige(soll) }], falsche),
  };
}

// ===========================================================================
// codier-3-3 Operationen und Funktionen

interface Funktion {
  name: string;
  params: string[];
  /** Zeilen im Rumpf (ohne Einrückung) */
  rumpf: string[];
  /** zwei Argumentlisten aus einem Bereich, in dem alles klein bleibt */
  argumente: (z: Zufall) => number[];
  /** das Ergebnis ist ein float (wie bei Python ausgegeben) */
  kommazahl?: boolean;
  /** typische falsche Rückgabewerte aus den Argumenten */
  falsch: (a: number[], soll: number) => { wert: number; code: string; hinweis: string }[];
}

const H_REIHENFOLGE = "Die Argumente gehören der Reihe nach zu den Parametern: das erste Argument zum ersten Parameter, das zweite zum zweiten.";
const H_ARGUMENT = "Die Funktion gibt nicht ein Argument zurück, sondern das Ergebnis der Rechnung hinter return.";
const H_RECHNUNG = "Setze die Argumente für die Parameter in die Rechnung hinter return ein und rechne genau nach.";

const FUNKTIONEN: readonly Funktion[] = [
  {
    name: "dreifach",
    params: ["zahl"],
    rumpf: ["return zahl * 3"],
    argumente: (z) => [z.int(3, 15)],
    falsch: ([a]) => [{ wert: a, code: "py-argument-statt-rueckgabe", hinweis: H_ARGUMENT }, { wert: a + 3, code: "py-rechenfehler", hinweis: H_RECHNUNG }, { wert: a * a, code: "py-rechenfehler", hinweis: H_RECHNUNG }],
  },
  {
    name: "hoch_drei",
    params: ["zahl"],
    rumpf: ["return zahl * zahl * zahl"],
    argumente: (z) => [z.int(2, 6)],
    falsch: ([a]) => [{ wert: a * 3, code: "py-rechenfehler", hinweis: H_RECHNUNG }, { wert: a * a, code: "py-rechenfehler", hinweis: H_RECHNUNG }, { wert: a, code: "py-argument-statt-rueckgabe", hinweis: H_ARGUMENT }],
  },
  {
    name: "rest",
    params: ["zahl"],
    rumpf: ["return zahl % 4"],
    argumente: (z) => [z.int(9, 40)],
    falsch: ([a]) => [{ wert: Math.floor(a / 4), code: "py-rechenfehler", hinweis: H_RECHNUNG }, { wert: a, code: "py-argument-statt-rueckgabe", hinweis: H_ARGUMENT }, { wert: a - 4, code: "py-rechenfehler", hinweis: H_RECHNUNG }],
  },
  {
    name: "dreieck",
    params: ["grundseite", "hoehe"],
    rumpf: ["return grundseite * hoehe / 2"],
    argumente: (z) => [z.int(3, 12), z.int(2, 9)],
    kommazahl: true,
    falsch: ([g, h]) => [
      { wert: g * h, code: "py-rechenfehler", hinweis: H_RECHNUNG },
      { wert: g + h / 2, code: "py-rechenfehler", hinweis: H_RECHNUNG },
      { wert: (g + h) / 2, code: "py-rechenfehler", hinweis: H_RECHNUNG },
      { wert: g, code: "py-argument-statt-rueckgabe", hinweis: H_ARGUMENT },
    ],
  },
  {
    name: "quadrat",
    params: ["zahl"],
    rumpf: ["return zahl * zahl"],
    argumente: (z) => [z.int(3, 12)],
    falsch: ([a]) => [{ wert: a, code: "py-argument-statt-rueckgabe", hinweis: H_ARGUMENT }, { wert: a * 2, code: "py-rechenfehler", hinweis: H_RECHNUNG }, { wert: a + 2, code: "py-rechenfehler", hinweis: H_RECHNUNG }],
  },
  {
    name: "umfang",
    params: ["laenge", "breite"],
    rumpf: ["return 2 * (laenge + breite)"],
    argumente: (z) => [z.int(3, 12), z.int(2, 9)],
    falsch: ([l, b]) => [
      { wert: l * b, code: "py-rechenfehler", hinweis: H_RECHNUNG },
      { wert: l + b, code: "py-rechenfehler", hinweis: H_RECHNUNG },
      { wert: 2 * l + b, code: "py-rechenfehler", hinweis: H_RECHNUNG },
      { wert: l, code: "py-argument-statt-rueckgabe", hinweis: H_ARGUMENT },
    ],
  },
  {
    name: "flaeche",
    params: ["laenge", "breite"],
    rumpf: ["return laenge * breite"],
    argumente: (z) => [z.int(3, 12), z.int(2, 9)],
    falsch: ([l, b]) => [
      { wert: l + b, code: "py-rechenfehler", hinweis: H_RECHNUNG },
      { wert: 2 * (l + b), code: "py-rechenfehler", hinweis: H_RECHNUNG },
      { wert: l, code: "py-argument-statt-rueckgabe", hinweis: H_ARGUMENT },
      { wert: b, code: "py-argument-statt-rueckgabe", hinweis: H_ARGUMENT },
    ],
  },
  {
    name: "differenz",
    params: ["a", "b"],
    rumpf: ["return a - b"],
    argumente: (z) => {
      const b = z.int(2, 9);
      return [b + z.int(3, 12), b];
    },
    falsch: ([a, b]) => [
      { wert: b - a, code: "py-funktion-reihenfolge", hinweis: H_REIHENFOLGE },
      { wert: a + b, code: "py-rechenfehler", hinweis: H_RECHNUNG },
      { wert: a, code: "py-argument-statt-rueckgabe", hinweis: H_ARGUMENT },
    ],
  },
  {
    name: "mittelwert",
    params: ["a", "b"],
    rumpf: ["return (a + b) / 2"],
    argumente: (z) => [z.int(2, 12), z.int(2, 12)],
    kommazahl: true,
    falsch: ([a, b]) => [
      { wert: a + b, code: "py-rechenfehler", hinweis: H_RECHNUNG },
      { wert: a + b / 2, code: "py-rechenfehler", hinweis: H_RECHNUNG },
      { wert: b, code: "py-argument-statt-rueckgabe", hinweis: H_ARGUMENT },
      { wert: (a + b) / 3, code: "py-rechenfehler", hinweis: H_RECHNUNG },
    ],
  },
  {
    name: "kosten",
    params: ["anzahl", "preis"],
    rumpf: ["return anzahl * preis"],
    argumente: (z) => [z.int(2, 9), z.int(2, 9)],
    falsch: ([a, p]) => [
      { wert: a + p, code: "py-rechenfehler", hinweis: H_RECHNUNG },
      { wert: p, code: "py-argument-statt-rueckgabe", hinweis: H_ARGUMENT },
      { wert: a, code: "py-argument-statt-rueckgabe", hinweis: H_ARGUMENT },
      { wert: a * p + p, code: "py-rechenfehler", hinweis: H_RECHNUNG },
    ],
  },
];

const defText = (f: Funktion): string => [`def ${f.name}(${f.params.join(", ")}):`, ...f.rumpf.map((r) => `    ${r}`)].join("\n");
const aufrufText = (f: Funktion, a: readonly number[]): string => `${f.name}(${a.join(", ")})`;
/** Zahl wie Python sie ausgibt (Kommazahlen mit .0) */
const zahlAusgabe = (w: number, komma: boolean | undefined): string => (komma && Number.isInteger(w) ? `${w}.0` : String(w));

export const CODIER_FUNKTION_AUFRUF_ID = "codier-py-funktion-aufruf";

/** Funktion aufrufen: Welchen Wert bekommt print? (S; Erarbeitung zu Funktionen) */
export function codierPyFunktionAufruf(seed: number): AufgabeS {
  const z = zufall(seed);
  const f = z.pick(FUNKTIONEN);
  const a = f.argumente(z);
  const mitVariable = z.next() < 0.4;
  const aufruf = aufrufText(f, a);
  const programm = [defText(f), ...(mitVariable ? [`ergebnis = ${aufruf}`, "print(ergebnis)"] : [`print(${aufruf})`])].join("\n");
  const soll = ausgabe(programm);
  const sollZahl = Number(soll[0]);
  const kandidaten: Kandidat[] = [
    ...f.falsch(a, sollZahl),
    { wert: sollZahl + 1, code: "py-rechenfehler", hinweis: H_RECHNUNG },
    { wert: sollZahl - 2, code: "py-rechenfehler", hinweis: H_RECHNUNG },
    { wert: sollZahl + a[0], code: "py-rechenfehler", hinweis: H_RECHNUNG },
  ]
    .filter((k) => Number.isFinite(k.wert))
    .map((k) => ({ text: zahlAusgabe(k.wert, f.kommazahl), anzeige: textKarte(zahlAusgabe(k.wert, f.kommazahl)), hinweis: k.hinweis, fehlercode: k.code }));
  const falsche = falscheAus(z, [soll[0]], kandidaten);
  const ersetzt = f.params.map((p, i) => `${p} = ${a[i]}`).join(", ");
  return {
    id: CODIER_FUNKTION_AUFRUF_ID,
    seed,
    format: "S",
    ...kopf(ORT_FUNKTION),
    titel: "Eine Funktion aufrufen",
    auftrag: "Das Programm definiert eine Funktion und ruft sie auf. Welchen Wert gibt print aus?",
    info: {
      titel: "Funktionen: Parameter, Argument, Rückgabewert",
      absaetze: [
        "Eine Funktion ist ein Teilprogramm mit einem Namen. Mit def legst du sie fest. In den Klammern stehen die Parameter: Platzhalter für Werte, die die Funktion von außen braucht.",
        "Beim Aufruf gibst du Argumente an, das sind die echten Werte für die Parameter. Mit return gibt die Funktion ihr Ergebnis an die Stelle zurück, von der sie aufgerufen wurde. Der Aufruf selbst hat dann diesen Wert.",
      ],
      anzeige: py(["def verdopple(zahl):", "    return zahl * 2", "", "print(verdopple(4))"].join("\n")),
    },
    tipps: [
      "Die Funktion läuft erst, wenn sie aufgerufen wird. Suche die Zeile mit dem Aufruf und die Argumente in den Klammern.",
      "Beim Aufruf bekommt jeder Parameter den Wert des Arguments an derselben Stelle: das erste Argument gehört zum ersten Parameter, das zweite zum zweiten.",
      "Rechne hinter return mit diesen Werten. Das Ergebnis ist der Wert des Aufrufs, und print gibt ihn aus.",
    ],
    erklaerung: `Beim Aufruf ${aufruf} gilt ${ersetzt}. Die Funktion rechnet ${f.rumpf[0].replace("return ", "")} mit diesen Werten und gibt das Ergebnis mit return zurück. print gibt ${soll[0]} aus.`,
    reiz: py(programm),
    ...optionenAus(z, [{ text: soll[0], anzeige: textKarte(soll[0]) }], falsche),
  };
}

// ---------------------------------------------------------------------------

export const CODIER_PARAMETER_ID = "codier-py-parameter";

const ROLLEN = {
  definition: "Sie legt die Funktion und ihre Parameter fest (Definition).",
  aufruf: "Sie ruft die Funktion mit Argumenten auf.",
  rueckgabe: "Sie gibt einen berechneten Wert an die aufrufende Stelle zurück.",
  ausgabe: "Sie zeigt einen Wert auf dem Bildschirm an.",
} as const;
type Rolle = keyof typeof ROLLEN;

const ROLLE_FALSCH: Record<Rolle, string> = {
  definition: "Die Zeile mit def legt fest, wie die Funktion heißt und welche Parameter sie hat. Beginnt die markierte Zeile mit def?",
  aufruf: "Ein Aufruf benutzt den Funktionsnamen mit Werten in den Klammern und steht außerhalb der Funktion. Passt das zur markierten Zeile?",
  rueckgabe: "Mit return gibt eine Funktion einen Wert zurück. Beginnt die markierte Zeile mit return?",
  ausgabe: "Etwas auf den Bildschirm schreibt print. Steht in der markierten Zeile print?",
};

const BEGRIFFE = ["Parameter", "Argument", "Rückgabewert", "Funktionsname"] as const;
const BEGRIFF_FALSCH: Record<(typeof BEGRIFFE)[number], string> = {
  Parameter: "Parameter sind die Platzhalter in der Definition mit def. Sie stehen in den Klammern hinter dem Funktionsnamen.",
  Argument: "Argumente sind die echten Werte, die du beim Aufruf in die Klammern schreibst.",
  Rückgabewert: "Der Rückgabewert ist das Ergebnis, das die Funktion mit return zurückgibt.",
  Funktionsname: "Der Funktionsname steht hinter def vor den Klammern. Er wird beim Aufruf wieder benutzt.",
};

/** Definition, Aufruf, Rückgabe, Ausgabe und die Wörter Parameter und Argument (S) */
export function codierPyParameter(seed: number): AufgabeS {
  const z = zufall(seed);
  const f = z.pick(FUNKTIONEN.filter((x) => x.params.length === 2));
  const a = f.argumente(z);
  const zeilen = [...defText(f).split("\n"), `ergebnis = ${aufrufText(f, a)}`, "print(ergebnis)"];
  const programm = zeilen.join("\n");
  const rolleFrage = z.next() < 0.55;
  if (rolleFrage) {
    const rollen: Rolle[] = ["definition", "rueckgabe", "aufruf", "ausgabe"];
    const gesucht = z.pick(rollen);
    const nr = { definition: 1, rueckgabe: 2, aufruf: 3, ausgabe: 4 }[gesucht];
    const falsche: Kandidat[] = rollen.filter((r) => r !== gesucht).map((r) => ({ text: ROLLEN[r], anzeige: textKarte(ROLLEN[r]), hinweis: ROLLE_FALSCH[r], fehlercode: "py-funktion-rolle" }));
    return {
      id: CODIER_PARAMETER_ID,
      seed,
      format: "S",
      ...kopf(ORT_FUNKTION),
      titel: "Definition, Aufruf, Rückgabe",
      auftrag: "Das Programm hat eine Funktion und benutzt sie. Welche Aufgabe hat die markierte Zeile?",
      tipps: [
        "Lies, womit die markierte Zeile beginnt, und ob sie eingerückt ist. Zeilen im Funktionsrumpf stehen eingerückt unter def.",
        "Eine Funktion hat drei Teile: die Definition mit def, den Rückgabewert mit return und den Aufruf, der sie benutzt. print zeigt etwas auf dem Bildschirm.",
        "Frage dich: Wird hier die Funktion festgelegt, benutzt, ihr Ergebnis zurückgegeben oder etwas angezeigt?",
      ],
      erklaerung: `Zeile ${nr}: ${ROLLEN[gesucht]} Alle vier Zeilen zusammen: def legt fest, return gibt zurück, der Aufruf benutzt die Funktion, print zeigt das Ergebnis an.`,
      reiz: py(programm, [nr]),
      ...optionenAus(z, [{ text: ROLLEN[gesucht], anzeige: textKarte(ROLLEN[gesucht]) }], falsche),
    };
  }
  // Begriffe: Parameter (in def), Funktionsname (in def) oder Argument (im Aufruf)
  const art = z.pick(["Parameter", "Funktionsname", "Argument"] as const);
  const token = art === "Parameter" ? z.pick(f.params) : art === "Funktionsname" ? f.name : String(z.pick(a));
  const nr = art === "Argument" ? 3 : 1;
  const falsche: Kandidat[] = BEGRIFFE.filter((b) => b !== art).map((b) => ({ text: b, anzeige: textKarte(b), hinweis: BEGRIFF_FALSCH[b], fehlercode: "py-parameter-argument" }));
  return {
    id: CODIER_PARAMETER_ID,
    seed,
    format: "S",
    ...kopf(ORT_FUNKTION),
    titel: "Parameter oder Argument?",
    auftrag: `Wie heißt „${token}“ in der markierten Zeile?`,
    tipps: [
      "Unterscheide die Zeile mit def (Definition) und die Zeile, die die Funktion aufruft.",
      "In der Definition stehen Platzhalter, in den Klammern des Aufrufs stehen echte Werte.",
      art === "Funktionsname" ? "Der Name der Funktion steht direkt hinter def, noch vor den Klammern." : "Platzhalter heißen Parameter, die echten Werte beim Aufruf heißen Argumente. Prüfe, in welcher Zeile die Angabe steht.",
    ],
    erklaerung: `„${token}“ ist ${art === "Parameter" ? "ein Parameter: ein Platzhalter in der Definition, der beim Aufruf einen Wert bekommt" : art === "Argument" ? "ein Argument: ein echter Wert, den der Aufruf an die Funktion übergibt" : "der Funktionsname: Mit ihm wird die Funktion aufgerufen"}.`,
    reiz: py(programm, [nr]),
    ...optionenAus(z, [{ text: art, anzeige: textKarte(art) }], falsche),
  };
}

// ---------------------------------------------------------------------------
// Funktionen mit Verzweigung (T und K)

interface BedingteFunktion {
  name: string;
  params: string[];
  zeilen: string[];
  /** Argumentlisten, die alle Zweige abdecken, gemischt */
  argumente: number[][];
  /** Tipp zum Grenzfall, passend zu dieser Funktion */
  grenze: string;
  /** Aufrufe genau auf der Grenze (die Wertetabelle zeigt mindestens einen) */
  grenzArgs: number[][];
}

function bedingteFunktion(z: Zufall): BedingteFunktion {
  switch (z.int(0, 4)) {
    case 0: {
      const t1 = z.int(10, 30);
      const t2 = t1 + z.int(20, 50);
      const p1 = z.int(80, 90);
      const p2 = p1 + z.int(10, 30);
      const p3 = p2 + z.int(40, 80);
      return {
        name: "porto",
        params: ["gewicht"],
        zeilen: ["def porto(gewicht):", `    if gewicht <= ${t1}:`, `        return ${p1}`, `    elif gewicht <= ${t2}:`, `        return ${p2}`, "    else:", `        return ${p3}`],
        argumente: z.mischen([[t1], [t1 - z.int(3, 9)], [t1 + 1], [t2], [t2 - z.int(3, 9)], [t2 + z.int(5, 40)], [z.int(2, 9)], [t2 + 1]]),
        grenze: "Achte besonders auf Aufrufe, bei denen das Gewicht genau so groß ist wie eine Zahl in einer Bedingung. Dort entscheidet das Zeichen (< oder <=).",
        grenzArgs: [[t1], [t2]],
      };
    }
    case 1: {
      const g1 = z.int(4, 7);
      const g2 = z.int(14, 18);
      const p = z.int(3, 6);
      return {
        name: "eintritt",
        params: ["alter"],
        zeilen: ["def eintritt(alter):", `    if alter < ${g1}:`, "        return 0", `    elif alter < ${g2}:`, `        return ${p}`, "    else:", `        return ${p * 2}`],
        argumente: z.mischen([[g1 - 1], [g1], [g2 - 1], [g2], [z.int(8, 13)], [z.int(20, 70)], [z.int(1, 3)], [g2 + 1]]),
        grenze: "Achte besonders auf Aufrufe, bei denen das Alter genau so groß ist wie eine Zahl in einer Bedingung. Dort entscheidet das Zeichen (< oder <=).",
        grenzArgs: [[g1], [g2]],
      };
    }
    case 2:
      return {
        name: "groesser",
        params: ["a", "b"],
        zeilen: ["def groesser(a, b):", "    if a > b:", "        return a", "    return b"],
        argumente: z.mischen([[9, 4], [3, 8], [12, 5], [6, 15], [7, 7], [20, 11], [2, 10], [14, 3]]),
        grenze: "Achte besonders darauf, was passiert, wenn die Bedingung nicht stimmt. Dann wird das return unter dem if übersprungen, und die Funktion läuft weiter.",
        grenzArgs: [],
      };
    case 3:
      return {
        name: "betrag",
        params: ["x"],
        zeilen: ["def betrag(x):", "    if x < 0:", "        return -x", "    return x"],
        argumente: z.mischen([[-7], [5], [-12], [0], [9], [-3], [-20], [14]]),
        grenze: "Achte besonders darauf, was passiert, wenn die Bedingung nicht stimmt. Dann wird das return unter dem if übersprungen, und die Funktion läuft weiter.",
        grenzArgs: [],
      };
    default: {
      const t = z.int(4, 9) * 10;
      const r = z.int(3, 8);
      return {
        name: "rabatt",
        params: ["preis"],
        zeilen: ["def rabatt(preis):", `    if preis >= ${t}:`, `        return preis - ${r}`, "    return preis"],
        argumente: z.mischen([[t], [t - 1], [t + z.int(5, 30)], [t - z.int(5, 30)], [t + 1], [z.int(5, 30)], [t * 2], [t - 10]]),
        grenze: "Achte besonders auf Aufrufe, bei denen der Preis genau so groß ist wie die Zahl in der Bedingung. Dort entscheidet das Zeichen (> oder >=).",
        grenzArgs: [[t]],
      };
    }
  }
}

const bedAufruf = (f: BedingteFunktion, a: readonly number[]): string => `${f.name}(${a.join(", ")})`;

export const CODIER_FUNKTION_WERT_ID = "codier-py-funktion-wert";

/** Funktion mit if und return: Wert des Aufrufs bestimmen (T) */
export function codierPyFunktionWert(seed: number): AufgabeT {
  const z = zufall(seed);
  const f = bedingteFunktion(z);
  const a = f.argumente[0];
  const programm = [...f.zeilen, "", `print(${bedAufruf(f, a)})`].join("\n");
  const soll = ausgabe(programm)[0];
  return {
    id: CODIER_FUNKTION_WERT_ID,
    seed,
    format: "T",
    ...kopf(ORT_FUNKTION),
    titel: "Den Rückgabewert bestimmen",
    auftrag: "Welche Zahl gibt das Programm aus? Prüfe, welche Bedingung beim Aufruf stimmt.",
    tipps: [
      `Beim Aufruf bekommt ${f.params.length === 1 ? `der Parameter ${f.params[0]}` : `jeder Parameter`} den Wert ${f.params.length === 1 ? "des Arguments" : "des Arguments an derselben Stelle"}. Das heißt hier:\n${f.params.map((p, i) => `${p} = ${a[i]}`).join(", ")}`,
      "Gehe die Bedingungen von oben nach unten durch. Sobald eine Bedingung stimmt und return erreicht wird, endet die Funktion. Der Rest wird nicht mehr gelesen.",
      "Der Wert hinter dem return, das erreicht wird, ist der Wert des Aufrufs. print gibt ihn aus.",
    ],
    erklaerung: `Beim Aufruf ${bedAufruf(f, a)} gilt ${f.params.map((p, i) => `${p} = ${a[i]}`).join(", ")}. Die Funktion prüft die Bedingungen der Reihe nach und beendet sich beim ersten return, das erreicht wird. Dabei kommt ${soll} heraus.`,
    reiz: [py(programm)],
    eingabe: { label: "Ausgabe", platzhalter: "Zahl", art: "zahl" },
    erwartet: [soll],
    hinweis: "Prüfe die Bedingungen von oben nach unten mit den Argumenten. Das erste return, das erreicht wird, gibt den Wert zurück.",
  };
}

// ---------------------------------------------------------------------------

export const CODIER_FUNKTION_TABELLE_ID = "codier-py-funktion-tabelle";

/** Wertetabelle einer Funktion: Aufrufe und Rückgabewerte (K) */
export function codierPyFunktionTabelle(seed: number): AufgabeK {
  const z = zufall(seed);
  const f = bedingteFunktion(z);
  const definition = f.zeilen.join("\n");
  const ergebnis = (a: readonly number[]): string => ausgabe([definition, `print(${bedAufruf(f, a)})`].join("\n"))[0];
  // vier verschiedene Aufrufe mit mindestens zwei verschiedenen Ergebnissen
  const aufrufe: number[][] = [];
  const gesehen = new Set<string>();
  for (const a of f.argumente) {
    if (gesehen.has(JSON.stringify(a))) continue;
    gesehen.add(JSON.stringify(a));
    aufrufe.push(a);
    if (aufrufe.length === 4) break;
  }
  const istGrenze = (a: readonly number[]): boolean => f.grenzArgs.some((g) => JSON.stringify(g) === JSON.stringify(a));
  if (f.grenzArgs.length && !aufrufe.some(istGrenze)) aufrufe[aufrufe.length - 1] = f.grenzArgs[0];
  if (new Set(aufrufe.map(ergebnis)).size < 2) {
    const anders = f.argumente.find((a) => ergebnis(a) !== ergebnis(aufrufe[0]));
    if (!anders) throw new Error("Funktionstabelle ohne Abwechslung");
    aufrufe[aufrufe.length - 1] = anders;
  }
  const zeilen: KZelle[][] = aufrufe.map((a): KZelle[] => [bedAufruf(f, a), { erwartet: [ergebnis(a)] }]);
  return {
    id: CODIER_FUNKTION_TABELLE_ID,
    seed,
    format: "K",
    ...kopf(ORT_FUNKTION),
    titel: "Wertetabelle einer Funktion",
    auftrag: "Die Funktion ist unten definiert. Trage ein, welchen Wert jeder Aufruf zurückgibt.",
    tipps: [
      "Jeder Aufruf ist unabhängig von den anderen. Setze das Argument für den Parameter ein und starte oben in der Funktion.",
      "Prüfe die Bedingungen von oben nach unten. Das erste return, das erreicht wird, bestimmt den Wert.",
      f.grenze,
    ],
    erklaerung: `Jeder Aufruf läuft für sich durch die Funktion:\n${aufrufe.map((a) => `${bedAufruf(f, a)} gibt ${ergebnis(a)} zurück`).join("\n")}`,
    reiz: py(definition),
    kopf: ["Aufruf", "Rückgabewert"],
    zeilen,
    hinweis: "Setze das Argument ein und gehe die Bedingungen der Funktion von oben nach unten durch.",
  };
}

// ---------------------------------------------------------------------------

export const CODIER_RUECKGABE_ID = "codier-py-rueckgabe";

interface RueckgabeFunktion {
  name: string;
  param: string;
  ausdruck: (a: number) => string;
  wert: (a: number) => number;
}

const RUECKGABE_FUNKTIONEN: readonly RueckgabeFunktion[] = [
  { name: "dreifach", param: "zahl", ausdruck: () => "zahl * 3", wert: (a) => a * 3 },
  { name: "quadrat", param: "zahl", ausdruck: () => "zahl * zahl", wert: (a) => a * a },
  { name: "plus_zehn", param: "zahl", ausdruck: () => "zahl + 10", wert: (a) => a + 10 },
];

type Aufrufform = "allein" | "print" | "variable";

/** return oder print in der Funktion, Aufruf allein oder mit print: Was erscheint? (S) */
export function codierPyRueckgabe(seed: number): AufgabeS {
  const z = zufall(seed);
  const f = z.pick(RUECKGABE_FUNKTIONEN);
  const a = z.int(3, 9);
  const v = String(f.wert(a));
  const bauen = (mitReturn: boolean, form: Aufrufform): string =>
    [
      `def ${f.name}(${f.param}):`,
      mitReturn ? `    return ${f.ausdruck(a)}` : `    print(${f.ausdruck(a)})`,
      ...(form === "allein" ? [`${f.name}(${a})`] : form === "print" ? [`print(${f.name}(${a}))`] : [`ergebnis = ${f.name}(${a})`, "print(ergebnis)"]),
    ].join("\n");
  const mitReturn = z.next() < 0.5;
  const form = z.pick(["allein", "print", "variable"] as const);
  const programm = bauen(mitReturn, form);
  const soll = ausgabe(programm);
  const sollText = ausgabeText(soll);
  const H_ZAEHLEN = "Zähle die print-Aufrufe und prüfe, ob die Funktion mit return etwas zurückgibt. return allein zeigt nichts an.";
  const alle: { zeilen: string[]; code: string; hinweis: string }[] = [
    { zeilen: [], code: "py-return-print", hinweis: "Ohne print wird nichts angezeigt: Mit return gibt die Funktion den Wert nur an die aufrufende Stelle zurück." },
    { zeilen: [v], code: "py-return-print", hinweis: H_ZAEHLEN },
    { zeilen: [v, "None"], code: "py-none", hinweis: "None erscheint, wenn man den Wert einer Funktion ausgibt, die kein return hat. Hat die Funktion hier ein return?" },
    { zeilen: ["None"], code: "py-none", hinweis: "Prüfe, ob die Funktion einen Wert mit return zurückgibt und ob dieser Wert danach ausgegeben wird." },
    { zeilen: [v, v], code: "py-return-print", hinweis: "Zähle die print-Aufrufe. Wird der Wert wirklich zweimal ausgegeben?" },
  ];
  const kandidaten = alle.map((k) => ausgabeKandidat(k.zeilen, k.code, k.hinweis));
  const falsche = falscheAus(z, [sollText], kandidaten);
  return {
    id: CODIER_RUECKGABE_ID,
    seed,
    format: "S",
    ...kopf(ORT_FUNKTION),
    titel: "return oder print?",
    auftrag: "Verfolge das Programm. Was erscheint auf dem Bildschirm? Jedes print schreibt eine neue Zeile.",
    tipps: [
      "return gibt einen Wert an die aufrufende Stelle zurück, print zeigt einen Wert auf dem Bildschirm an. Das ist nicht dasselbe.",
      "Prüfe die Funktion: Gibt sie den Wert mit return zurück oder zeigt sie ihn mit print an? Prüfe dann die Zeilen unter der Funktion: Wird ihr Aufruf ausgegeben?",
      "Eine Funktion ohne return gibt den besonderen Wert None zurück. Wird ihr Aufruf in print geschrieben, erscheint None.",
    ],
    erklaerung: `${mitReturn ? "Die Funktion gibt den Wert mit return zurück, sie zeigt selbst nichts an." : "Die Funktion zeigt den Wert mit print an. Sie hat kein return und gibt deshalb None zurück."} ${
      form === "allein" ? "Der Aufruf steht allein, sein Wert wird nirgends ausgegeben." : form === "print" ? "print gibt den Wert des Aufrufs aus." : "Der Wert des Aufrufs wird in ergebnis gespeichert und dann ausgegeben."
    } Auf dem Bildschirm erscheint: ${sollText}.`,
    reiz: py(programm),
    ...optionenAus(z, [{ text: sollText, anzeige: ausgabeAnzeige(soll) }], falsche),
  };
}

// ---------------------------------------------------------------------------

export const CODIER_FUNKTION_SCHREIBEN_ID = "codier-py-funktion-schreiben";

interface Spezifikation {
  name: string;
  params: string[];
  was: string;
  richtig: string;
  args: (z: Zufall) => number[];
  falsch: { zeile: string; code: string; hinweis: string }[];
}

const H_FORMEL = "Die Formel rechnet etwas anderes als verlangt. Setze das Beispiel in die Definition ein und vergleiche mit dem erwarteten Wert.";
const H_PRINT = "Die Funktion soll den Wert zurückgeben, nicht nur ausgeben. Nur mit return kann der Aufrufer den Wert weiterverwenden.";
const H_PARAM = "Die Funktion benutzt einen Namen, der kein Parameter ist. Alles, was die Funktion von außen braucht, steht als Parameter in den Klammern.";
const H_KEIN_RETURN = "Ohne return gibt die Funktion keinen Wert zurück. Die Rechnung wird zwar ausgeführt, ihr Ergebnis geht aber verloren.";

const SPEZIFIKATIONEN: readonly Spezifikation[] = [
  {
    name: "umfang",
    params: ["laenge", "breite"],
    was: "den Umfang eines Rechtecks aus Länge und Breite",
    richtig: "return 2 * (laenge + breite)",
    args: (z) => [z.int(3, 9), z.int(2, 8)],
    falsch: [
      { zeile: "return laenge * breite", code: "py-formel-falsch", hinweis: H_FORMEL },
      { zeile: "return 2 * laenge + breite", code: "py-formel-falsch", hinweis: H_FORMEL },
      { zeile: "print(2 * (laenge + breite))", code: "py-return-print", hinweis: H_PRINT },
      { zeile: "return 2 * (laenge + hoehe)", code: "py-parameter-fehlt", hinweis: H_PARAM },
      { zeile: "umfang = 2 * (laenge + breite)", code: "py-return-fehlt", hinweis: H_KEIN_RETURN },
    ],
  },
  {
    name: "flaeche",
    params: ["laenge", "breite"],
    was: "die Fläche eines Rechtecks aus Länge und Breite",
    richtig: "return laenge * breite",
    args: (z) => [z.int(3, 9), z.int(2, 8)],
    falsch: [
      { zeile: "return laenge + breite", code: "py-formel-falsch", hinweis: H_FORMEL },
      { zeile: "return 2 * (laenge + breite)", code: "py-formel-falsch", hinweis: H_FORMEL },
      { zeile: "print(laenge * breite)", code: "py-return-print", hinweis: H_PRINT },
      { zeile: "return laenge * hoehe", code: "py-parameter-fehlt", hinweis: H_PARAM },
      { zeile: "flaeche = laenge * breite", code: "py-return-fehlt", hinweis: H_KEIN_RETURN },
    ],
  },
  {
    name: "mittelwert",
    params: ["a", "b"],
    was: "den Mittelwert von zwei Zahlen",
    richtig: "return (a + b) / 2",
    args: (z) => [z.int(2, 9) * 2, z.int(2, 9) * 2],
    falsch: [
      { zeile: "return a + b / 2", code: "py-formel-falsch", hinweis: H_FORMEL },
      { zeile: "return (a + b) / 3", code: "py-formel-falsch", hinweis: H_FORMEL },
      { zeile: "print((a + b) / 2)", code: "py-return-print", hinweis: H_PRINT },
      { zeile: "return (a + c) / 2", code: "py-parameter-fehlt", hinweis: H_PARAM },
      { zeile: "(a + b) / 2", code: "py-return-fehlt", hinweis: H_KEIN_RETURN },
    ],
  },
  {
    name: "kosten",
    params: ["anzahl", "preis"],
    was: "die Kosten mehrerer gleicher Artikel",
    richtig: "return anzahl * preis",
    args: (z) => [z.int(2, 9), z.int(2, 9)],
    falsch: [
      { zeile: "return anzahl + preis", code: "py-formel-falsch", hinweis: H_FORMEL },
      { zeile: "return anzahl * anzahl", code: "py-formel-falsch", hinweis: H_FORMEL },
      { zeile: "print(anzahl * preis)", code: "py-return-print", hinweis: H_PRINT },
      { zeile: "return anzahl * stueck", code: "py-parameter-fehlt", hinweis: H_PARAM },
      { zeile: "summe = anzahl * preis", code: "py-return-fehlt", hinweis: H_KEIN_RETURN },
    ],
  },
  {
    name: "quadrat",
    params: ["zahl"],
    was: "das Quadrat einer Zahl",
    richtig: "return zahl * zahl",
    args: (z) => [z.int(3, 12)],
    falsch: [
      { zeile: "return zahl * 2", code: "py-formel-falsch", hinweis: H_FORMEL },
      { zeile: "return zahl ** 3", code: "py-formel-falsch", hinweis: H_FORMEL },
      { zeile: "print(zahl * zahl)", code: "py-return-print", hinweis: H_PRINT },
      { zeile: "return wert * wert", code: "py-parameter-fehlt", hinweis: H_PARAM },
      { zeile: "ergebnis = zahl * zahl", code: "py-return-fehlt", hinweis: H_KEIN_RETURN },
    ],
  },
];

/** Welche Definition leistet das Verlangte? (S) */
export function codierPyFunktionSchreiben(seed: number): AufgabeS {
  const z = zufall(seed);
  const s = z.pick(SPEZIFIKATIONEN);
  const a = s.args(z);
  const kopfZeile = `def ${s.name}(${s.params.join(", ")}):`;
  const aufruf = `${s.name}(${a.join(", ")})`;
  const test = (zeile: string): string[] | null => ausgabeOderNull([kopfZeile, `    ${zeile}`, `print(${aufruf})`].join("\n"));
  const soll = test(s.richtig)!;
  const kandidaten: Kandidat[] = [];
  for (const k of s.falsch) {
    const ausg = test(k.zeile);
    // nur Definitionen, die das Verlangte wirklich nicht leisten (andere Ausgabe oder Absturz)
    if (ausg && ausg.length === soll.length && ausg.every((x, i) => x === soll[i])) continue;
    const text = [kopfZeile, `    ${k.zeile}`].join("\n");
    kandidaten.push({ text, anzeige: py(text, undefined, false), hinweis: k.hinweis, fehlercode: k.code });
  }
  const richtigText = [kopfZeile, `    ${s.richtig}`].join("\n");
  const falsche = falscheAus(z, [richtigText], kandidaten);
  return {
    id: CODIER_FUNKTION_SCHREIBEN_ID,
    seed,
    format: "S",
    ...kopf(ORT_FUNKTION),
    titel: "Eine Funktion erstellen",
    auftrag: `${s.name} soll ${s.was} berechnen, ${aufruf} soll ${soll[0]} ergeben. Welche Definition stimmt?`,
    tipps: [
      "Eine Funktion braucht einen Namen, Parameter für alles, was von außen kommt, und mit return den Wert, den sie zurückgibt.",
      "Setze das Beispiel in jede Definition ein und rechne nach. Passt das Ergebnis zu dem Wert aus der Aufgabe?",
      "Prüfe auch, ob alle Namen in der Rechnung Parameter sind und ob die Funktion den Wert wirklich zurückgibt, nicht nur ausgibt.",
    ],
    erklaerung: `Die richtige Definition lautet:\n${richtigText}\nSie benutzt nur die Parameter, rechnet die geforderte Formel und gibt das Ergebnis mit return zurück. Für ${aufruf} gibt sie ${soll[0]} zurück.`,
    reiz: { art: "text", text: "Funktion mit Parametern und Rückgabewert" },
    ohneBuehne: true,
    ...optionenAus(z, [{ text: richtigText, anzeige: py(richtigText, undefined, false) }], falsche),
  };
}

// ---------------------------------------------------------------------------

export const CODIER_FUNKTION_ORDNEN_ID = "codier-py-funktion-ordnen";

function bauOrdnenFunktion(z: Zufall): string[] {
  switch (z.int(0, 3)) {
    case 0: {
      const a = z.int(2, 9) * 2;
      const b = z.int(2, 9) * 2;
      return ["def mittelwert(a, b):", "    summe = a + b", "    return summe / 2", `print(mittelwert(${a}, ${b}))`];
    }
    case 1:
      return ["def kosten(anzahl, preis):", "    gesamt = anzahl * preis", `    return gesamt - ${z.int(1, 4)}`, `print(kosten(${z.int(2, 9)}, ${z.int(2, 9)}))`];
    case 2: {
      const [name, rechnung] = z.pick([["halbiere", "zahl // 2"], ["dreifach", "zahl * 3"], ["plus_zehn", "zahl + 10"], ["vorgaenger", "zahl - 1"]] as const);
      return [`def ${name}(zahl):`, `    return ${rechnung}`, `ergebnis = ${name}(${z.int(3, 15) * 2})`, "print(ergebnis)"];
    }
    default: {
      const b = z.int(2, 9);
      return ["def groesser(a, b):", "    if a > b:", "        return a", "    return b", `print(groesser(${b + z.int(1, 9)}, ${b}))`];
    }
  }
}

/** Funktionsdefinition und Aufruf in die richtige Reihenfolge bringen (O) */
export function codierPyFunktionOrdnen(seed: number): AufgabeO {
  const z = zufall(seed);
  const { zeilen, soll } = eindeutigesProgramm(z, bauOrdnenFunktion);
  const { karten, loesung } = kartenAusZeilen(z, zeilen);
  return {
    id: CODIER_FUNKTION_ORDNEN_ID,
    seed,
    format: "O",
    ...kopf(ORT_FUNKTION),
    titel: "Funktion und Aufruf zusammensetzen",
    auftrag: `Bringe die Zeilen in die richtige Reihenfolge. ${ausgabeSatz(soll)}`,
    tipps: [
      "Eine Funktion muss definiert sein, bevor sie aufgerufen wird. Die Zeile mit def steht deshalb vor dem Aufruf.",
      "Alles, was zur Funktion gehört, steht eingerückt direkt unter def. Der Aufruf steht danach ganz links.",
      "Im Rumpf zählt die Reihenfolge: Ein Wert muss berechnet sein, bevor er benutzt oder mit return zurückgegeben wird.",
    ],
    erklaerung: `Zuerst kommt die Definition mit def, darunter eingerückt der Rumpf und am Ende der Aufruf. So sieht das Programm aus:\n${zeilen.join("\n")}`,
    karten,
    loesung,
    markeAnfang: "zuerst",
    markeEnde: "zuletzt",
    hinweis: "Die Funktion muss definiert sein, bevor du sie aufrufst. Eingerückte Zeilen gehören unter ihren Kopf.",
  };
}

// ===========================================================================
// codier-3-4 Programme vervollständigen

const LUECKE = "# fehlende Zeile";

interface LueckenProgramm {
  /** Zeilen mit dem Platzhalter `LUECKE` (mit Einrückung) an der Stelle der Lücke */
  zeilen: string[];
  /** die richtige Zeile mit Einrückung */
  richtig: string;
  /** falsche Zeilen mit Einrückung, Fehlercode und Hinweis */
  falsch: { zeile: string; code: string; hinweis: string }[];
}

const H_UEBERSCHREIBT = "Hier wird der alte Wert überschrieben statt weitergezählt. Die neue Zahl muss zum alten Wert dazukommen.";
const H_OHNE_ZUWEISUNG = "Ohne = wird die Rechnung zwar ausgeführt, ihr Ergebnis wird aber nirgends gespeichert.";
const H_VARIABLE = "Prüfe, welche Variable sich ändern muss: Es ist die, die am Ende ausgegeben wird.";
const H_WERT = "Prüfe, was dazugezählt werden soll. Es muss genau der Wert sein, den die Aufgabe verlangt.";
const H_EINRUECKUNG = "Prüfe die Einrückung: Die Zeile soll nur laufen, wenn die Bedingung davor stimmt, und nicht bei jedem Durchlauf.";

export const CODIER_LUECKE_ZEILE_ID = "codier-py-luecke-zeile";

function lueckenProgramm(z: Zufall): LueckenProgramm {
  switch (z.int(0, 4)) {
    case 0:
      return {
        zeilen: ["summe = 0", `for i in range(1, ${z.int(4, 9)}):`, `    ${LUECKE}`, "print(summe)"],
        richtig: "    summe = summe + i",
        falsch: [
          { zeile: "    summe = i", code: "py-luecke-ueberschreibt", hinweis: H_UEBERSCHREIBT },
          { zeile: "    summe + i", code: "py-luecke-ohne-zuweisung", hinweis: H_OHNE_ZUWEISUNG },
          { zeile: "    i = summe + i", code: "py-luecke-variable", hinweis: H_VARIABLE },
          { zeile: "    summe = summe + 1", code: "py-luecke-wert", hinweis: H_WERT },
          { zeile: "    summe = summe * i", code: "py-luecke-rechenzeichen", hinweis: "Prüfe das Rechenzeichen: Soll addiert, subtrahiert oder multipliziert werden?" },
        ],
      };
    case 1: {
      const m = z.int(2, 4);
      return {
        zeilen: ["anzahl = 0", `for zahl in range(1, ${z.int(10, 20)}):`, `    if zahl % ${m} == 0:`, `        ${LUECKE}`, "print(anzahl)"],
        richtig: "        anzahl = anzahl + 1",
        falsch: [
          { zeile: "        anzahl = zahl", code: "py-luecke-ueberschreibt", hinweis: H_UEBERSCHREIBT },
          { zeile: "        anzahl = 1", code: "py-luecke-ueberschreibt", hinweis: H_UEBERSCHREIBT },
          { zeile: "    anzahl = anzahl + 1", code: "py-einrueckung", hinweis: H_EINRUECKUNG },
          { zeile: "        anzahl = anzahl + zahl", code: "py-luecke-wert", hinweis: H_WERT },
          { zeile: "        print(anzahl)", code: "py-luecke-ausgabe", hinweis: "print schreibt nur etwas auf den Bildschirm. Der Zähler wird dadurch nicht größer." },
        ],
      };
    }
    case 2: {
      const d = z.int(5, 12);
      return {
        zeilen: [`wasser = ${z.int(35, 80)}`, "tage = 0", "while wasser > 0:", `    wasser = wasser - ${d}`, `    ${LUECKE}`, "print(tage)"],
        richtig: "    tage = tage + 1",
        falsch: [
          { zeile: "    tage = 1", code: "py-luecke-ueberschreibt", hinweis: H_UEBERSCHREIBT },
          { zeile: `    tage = tage + ${d}`, code: "py-luecke-wert", hinweis: H_WERT },
          { zeile: "    tage = wasser", code: "py-luecke-variable", hinweis: H_VARIABLE },
          { zeile: "    wasser = wasser + 1", code: "py-luecke-variable", hinweis: H_VARIABLE },
          { zeile: "tage = tage + 1", code: "py-einrueckung", hinweis: "Prüfe die Einrückung: Die Zeile muss in jedem Durchlauf der Schleife laufen und gehört deshalb eingerückt unter while." },
        ],
      };
    }
    case 3: {
      const [name, f, k] = z.pick([["verdopple", "*", 2], ["dreifach", "*", 3], ["plus_fuenf", "+", 5], ["minus_vier", "-", 4]] as const);
      const andere = f === "+" ? "-" : "+";
      return {
        zeilen: [`def ${name}(zahl):`, `    ${LUECKE}`, `print(${name}(${z.int(3, 15)}))`],
        richtig: `    return zahl ${f} ${k}`,
        falsch: [
          { zeile: `    print(zahl ${f} ${k})`, code: "py-return-print", hinweis: "Die Funktion soll den Wert zurückgeben. print zeigt ihn nur an, und der Aufruf hätte dann den Wert None." },
          { zeile: `    zahl ${f} ${k}`, code: "py-return-fehlt", hinweis: H_KEIN_RETURN },
          { zeile: `    return zahl ${andere} ${k}`, code: "py-formel-falsch", hinweis: H_FORMEL },
          { zeile: `    return ${k}`, code: "py-formel-falsch", hinweis: H_FORMEL },
          { zeile: "    return zahl", code: "py-formel-falsch", hinweis: H_FORMEL },
        ],
      };
    }
    default:
      return {
        zeilen: [`zahlen = [${grosseZahlen(z).join(", ")}]`, "groesste = zahlen[0]", "for zahl in zahlen:", "    if zahl > groesste:", `        ${LUECKE}`, "print(groesste)"],
        richtig: "        groesste = zahl",
        falsch: [
          { zeile: "        groesste = groesste", code: "py-luecke-variable", hinweis: "Diese Zeile ändert nichts: Die Variable behält ihren Wert. Es soll der neue, größere Wert gespeichert werden." },
          { zeile: "        zahl = groesste", code: "py-luecke-variable", hinweis: H_VARIABLE },
          { zeile: "        groesste = zahl + 1", code: "py-luecke-wert", hinweis: H_WERT },
          { zeile: "        print(zahl)", code: "py-luecke-ausgabe", hinweis: "print schreibt nur etwas auf den Bildschirm. Gemerkt wird dadurch nichts." },
          { zeile: "        groesste = 0", code: "py-luecke-ueberschreibt", hinweis: H_UEBERSCHREIBT },
        ],
      };
  }
}

/** Vier verschiedene Zahlen, die größte steht nicht vorn */
function grosseZahlen(z: Zufall): number[] {
  for (;;) {
    const zahlen = z.auswahl([3, 5, 7, 8, 11, 12, 14, 17, 20], 4);
    if (zahlen[0] !== Math.max(...zahlen)) return zahlen;
  }
}

const mitLuecke = (p: LueckenProgramm, zeile: string): string => p.zeilen.map((x) => (x.trim() === LUECKE ? zeile : x)).join("\n");

/** Fehlende Zeile wählen (S; Erarbeitung) */
export function codierPyLueckeZeile(seed: number): AufgabeS {
  const z = zufall(seed);
  const p = lueckenProgramm(z);
  const soll = ausgabe(mitLuecke(p, p.richtig));
  const luckenNr = p.zeilen.findIndex((x) => x.trim() === LUECKE) + 1;
  const kandidaten: Kandidat[] = [];
  for (const k of p.falsch) {
    const a = ausgabeOderNull(mitLuecke(p, k.zeile));
    if (a && a.length === soll.length && a.every((x, i) => x === soll[i])) continue;
    kandidaten.push({ text: k.zeile, anzeige: py(k.zeile, undefined, false), hinweis: k.hinweis, fehlercode: k.code });
  }
  const falsche = falscheAus(z, [p.richtig], kandidaten);
  const mitReturn = p.richtig.trim().startsWith("return");
  const mitAbbruch = falsche.some((k) => ausgabeOderNull(mitLuecke(p, k.text)) === null);
  return {
    id: CODIER_LUECKE_ZEILE_ID,
    seed,
    format: "S",
    ...kopf(ORT_VERVOLLSTAENDIGEN),
    titel: "Die fehlende Zeile",
    auftrag: `Im Programm fehlt eine Zeile. Das Programm soll ${soll.length === 1 ? soll[0] : soll.join(", ")} ausgeben. Welche Zeile gehört an die markierte Stelle?`,
    info: {
      titel: "Programme vervollständigen",
      absaetze: [
        "Oft ist ein Programm fast fertig, und nur eine Zeile fehlt. Frage dich dann: Was soll am Ende herauskommen? Welche Variable muss sich dafür ändern? Und wie oft läuft die Zeile, einmal oder in jedem Durchlauf?",
        "Setze jede Antwort in die Lücke ein und führe das Programm von Hand aus. Achte auf die Einrückung: Sie bestimmt, zu welchem Kopf die Zeile gehört.",
      ],
      anzeige: py(["zahl = 0", "for i in range(3):", "    # fehlende Zeile", "print(zahl)"].join("\n"), [3]),
    },
    tipps: [
      mitReturn
        ? "Überlege, was die Funktion berechnen soll, damit der Aufruf unten den gewünschten Wert ausgibt."
        : "Überlege, was das Programm am Ende ausgeben soll und welche Variable dafür verändert werden muss.",
      "Setze jede Antwort in die Lücke ein und führe das Programm im Kopf aus. Nur eine Zeile ergibt die geforderte Ausgabe.",
      mitReturn
        ? "Achte darauf, ob die Funktion den Wert mit return zurückgibt oder nur anzeigt, und ob die Rechnung zum gewünschten Wert passt."
        : "Achte auf die Einrückung und auf das Zeichen =: Eine Rechnung ohne = speichert nichts, und eine Zuweisung überschreibt den alten Wert.",
    ],
    erklaerung: `Mit der Zeile „${p.richtig.trim()}“ gibt das Programm ${soll.length === 1 ? soll[0] : soll.join(", ")} aus. ${mitAbbruch ? "Die anderen Zeilen führen zu einer anderen Ausgabe oder zu einem Fehler." : "Mit jeder der anderen Zeilen kommt etwas anderes heraus."}`,
    reiz: py(p.zeilen.join("\n"), [luckenNr]),
    ...optionenAus(z, [{ text: p.richtig, anzeige: py(p.richtig, undefined, false) }], falsche),
  };
}

// ---------------------------------------------------------------------------

export const CODIER_LUECKE_ZAHL_ID = "codier-py-luecke-zahl";

interface ZahlLuecke {
  vorlage: (n: number) => string;
  bereich: number[];
  frage: string;
  zeile: number;
}

const bereichVon = (von: number, bis: number): number[] => Array.from({ length: bis - von + 1 }, (_, i) => von + i);

function zahlLuecke(z: Zufall): { luecke: ZahlLuecke; n: number } {
  switch (z.int(0, 3)) {
    case 0: {
      const stop = z.int(5, 9);
      return {
        luecke: { vorlage: (n) => ["summe = 0", `for i in range(1, ${n}):`, "    summe = summe + i", "print(summe)"].join("\n"), bereich: bereichVon(1, 30), frage: "Endwert von range", zeile: 2 },
        n: stop,
      };
    }
    case 1: {
      const start = z.pick([100, 80, 64, 90]);
      return {
        luecke: { vorlage: (n) => [`zahl = ${start}`, "schritte = 0", `while zahl > ${n}:`, "    zahl = zahl // 2", "    schritte = schritte + 1", "print(schritte)"].join("\n"), bereich: bereichVon(0, 60), frage: "Grenze der while-Schleife", zeile: 3 },
        n: z.int(1, 4),
      };
    }
    case 2: {
      const ende = z.pick([20, 24, 30]);
      return {
        luecke: { vorlage: (n) => [`for i in range(0, ${ende}, ${n}):`, "    print(i)"].join("\n"), bereich: bereichVon(1, 15), frage: "Schrittweite von range", zeile: 1 },
        n: z.pick(ende === 24 ? [3, 4, 6] : ende === 30 ? [5, 6, 10] : [4, 5, 10]),
      };
    }
    default:
      return {
        luecke: { vorlage: (n) => [`for i in range(${n}):`, '    print("Hallo")'].join("\n"), bereich: bereichVon(1, 12), frage: "Anzahl der Wiederholungen", zeile: 1 },
        n: z.int(3, 6),
      };
  }
}

/** Eine Zahl für die Lücke finden, damit die gewünschte Ausgabe entsteht (T) */
export function codierPyLueckeZahl(seed: number): AufgabeT {
  const z = zufall(seed);
  const { luecke, n } = zahlLuecke(z);
  const soll = ausgabe(luecke.vorlage(n));
  const erwartet = luecke.bereich.filter((m) => {
    const a = ausgabeOderNull(luecke.vorlage(m));
    return !!a && a.length === soll.length && a.every((x, i) => x === soll[i]);
  });
  if (!erwartet.includes(n)) throw new Error("Lücke nicht lösbar");
  const programm = luecke.vorlage(n).replace(new RegExp(`(?<=[ (,])${n}(?=[):,])`), "___");
  if (!programm.includes("___")) throw new Error(`Lücke nicht gefunden: ${programm}`);
  const markiert = [luecke.zeile];
  return {
    id: CODIER_LUECKE_ZAHL_ID,
    seed,
    format: "T",
    ...kopf(ORT_VERVOLLSTAENDIGEN),
    titel: "Die fehlende Zahl",
    auftrag: `${ausgabeSatz(soll)} Welche Zahl gehört an die Stelle von ___?`,
    tipps: [
      `Gesucht ist der Wert, der den ${luecke.frage} so festlegt, dass die Ausgabe stimmt. Probiere eine Zahl aus und führe das Programm im Kopf aus.`,
      "Vergleiche das Ergebnis mit der gewünschten Ausgabe. Ist es zu groß oder zu klein, oder läuft die Schleife zu oft oder zu selten?",
      "Denke an die Regeln: range(a, b) hört vor b auf, eine while-Schleife läuft, solange ihre Bedingung stimmt, und die dritte Zahl in range ist die Schrittweite.",
    ],
    erklaerung: `Mit ${erwartet.length === 1 ? n : `zum Beispiel ${n}`} an der Stelle von ___ erzeugt das Programm genau die gewünschte Ausgabe: ${ausgabeText(soll)}.`,
    reiz: [py(programm, markiert)],
    eingabe: { label: "Zahl", platzhalter: "Zahl", art: "zahl" },
    erwartet: erwartet.map(String),
    hinweis: "Setze deine Zahl ein und führe das Programm im Kopf aus. Vergleiche die Ausgabe mit der gewünschten.",
  };
}

// ---------------------------------------------------------------------------

export const CODIER_LUECKE_BEDINGUNG_ID = "codier-py-luecke-bedingung";

const H_GRENZE = "Prüfe, ob die Grenze selbst dazugehört: > und < lassen sie aus, >= und <= nehmen sie mit.";
const H_REST = "Prüfe, welche Zahlen den Rest haben, den die Bedingung verlangt. Bei % 2 ist der Rest 0 bei geraden und 1 bei ungeraden Zahlen.";

/** Die fehlende Bedingung wählen (S) */
export function codierPyLueckeBedingung(seed: number): AufgabeS {
  const z = zufall(seed);
  let vorlage: (b: string) => string;
  let richtig: string;
  let alternativen: { b: string; code: string; hinweis: string }[];
  let markiert: number;
  if (z.next() < 0.65) {
    const n = z.int(8, 12);
    const k = z.int(3, n - 3);
    vorlage = (b) => [`for i in range(1, ${n}):`, `    if ${b}:`, "        print(i)"].join("\n");
    markiert = 2;
    const kandidaten = [
      { b: "i % 2 == 0", code: "py-bedingung-rest", hinweis: H_REST },
      { b: "i % 2 == 1", code: "py-bedingung-rest", hinweis: H_REST },
      { b: "i % 3 == 0", code: "py-bedingung-rest", hinweis: H_REST },
      { b: `i > ${k}`, code: "py-bedingung-grenze", hinweis: H_GRENZE },
      { b: `i >= ${k}`, code: "py-bedingung-grenze", hinweis: H_GRENZE },
      { b: `i < ${k}`, code: "py-bedingung-grenze", hinweis: H_GRENZE },
      { b: `i <= ${k}`, code: "py-bedingung-grenze", hinweis: H_GRENZE },
      { b: `i > ${k + 1}`, code: "py-bedingung-grenze", hinweis: H_GRENZE },
      { b: `i < ${k - 1}`, code: "py-bedingung-grenze", hinweis: H_GRENZE },
      { b: `i == ${k}`, code: "py-bedingung-gleich", hinweis: "Mit == prüfst du auf genau eine Zahl. Sollen mehrere Zahlen ausgegeben werden, braucht es einen anderen Vergleich." },
    ];
    const lang = kandidaten.filter((c) => !c.b.includes(`== ${k}`) && (ausgabeOderNull(vorlage(c.b)) ?? []).length >= 2);
    const gewaehlt = z.pick(lang);
    richtig = gewaehlt.b;
    alternativen = kandidaten.filter((c) => c.b !== richtig);
  } else {
    const start = z.pick([100, 80, 64, 72]);
    const g = z.int(2, 8);
    vorlage = (b) => [`zahl = ${start}`, `while ${b}:`, "    zahl = zahl // 2", "    print(zahl)"].join("\n");
    markiert = 2;
    richtig = z.pick([`zahl > ${g}`, `zahl >= ${g}`]);
    alternativen = [
      { b: `zahl > ${g}`, code: "py-bedingung-grenze", hinweis: H_GRENZE },
      { b: `zahl >= ${g}`, code: "py-bedingung-grenze", hinweis: H_GRENZE },
      ...[g + 1, g + 5, g - 1, g + 12, g + 25, 1].map((x) => ({ b: `zahl > ${x}`, code: "py-while-ende", hinweis: "Zähle genau mit: Die Schleife läuft, solange die Bedingung stimmt. Prüfe, bei welchem Wert sie zum ersten Mal nicht mehr stimmt." })),
    ].filter((c) => c.b !== richtig);
  }
  const soll = ausgabe(vorlage(richtig));
  if (soll.length < 2) throw new Error("Zu kurze Ausgabe");
  const kandidaten: Kandidat[] = [];
  for (const c of alternativen) {
    const a = ausgabeOderNull(vorlage(c.b));
    if (!a || (a.length === soll.length && a.every((x, i) => x === soll[i]))) continue;
    kandidaten.push({ text: c.b, anzeige: py(c.b, undefined, false), hinweis: c.hinweis, fehlercode: c.code });
  }
  const falsche = falscheAus(z, [richtig], kandidaten);
  const gezeigt = vorlage("___");
  return {
    id: CODIER_LUECKE_BEDINGUNG_ID,
    seed,
    format: "S",
    ...kopf(ORT_VERVOLLSTAENDIGEN),
    titel: "Die fehlende Bedingung",
    auftrag: `${ausgabeSatz(soll)} Welche Bedingung gehört an die Stelle von ___?`,
    tipps: [
      "Prüfe jede Bedingung mit ein paar Werten: Welche Zahlen kommen durch, welche nicht? Vergleiche mit der gewünschten Ausgabe.",
      "Prüfe besonders die Randwerte: Gehört die Zahl an der Grenze dazu oder nicht? Das entscheidet das Zeichen (> oder >=, < oder <=).",
      gezeigt.includes("while")
        ? "Eine while-Schleife läuft, solange die Bedingung stimmt. Die letzte ausgegebene Zahl ist die, bei der die Bedingung vor dem Durchlauf noch gestimmt hat."
        : "Bei % bleibt ein Rest. Ob er 0 oder 1 ist, unterscheidet zum Beispiel gerade und ungerade Zahlen.",
    ],
    erklaerung: `Mit der Bedingung ${richtig} gibt das Programm genau ${ausgabeText(soll)} aus. Bei den anderen Bedingungen kommen andere Werte durch oder die Schleife endet früher oder später.`,
    reiz: py(gezeigt, [markiert]),
    ...optionenAus(z, [{ text: richtig, anzeige: py(richtig, undefined, false) }], falsche),
  };
}

// ---------------------------------------------------------------------------

export const CODIER_FEHLERMELDUNG_ID = "codier-py-fehlermeldung";

type FehlerArt = "NameError" | "TypeError" | "IndentationError" | "ZeroDivisionError" | "SyntaxError";

const FEHLER_URSACHE: Record<FehlerArt, string> = {
  NameError: "Python kennt einen Namen nicht, der im Programm benutzt wird.",
  TypeError: "Ein Text und eine Zahl lassen sich so nicht verbinden: Der Datentyp passt nicht.",
  IndentationError: "Nach dem Doppelpunkt fehlt die eingerückte Zeile darunter.",
  ZeroDivisionError: "Das Programm teilt durch 0.",
  SyntaxError: "Am Ende einer Kopfzeile fehlt der Doppelpunkt.",
};

const FEHLER_BEDEUTUNG: Record<FehlerArt, string> = {
  NameError: "Ein NameError heißt: Ein Name ist unbekannt.",
  TypeError: "Ein TypeError heißt: Ein Wert hat nicht den passenden Datentyp.",
  IndentationError: "Ein IndentationError heißt: Die Einrückung stimmt nicht.",
  ZeroDivisionError: "Ein ZeroDivisionError heißt: Es wurde durch 0 geteilt.",
  SyntaxError: "Ein SyntaxError heißt: Die Schreibweise ist falsch, zum Beispiel fehlt ein Zeichen.",
};

const FEHLER_ARTEN: readonly FehlerArt[] = ["NameError", "TypeError", "IndentationError", "ZeroDivisionError", "SyntaxError"];
const FEHLER_NAMEN = ["punkte", "anzahl", "preis", "summe", "zeit", "alter"] as const;

/** Tippfehler in einem Namen: zwei Buchstaben vertauscht oder einer fehlt */
function tippfehler(name: string, z: Zufall): string {
  if (z.next() < 0.5) {
    const i = z.int(1, name.length - 3);
    return name.slice(0, i) + name[i + 1] + name[i] + name.slice(i + 2);
  }
  const i = z.int(1, name.length - 2);
  return name.slice(0, i) + name.slice(i + 1);
}

/** Ein Programm, das mit genau dieser Fehlerart abbricht */
export function fehlerProgramm(art: FehlerArt, z: Zufall): string {
  const name = z.pick(FEHLER_NAMEN);
  switch (art) {
    case "NameError":
      return z.next() < 0.5
        ? [`${name} = ${z.int(3, 9)}`, `verdoppelt = ${name} * 2`, `print(${tippfehler(name, z)})`].join("\n")
        : [`print(${name})`, `${name} = ${z.int(3, 9)}`].join("\n");
    case "TypeError":
      return z.next() < 0.5
        ? [`${name} = ${z.int(5, 20)}`, `print("Wert: " + ${name})`].join("\n")
        : [`${name} = ${z.int(5, 20)}`, `satz = "Das sind " + ${name} + " Stück"`, "print(satz)"].join("\n");
    case "IndentationError": {
      const kopfZeile = z.pick([`for i in range(${z.int(2, 4)}):`, `while ${name} > 0:`, `if ${name} > 2:`]);
      return [`${name} = ${z.int(3, 9)}`, kopfZeile, `print(${name})`].join("\n");
    }
    case "ZeroDivisionError":
      return z.next() < 0.5
        ? [`${name} = 0`, "gesamt = 100", `print(gesamt / ${name})`].join("\n")
        : ["gesamt = 120", `${name} = 3`, `${name} = ${name} - 3`, `print(gesamt // ${name})`].join("\n");
    case "SyntaxError":
      return [`${name} = ${z.int(3, 9)}`, z.pick([`if ${name} > 2`, `while ${name} > 0`, `for i in range(3)`]), `    print(${name})`].join("\n");
  }
}

/** Die Ursache im gezeigten Programm, mit Zeilennummer und Namen aus dem Programm (für die Erklärung) */
function ursacheImProgramm(art: FehlerArt, programm: string, zeile: number, meldung: string): string {
  const zeilen = programm.split("\n");
  const kopfNr = zeilen.findIndex((x) => /^\s*(for|while|if)\b/.test(x)) + 1;
  switch (art) {
    case "NameError": {
      const n = /'(\w+)'/.exec(meldung)?.[1] ?? "";
      const angelegt = zeilen.some((x) => x.startsWith(`${n} =`));
      const erste = /^(\w+) =/.exec(zeilen[0])?.[1] ?? "";
      return angelegt
        ? `In Zeile ${zeile} wird ${n} benutzt, bevor eine Zeile ${n} einen Wert gibt. Python liest von oben nach unten.`
        : `In Zeile ${zeile} steht ${n}. Angelegt wurde aber ${erste}. Beide Namen müssen genau gleich geschrieben sein.`;
    }
    case "TypeError": {
      const v = /\+\s*([a-z_]\w*)/.exec(zeilen[zeile - 1] ?? "")?.[1] ?? "die Variable";
      return `In Zeile ${zeile} verbindet + einen Text mit ${v}, und ${v} ist eine Zahl.`;
    }
    case "IndentationError":
      return `Nach dem Kopf in Zeile ${kopfNr} muss eine eingerückte Zeile folgen. Die nächste Zeile beginnt aber ganz links.`;
    case "ZeroDivisionError": {
      const d = /\/\/?\s*(\w+)\)/.exec(zeilen[zeile - 1] ?? "")?.[1] ?? "der Teiler";
      return `In Zeile ${zeile} wird durch ${d} geteilt, und ${d} hat zu diesem Zeitpunkt den Wert 0.`;
    }
    case "SyntaxError": {
      const nr = zeilen.findIndex((x) => /^(for|while|if)\b/.test(x) && !x.trimEnd().endsWith(":")) + 1;
      return `Der Kopf in Zeile ${nr} endet ohne Doppelpunkt.`;
    }
  }
}

/** Fehlermeldung deuten (S) */
export function codierPyFehlermeldung(seed: number): AufgabeS {
  const z = zufall(seed);
  const art = z.pick(FEHLER_ARTEN);
  const programm = fehlerProgramm(art, z);
  const l = laufe(programm);
  if (!l.fehler || l.fehler.art !== art) throw new Error(`${art} erwartet, bekommen: ${l.fehler?.meldung}\n${programm}`);
  const falsche: Kandidat[] = FEHLER_ARTEN.filter((a) => a !== art).map((a) => ({
    text: FEHLER_URSACHE[a],
    anzeige: textKarte(FEHLER_URSACHE[a]),
    hinweis: `${FEHLER_BEDEUTUNG[a]} Steht das in der Meldung?`,
    fehlercode: "py-fehlermeldung",
  }));
  const zeile = l.fehler.zeile ?? 1;
  return {
    id: CODIER_FEHLERMELDUNG_ID,
    seed,
    format: "S",
    ...kopf(ORT_VERVOLLSTAENDIGEN),
    titel: "Eine Fehlermeldung deuten",
    auftrag: `Das Programm bricht ab. Python meldet in Zeile ${zeile}: ${l.fehler.meldung}. Was bedeutet die Meldung?`,
    tipps: [
      "Lies die Meldung von vorn: Das erste Wort nennt die Art des Fehlers. Danach steht ein erklärender Text.",
      "Die Fehlerart sagt, welche Sorte Fehler es ist: ein unbekannter Name, ein falscher Datentyp, eine falsche Einrückung, eine Division durch 0 oder eine falsche Schreibweise.",
      "Schau dir die Zeile aus der Meldung im Programm an und frage dich, was dort nicht zur Fehlerart passt.",
    ],
    erklaerung: `${FEHLER_BEDEUTUNG[art]} ${ursacheImProgramm(art, programm, zeile, l.fehler.meldung)}`,
    reiz: py(programm, [zeile]),
    ...optionenAus(z, [{ text: FEHLER_URSACHE[art], anzeige: textKarte(FEHLER_URSACHE[art]) }], z.auswahl(falsche, 3)),
  };
}

// ---------------------------------------------------------------------------

export const CODIER_FEHLER_BEHEBEN_ID = "codier-py-fehler-beheben";

interface Behebung {
  /** richtiges Programm, Zeile (ab 0) und fehlerhafte Fassung der Zeile */
  richtig: string[];
  fehlerZeile: number;
  fehlerhaft: string;
  /** mögliche Änderungen: Zeile (ab 0) und neuer Text */
  aenderungen: { zeile: number; text: string }[];
}

function behebung(z: Zufall): Behebung {
  switch (z.int(0, 5)) {
    case 0: {
      const n = z.int(4, 9);
      return {
        richtig: ["summe = 0", `for i in range(1, ${n + 1}):`, "    summe = summe + i", "print(summe)"],
        fehlerZeile: 1,
        fehlerhaft: `for i in range(1, ${n}):`,
        aenderungen: [
          { zeile: 1, text: `for i in range(1, ${n + 1}):` },
          { zeile: 1, text: `for i in range(1, ${n + 2}):` },
          { zeile: 1, text: `for i in range(0, ${n}):` },
          { zeile: 2, text: "    summe = summe * i" },
          { zeile: 0, text: "summe = 1" },
          { zeile: 2, text: "    summe = i" },
        ],
      };
    }
    case 1: {
      const n = z.int(4, 8);
      return {
        richtig: ["summe = 0", `for i in range(1, ${n + 1}):`, "    summe = summe + i", "print(summe)"],
        fehlerZeile: 2,
        fehlerhaft: "    summe = i",
        aenderungen: [
          { zeile: 2, text: "    summe = summe + i" },
          { zeile: 2, text: "    summe = summe + 1" },
          { zeile: 2, text: "    summe = summe * i" },
          { zeile: 0, text: "summe = 1" },
          { zeile: 1, text: `for i in range(1, ${n}):` },
          { zeile: 3, text: "print(i)" },
        ],
      };
    }
    case 2: {
      const start = z.pick([40, 48, 64, 80, 100]);
      return {
        richtig: [`zahl = ${start}`, "anzahl = 0", "while zahl > 1:", "    zahl = zahl // 2", "    anzahl = anzahl + 1", "print(anzahl)"],
        fehlerZeile: 2,
        fehlerhaft: "while zahl > 0:",
        aenderungen: [
          { zeile: 2, text: "while zahl > 1:" },
          { zeile: 2, text: "while zahl > 2:" },
          { zeile: 2, text: "while zahl >= 1:" },
          { zeile: 1, text: "anzahl = 1" },
          { zeile: 4, text: "    anzahl = anzahl + 2" },
          { zeile: 3, text: "    zahl = zahl // 3" },
        ],
      };
    }
    case 3: {
      const n = z.int(4, 8);
      return {
        richtig: ["summe = 0", `for i in range(1, ${n + 1}):`, "    summe = summe + i", "print(summe)"],
        fehlerZeile: 3,
        fehlerhaft: "    print(summe)",
        aenderungen: [
          { zeile: 3, text: "print(summe)" },
          { zeile: 3, text: "    print(i)" },
          { zeile: 3, text: "print(i)" },
          { zeile: 2, text: "    summe = summe * i" },
          { zeile: 1, text: `for i in range(1, ${n}):` },
          { zeile: 0, text: "summe = 1" },
        ],
      };
    }
    case 4: {
      const t = z.int(40, 60);
      return {
        richtig: [`punkte = ${t}`, `if punkte >= ${t}:`, '    print("bestanden")', "else:", '    print("nicht bestanden")'],
        fehlerZeile: 1,
        fehlerhaft: `if punkte > ${t}:`,
        aenderungen: [
          { zeile: 1, text: `if punkte >= ${t}:` },
          { zeile: 1, text: `if punkte < ${t}:` },
          { zeile: 1, text: `if punkte > ${t + 10}:` },
          { zeile: 0, text: `punkte = ${t - 10}` },
          { zeile: 2, text: '    print("nicht bestanden")' },
          { zeile: 1, text: `if punkte <= ${t - 1}:` },
        ],
      };
    }
    default: {
      const a = z.int(3, 12);
      return {
        richtig: ["def doppelt(zahl):", "    return zahl * 2", `ergebnis = doppelt(${a}) + 1`, "print(ergebnis)"],
        fehlerZeile: 1,
        fehlerhaft: "    print(zahl * 2)",
        aenderungen: [
          { zeile: 1, text: "    return zahl * 2" },
          { zeile: 1, text: "    return zahl + 2" },
          { zeile: 1, text: "    zahl * 2" },
          { zeile: 3, text: "print(doppelt(zahl))" },
          { zeile: 2, text: `ergebnis = doppelt(${a})` },
          { zeile: 1, text: "    return 2" },
        ],
      };
    }
  }
}

const ersetzeZeile = (zeilen: readonly string[], nr: number, text: string): string[] => zeilen.map((x, i) => (i === nr ? text : x));

/** Einen Fehler im Programm beheben: Welche Änderung führt zur gewünschten Ausgabe? (S) */
export function codierPyFehlerBeheben(seed: number): AufgabeS {
  const z = zufall(seed);
  const b = behebung(z);
  const soll = ausgabe(b.richtig.join("\n"));
  const fehlerhaft = ersetzeZeile(b.richtig, b.fehlerZeile, b.fehlerhaft);
  const ist = laufe(fehlerhaft.join("\n"));
  const istText = ist.fehler ? ist.fehler.meldung : ausgabeText(ist.out);
  const richtigeAenderung = { zeile: b.fehlerZeile, text: b.richtig[b.fehlerZeile] };
  const wahl = (a: { zeile: number; text: string }): { text: string; anzeige: Anzeige } => {
    // Liegt der Fehler in der Einrückung, nennt jede Option ihre Einrückung (sonst wäre nur die richtige beschriftet)
    const nurEinrueckung = a.zeile === b.fehlerZeile && b.richtig[b.fehlerZeile].trim() === b.fehlerhaft.trim();
    return {
      text: `Zeile ${a.zeile + 1}: ${a.text.trim()}${nurEinrueckung ? (a.text.startsWith(" ") ? " (eingerückt)" : " (ohne Einrückung)") : ""}`,
      anzeige: { art: "code", sprache: "python", text: a.text, zeilennummern: true, ersteZeile: a.zeile + 1 },
    };
  };
  const kandidaten: Kandidat[] = [];
  for (const a of b.aenderungen) {
    if (a.zeile === richtigeAenderung.zeile && a.text === richtigeAenderung.text) continue;
    if (a.text === fehlerhaft[a.zeile]) continue;
    // Ablenker sind gültige Programme mit falscher Ausgabe, keine Programme mit Einrückungs- oder Schreibfehler
    const lauf = laufe(ersetzeZeile(fehlerhaft, a.zeile, a.text).join("\n"));
    if (lauf.fehler && (lauf.fehler.art === "IndentationError" || lauf.fehler.art === "SyntaxError")) continue;
    const l = ausgabeOderNull(ersetzeZeile(fehlerhaft, a.zeile, a.text).join("\n"));
    if (l && l.length === soll.length && l.every((x, i) => x === soll[i])) continue;
    const gleicheStelle = a.zeile === b.fehlerZeile;
    kandidaten.push({
      ...wahl(a),
      hinweis: gleicheStelle
        ? "Hier liegt der Fehler, aber diese Änderung führt noch nicht zur gewünschten Ausgabe. Führe das Programm mit der Änderung im Kopf aus."
        : "Führe das Programm mit dieser Änderung im Kopf aus. Entsteht die gewünschte Ausgabe? Suche die Zeile, in der der Fehler wirklich entsteht.",
      fehlercode: gleicheStelle ? "py-fehler-aenderung" : "py-fehler-stelle",
    });
  }
  const falsche = falscheAus(z, [wahl(richtigeAenderung).text], kandidaten);
  return {
    id: CODIER_FEHLER_BEHEBEN_ID,
    seed,
    format: "S",
    ...kopf(ORT_VERVOLLSTAENDIGEN),
    titel: "Den Fehler beheben",
    auftrag: `Das Programm soll ${soll.length === 1 ? soll[0] : soll.join(", ")} ausgeben, liefert aber ${ist.fehler ? "eine Fehlermeldung" : istText}. Welche Änderung behebt den Fehler?`,
    tipps: [
      "Führe das Programm im Kopf aus und vergleiche mit der gewünschten Ausgabe. Wo weichen die Werte zum ersten Mal ab?",
      "Setze jede vorgeschlagene Änderung ein und führe das Programm erneut aus. Nur eine Änderung führt zur gewünschten Ausgabe.",
      "Achte auf Grenzen in range und in Bedingungen, auf Rechenzeichen, auf die Einrückung und darauf, ob eine Funktion mit return etwas zurückgibt.",
    ],
    erklaerung: `${
      b.richtig[b.fehlerZeile].trim() === b.fehlerhaft.trim()
        ? `In Zeile ${b.fehlerZeile + 1} steht „${b.richtig[b.fehlerZeile].trim()}“ ${b.richtig[b.fehlerZeile].startsWith(" ") ? "nicht eingerückt und gehört damit nicht zu ihrem Kopf" : "eingerückt und läuft deshalb in jedem Durchlauf der Schleife"}. Die Zeile muss ${b.richtig[b.fehlerZeile].startsWith(" ") ? "eingerückt unter ihrem Kopf stehen" : "ganz links stehen"}.`
        : `Die Zeile ${b.fehlerZeile + 1} muss „${b.richtig[b.fehlerZeile].trim()}“ lauten.`
    } Mit dieser Änderung gibt das Programm ${ausgabeText(soll)} aus. Vorher kam heraus: ${istText}.`,
    reiz: py(fehlerhaft.join("\n"), [b.fehlerZeile + 1]),
    ...optionenAus(z, [wahl(richtigeAenderung)], falsche),
  };
}

// ---------------------------------------------------------------------------

export const CODIER_VERZWEIGUNG_ORDNEN_ID = "codier-py-verzweigung-ordnen";

function bauOrdnenVerzweigung(z: Zufall): string[] {
  switch (z.int(0, 2)) {
    case 0: {
      const t = z.int(40, 60);
      return [`punkte = ${t + z.pick([-12, -5, 0, 8, 20])}`, `if punkte >= ${t}:`, '    print("bestanden")', "else:", '    print("nicht bestanden")'];
    }
    case 1: {
      const t1 = z.int(10, 16);
      const t2 = z.int(22, 28);
      return [`temperatur = ${z.pick([t1 - 6, t1 + 3, t2 + 4])}`, `if temperatur >= ${t2}:`, '    print("heiß")', `elif temperatur >= ${t1}:`, '    print("mild")', "else:", '    print("kalt")'];
    }
    default:
      return ["anzahl = 0", `for zahl in range(1, ${z.int(8, 14)}):`, `    if zahl % ${z.int(2, 4)} == 0:`, "        anzahl = anzahl + 1", "print(anzahl)"];
  }
}

/** Ein Programm mit Verzweigung aus Zeilen zusammensetzen (O) */
export function codierPyVerzweigungOrdnen(seed: number): AufgabeO {
  const z = zufall(seed);
  const { zeilen, soll } = eindeutigesProgramm(z, bauOrdnenVerzweigung);
  const { karten, loesung } = kartenAusZeilen(z, zeilen);
  const mitFor = zeilen.some((x) => x.startsWith("for "));
  const mitElif = zeilen.some((x) => x.startsWith("elif "));
  const mitElse = zeilen.some((x) => x.startsWith("else:"));
  const koepfe = ["if", ...(mitElif ? ["elif"] : []), ...(mitElse ? ["else"] : [])];
  const koepfeText = koepfe.length > 1 ? `${koepfe.slice(0, -1).join(", ")} und ${koepfe[koepfe.length - 1]}` : koepfe[0];
  return {
    id: CODIER_VERZWEIGUNG_ORDNEN_ID,
    seed,
    format: "O",
    ...kopf(ORT_VERVOLLSTAENDIGEN),
    titel: "Das Programm mit Verzweigung zusammensetzen",
    auftrag: `Bringe die Zeilen in die richtige Reihenfolge. ${ausgabeSatz(soll)}`,
    tipps: [
      "Eine Variable braucht einen Wert, bevor eine Bedingung sie prüft. Beginne mit der Zeile, die den Startwert festlegt.",
      mitFor
        ? "Die Zeile mit for steht ganz links, das if darunter ist eingerückt, und die Zeile unter dem if noch weiter. Jeder Kopf endet mit einem Doppelpunkt."
        : `${koepfeText} ${koepfe.length > 1 ? "beginnen" : "beginnt"} ganz links und ${koepfe.length > 1 ? "enden" : "endet"} mit einem Doppelpunkt. Die Zeile mit der Ausgabe steht eingerückt darunter.`,
      mitFor
        ? "Unter das for gehört, was in jedem Durchlauf geschieht. Was nur manchmal geschieht, steht unter dem if."
        : mitElif
          ? "elif und else stehen nach dem if und gehören zu ihm. Welche Ausgabe unter welchen Zweig gehört, entscheidet das gewünschte Ergebnis."
          : "else steht nach dem if und gehört zu ihm. Welche Ausgabe unter if und welche unter else gehört, entscheidet das gewünschte Ergebnis.",
    ],
    erklaerung: `Zuerst bekommt die Variable ihren Wert, dann folgt die Verzweigung, deren Zweige eingerückt sind. So sieht das Programm aus:\n${zeilen.join("\n")}`,
    karten,
    loesung,
    markeAnfang: "zuerst",
    markeEnde: "zuletzt",
    hinweis: mitFor ? "Eingerückte Zeilen gehören direkt unter ihren Kopf mit for oder if." : `${mitElif ? "elif und else gehören" : "else gehört"} zum if. Die Zeilen unter einem Kopf sind eingerückt.`,
  };
}

// ===========================================================================
// Katalog

export const CODIER_3_EINTRAEGE: readonly Katalogeintrag[] = [
  // codier-3-1 Grundbausteine in Python
  eintrag(ORT_BAUSTEINE, { id: CODIER_BAUSTEINE_ID, format: "S", titel: "Welcher Baustein ist markiert?", generator: codierPyBausteine }),
  eintrag(ORT_BAUSTEINE, { id: CODIER_EINRUECKUNG_ID, format: "S", titel: "Die Einrückung zeigt, was dazugehört", generator: codierPyEinrueckung }),
  eintrag(ORT_BAUSTEINE, { id: CODIER_AUSGABE_FOR_ID, format: "S", titel: "Was gibt die for-Schleife aus?", generator: codierPyAusgabeFor }),
  eintrag(ORT_BAUSTEINE, { id: CODIER_AUSGABE_IF_ID, format: "S", titel: "Was gibt die Verzweigung aus?", generator: codierPyAusgabeIf }),
  eintrag(ORT_BAUSTEINE, { id: CODIER_AUSGABE_WHILE_ID, format: "S", titel: "Was gibt die while-Schleife aus?", generator: codierPyAusgabeWhile }),
  eintrag(ORT_BAUSTEINE, { id: CODIER_STRUKTO_ID, format: "S", titel: "Python, Struktogramm und Pseudocode", generator: codierPyStruktogramm }),
  eintrag(ORT_BAUSTEINE, { id: CODIER_ZEILEN_ORDNEN_ID, format: "O", titel: "Das Programm zusammensetzen", generator: codierPyZeilenOrdnen }),
  // codier-3-2 Variablen und Tracetabellen
  eintrag(ORT_TRACE, { id: CODIER_VARIABLE_WERT_ID, format: "S", titel: "Welchen Wert hat die Variable?", generator: codierPyVariableWert }),
  eintrag(ORT_TRACE, { id: CODIER_ZUWEISUNG_ID, format: "S", titel: "Welche Zeile ist keine Zuweisung?", generator: codierPyZuweisung }),
  eintrag(ORT_TRACE, { id: CODIER_DATENTYP_ID, format: "Z", titel: "Datentypen erkennen", generator: codierPyDatentyp }),
  eintrag(ORT_TRACE, { id: CODIER_TRACE_ID, format: "K", titel: "Die Tracetabelle ausfüllen", generator: codierTracetabelle }),
  eintrag(ORT_TRACE, { id: CODIER_TRACE_ZEILEN_ID, format: "K", titel: "Tracetabelle Zeile für Zeile", generator: codierPyTraceZeilen }),
  eintrag(ORT_TRACE, { id: CODIER_TRACE_SCHLEIFE_ID, format: "K", titel: "Tracetabelle einer Schleife", generator: codierPyTraceSchleife }),
  eintrag(ORT_TRACE, { id: CODIER_ZEICHENKETTEN_ID, format: "S", titel: "Zeichenketten im Programm", generator: codierPyZeichenketten }),
  // codier-3-3 Operationen und Funktionen
  eintrag(ORT_FUNKTION, { id: CODIER_FUNKTION_AUFRUF_ID, format: "S", titel: "Eine Funktion aufrufen", generator: codierPyFunktionAufruf }),
  eintrag(ORT_FUNKTION, { id: CODIER_PARAMETER_ID, format: "S", titel: "Parameter, Argument, Rückgabe", generator: codierPyParameter }),
  eintrag(ORT_FUNKTION, { id: CODIER_FUNKTION_WERT_ID, format: "T", titel: "Den Rückgabewert bestimmen", generator: codierPyFunktionWert }),
  eintrag(ORT_FUNKTION, { id: CODIER_FUNKTION_TABELLE_ID, format: "K", titel: "Wertetabelle einer Funktion", generator: codierPyFunktionTabelle }),
  eintrag(ORT_FUNKTION, { id: CODIER_RUECKGABE_ID, format: "S", titel: "return oder print?", generator: codierPyRueckgabe }),
  eintrag(ORT_FUNKTION, { id: CODIER_FUNKTION_SCHREIBEN_ID, format: "S", titel: "Eine Funktion erstellen", generator: codierPyFunktionSchreiben }),
  eintrag(ORT_FUNKTION, { id: CODIER_FUNKTION_ORDNEN_ID, format: "O", titel: "Funktion und Aufruf zusammensetzen", generator: codierPyFunktionOrdnen }),
  // codier-3-4 Programme vervollständigen
  eintrag(ORT_VERVOLLSTAENDIGEN, { id: CODIER_LUECKE_ZEILE_ID, format: "S", titel: "Die fehlende Zeile", generator: codierPyLueckeZeile }),
  eintrag(ORT_VERVOLLSTAENDIGEN, { id: CODIER_LUECKE_ZAHL_ID, format: "T", titel: "Die fehlende Zahl", generator: codierPyLueckeZahl }),
  eintrag(ORT_VERVOLLSTAENDIGEN, { id: CODIER_LUECKE_BEDINGUNG_ID, format: "S", titel: "Die fehlende Bedingung", generator: codierPyLueckeBedingung }),
  eintrag(ORT_VERVOLLSTAENDIGEN, { id: CODIER_FEHLERMELDUNG_ID, format: "S", titel: "Eine Fehlermeldung deuten", generator: codierPyFehlermeldung }),
  eintrag(ORT_VERVOLLSTAENDIGEN, { id: CODIER_FEHLER_BEHEBEN_ID, format: "S", titel: "Den Fehler beheben", generator: codierPyFehlerBeheben }),
  eintrag(ORT_VERVOLLSTAENDIGEN, { id: CODIER_VERZWEIGUNG_ORDNEN_ID, format: "O", titel: "Das Programm mit Verzweigung zusammensetzen", generator: codierPyVerzweigungOrdnen }),
];
