/**
 * Hilfen für „Unbekannte Kodierungen anwenden“ (CK1, CK2): Codebuch bauen und als Text schreiben und lesen,
 * die Verfahren der Zahlen-Codes, ähnliche Ablenker und Tipps. Alles ist öffentlich: Ein Codebuch oder Verfahren
 * dient der Darstellung (wie Morse oder die Alphabetnummer), nicht der Geheimhaltung.
 */
import type { AufgabeT, Pruefung } from "./aufgaben";
import { codebuchSchreibenHinweis } from "./codebuchHilfen";
import { ckNeuHinweis } from "./ckNeuHilfe";
import { asciiHexHinweis } from "./asciiHexHilfe";
import { ean8Hinweis } from "./kapitel/codier-1-ean8";
import type { Zufall } from "./zufall";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

/** Ein Eintrag des Codebuchs: [Klartext-Buchstabe, Code-Buchstabe] */
export type CodebuchEintrag = readonly [string, string];

export interface Codebuch {
  /** alle Einträge in der Reihenfolge der Anzeige */
  eintraege: readonly CodebuchEintrag[];
  /** der Code zum Wort: Zeichen für Zeichen */
  code: string;
  /** Klartext → Code */
  mapping: ReadonlyMap<string, string>;
}

/**
 * Ein Codebuch, das jeden Buchstaben der Wörter auf genau einen anderen Buchstaben abbildet (eindeutig umkehrbar, nie
 * auf sich selbst). `extra` Einträge für Buchstaben, die im Wort nicht vorkommen, gehören dazu: Ein echtes Codebuch
 * enthält mehr, als eine einzelne Botschaft braucht. `ordnung`: nach Code-Zeichen (leicht zu durchsuchen), nach Klartext
 * (wie ein Wörterbuch, der Code muss gesucht werden) oder gemischt.
 */
export function baueCodebuch(wort: string, z: Zufall, opt: { extra?: number; ordnung: "code" | "klar" | "gemischt" }): Codebuch {
  const mapping = new Map<string, string>();
  const benutzt = new Set<string>();
  const trage = (buchstabe: string) => {
    if (mapping.has(buchstabe)) return;
    const code = z.pick(ALPHABET.filter((x) => x !== buchstabe && !benutzt.has(x)));
    mapping.set(buchstabe, code);
    benutzt.add(code);
  };
  for (const buchstabe of wort) trage(buchstabe);
  for (const buchstabe of z.auswahl(
    ALPHABET.filter((x) => !mapping.has(x)),
    opt.extra ?? 0,
  ))
    trage(buchstabe);
  let eintraege: CodebuchEintrag[] = [...mapping.entries()];
  if (opt.ordnung === "code") eintraege.sort((a, b) => a[1].localeCompare(b[1]));
  else if (opt.ordnung === "klar") eintraege.sort((a, b) => a[0].localeCompare(b[0]));
  else {
    // gemischt, aber nicht in der Reihenfolge des Wortes (sonst läse man die Lösung von oben nach unten)
    const reihenfolge = [...new Set(wort)].join("");
    eintraege = z.mischen(eintraege);
    if (eintraege.length > 1 && eintraege.map(([klar]) => klar).join("").startsWith(reihenfolge)) eintraege = eintraege.reverse();
  }
  return { eintraege, code: [...wort].map((b) => mapping.get(b)!).join(""), mapping };
}

/** Das Codebuch als Text für die Anzeige: „Codebuch: W→L · E→Q“, optional mit „Code: LQHO“ in der nächsten Zeile. */
export const codebuchText = (eintraege: readonly CodebuchEintrag[], code?: string): string =>
  `Codebuch: ${eintraege.map(([klar, c]) => `${klar}→${c}`).join(" · ")}${code ? `\nCode: ${code}` : ""}`;

/** Liest den Text von `codebuchText` wieder (für die Anzeige als Tabelle); null, wenn es kein Codebuch ist. */
export function liesCodebuch(text: string): { eintraege: CodebuchEintrag[]; code?: string; wort?: string } | null {
  const treffer = /^Codebuch: ([^\n]+)(?:\n(Code|Wort): ([^\n]+))?$/.exec(text.trim());
  if (!treffer) return null;
  const eintraege: CodebuchEintrag[] = [];
  for (const teil of treffer[1].split(" · ")) {
    const paar = /^([A-Z])→([A-Z])$/.exec(teil.trim());
    if (!paar) return null;
    eintraege.push([paar[1], paar[2]]);
  }
  return { eintraege, code: treffer[2] === "Code" ? treffer[3] : undefined, wort: treffer[2] === "Wort" ? treffer[3] : undefined };
}

/**
 * Weitere bekannte Wörter nur für Ablenker (nie als gesuchtes Wort): So gibt es zu fast jedem Wort einen gleich langen
 * Ablenker mit demselben Anfangsbuchstaben, und das erste decodierte Zeichen reicht nicht zur Entscheidung.
 */
const ABLENKER_WOERTER = [
  "AAL", "AST", "AXT", "HAI", "HEU", "SKI", "ELF", "UFO", "UHU", "MAI",
  "HAHN", "HEFT", "HOSE", "HALS", "SAFT", "SEIL", "SACK", "SOHN", "RAND", "REIS", "RING", "ROCK", "TEIL", "TEIG", "TANK", "WAND",
  "ZAHN", "ZELT", "ZIEL", "FELD", "FORM", "KAMM", "KERN", "KIND", "KINO", "KORB", "LAMM", "LIED", "LUFT", "MEHL", "MOOS", "NEST",
  "NETZ", "NOTE", "OBST", "OFEN", "ARZT", "ACHT", "UFER", "ESEL", "ERDE", "BEIN", "BIER",
  "FAHNE", "FEUER", "KISTE", "KLEID", "BRIEF", "BLITZ", "BESEN", "HASEN", "HONIG", "HOSEN", "STROM", "STEIN", "STAUB", "STADT",
  "SPORT", "SCHAL", "SEGEL", "WIESE", "WOLLE", "WURST", "ZWERG", "RADIO", "REGEN", "RIESE", "ROMAN", "TASSE", "TINTE", "TRAUM",
  "MAUER", "MUSIK", "MONAT", "PUPPE", "PUNKT", "ENGEL", "ESSEN", "EIMER", "LICHT", "GABEL", "GEIST",
  "ZUCKER", "ZAUBER", "TREPPE", "MESSER", "PAPIER", "LEITER", "FINGER", "HAMMER", "KOFFER", "KAFFEE", "KISSEN", "KLASSE", "BRUDER",
  "BLUMEN", "BUTTER", "BRILLE", "WOLKEN", "SPINNE", "STIEFEL", "MUTTER", "MURMEL", "PINSEL", "RAKETE",
];

/**
 * Ablenker für „Wähle das Wort“: gleich lange Wörter, die dem Ziel möglichst ähneln. Mindestens einer beginnt wie das
 * Ziel und einer endet wie das Ziel (soweit der Wortschatz das hergibt). So reicht es nicht, nur das erste Zeichen zu
 * decodieren.
 */
export function aehnlicheWoerter(wort: string, pool: readonly string[], anzahl: number, z: Zufall): string[] {
  const kandidaten = z.mischen([...new Set([...pool, ...ABLENKER_WOERTER])].filter((w) => w !== wort && w.length === wort.length));
  const treffer = (w: string) => [...w].filter((b, i) => b === wort[i]).length;
  const gewaehlt: string[] = [];
  const nimm = (w: string | undefined) => {
    if (w && !gewaehlt.includes(w) && gewaehlt.length < anzahl) gewaehlt.push(w);
  };
  nimm(kandidaten.find((w) => w[0] === wort[0]));
  nimm(kandidaten.find((w) => w[w.length - 1] === wort[wort.length - 1] && !gewaehlt.includes(w)));
  // Der Rest: so viele gleiche Stellen wie möglich
  for (const w of [...kandidaten].sort((a, b) => treffer(b) - treffer(a))) nimm(w);
  return gewaehlt;
}

// ---------- CK2: Zahlen-Codes ----------

/** Nummer im Alphabet: A=1 … Z=26 */
export const nummerVon = (buchstabe: string): number => buchstabe.charCodeAt(0) - 64;

export type Ck2Art = "strich" | "paare";

export interface Ck2Verfahren {
  art: Ck2Art;
  /** das Verfahren in zwei kurzen Schritten, für den Kasten unter dem Auftrag */
  regel: { titel: string; schritte: readonly string[] };
  /** der Code, so wie das Kind ihn sieht */
  code: string;
  /** die Zahlen in der Reihenfolge des Codes (Stücke des Codes) */
  stuecke: string[];
}

/** Wie ein Wort nach dem Verfahren aussieht: Alphabetnummern mit Strich oder immer zweistellig ohne Trennzeichen. */
export function ck2Verfahren(wort: string, art: Ck2Art): Ck2Verfahren {
  const nummern = [...wort].map(nummerVon);
  if (art === "paare") {
    const stuecke = nummern.map((n) => String(n).padStart(2, "0"));
    return {
      art,
      stuecke,
      code: stuecke.join(""),
      regel: {
        titel: "So ist der Code gebaut:",
        schritte: ["Jeder Buchstabe ist durch seine Nummer im Alphabet ersetzt, immer mit zwei Stellen: A=01, B=02, …, Z=26.", "Es gibt keine Trennzeichen."],
      },
    };
  }
  const stuecke = nummern.map(String);
  return {
    art,
    stuecke,
    code: stuecke.join("-"),
    regel: {
      titel: "So ist der Code gebaut:",
      schritte: ["Jeder Buchstabe ist durch seine Nummer im Alphabet ersetzt: A=1, B=2, …, Z=26.", "Die Zahlen sind mit einem Strich getrennt."],
    },
  };
}

/** Das Verfahren einer Übung: Code und Wort stehen Stelle für Stelle untereinander. */
export const ck2Art = (z: Zufall): Ck2Art => z.pick<Ck2Art>(["strich", "paare"]);

/** Stützpunkte zum Zählen im Alphabet */
const STUETZEN: readonly (readonly [string, number])[] = [["A", 1], ["E", 5], ["J", 10], ["O", 15], ["T", 20], ["Z", 26]];

/** Ein Zählweg zu einer Nummer, ohne den Buchstaben zu nennen: „Starte bei T=20 und zähle 3 weiter.“ */
export function zaehlweg(nummer: number): string {
  const [buchstabe, start] = [...STUETZEN].sort((a, b) => Math.abs(a[1] - nummer) - Math.abs(b[1] - nummer))[0];
  const d = nummer - start;
  if (d === 0) return `${nummer} steht selbst in der Liste der Stützpunkte.`;
  return `Starte bei ${buchstabe}=${start} und zähle ${Math.abs(d)} ${d > 0 ? "weiter" : "zurück"}.`;
}

/** Drei Tipps für Aufgaben, in denen aus einem Zahlen-Code ein Wort wird. */
export function ck2Tipps(v: Ck2Verfahren): readonly [string, string, string] {
  const erste = Number(v.stuecke[0]);
  const lesen =
    v.art === "paare" ? "Schneide den Code in Päckchen aus zwei Ziffern." : "Die erste Zahl gehört zum ersten Buchstaben des Wortes.";
  return [
    `${lesen} Zähle im Alphabet nach: A=1, B=2, C=3 …`,
    `Stützpunkte zum Zählen: A=1, E=5, J=10, O=15, T=20, Z=26. Die erste Zahl ist ${erste}. ${zaehlweg(erste)}`,
    `Das Wort hat ${v.stuecke.length} Buchstaben. Übersetze eine Zahl nach der anderen und notiere jeden Buchstaben.`,
  ];
}

/** Wo der Fehler liegt, als Tipp: links, rechts oder in der Mitte der Folge */
export function wortHaelfte(index: number, laenge: number): string {
  const mitte = (laenge - 1) / 2;
  if (index < mitte) return "in der linken Hälfte";
  if (index > mitte) return "in der rechten Hälfte";
  return "genau in der Mitte";
}

/** Die Zuordnung Zeichen für Zeichen als Text („23 ist W, 5 ist E“, bei zweistelligen Paaren „05 ist E“), in der Reihenfolge des Codes */
export function ck2Schritte(wort: string, v: Ck2Verfahren): string {
  return [...wort].map((b, i) => `${v.stuecke[i]} ist ${b}`).join(", ");
}

// ---------- Rückmeldung beim Eintippen (CK1, CK2) ----------

const nein = (fehlercode: string, hinweis: string): Pruefung => ({ richtig: false, fehlercode, hinweis });

/**
 * Verbessert die Rückmeldung einer falschen Antwort in `ck1-codebuch-lesen` und `ck2-alphabetzahlen`: den Code
 * abgeschrieben, das Codebuch in der falschen Richtung benutzt, im Alphabet um eins verzählt. Ob die Antwort richtig ist, entscheidet weiter `pruefeT`; alles andere kommt unverändert zurück.
 */
export function ckTHinweis(a: AufgabeT, eingabe: string, basis: Pruefung): Pruefung {
  const hex = asciiHexHinweis(a, eingabe, basis);
  if (hex) return hex;
  const ean = ean8Hinweis(a, eingabe, basis);
  if (ean) return ean;
  const neu = ckNeuHinweis(a, eingabe, basis);
  if (neu) return neu;
  const schreiben = codebuchSchreibenHinweis(a, eingabe, basis);
  if (schreiben) return schreiben;
  if (basis.richtig || basis.fehlercode === "leer" || (a.id !== "ck1-codebuch-lesen" && a.id !== "ck2-alphabetzahlen")) return basis;
  const soll = String(a.erwartet[0] ?? "").toUpperCase();
  const ist = String(eingabe ?? "").replace(/\s+/g, "").toUpperCase();
  if (!soll || !ist) return basis;
  if (a.id === "ck1-codebuch-lesen") {
    const buch = liesCodebuch(a.reiz[0]?.art === "text" ? a.reiz[0].text : "");
    if (!buch?.code) return basis;
    if (ist === buch.code) return nein("code-abgeschrieben", "Das ist noch der Code selbst. Suche jedes Code-Zeichen im Codebuch und schreibe den Buchstaben darunter auf.");
    if (ist.length === buch.code.length) {
      const klarZuCode = new Map(buch.eintraege);
      const verkehrt = [...ist].filter((c, i) => klarZuCode.get(buch.code![i]) === c).length;
      const richtig = [...ist].filter((c, i) => c === soll[i]).length;
      if (verkehrt >= Math.min(2, ist.length) && verkehrt > richtig)
        return nein("richtung-verkehrt", "Du hast das Codebuch in der falschen Richtung benutzt. Suche das Code-Zeichen in der Zeile „Code“. Der Buchstabe in der Zeile „Klartext“ darunter gehört zum Wort.");
    }
    return basis;
  }
  if (ist.length === soll.length && [...ist].every((c, i) => c === soll[i] || Math.abs(c.charCodeAt(0) - soll[i].charCodeAt(0)) === 1)) {
    const richtige = [...ist].filter((c, i) => c === soll[i]).length;
    return nein(
      "verzaehlt",
      `${richtige} von ${soll.length} Buchstaben stimmen. Bei den falschen bist du im Alphabet nur um eins daneben. Zähle dort noch einmal genau, am besten von einem Stützpunkt aus.`,
    );
  }
  return basis;
}
