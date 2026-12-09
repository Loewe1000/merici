/**
 * Jahrgang 6, Kapitel 4 „Moll“: Aufbau der Moll-Tonleiter, Moll-Tonleitern bilden, Paralleltonarten.
 * Übungs-ids stehen als String-Literal in dieser Datei (der Selbsttest ordnet so zu). Aufbau wie jg6-2-tonleiter.ts.
 *
 * Tonarten je Stufe: 1 = a-, e-, d-Moll. 2 = dazu h- und g-Moll. 3 = dazu fis- und c-Moll.
 *
 * Katalog-Vermerke (Plan moll-quinten, Abschnitt „Katalog-Vermerke“):
 * - d) Kleiner Inhaltsraum: mu6-moll-schritt Stufe 1 (etwa 18 Notenbilder und Tastenbilder), Wiederholung nach etwa zehn Aufgaben
 *   ist hinnehmbar.
 * - c) mu6-tonleiter-taste in jg6-2 sollte sinngemäß wie mu6-moll-taste überarbeitet werden (abnehmende Vorgabe, Grundton beschriftet).
 *   Das ändert Fingerabdrücke und ist ein offener Punkt für eine eigene Überarbeitung.
 * - g) Nur natürliches Moll. Harmonisches Moll ist für Jg. 7/8 (Dominante, Dreiklänge) vorgemerkt. Alle Titel und Aufträge, die
 *   Töne oder Tasten einer Moll-Tonleiter abfragen, nennen darum „natürliche Moll-Tonleiter“, und die Hinweise zu Tönen der
 *   Dur-Tonleiter (Stufe 3, 6, 7) sagen „natürliche Moll-Tonleiter“, damit Stufe 6 und 7 eindeutig prüfbar sind. Eine erhöhte Stufe 7 kommt
 *   in mu6-moll-pruefen nie als Ablenker vor, eine erhöhte Stufe 6 nur allein (melodisches Moll erhöht beide zusammen).
 * - Regel 3: mu6-dur-oder-moll Stufe 1 hat bewusst nur zwei Optionen (Dur, Moll). „Das lässt sich nicht erkennen“ gibt es erst ab Stufe 2.
 * - Terz, Quinte und Sekunde kommen in den Texten dieses Kapitels nicht vor, nur „Abstand von Stufe 1 zu Stufe 3 in Halbtönen“.
 */
import { istSchwarz, lageText, midi, positionVon, tonAusMidi, type Schluessel, type Ton } from "@schule/noten/src/tonhoehe";
import {
  ALLE_TONARTEN_BIS_5,
  DUR_ABSTAENDE,
  MOLL_SCHRITTE,
  enharmonisch,
  paralleltonart,
  quinteHoeher,
  quinteTiefer,
  tonartDM,
  tonartText,
  tonleiterAus,
  tonleiterDM,
  type TonartDM,
} from "@schule/noten/src/tonleiter";
import type { Level } from "../../types";
import type { AufgabeK, AufgabeN, AufgabeS, Anzeige, FalschTaste, FalschTon } from "../aufgaben";
import type { Katalogeintrag } from "../katalog";
import { zufall, type Zufall } from "../zufall";
import { eintrag, kopf, mischeOptionen } from "./hilfen";
import {
  anzahlText,
  artNomen,
  lageToene,
  liste,
  namenWeiss,
  nachStufen,
  nm,
  reiheVon,
  esIst,
  halbtoeneAkk,
  halbtoeneText,
  schrittWort,
  tonartAusTon,
  tonartAusTonBis5,
  tonText,
  ungebraeuchlichText,
  vzBeschreibung,
  vzListeText,
  vzNamen,
  vzTon,
  waehle,
  mitDurOption,
  weissAb,
  weissAuf,
  zahlWort,
  grossWort,
  fuellHinweis,
  zahlRang,
  type Falsch,
} from "./moll-quinten-hilfen";

export const ORT_AUFBAU = "jg6-4-1";
export const ORT_BILDEN = "jg6-4-2";
export const ORT_PARALLEL = "jg6-4-3";

const M1 = ["a-Moll", "e-Moll", "d-Moll"] as const;
const MOLL_STUFEN: Record<Level, readonly string[]> = {
  1: M1,
  2: [...M1, "h-Moll", "g-Moll"],
  3: [...M1, "h-Moll", "g-Moll", "fis-Moll", "c-Moll"],
};
const mollTonart = (z: Zufall, stufe: Level): TonartDM => tonartDM(z.pick(MOLL_STUFEN[stufe]));
/** Für Tonfolgen und Vorzeichen gibt es in Stufe 1 sonst zu wenige verschiedene Aufgaben: g-Moll kommt schon in Stufe 1 dazu */
const mollTonartBreit = (z: Zufall, stufe: Level): TonartDM => tonartDM(z.pick(stufe === 1 ? [...M1, "g-Moll"] : MOLL_STUFEN[stufe]));
/** Tonfolgen prüfen: ohne a-Moll, denn jeder saubere Ablenker hätte Vorzeichen und die Lösung als einzige keine */
const PRUEFEN_STUFEN: Record<Level, readonly string[]> = {
  1: ["e-Moll", "d-Moll", "g-Moll"],
  2: ["e-Moll", "d-Moll", "h-Moll", "g-Moll"],
  3: ["e-Moll", "h-Moll", "g-Moll", "fis-Moll", "c-Moll", "d-Moll"],
};
const DUR_PAARE: Record<Level, readonly string[]> = {
  1: ["C-Dur", "G-Dur", "F-Dur"],
  2: ["C-Dur", "G-Dur", "F-Dur", "D-Dur", "B-Dur"],
  3: ["C-Dur", "G-Dur", "F-Dur", "D-Dur", "B-Dur", "A-Dur", "Es-Dur"],
};
const STUFEN_MOLL = { 1: "a-Moll, e-Moll und d-Moll.", 2: "Dazu h-Moll und g-Moll.", 3: "Dazu fis-Moll und c-Moll." } as const;

const MOLL_FORM = "Man nennt diese Form natürliches Moll. Es gibt noch weitere Moll-Formen, die lernst du später kennen.";
const MOLL_AUFBAU_SCHRITTE = MOLL_SCHRITTE.map((s) => (s === 1 ? "Halbton" : "Ganzton"));
const SCHRITTE_ZEILE = MOLL_AUFBAU_SCHRITTE.join(", ");
const ordinal = (n: number) => `${n}.`;

// ---------------------------------------------------------------- 4.1 Aufbau der Moll-Tonleiter


/** Indizes (0 bis 6, der untere Ton des Paares), zwischen denen die Stammtöne keinen Halbton überspringen: e zu f und h zu c */
function stammHalbtonIndizes(toene: readonly Ton[]): number[] {
  const ix: number[] = [];
  for (let i = 0; i < 7; i++) {
    const a = toene[i].stamm;
    const b = toene[i + 1].stamm;
    if ((a === "e" && b === "f") || (a === "h" && b === "c")) ix.push(i);
  }
  return ix;
}

const SCHRITT_ID = "mu6-moll-schritt";
/** Die beiden Halbtonschritte der natürlichen Moll-Tonleiter: Index des unteren Tons (Stufe 2 zu 3 und Stufe 5 zu 6) */
const MOLL_HALBTON = [1, 4] as const;

function schrittAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const t = mollTonart(z, stufe);
  const form = z.pick(stufe === 2 ? (["violin", "klaviatur"] as const) : (["violin", "bass", "klaviatur"] as const));
  // Stufe 1: ein einzelner Schritt; ab Stufe 2 auch beide Halbtonschritte zugleich
  const einzeln = stufe === 1 || z.next() < 0.4;
  let reiz: Anzeige;
  let toene: Ton[];
  if (form === "klaviatur") {
    toene = tonleiterDM(t, z.pick([3, 4]));
    reiz = { art: "klaviatur", von: weissAb(midi(toene[0])), bis: weissAuf(midi(toene[7])), markiert: toene.map(midi) };
  } else {
    ({ toene } = lageToene(z, t, form));
    reiz = { art: "noten", schluessel: form, toene };
  }
  const paar = (i: number) => `${nm(toene[i])} zu ${nm(toene[i + 1])}`;
  const beide = (i: number, j: number) => `${paar(i)} sowie ${paar(j)}`;
  let richtigText: string;
  let falsche: Falsch[];
  let auftrag: string;
  if (einzeln) {
    const i = z.pick(MOLL_HALBTON);
    richtigText = paar(i);
    const ganz = [0, 2, 3, 5, 6];
    const ablenker = z.auswahl(ganz, 3).map((k): Falsch => ({ text: paar(k), hinweis: form === "klaviatur" ? `Zwischen ${nm(toene[k])} und ${nm(toene[k + 1])} liegt noch eine Taste. Das ist ein Ganzton.` : `${paar(k)} ist ein Ganzton, also zwei Halbtöne. Prüfe, ob zwischen den beiden Tönen noch ein Ton Platz hat.`, fehlercode: "halbton-stelle-falsch" }));
    falsche = ablenker;
    auftrag = form === "klaviatur" ? `Die markierten Tasten sind die natürliche ${t.name}-Tonleiter von unten nach oben. Welcher dieser Schritte ist ein Halbtonschritt?` : "Welcher dieser Schritte der natürlichen Moll-Tonleiter ist ein Halbtonschritt?";
  } else {
    richtigText = beide(1, 4);
    const stamm = stammHalbtonIndizes(toene);
    // Den Schritt nennen, der kein Halbtonschritt ist
    const falscherSchritt = (i: number, j: number) => {
      const k = [i, j].find((x) => !MOLL_HALBTON.includes(x as 1 | 4)) ?? i;
      return `${paar(k)} ist ein Ganzton. Prüfe jeden Schritt einzeln: Liegt ein Ton dazwischen?`;
    };
    const quellen: (Falsch | undefined)[] = [
      { text: beide(2, 6), hinweis: "Dieses Muster gehört zu Dur. Prüfe an den Tönen: Wo liegt zwischen zwei Nachbartönen keine Taste?", fehlercode: "dur-statt-moll" },
      form !== "klaviatur" && t.anzahl > 0 && stamm.length === 2 ? { text: beide(stamm[0], stamm[1]), hinweis: "Beachte die Vorzeichen: Sie ändern den Abstand zweier Töne.", fehlercode: "vorzeichen-uebersehen" } : undefined,
      { text: beide(0, 3), hinweis: falscherSchritt(0, 3), fehlercode: "halbton-stelle-falsch" },
      { text: beide(1, 5), hinweis: falscherSchritt(1, 5), fehlercode: "halbton-stelle-falsch" },
      { text: beide(2, 4), hinweis: falscherSchritt(2, 4), fehlercode: "halbton-stelle-falsch" },
      { text: beide(0, 4), hinweis: falscherSchritt(0, 4), fehlercode: "halbton-stelle-falsch" },
    ];
    falsche = waehle(richtigText, quellen);
    auftrag = form === "klaviatur" ? `Die markierten Tasten sind die natürliche ${t.name}-Tonleiter von unten nach oben. Wo liegen die beiden Halbtonschritte?` : "Zwischen welchen Tönen liegen die beiden Halbtonschritte dieser natürlichen Moll-Tonleiter?";
  }
  const { optionen, richtig: id } = mischeOptionen(z, { text: richtigText }, falsche);
  return {
    id: SCHRITT_ID,
    seed,
    format: "S",
    ...kopf(ORT_AUFBAU),
    titel: "Wo liegen die Halbtonschritte?",
    auftrag,
    tipps: [
      "Ein Halbtonschritt ist der Abstand zweier Nachbartasten. Zwischen den Tönen liegt keine Taste.",
      "Zwischen e und f sowie zwischen h und c liegt keine Taste. Das sind die Halbtonschritte der Stammtöne. Vorzeichen ändern das.",
      "Prüfe die Schritte der Reihe nach und zähle bei jedem, ob eine Taste zwischen den beiden Tönen liegt. Schwarze Tasten zählen mit.",
    ],
    erklaerung: `Die Halbtonschritte liegen zwischen Stufe 2 und 3 sowie zwischen Stufe 5 und 6. Alle anderen Schritte sind Ganztöne. Das gilt in jeder natürlichen Moll-Tonleiter.\nIn ${t.name} sind das ${beide(1, 4)}.`,
    reiz,
    optionen,
    richtig: id,
  };
}

const BAUPLAN_ID = "mu6-moll-bauplan";

interface Frage {
  auftrag: string;
  reiz?: string;
  richtig: string;
  falsche: Falsch[];
  tipps: readonly [string, string, string];
  erklaerung: string;
}

const ZAHL_TEXT = (n: number) => String(n);
const schritteBis = (n: number) => MOLL_AUFBAU_SCHRITTE.slice(0, n - 1).join(", ");

function frageSchrittfolge(z: Zufall): Frage {
  const wort = (m: string) => [...m].map((c) => (c === "G" ? "Ganzton" : "Halbton")).join(", ");
  const richtig = "GHGGHGG";
  const pool: Falsch[] = [
    { text: wort("GGHGGGH"), hinweis: "Diese Folge gehört zu Dur. Prüfe an einer Tonleiter ohne Vorzeichen, wo die Halbtonschritte liegen.", fehlercode: "muster-dur" },
    { text: wort("GGHGGHG"), hinweis: "Die Folge wird von Stufe 1 nach oben gelesen. Prüfe, mit welchem Schritt sie beginnt.", fehlercode: "muster-rueckwaerts" },
    { text: wort("GHGGGHG"), hinweis: "Der 5. Schritt stimmt nicht. Prüfe ihn an einer Moll-Tonleiter, zum Beispiel an a-Moll.", fehlercode: "halbton-stelle-falsch" },
    { text: wort("HGGHGGG"), hinweis: "Schon der 1. Schritt stimmt nicht. Prüfe ihn an einer Moll-Tonleiter, zum Beispiel an a-Moll.", fehlercode: "halbton-stelle-falsch" },
  ];
  return {
    auftrag: "Welche Schrittfolge hat jede natürliche Moll-Tonleiter, von Stufe 1 nach oben gelesen?",
    richtig: wort(richtig),
    falsche: z.auswahl(pool, 3),
    tipps: [
      "Eine Moll-Tonleiter hat sieben Schritte von Stufe 1 bis Stufe 8.",
      "Zwei dieser Schritte sind Halbtonschritte. Prüfe an a-Moll, wo sie liegen.\na h c d e f g a",
      "In a-Moll sind h zu c und e zu f die Halbtonschritte. Das sind der 2. und der 5. Schritt.",
    ],
    erklaerung: `Die Schrittfolge ist ${wort(richtig)}. Die Halbtonschritte liegen am 2. und am 5. Schritt. ${MOLL_FORM}`,
  };
}

function frageHalbtoene(z: Zufall, stufe: Level): Frage {
  const n = stufe === 1 ? z.pick([3, 5, 8]) : stufe === 2 ? z.pick([3, 4, 5, 6]) : z.pick([3, 4, 5, 6, 7, 8]);
  const moll = [0, 2, 3, 5, 7, 8, 10, 12][n - 1];
  const dur = DUR_ABSTAENDE[n - 1];
  const mitTonart = z.next() < 0.5;
  const t = mitTonart ? mollTonart(z, stufe) : undefined;
  // Regel 3: Die Ablenker „Zahl der Schritte“ (n − 1) und „nur Ganztöne“ (2 · (n − 1)) liegen immer unter bzw. über der Lösung. Sie sind
  // darum nicht fest dabei: zahlRang stellt die Lösung gleich oft an jede Rangstelle der vier Zahlen.
  const kand = [
    ...(dur !== moll ? [{ wert: dur, falsch: { text: ZAHL_TEXT(dur), hinweis: "Dieser Abstand gehört zu Dur. Prüfe die Schritte für Moll.", fehlercode: "dur-statt-moll" } }] : []),
    { wert: n - 1, falsch: { text: ZAHL_TEXT(n - 1), hinweis: "Das ist die Zahl der Schritte. Ein Ganzton besteht aus zwei Halbtönen.", fehlercode: "stufen-statt-halbtoene" } },
    { wert: 2 * (n - 1), falsch: { text: ZAHL_TEXT(2 * (n - 1)), hinweis: `Das wären ${zahlWort(n - 1)} Ganztonschritte. Einige der Schritte sind aber nur ein Halbton.`, fehlercode: "zwei-pro-schritt" } },
  ];
  const rechnen = (w: number): Falsch => ({ text: ZAHL_TEXT(w), hinweis: "Rechne noch einmal. Welche Schritte liegen zwischen Stufe 1 und dieser Stufe?", fehlercode: "falsch-gerechnet" });
  const falscheZahlen = zahlRang(z, moll, kand, rechnen, 1, Math.max(moll + 3, 2 * (n - 1)));
  const summe = MOLL_SCHRITTE.slice(0, n - 1).join(" + ");
  const zusatz = n === 3 ? " In Dur sind es vier. Das macht den Unterschied zwischen Moll und Dur aus." : n === 8 ? ` Das sind zwölf Halbtöne, eine ganze Oktave. ${MOLL_FORM}` : "";
  return {
    auftrag: t
      ? `Wie viele Halbtöne sind es in der natürlichen ${t.name}-Tonleiter vom Grundton bis zur ${ordinal(n)} Stufe?`
      : `Wie viele Halbtöne liegen in einer natürlichen Moll-Tonleiter zwischen Stufe 1 und Stufe ${n}?`,
    richtig: ZAHL_TEXT(moll),
    falsche: falscheZahlen,
    tipps: [
      "Ein Ganztonschritt besteht aus zwei Halbtönen, ein Halbtonschritt aus einem.",
      `Schreibe die Schritte der Moll-Tonleiter auf und nimm die Schritte bis zur genannten Stufe.\n${SCHRITTE_ZEILE}`,
      `Von Stufe 1 bis Stufe ${n} sind es ${zahlWort(n - 1)} Schritte.\n${schritteBis(n)}\nRechne ihre Halbtöne zusammen.`,
    ],
    erklaerung: `Die Schritte bis zur Stufe ${n} sind\n${schritteBis(n)}\n${summe} = ${moll}\nDas sind ${zahlWort(moll)} Halbtöne.${zusatz}`,
  };
}

const DUR_MIT_MOLL = ["a-Moll", "d-Moll", "g-Moll", "c-Moll"] as const;

function frageVergleich(z: Zufall): Frage {
  const t = tonartDM(z.pick(DUR_MIT_MOLL));
  const dur = tonartText(nm({ stamm: t.grundton.stamm, vz: t.grundton.vz }), "dur");
  const richtig = "Stufe 3, 6 und 7";
  const pool: Falsch[] = [
    { text: "Stufe 3 und 6", hinweis: "Schreibe beide Tonleitern untereinander. Markiere jede Stufe, auf der die Töne verschieden sind, und vergleiche dann.", fehlercode: "stufe-uebersehen" },
    { text: "Stufe 3 und 7", hinweis: "Schreibe beide Tonleitern untereinander. Markiere jede Stufe, auf der die Töne verschieden sind, und vergleiche dann.", fehlercode: "stufe-uebersehen" },
    { text: "Stufe 2, 5 und 6", hinweis: "Das sind die Stellen der Halbtonschritte in Moll. Gefragt ist, welche Töne sich von Dur unterscheiden.", fehlercode: "halbton-stelle-statt-unterschied" },
    { text: "Stufe 3, 4 und 7", hinweis: "Stufe 4 ist in Dur und Moll derselbe Ton. Vergleiche Stufe für Stufe, welche Töne sich unterscheiden.", fehlercode: "stufe-zuviel" },
    { text: "Stufe 3, 5 und 7", hinweis: "Stufe 5 ist in Dur und Moll derselbe Ton. Vergleiche Stufe für Stufe, welche Töne sich unterscheiden.", fehlercode: "stufe-zuviel" },
    { text: "Stufe 2, 3 und 6", hinweis: "Stufe 2 ist in Dur und Moll derselbe Ton. Vergleiche Stufe für Stufe, welche Töne sich unterscheiden.", fehlercode: "stufe-zuviel" },
  ];
  const zweite = z.next() < 0.5;
  return {
    auftrag: zweite
      ? `Welche Stufen haben in der natürlichen ${t.name}-Tonleiter andere Töne als in ${dur}?`
      : `Welche Stufen sind in der natürlichen ${t.name}-Tonleiter einen Halbton tiefer als in ${dur}?`,
    richtig,
    falsche: z.auswahl(pool, 3),
    tipps: [
      "Vergleiche die beiden Tonleitern Ton für Ton.",
      "Schreibe beide Tonleitern untereinander und markiere, wo die Töne verschieden sind.",
      "Die Halbtonschritte liegen in Moll zwischen Stufe 2 und 3 sowie 5 und 6, in Dur zwischen 3 und 4 sowie 7 und 8. Das bestimmt, welche Töne sich unterscheiden.",
    ],
    erklaerung: "In natürlichem Moll sind die Stufen 3, 6 und 7 einen Halbton tiefer als in Dur mit gleichem Grundton. Die Stufen 1, 2, 4, 5 und 8 sind gleich.",
  };
}

function frageHalbtonschritt(z: Zufall, stufe: Level): Frage {
  const t = mollTonart(z, stufe);
  const toene = tonleiterDM(t, 4);
  const schritt = z.pick([2, 5]); // Halbtonschritt zwischen Stufe schritt und schritt + 1
  const aufwaerts = z.next() < 0.5;
  const unten = toene[schritt - 1];
  const oben = toene[schritt];
  const gegeben = aufwaerts ? unten : oben;
  const gesucht = aufwaerts ? oben : unten;
  const k = aufwaerts ? schritt - 1 : schritt;
  // Regel 3: Der gegebene Ton liegt immer an einem Halbtonschritt, die Lösung ist also der Nachbarbuchstabe in Fragerichtung. Darum
  // stehen immer zwei gleich gebaute Paare da: die Lösung mit ihrem Zwilling (gleicher Buchstabe, anderes Vorzeichen) und der
  // Nachbarbuchstabe in der Gegenrichtung mit seiner Variante (unter f: e und es, g und ges). Weder „nächster Buchstabe in
  // Fragerichtung“ noch „eines der beiden Paare“ trifft so mehr als die Hälfte.
  // Zwilling der Lösung: Hat sie ein Vorzeichen, ihr Stammton, sonst die Variante, die einen Ganzton entfernt liegt (e-Moll unter c: h und b)
  const zwilling: Ton = gesucht.vz !== 0 ? { ...gesucht, vz: 0 } : { ...gesucht, vz: aufwaerts ? 1 : -1 };
  const andereRichtung = toene[aufwaerts ? k - 1 : k + 1];
  const dahinter = toene[aufwaerts ? schritt + 1 : schritt - 2];
  // Abstand zum gegebenen Ton in Fragerichtung, auf −5 bis 6 Halbtöne gefaltet (die Töne stehen in verschiedenen Oktaven).
  // Negativ heißt: Der Ton liegt in der Gegenrichtung (unter f gefragt, ges gewählt). Dann ist die Richtung der Denkfehler, nicht „elf Halbtöne“.
  const abstandRichtung = (x: Ton) => {
    const d = ((((midi(x) - midi(gegeben)) * (aufwaerts ? 1 : -1)) % 12) + 12) % 12;
    return d > 6 ? d - 12 : d;
  };
  // Ablenker nur in der Nähe: höchstens vier Halbtöne in die eine oder andere Richtung, nie dieselbe Taste wie der gegebene Ton
  const nah = (x: Ton) => abstandRichtung(x) !== 0 && Math.abs(abstandRichtung(x)) <= 4;
  const rest = toene.slice(0, 7).filter((x) => nm(x) !== nm(gegeben) && nm(x) !== nm(gesucht) && nah(x));
  const richtungHinweis = (x: Ton): Falsch => ({ text: nm(x), hinweis: `Dieser Ton liegt ${aufwaerts ? "unter" : "über"} ${nm(gegeben)}. Gefragt ist der Ton ${aufwaerts ? "darüber" : "darunter"}.`, fehlercode: "halbton-richtung-falsch" });
  const abstandHinweis = (x: Ton): Falsch =>
    abstandRichtung(x) < 0
      ? richtungHinweis(x)
      : {
          text: nm(x),
          hinweis: `Von ${nm(gegeben)} ${aufwaerts ? "aufwärts" : "abwärts"} bis ${nm(x)} sind es ${zahlWort(abstandRichtung(x))} Halbtöne, gesucht ist ein Halbtonschritt.`,
          fehlercode: abstandRichtung(x) === 2 ? "ganzton-statt-halbton" : "halbton-stelle-falsch",
        };
  const zwillingFalsch: Falsch =
    gesucht.vz !== 0 ? { text: nm(zwilling), hinweis: "Beachte die Vorzeichen: Sie ändern den Abstand zweier Töne.", fehlercode: "vorzeichen-uebersehen" } : abstandHinweis(zwilling);
  // Variante des Nachbarbuchstabens in der Gegenrichtung: gebräuchlicher Name, in der Nähe, nie dieselbe Taste wie Lösung oder Zwilling
  const varianten = (andereRichtung.vz !== 0 ? [0] : [-1, 1])
    .map((vz): Ton => ({ ...andereRichtung, vz: vz as Ton["vz"] }))
    .filter((y) => !ungebraeuchlichText(nm(y)) && nah(y) && ![gesucht, zwilling].some((x) => midi(x) % 12 === midi(y) % 12));
  const falsche = waehle(
    nm(gesucht),
    [zwillingFalsch, abstandHinweis(andereRichtung), varianten.length ? abstandHinweis(z.pick(varianten)) : undefined],
    [dahinter ? abstandHinweis(dahinter) : undefined, ...z.mischen(rest).map(abstandHinweis)],
  );
  return {
    auftrag: `Welcher Ton liegt in der natürlichen ${t.name}-Tonleiter einen Halbton ${aufwaerts ? "über" : "unter"} ${nm(gegeben)}?`,
    richtig: nm(gesucht),
    falsche,
    tipps: [
      "Schreibe die Töne der Tonleiter nebeneinander auf.",
      "Die Halbtonschritte liegen zwischen Stufe 2 und 3 sowie zwischen Stufe 5 und 6.",
      `Schreibe die Töne der Tonart auf und nummeriere sie. Der genannte Ton hat die Stufe ${gegeben === unten ? schritt : schritt + 1}, der gesuchte steht daneben.`,
    ],
    erklaerung: `Die Halbtonschritte liegen zwischen Stufe 2 und 3 sowie zwischen Stufe 5 und 6. In ${t.name} sind das ${nm(toene[1])} zu ${nm(toene[2])} und ${nm(toene[4])} zu ${nm(toene[5])}.`,
  };
}

function bauplanAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const art = z.pick(stufe === 1 ? ["D", "H", "I"] : stufe === 2 ? ["H", "I"] : ["H", "G", "I"]);
  const f = art === "D" ? frageSchrittfolge(z) : art === "H" ? frageHalbtoene(z, stufe) : art === "G" ? frageVergleich(z) : frageHalbtonschritt(z, stufe);
  const { optionen, richtig } = mischeOptionen(z, { text: f.richtig }, f.falsche);
  return {
    id: BAUPLAN_ID,
    seed,
    format: "S",
    ...kopf(ORT_AUFBAU),
    titel: "Der Bauplan von natürlichem Moll",
    auftrag: f.auftrag,
    ...(f.reiz ? { reiz: { art: "text" as const, text: f.reiz } } : {}),
    tipps: f.tipps,
    erklaerung: f.erklaerung,
    optionen,
    richtig,
  };
}

const DUR_MOLL_ID = "mu6-dur-oder-moll";
// Regel 3: Jeder Grundton kommt in Dur und in Moll vor (C-Dur und c-Moll, a-Moll und A-Dur), sonst verriete schon der Grundton die Antwort
const DUR_ODER_1 = { dur: ["C-Dur", "G-Dur", "F-Dur", "D-Dur", "A-Dur", "E-Dur"], moll: ["a-Moll", "e-Moll", "d-Moll", "c-Moll", "g-Moll", "f-Moll"] };
const DUR_ODER_STUFEN: Record<Level, { dur: readonly string[]; moll: readonly string[] }> = {
  1: DUR_ODER_1,
  2: { dur: [...DUR_ODER_1.dur, "B-Dur", "H-Dur"], moll: [...DUR_ODER_1.moll, "h-Moll", "b-Moll"] },
  3: { dur: [...DUR_ODER_1.dur, "B-Dur", "H-Dur", "Es-Dur"], moll: [...DUR_ODER_1.moll, "h-Moll", "b-Moll", "fis-Moll"] },
};
/**
 * Gezeigte Stufen (Index 0 bis 7). Regel 3: Ob die 3. Stufe (Index 2) dabei ist, folgt nicht aus der Zahl der Töne. Zu jeder Länge
 * gibt es einen Ausschnitt mit und einen ohne 3. Stufe (zwei Töne: 1 und 2 oder 1 und 3; drei Töne: 1, 2, 3 oder 1, 2, 4).
 * Fachlich: Dur und natürliches Moll unterscheiden sich in Stufe 3, 6 und 7. Ein Ausschnitt ohne 3. Stufe zeigt darum auch Stufe 6
 * und 7 nie (Index 5 und 6), sonst wäre „nicht erkennbar“ falsch. Für fünf Töne ohne 3. Stufe steht die Oktave (Index 7) da, und
 * damit die Oktave nichts verrät, gibt es auch einen Ausschnitt mit 3. Stufe und Oktave. durOderMollAufgabe prüft das über Tonklassen.
 */
const AUSSCHNITTE: Record<2 | 3, readonly (readonly number[])[]> = {
  2: [[0, 1, 2, 3, 4, 5, 6, 7], [0, 1, 2, 3, 4, 5, 6, 7], [0, 1], [0, 2], [0, 1, 3], [0, 1, 2]],
  3: [[0, 1, 2, 3, 4, 5, 6, 7], [0, 1], [0, 2], [0, 1, 3], [0, 1, 2], [0, 1, 3, 4], [0, 1, 2, 3], [0, 1, 3, 4, 7], [0, 1, 2, 3, 4], [0, 2, 3, 4, 7]],
};
const NICHT_ERKENNBAR = "Das lässt sich nicht erkennen";

function durOderMollAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const istDur = z.next() < 0.5;
  const t = tonartDM(z.pick(istDur ? DUR_ODER_STUFEN[stufe].dur : DUR_ODER_STUFEN[stufe].moll));
  // Ausschnitt: welche Stufen gezeigt werden. Ohne die 3. Stufe lässt sich Dur und Moll nicht unterscheiden.
  const stufen = stufe === 1 ? [0, 1, 2, 3, 4, 5, 6, 7] : z.pick(AUSSCHNITTE[stufe]);
  const erkennbar = stufen.includes(2);
  const form = z.pick(stufe === 1 ? (["violin", "bass"] as const) : (["violin", "bass", "klaviatur"] as const));
  let reiz: Anzeige;
  let toene: Ton[];
  if (form === "klaviatur") {
    toene = tonleiterDM(t, z.pick([3, 4]));
    reiz = { art: "klaviatur", von: weissAb(midi(toene[0])), bis: weissAuf(midi(toene[7])), markiert: stufen.map((i) => midi(toene[i])) };
  } else {
    ({ toene } = lageToene(z, t, form));
    reiz = { art: "noten", schluessel: form, toene: stufen.map((i) => toene[i]) };
  }
  const richtigText = !erkennbar ? NICHT_ERKENNBAR : istDur ? "Dur" : "Moll";
  // Absicherung über Tonklassen: Die Lösung muss zu den Tonarten passen, in denen alle gezeigten Töne vorkommen
  const rel = stufen.map((i) => (((midi(toene[i]) - midi(toene[0])) % 12) + 12) % 12);
  const inDur = rel.every((r) => [0, 2, 4, 5, 7, 9, 11].includes(r));
  const inMoll = rel.every((r) => [0, 2, 3, 5, 7, 8, 10].includes(r));
  if ((inDur && inMoll ? NICHT_ERKENNBAR : inDur ? "Dur" : "Moll") !== richtigText) throw new Error(`${DUR_MOLL_ID}: Lösung passt nicht zu den gezeigten Tönen (${t.name}, Stufen ${stufen.join(",")})`);
  const vz = t.anzahl > 0;
  const terzHinweis = (gewaehltDur: boolean): Falsch =>
    vz
      ? { text: gewaehltDur ? "Dur" : "Moll", hinweis: "Vorzeichen allein verraten es nicht. Prüfe den Abstand von Stufe 1 zu Stufe 3.", fehlercode: "vorzeichen-statt-terz" }
      : {
          text: gewaehltDur ? "Dur" : "Moll",
          hinweis: gewaehltDur ? "Keine Vorzeichen heißt nicht automatisch Dur. Prüfe den Abstand von Stufe 1 zu Stufe 3." : "Prüfe den Abstand von Stufe 1 zu Stufe 3, nicht die Vorzeichen.",
          fehlercode: "terz-nicht-geprueft",
        };
  // Regel 2: Der Hinweis sagt nicht, dass die 3. Stufe fehlt (das wäre die Lösung), sondern wie man sie findet
  const unsichtbar = (text: string): Falsch => ({ text, hinweis: "Prüfe zuerst, welche Stufen zu sehen sind. Zähle die Buchstaben vom Grundton aus ab und suche die 3. Stufe.", fehlercode: "terz-nicht-geprueft" });
  const unentscheidbar: Falsch = { text: NICHT_ERKENNBAR, hinweis: "Doch, die 3. Stufe verrät es. Zähle die Halbtöne von Stufe 1 bis Stufe 3.", fehlercode: "unentscheidbar" };
  const alle = stufe === 1 ? ["Dur", "Moll"] : ["Dur", "Moll", NICHT_ERKENNBAR];
  const alleOptionen = alle.filter((o) => o !== richtigText).map((o) => (o === NICHT_ERKENNBAR ? unentscheidbar : !erkennbar ? unsichtbar(o) : terzHinweis(o === "Dur")));
  const { optionen, richtig } = mischeOptionen(z, { text: richtigText }, alleOptionen);
  const x = nm(toene[0]);
  const y = nm(toene[2]);
  return {
    id: DUR_MOLL_ID,
    seed,
    format: "S",
    ...kopf(ORT_AUFBAU),
    titel: "Dur oder Moll?",
    // Die Zahl der gezeigten Töne steht nicht im Auftrag: „nur zwei Töne“ würde die Antwort schon verraten. Ab Stufe 2 heißt es immer
    // „dazwischen können Töne fehlen“, auch bei der ganzen Tonleiter
    auftrag:
      stufe === 1
        ? form === "klaviatur"
          ? "Eine Tonleiter beginnt mit diesen markierten Tasten, von unten nach oben. Ist sie Dur oder natürliches Moll?"
          : "Eine Tonleiter beginnt mit diesen Noten, von unten nach oben. Ist sie Dur oder natürliches Moll?"
        : `${form === "klaviatur" ? "Die markierten Tasten" : "Diese Noten"} stammen aus einer Tonleiter. Der erste Ton ist der Grundton, dazwischen können Töne fehlen. Ist sie Dur oder natürliches Moll?`,
    tipps: [
      "Die 3. Stufe verrät, ob es Dur oder Moll ist.",
      stufe === 1
        ? "Zähle die Halbtöne vom Grundton zur 3. Stufe. Vier Halbtöne sind Dur, drei Halbtöne sind Moll. Schwarze Tasten zählen mit."
        : "Zähle die Halbtöne vom Grundton zur 3. Stufe. Vier Halbtöne sind Dur, drei Halbtöne sind Moll. Schwarze Tasten zählen mit. Fehlen die 3., 6. und 7. Stufe, kannst du es nicht wissen.",
      erkennbar ? `Stufe 1 ist ${x}, Stufe 3 ist ${y}. Zähle die Tasten von ${x} bis ${y}.` : `Stufe 1 ist ${x}. Zähle die Buchstaben ab: Welcher Buchstabe wäre die 3. Stufe? Siehst du ihn?`,
    ],
    erklaerung: !erkennbar
      ? "In diesem Ausschnitt fehlen die 3., 6. und 7. Stufe. Nur in diesen Stufen unterscheiden sich Dur und natürliches Moll, darum ist es offen."
      : `Von ${x} (Stufe 1) zu ${y} (Stufe 3) sind es ${istDur ? "vier" : "drei"} Halbtöne. Das ist ${istDur ? "Dur" : "Moll"}. Der kleinere Abstand macht Moll, der größere Dur.${vz ? ` ${t.name} hat Vorzeichen (${liste(vzNamen(t))}). Die Vorzeichen allein verraten Dur oder Moll nicht, die 3. Stufe entscheidet.` : ""}`,
    reiz,
    optionen,
    richtig,
  };
}

// ---------------------------------------------------------------- 4.2 Moll-Tonleitern bilden

/**
 * Lücke (Index 1 bis 6, Stufe 2 bis 7). Regel 3: Über alle Tonarten der Liste hat die Lösung in der Hälfte der Aufgaben ein Vorzeichen
 * (schwarze Taste). Sonst wäre „der fehlende Buchstabe ohne Vorzeichen“ bzw. „die weiße Taste“ fast immer richtig. Dafür liegen die
 * Lücken nicht mehr gleichmäßig auf den Stufen; welche Stufe ein Vorzeichen hat, hängt aber von der Tonart ab.
 */
function lueckeIndex(z: Zufall, toene: readonly Ton[], liste: readonly string[]): number {
  const alle = [1, 2, 3, 4, 5, 6];
  const mitVz = alle.filter((i) => toene[i].vz !== 0);
  const ohneVz = alle.filter((i) => toene[i].vz === 0);
  const anteil = liste.filter((n) => tonartDM(n).anzahl > 0).length / liste.length;
  const p = anteil > 0 ? Math.min(1, 0.5 / anteil) : 0;
  if (mitVz.length && (z.next() < p || !ohneVz.length)) return z.pick(mitVz);
  return z.pick(ohneVz);
}

/** Die gleichnamige Dur-Tonleiter, auch wenn der Grundton außerhalb der Liste liegt (fis-Moll gibt Fis-Dur) */
function gleichnamigeDurToene(t: TonartDM): Ton[] | undefined {
  try {
    return tonleiterAus(t.grundton, DUR_ABSTAENDE, 4);
  } catch {
    return undefined;
  }
}

/** Ton der Dur-Tonleiter an der Stufe (Index) mit demselben Grundton; undefined, wenn kein gebräuchlicher Name entsteht */
function durTonAn(t: TonartDM, k: number): Ton | undefined {
  const dur = gleichnamigeDurToene(t)?.[k];
  return dur && tonartAusTon(dur, "dur") ? dur : undefined;
}

const FEHLT_ID = "mu6-moll-fehlender-ton";

function lueckeErklaerung(toene: readonly Ton[], k: number): string {
  const ziel = toene[k];
  const schritt = schrittWort(MOLL_SCHRITTE[k - 1]);
  const vorn = nm(toene[k - 1]);
  const begruendung = ziel.vz === 0 ? `Ohne Vorzeichen ist der Schritt von ${vorn} zu ${nm(ziel)} ${schritt}.` : `Er braucht ${ziel.vz === 1 ? "ein Kreuz" : "ein b"}, damit der Schritt von ${vorn} zu ${nm(ziel)} ${schritt} wird.`;
  const buchstabe = ziel.stamm === "h" && ziel.vz === -1 ? "Der Stammton h fehlte in der Reihe. Mit einem b davor heißt er b." : `Der Buchstabe ${ziel.stamm} fehlte in der Reihe.`;
  const dur = [2, 5, 6].includes(k) ? " In natürlichem Moll liegt dieser Ton einen Halbton tiefer als in Dur." : "";
  return `Der fehlende Ton ist ${nm(ziel)}, die ${k + 1}. Stufe. ${begruendung} ${buchstabe}${dur}`;
}

function lueckeAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const t = mollTonart(z, stufe);
  const toene = tonleiterDM(t, 4);
  const k = lueckeIndex(z, toene, MOLL_STUFEN[stufe]);
  const ziel = toene[k];
  const richtigText = nm(ziel);
  const dur = [2, 5, 6].includes(k) ? durTonAn(t, k) : undefined;
  const vorn = toene[k - 1];
  // Derselbe Buchstabe mit falschem Vorzeichen: Der Hinweis nennt den Schritt, der damit entsteht. Enharmonisch gleiche Schreibweisen
  // (ais neben b) gibt es nicht, denn sie klingen wie die Lösung.
  const gleicherBuchstabe: Falsch[] = ([-1, 0, 1] as const)
    .filter((vz) => vz !== ziel.vz)
    .map((vz) => ({ stamm: ziel.stamm, vz, oktave: ziel.oktave }))
    .filter((x) => !ungebraeuchlichText(nm(x)) && !toene.some((o, i) => i !== k && i < 7 && midi(o) % 12 === midi(x) % 12))
    .map((x): Falsch => ({
      text: nm(x),
      hinweis: `Der Schritt von ${nm(vorn)} zu ${nm(x)} ${Math.abs(midi(x) - midi(vorn)) <= 2 ? "wäre" : "wären"} ${halbtoeneText(midi(x) - midi(vorn))}. Prüfe, ob das in diesem Schritt der Moll-Tonleiter stimmt.`,
      fehlercode: ziel.vz !== 0 && x.vz === 0 ? "vorzeichen-vergessen" : ziel.vz !== 0 && x.vz === -ziel.vz ? "vorzeichen-falsch" : "vorzeichen-zuviel",
    }));
  // Regel 3: Vom fehlenden Buchstaben stehen höchstens zwei Schreibweisen da (nie x, xes und xis zusammen, sonst wäre die Mitte richtig).
  // Dazu ein zweites Paar mit einem Buchstaben aus der Reihe, genauso gebaut: ein Ton ohne und einer mit Vorzeichen. So gibt es immer
  // zwei gleich gebaute Paare, und weder der gemeinsame Buchstabe noch das Vorzeichen verrät etwas. Am liebsten ist im zweiten Paar
  // der gleich klingende Name der Lösung (ges statt fis): Er klingt richtig, aber sein Buchstabe steht schon in der Reihe.
  const partner: Falsch | undefined = dur
    ? { text: nm(dur), hinweis: "Dieser Ton gehört zur Dur-Tonleiter, gefragt ist aber die natürliche Moll-Tonleiter. Prüfe den Schritt zum Ton davor.", fehlercode: "dur-ton-statt-moll" }
    : gleicherBuchstabe.length
      ? z.pick(gleicherBuchstabe)
      : undefined;
  // h und b sind für Kinder verschiedene Buchstaben: Steht b in der Reihe und h als Option (oder umgekehrt), sagt der Hinweis das ausdrücklich
  const bInReihe = toene.some((o, i) => i !== k && o.stamm === "h" && o.vz === -1);
  const schonDaText = (x: Ton) =>
    x.stamm === "h" && x.vz === 0 && bInReihe
      ? "In der Reihe steht b, das ist ein erniedrigtes h. Der Buchstabe h ist also schon vergeben, und jeder Buchstabe kommt nur einmal vor."
      : x.stamm === "h" && x.vz === -1 && !bInReihe
        ? "b ist ein erniedrigtes h, und h steht schon in der Reihe. Eine Tonleiter braucht jeden Buchstaben nur einmal."
        : "Dieser Buchstabe steht schon in der Reihe. Eine Tonleiter braucht jeden Buchstaben nur einmal.";
  const schonDa = (x: Ton, code = "buchstabe-doppelt"): Falsch => ({ text: nm(x), hinweis: schonDaText(x), fehlercode: code });
  const klingtWieZiel = (x: Ton) => midi(x) % 12 === midi(ziel) % 12;
  const paare: { paar: Ton[]; enh: boolean }[] = [];
  for (const o of z.mischen(toene.slice(0, 7))) {
    if (o.stamm === ziel.stamm) continue;
    const andere = (o.vz === 0 ? ([-1, 1] as const) : ([0] as const))
      .map((vz): Ton => ({ stamm: o.stamm, vz, oktave: o.oktave }))
      .filter((x) => !ungebraeuchlichText(nm(x)));
    for (const x of andere) paare.push({ paar: z.mischen([o, x]), enh: klingtWieZiel(x) });
  }
  paare.sort((p, q) => Number(q.enh) - Number(p.enh));
  const paar = paare[0]?.paar ?? [];
  const zweitesPaar = paare.find((p) => p.paar[0].stamm !== paar[0]?.stamm)?.paar ?? [];
  const alsFalsch = (x: Ton) => schonDa(x, klingtWieZiel(x) ? "schreibweise-falsch" : "buchstabe-doppelt");
  // Ohne Partner (kommt praktisch nicht vor) zwei Paare aus der Reihe: Dann steht die Lösung allein, aber auch kein Paar verrät sie
  const falsche = waehle(richtigText, partner ? [partner, ...paar.map(alsFalsch)] : [...paar.map(alsFalsch), zweitesPaar[0] && alsFalsch(zweitesPaar[0])], zweitesPaar.map(alsFalsch));
  const { optionen, richtig } = mischeOptionen(z, { text: richtigText }, falsche);
  return {
    id: FEHLT_ID,
    seed,
    format: "S",
    ...kopf(ORT_BILDEN),
    titel: "Die Lücke in der natürlichen Moll-Tonleiter",
    auftrag: `Welcher Ton fehlt in der natürlichen ${t.name}-Tonleiter?`,
    tipps: [
      "Jeder Buchstabe kommt in einer Tonleiter genau einmal vor. Welcher Buchstabe fehlt in der Reihe?",
      "Prüfe dann den Schritt vom Ton davor zum gesuchten Ton: Ganzton oder Halbton? In Moll liegen die Halbtonschritte zwischen Stufe 2 und 3 sowie zwischen Stufe 5 und 6.",
      // nennt weder Buchstaben noch Ton: Der Buchstabe ließe von vier Optionen nur noch zwei übrig
      `Der Schritt vom Ton davor zum gesuchten Ton ist ${schrittWort(MOLL_SCHRITTE[k - 1])}. Prüfe beim fehlenden Buchstaben, ob er dafür ein Vorzeichen braucht.`,
    ],
    erklaerung: lueckeErklaerung(toene, k),
    reiz: { art: "text", text: toene.map((x, i) => (i === k ? "?" : nm(x))).join(" ") },
    optionen,
    richtig,
  };
}

/**
 * Rückmeldung zu jeder falschen Taste: Sie nennt den Abstand der getippten Taste vom Bezug (Grundton oder Taste davor) und stellt die
 * Frage nach dem richtigen Abstand, ohne ihn zu verraten. Die Dur-Taste der Stufe 3, 6 oder 7 bekommt ihren eigenen Hinweis.
 */
function tastenHinweise(von: number, bis: number, ziel: number, vorgabe: readonly number[], bezug: number, bezugName: string, stufe: number, dur?: number, zwischen?: { unten: number; oben: number }, leiter?: { name: string; klassen: ReadonlySet<number> }): FalschTaste[] {
  const aus: FalschTaste[] = [];
  for (let m = von; m <= bis; m++) {
    if (m === ziel || vorgabe.includes(m)) continue;
    if (m === dur) {
      aus.push({ taste: m, fehlercode: "dur-ton-statt-moll", hinweis: "Das ist die Taste der Dur-Tonleiter, gefragt ist aber die natürliche Moll-Tonleiter. Prüfe den Schritt von der Taste davor." });
      continue;
    }
    if (zwischen && (m < zwischen.unten || m > zwischen.oben)) {
      aus.push({ taste: m, fehlercode: "richtung-falsch", hinweis: "Diese Taste liegt nicht zwischen den beiden markierten Tasten. Die gesuchte Taste liegt dazwischen." });
      continue;
    }
    if (leiter && leiter.klassen.has(((m % 12) + 12) % 12)) {
      aus.push({ taste: m, fehlercode: "stufe-verwechselt", hinweis: `Diese Taste gehört zur natürlichen ${leiter.name}-Tonleiter, ist aber nicht die ${stufe}. Stufe. Zähle die Stufen vom Grundton aus aufwärts ab.` });
      continue;
    }
    const d = m - bezug;
    const wo = d > 0 ? `${halbtoeneAkk(d)} über ${bezugName}` : d < 0 ? `${halbtoeneAkk(-d)} unter ${bezugName}` : bezugName;
    aus.push({
      taste: m,
      fehlercode: d < 0 ? "richtung-falsch" : "falsch-gerechnet",
      hinweis:
        d <= 0
          ? `Diese Taste liegt ${wo}. Die Stufen einer Tonleiter zählen vom Grundton aus aufwärts.`
          : bezugName.includes("davor")
            ? `Diese Taste liegt ${wo}. Prüfe, ob der Schritt von der markierten Taste zur ${zwischen ? "gesuchten Taste" : `${stufe}. Stufe`} ein Ganzton oder ein Halbton ist.`
            : `Diese Taste liegt ${wo}. Prüfe, wie viele Halbtöne die Schritte bis zur ${stufe}. Stufe zusammen haben.`,
    });
  }
  return aus;
}

const TASTE_ID = "mu6-moll-taste";

/** Tastenbereich: beginnt `versatz` Halbtöne unter dem Grundton, endet auf der kleinsten weißen Taste ab Grundton plus 12 */
function mollBereich(grund: number, ziel: number, z: Zufall): { von: number; bis: number } {
  const bis = weissAuf(grund + 12);
  const wunsch = z.int(0, 2);
  for (const v of [wunsch, 1, 0]) {
    const von = weissAb(grund - v);
    // die Tonhöhenklasse des Ziels kommt im Bereich genau einmal vor (Stufe 7 liegt zwölf Halbtöne über dem Ton unter dem Grundton)
    let n = 0;
    for (let m = von; m <= bis; m++) if (((m - ziel) % 12 + 12) % 12 === 0) n++;
    if (n === 1) return { von, bis };
  }
  return { von: weissAb(grund), bis };
}

function tasteAufgabe(seed: number, stufe: Level): AufgabeK {
  const z = zufall(seed);
  // Stufe 1 mit g-Moll: Mit nur a-, e- und d-Moll lägen die Lücken fast immer auf weißen Tasten zwischen zwei Ganztonschritten
  const t = mollTonartBreit(z, stufe);
  const toene = tonleiterDM(t, z.pick([3, 4]));
  const k = lueckeIndex(z, toene, stufe === 1 ? [...M1, "g-Moll"] : MOLL_STUFEN[stufe]);
  const ziel = toene[k];
  const grund = midi(toene[0]);
  const { von, bis } = mollBereich(grund, midi(ziel), z);
  const davor = midi(toene[k - 1]);
  const danach = k < 6 ? midi(toene[k + 1]) : undefined;
  // Stufe 1 mit Nachbarn: Nur die beiden Nachbartöne sind markiert, damit zwischen ihnen genau eine Taste der Tonleiter fehlt
  const vorgabe = [...new Set(stufe === 1 ? (danach !== undefined ? [davor, danach] : [grund, davor]) : stufe === 2 ? [grund, davor] : [grund])];
  const schritt = schrittWort(MOLL_SCHRITTE[k - 1]);
  const zwischen = stufe === 1 && danach !== undefined;
  const dur = [2, 5, 6].includes(k) ? midi(ziel) + 1 : undefined;
  const abstand = midi(ziel) - grund;
  return {
    id: TASTE_ID,
    seed,
    format: "K",
    ...kopf(ORT_BILDEN),
    titel: "Die fehlende Taste der natürlichen Moll-Tonleiter",
    auftrag: zwischen
      ? `Eine Taste der natürlichen ${t.name}-Tonleiter fehlt zwischen den markierten Tasten. Tippe sie.`
      : stufe === 3
        ? `Tippe die ${k + 1}. Stufe der natürlichen ${t.name}-Tonleiter. Der Grundton ist markiert.`
        : `Tippe die ${k + 1}. Stufe der natürlichen ${t.name}-Tonleiter. Die Taste davor ist markiert.`,
    tipps: [
      zwischen ? "Die beiden markierten Tasten gehören zur Tonleiter, und zwischen ihnen liegt genau ein weiterer Ton der Tonleiter." : "Schau auf die Tonart im Auftrag. Welche Taste ist der Grundton?",
      `Die Schritte einer Moll-Tonleiter sind\n${SCHRITTE_ZEILE}\nPrüfe, wie weit die gesuchte Taste ${zwischen ? "von der unteren markierten Taste" : "vom Grundton oder von der Taste davor"} entfernt ist.`,
      stufe === 3
        ? `Die gesuchte Taste ist die ${k + 1}. Stufe. Sie liegt ${zahlWort(abstand)} Halbtöne über dem Grundton. Schwarze Tasten zählen mit.`
        : `Die gesuchte Taste ist die ${k + 1}. Stufe. Sie liegt ${MOLL_SCHRITTE[k - 1] === 1 ? "einen Halbton" : "einen Ganzton"} über der Taste davor. Schwarze Tasten zählen mit.`,
    ],
    erklaerung: `Die fehlende Taste ist ${nm(ziel)}, die ${k + 1}. Stufe. Von ${nm(toene[k - 1])} zu ${nm(ziel)} ist es ${schritt}.${
      ziel.vz !== 0 ? ` Man schreibt ${nm(ziel)}, weil in der Tonleiter jeder Buchstabe genau einmal vorkommt.` : ""
    }`,
    reiz: { art: "text", text: t.name },
    von,
    bis,
    ziel: midi(ziel),
    zielTon: ziel,
    falsch: tastenHinweise(von, bis, midi(ziel), vorgabe, stufe === 3 ? grund : davor, stufe === 3 ? "dem Grundton" : "der markierten Taste davor", k + 1, dur, zwischen && danach !== undefined ? { unten: davor, oben: danach } : undefined, { name: t.name, klassen: new Set(toene.map((x) => midi(x) % 12)) }),
    vorgabe,
    namen: namenWeiss(grund),
    hinweis: stufe === 3 ? "Das ist eine andere Taste. Prüfe die Schritte vom Grundton bis zu dieser Stufe." : "Das ist eine andere Taste. Prüfe den Schritt von der markierten Taste davor: Ganzton oder Halbton?",
  };
}

const PRUEFEN_ID = "mu6-moll-pruefen";

interface Variante {
  toene: Ton[];
  hinweis: string;
  fehlercode: string;
  gruppe: "dur" | "einfach" | "doppelt";
}

/** Formal saubere Folge: nur Kreuze oder nur b, keine ungebräuchlichen Namen (Buchstaben und Reihenfolge bleiben beim Bauen gleich) */
const sauber = (ts: readonly Ton[]) => !(ts.some((x) => x.vz === 1) && ts.some((x) => x.vz === -1)) && ts.every((x) => !ungebraeuchlichText(nm(x)));

function pruefenAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const t = tonartDM(z.pick(PRUEFEN_STUFEN[stufe]));
  // Gleicher Seed, andere Stufe: andere Auswahl der Ablenker
  for (let i = 1; i < stufe; i++) z.next();
  const toene = tonleiterDM(t, 4);
  const text = (ts: readonly Ton[]) => tonText(ts);
  // Ein falsches Vorzeichen ändert immer zwei Schritte (den davor und den danach). Darum nennt der Hinweis den Ton, nicht den Schritt.
  const PRUEFE = "Prüfe die Schritte von Stufe 1 nach oben: Wo passt die Größe nicht?";
  const EINZELN: Record<string, string> = {
    "vorzeichen-vergessen": "Hier fehlt einem Ton sein Vorzeichen.",
    "vorzeichen-zuviel": "Hier hat ein Ton ein Vorzeichen zu viel.",
    "dur-ton-statt-moll": "Ein Ton steht hier so hoch wie in Dur.",
  };
  const einzelHinweis = (code: string) => `${EINZELN[code]} ${PRUEFE}`;
  const doppelHinweis = (c1: string, c2: string) =>
    `${c1 === c2 && c1 === "vorzeichen-vergessen" ? "Hier fehlt zwei Tönen ihr Vorzeichen." : c1 === c2 && c1 === "vorzeichen-zuviel" ? "Hier haben zwei Töne ein Vorzeichen zu viel." : c1 === c2 ? "Zwei Töne stehen hier so hoch wie in Dur." : "Zwei Töne haben hier das falsche Vorzeichen."} ${PRUEFE}`;
  // Regel 3: Jeder Ablenker ist formal sauber (nur eine Art Vorzeichen, jeder Buchstabe einmal, richtige Reihenfolge). Der Fehler
  // steckt nur in einem Vorzeichen: eines fehlt, ist zu viel oder macht Stufe 3 zur Dur-Stufe. Stufe 1 bleibt (sonst stimmt schon der
  // Anfangston nicht). Stufe 7 wird nie erhöht (harmonisches Moll), Stufe 6 nur allein (das ist in keiner Moll-Form richtig, melodisches
  // Moll erhöht 6 und 7 zusammen). Ohne die erhöhte Stufe 6 hätte die Lösung in d-Moll als einzige nur ein b.
  const einzeln: { i: number; neu: Ton; code: string }[] = [];
  for (let i = 1; i <= 6; i++) {
    for (const d of [1, -1] as const) {
      const vz = toene[i].vz + d;
      if (vz < -1 || vz > 1 || (d === 1 && i === 6)) continue;
      const neu: Ton = { ...toene[i], vz: vz as Ton["vz"] };
      if (ungebraeuchlichText(nm(neu)) || tonartAusTon(neu, "dur") === undefined) continue;
      const code = (i === 2 || i === 5) && d === 1 ? "dur-ton-statt-moll" : vz === 0 ? "vorzeichen-vergessen" : "vorzeichen-zuviel";
      einzeln.push({ i, neu, code });
    }
  }
  const mit = (aend: readonly { i: number; neu: Ton }[]) => toene.map((x, k) => aend.find((a) => a.i === k)?.neu ?? x);
  const pool: Variante[] = [];
  const dur = gleichnamigeDurToene(t);
  if (dur && dur.every((x) => tonartAusTon(x, "dur")) && sauber(dur)) {
    pool.push({ toene: dur, hinweis: "Das ist die Dur-Tonleiter mit demselben Grundton. Prüfe den Abstand von Stufe 1 zu Stufe 3.", fehlercode: "dur-statt-moll", gruppe: "dur" });
  }
  for (const e of einzeln) {
    const v = mit([e]);
    if (sauber(v)) pool.push({ toene: v, hinweis: einzelHinweis(e.code), fehlercode: e.code, gruppe: "einfach" });
  }
  // Ablenker mit zwei Fehlern: So ist die Lösung nicht die Folge, die allen anderen am ähnlichsten sieht
  for (const [n, e] of einzeln.entries()) {
    for (const f of einzeln.slice(n + 1)) {
      if (e.i === f.i) continue;
      const v = mit([e, f]);
      if (sauber(v)) pool.push({ toene: v, hinweis: doppelHinweis(e.code, f.code), fehlercode: e.code, gruppe: "doppelt" });
    }
  }
  const richtigText = text(toene);
  // Abstand zweier Folgen: Zahl der Stellen mit anderem Ton
  const abstand = (a: readonly Ton[], b: readonly Ton[]) => a.filter((x, k) => nm(x) !== nm(b[k])).length;
  const art = (ts: readonly Ton[]) => `${ts.some((x) => x.vz === 1)}${ts.some((x) => x.vz === -1)}`;
  const passt = (wahl: Variante[], streng: boolean) => {
    const alle = [toene, ...wahl.map((v) => v.toene)];
    const summe = alle.map((a) => alle.reduce((s2, b) => s2 + abstand(a, b), 0));
    const laenge = alle.map((a) => text(a).length);
    // Die Lösung ist nie die Mitte aller Folgen, nie allein die kürzeste oder längste, und ihre Art Vorzeichen teilt ein Ablenker
    const mitte = summe.slice(1).some((x) => x <= summe[0]);
    const kurz = laenge.slice(1).some((x) => x <= laenge[0]);
    const lang = laenge.slice(1).some((x) => x >= laenge[0]);
    return mitte && wahl.some((v) => art(v.toene) === art(toene)) && wahl.filter((v) => v.gruppe === "dur").length <= 1 && (!streng || (kurz && lang));
  };
  let wahl: Variante[] = [];
  for (let versuch = 0; versuch < 400; versuch++) {
    const gesehen = new Set([richtigText]);
    const kandidat: Variante[] = [];
    for (const v of z.mischen(pool)) {
      if (kandidat.length === 3) break;
      if (gesehen.has(text(v.toene))) continue;
      gesehen.add(text(v.toene));
      kandidat.push(v);
    }
    if (kandidat.length < 3) continue;
    if (!wahl.length || passt(kandidat, false)) wahl = kandidat;
    if (passt(kandidat, versuch < 300)) break;
  }
  const falsche: Falsch[] = wahl.map((v) => ({ text: text(v.toene), hinweis: v.hinweis, fehlercode: v.fehlercode }));
  const { optionen, richtig } = mischeOptionen(z, { text: richtigText }, falsche);
  const namen = vzNamen(t);
  return {
    id: PRUEFEN_ID,
    seed,
    format: "S",
    ...kopf(ORT_BILDEN),
    titel: "Welche Tonfolge ist natürliches Moll?",
    auftrag: `Welche Tonfolge ist die natürliche ${t.name}-Tonleiter?`,
    tipps: [
      `Die Schritte der natürlichen Moll-Tonleiter sind\n${SCHRITTE_ZEILE}`,
      "Prüfe in jeder Folge die Schritte von Stufe 1 aus. Halbtonschritte gibt es in Moll nur zwischen Stufe 2 und 3 sowie zwischen Stufe 5 und 6.",
      t.anzahl === 0
        ? "Hier braucht kein Ton ein Vorzeichen. Prüfe, welche Folge ohne Vorzeichen auskommt."
        : "Prüfe, welche Töne ein Vorzeichen brauchen, damit die Halbtonschritte an diesen Stellen stimmen. Zähle in jeder Folge die Töne mit Vorzeichen.",
    ],
    erklaerung:
      t.anzahl === 0
        ? `Richtig ist\n${richtigText}\n${t.name} braucht kein Vorzeichen. Die Halbtonschritte h zu c und e zu f liegen von selbst an der richtigen Stelle.`
        : `Richtig ist\n${richtigText}\n${liste(namen)} ${namen.length === 1 ? "sorgt" : "sorgen"} dafür, dass die Halbtonschritte zwischen Stufe 2 und 3 sowie zwischen Stufe 5 und 6 liegen. Jeder Buchstabe kommt genau einmal vor.`,
    optionen,
    richtig,
  };
}

const NOTE_SETZEN_ID = "mu6-moll-note-setzen";

function noteSetzenAufgabe(seed: number, stufe: Level): AufgabeN {
  const z = zufall(seed);
  const t = mollTonart(z, stufe);
  const schluessel: Schluessel = stufe === 3 ? z.pick(["violin", "bass"] as const) : "violin";
  const { toene } = stufe === 1 ? { toene: tonleiterDM(t, 4) } : lageToene(z, t, schluessel);
  const k = stufe === 3 ? z.int(1, 7) : z.int(1, 6);
  const ziel = toene[k];
  const mitGrundton = stufe >= 2;
  const dur = [2, 5, 6].includes(k) ? durTonAn(t, k) : undefined;
  const anders = ziel.vz !== 0 ? enharmonisch(ziel) : undefined;
  const falsch: FalschTon[] = [];
  if (dur) {
    falsch.push({
      ton: { stamm: dur.stamm, oktave: ziel.oktave, vz: dur.vz },
      fehlercode: "dur-ton-statt-moll",
      hinweis: "Das wäre der Ton der gleichnamigen Dur-Tonleiter, gefragt ist aber die natürliche Moll-Tonleiter. Prüfe den Schritt vom Ton davor.",
    });
  }
  if (anders) {
    falsch.push({ ton: anders, fehlercode: "schreibweise-falsch", hinweis: "Das ist dieselbe Taste, aber anders geschrieben. Prüfe, ob jeder Buchstabe genau einmal in der Reihe vorkommt." });
  }
  // Der Buchstabe stimmt, das Vorzeichen nicht: der Hinweis nennt den Schritt, der damit entsteht
  const vornTon = toene[k - 1];
  for (const vz of [-1, 0, 1] as const) {
    if (vz === ziel.vz) continue;
    const x: Ton = { stamm: ziel.stamm, oktave: ziel.oktave, vz };
    if (ungebraeuchlichText(nm(x)) || (dur && dur.stamm === x.stamm && dur.vz === x.vz)) continue;
    falsch.push({
      ton: x,
      fehlercode: vz === 0 ? "vorzeichen-vergessen" : ziel.vz !== 0 ? "vorzeichen-falsch" : "vorzeichen-zuviel",
      hinweis: `Der Buchstabe stimmt, aber von ${nm(vornTon)} zu ${nm(x)} ${esIst(midi(x) - midi(vornTon))} ${halbtoeneText(midi(x) - midi(vornTon))}. Prüfe, ob das in diesem Schritt der Moll-Tonleiter stimmt.`,
    });
  }
  // der Ton der Stufe davor
  falsch.push({ ton: vornTon, fehlercode: "stufe-verwechselt", hinweis: `Das ist die ${k}. Stufe. Gesucht ist die ${k + 1}. Stufe, die eine Stufe höher liegt.` });
  const pos = positionVon(ziel, schluessel);
  const vorn = nm(toene[k - 1]);
  const vzWort = ziel.vz === 1 ? "das Kreuz" : "das b-Zeichen";
  return {
    id: NOTE_SETZEN_ID,
    seed,
    format: "N",
    ...kopf(ORT_BILDEN),
    titel: "Eine Stufe der natürlichen Moll-Tonleiter setzen",
    auftrag: mitGrundton
      ? `Setze die ${k + 1}. Stufe der natürlichen ${t.name}-Tonleiter ins Notensystem, von der gezeigten Note aus nach oben.`
      : `Setze die ${k + 1}. Stufe der natürlichen ${t.name}-Tonleiter ins Notensystem. Die Oktave ist egal.`,
    tipps: [
      "Schreibe dir zuerst die Tonleiter als Buchstabenreihe auf. Jeder Buchstabe kommt genau einmal vor.",
      `Prüfe jeden Schritt.\n${SCHRITTE_ZEILE}\nSetze die Note dann an die Stelle des Buchstabens im System.`,
      ziel.stamm === "h" && ziel.vz === -1
        ? `Die gesuchte Stufe ist die ${k + 1}. Stufe, ihr Stammton ist h. Mit einem b davor heißt er b. Prüfe, ob der Ton ein Vorzeichen braucht, damit der Schritt vom Ton davor stimmt.`
        : `Die gesuchte Stufe ist die ${k + 1}. Stufe, ihr Buchstabe ist ${ziel.stamm}. Prüfe, ob der Ton ein Vorzeichen braucht, damit der Schritt vom Ton davor stimmt.`,
    ],
    erklaerung:
      ziel.vz === 0
        ? `Die ${k + 1}. Stufe von ${t.name} ist ${nm(ziel)}. Die Note steht ${lageText(pos)}. Von ${vorn} zu ${nm(ziel)} ist es ${schrittWort(MOLL_SCHRITTE[k - 1])}.`
        : `Die ${k + 1}. Stufe von ${t.name} ist ${nm(ziel)}. Der Stammton ${ziel.stamm} steht ${lageText(pos)}, davor steht ${vzWort}. Von ${vorn} zu ${nm(ziel)} ist es ${schrittWort(MOLL_SCHRITTE[k - 1])}.`,
    schluessel,
    ziel,
    nurName: stufe === 1,
    vorzeichen: true,
    ...(mitGrundton ? { gegeben: [toene[0]] } : {}),
    ...(falsch.length ? { falsch } : {}),
    hinweis: "Das ist eine andere Note. Schreibe dir die Tonleiter als Buchstabenreihe auf und prüfe jeden Schritt.",
  };
}

// ---------------------------------------------------------------- 4.3 Paralleltonarten

const PARALLEL_ID = "mu6-paralleltonart";

/** Ablenker zu „Welche Tonart ist die Paralleltonart?“: gegeben ist `t`, gesucht die Paralleltonart `p` */
function parallelAblenker(t: TonartDM, mitDritte: boolean): { gleichnamig?: Falsch; rest: Falsch[] } {
  const p = paralleltonart(t);
  const g = p.geschlecht;
  const grund = { stamm: t.grundton.stamm, oktave: 4, vz: t.grundton.vz };
  const gleichnamig: Falsch = { text: tonartText(nm(grund), g), hinweis: "Gleicher Grundton heißt nicht gleiche Vorzeichen. Paralleltonarten haben dieselben Vorzeichen.", fehlercode: "gleichnamig-statt-parallel" };
  const rest: Falsch[] = [];
  if (t.geschlecht === "dur" && mitDritte) {
    const dritte = tonleiterDM(t, 4)[2];
    rest.push({ text: tonartText(nm(dritte), "moll"), hinweis: "Du hast die 3. Stufe genommen. Prüfe, auf welcher Stufe die Paralleltonart beginnt.", fehlercode: "dritte-stufe-statt-sechste" });
  }
  if (t.geschlecht === "moll") {
    const tief = tonartAusTonBis5(nachStufen(grund, -2, -4), "dur");
    if (tief) rest.push({ text: tief, hinweis: "Die Dur-Paralleltonart liegt über der Moll-Tonart, nicht darunter.", fehlercode: "terz-richtung-falsch" });
  }
  const andere = ALLE_TONARTEN_BIS_5.find((x) => x.geschlecht === g && x.art !== "keine" && x.art !== t.art && x.anzahl === t.anzahl);
  if (andere && t.art !== "keine") {
    rest.push({
      text: andere.name,
      hinweis: `Diese Tonart hat ${artNomen(andere.art)}, ${t.name} hat ${artNomen(t.art)}. Gleiche Vorzeichen heißt gleiche Art und gleiche Anzahl.`,
      fehlercode: "kreuz-b-verwechselt",
    });
  }
  for (const nachbar of [quinteTiefer(t), quinteHoeher(t)]) {
    if (nachbar) rest.push({ text: paralleltonart(nachbar).name, hinweis: "Diese Tonart hat nicht gleich viele Vorzeichen. Zähle noch einmal.", fehlercode: "anzahl-falsch" });
  }
  // Regel 3: Tonarten einen Buchstaben neben der Lösung, auf beiden Seiten. Sonst stünden alle Ablenker auf einer Seite der Lösung im
  // Tonalphabet (F-Dur: f-, g-, a-Moll und d-Moll), und die Lösung wäre der Ausreißer.
  const ab = g === "moll" ? "abwärts" : "aufwärts";
  for (const d of [-1, 1]) {
    const x = tonartMitBuchstabe(p, buchstabeVon(p.name) + d);
    if (!x) continue;
    const zuWeit = (d === -1) === (g === "moll");
    rest.push({
      text: x.name,
      hinweis: `Du bist ${zuWeit ? "zu weit" : "nicht weit genug"} ${ab} gegangen. Zähle die Halbtöne vom Grundton noch einmal.`,
      fehlercode: "halbtoene-falsch-gezaehlt",
    });
  }
  return { gleichnamig, rest };
}

const ALPHABET = ["c", "d", "e", "f", "g", "a", "h"];
/** Platz des Grundbuchstabens im Tonalphabet (B-Dur und b-Moll stehen beim h) */
const buchstabeVon = (name: string) => ALPHABET.indexOf(name[0].toLowerCase() === "b" ? "h" : name[0].toLowerCase());
/** Abstand zweier Buchstaben im Tonalphabet als Kreis (h und c sind Nachbarn) */
const buchstabenAbstand = (a: number, b: number) => Math.min((((a - b) % 7) + 7) % 7, (((b - a) % 7) + 7) % 7);
/** Tonart im Geschlecht von `p` mit Grundbuchstabe `i`: am liebsten mit demselben Vorzeichen am Grundton wie `p`, sonst ohne */
function tonartMitBuchstabe(p: TonartDM, i: number): TonartDM | undefined {
  const stamm = ALPHABET[((i % 7) + 7) % 7];
  const kand = ALLE_TONARTEN_BIS_5.filter((x) => x.geschlecht === p.geschlecht && x.grundton.stamm === stamm);
  return kand.find((x) => x.grundton.vz === p.grundton.vz) ?? kand.find((x) => x.grundton.vz === 0) ?? kand[0];
}
/** Option, deren Buchstabe im Mittel am weitesten von den anderen weg liegt; undefined bei Gleichstand */
function ausreisser(texte: readonly string[]): string | undefined {
  const b = texte.map(buchstabeVon);
  const summe = b.map((x) => b.reduce((s, y) => s + buchstabenAbstand(x, y), 0));
  const max = Math.max(...summe);
  return summe.filter((x) => x === max).length === 1 ? texte[summe.indexOf(max)] : undefined;
}

function vzSatz(t: TonartDM): string {
  return t.anzahl === 0 ? "keine Vorzeichen" : `${t.anzahl === 1 ? "dasselbe Vorzeichen" : "dieselben Vorzeichen"} (${liste(vzNamen(t))})`;
}

function parallelAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const duren = DUR_PAARE[stufe].map(tonartDM);
  const form = z.next() < (stufe === 1 ? 0.5 : 0.34) ? "d" : z.pick(["a", "b"]);
  const dur = z.pick(duren);
  const geschlechtGegeben = z.next() < 0.5 ? "dur" : "moll";
  const t = form === "a" ? dur : form === "b" ? paralleltonart(dur) : geschlechtGegeben === "dur" ? dur : paralleltonart(dur);
  const p = paralleltonart(t);
  const scale = tonleiterDM(t, 4);
  const mitDritte = t.geschlecht === "dur" && (form === "a" || form === "d");
  const { gleichnamig, rest } = parallelAblenker(t, mitDritte);
  // Regel 3: Unter den Dreiergruppen mit der gleichnamigen Tonart nur solche, in denen die Lösung nicht allein am Rand des Tonalphabets steht
  const kand = waehle(p.name, z.mischen(rest), [], 99);
  const gruppen: Falsch[][] = [];
  for (let i = 0; i < kand.length; i++) for (let j = i + 1; j < kand.length; j++) {
    const g3 = waehle(p.name, [gleichnamig, kand[i], kand[j]]);
    if (g3.length === 3 && ausreisser([p.name, ...g3.map((f) => f.text)]) !== p.name) gruppen.push(g3);
  }
  const falsche = gruppen.length ? z.pick(gruppen) : waehle(p.name, [gleichnamig, ...kand]);
  const { optionen, richtig } = mischeOptionen(z, { text: p.name }, falsche);
  const dm = t.geschlecht === "dur" ? { gegeben: "Dur", gesucht: "Moll" } : { gegeben: "Moll", gesucht: "Dur" };
  const sechste = tonleiterDM(dur, 4)[5];
  const dritte = tonleiterDM(paralleltonart(dur), 4)[2];
  const auftrag =
    form === "d"
      ? `Welche ${dm.gesucht}-Tonart hat dieselben Töne?`
      : `Welche ${dm.gesucht}-Tonart ist die Paralleltonart von ${t.name}?`;
  const ton = t.geschlecht === "dur" ? { stufe: 6, name: nm(sechste), text: tonText(scale.slice(0, 7)) } : { stufe: 3, name: nm(dritte), text: tonText(scale.slice(0, 7)) };
  const lage = t.geschlecht === "dur" ? `${nm(sechste)} ist die 6. Stufe von ${t.name} und liegt drei Halbtöne unter ${nm(scale[0])}.` : `${nm(dritte)} ist die 3. Stufe von ${t.name} und liegt drei Halbtöne über ${nm(scale[0])}.`;
  const tipp3 =
    form === "d"
      ? `Die Tonleiter beginnt auf ${nm(scale[0])}. Die ${ton.stufe}. Stufe ist ${ton.name}.`
      : `${t.name} besteht aus diesen Tönen.\n${ton.text}\nDie ${ton.stufe}. Stufe ist ${ton.name}.`;
  return {
    id: PARALLEL_ID,
    seed,
    format: "S",
    ...kopf(ORT_PARALLEL),
    titel: "Dur und Moll mit denselben Vorzeichen",
    auftrag,
    ...(form === "d" ? { reiz: { art: "text" as const, text: tonText(scale) } } : {}),
    tipps: [
      "Paralleltonarten haben dieselben Vorzeichen und dieselben Töne, nur der Grundton ist ein anderer.",
      "Von Dur zur Moll-Paralleltonart gehst du drei Halbtöne abwärts (6. Stufe der Dur-Tonleiter). Von Moll zu Dur gehst du drei Halbtöne aufwärts (3. Stufe der Moll-Tonleiter).",
      tipp3,
    ],
    erklaerung: `${t.name} und ${p.name} haben ${vzSatz(t)} und dieselben Töne. ${lage} Solche Tonarten heißen Paralleltonarten.`,
    optionen,
    richtig,
  };
}

/** Rückmeldung zu jeder falschen Taste: Abstand und Richtung vom gegebenen Grundton, ohne die richtige Zahl zu nennen */
function parallelTastenHinweise(von: number, bis: number, ziel: number, grund: number, nachUnten: boolean, terzTaste: number, grundName: string): FalschTaste[] {
  const aus: FalschTaste[] = [];
  for (let m = von; m <= bis; m++) {
    if (m === ziel || m === grund) continue;
    const d = m - grund;
    const richtungFalsch = nachUnten ? d > 0 : d < 0;
    aus.push({
      taste: m,
      fehlercode: m === terzTaste ? (nachUnten ? "terz-richtung-falsch" : "terz-wie-dur") : richtungFalsch ? "richtung-falsch" : "halbtoene-falsch-gezaehlt",
      hinweis:
        m === terzTaste && nachUnten
          ? "Die Moll-Paralleltonart liegt unterhalb des Dur-Grundtons, nicht darüber."
          : richtungFalsch
            ? `Diese Taste liegt ${d > 0 ? "über" : "unter"} ${grundName}. Prüfe die Richtung: ${nachUnten ? "Von Dur nach Moll geht es abwärts." : "Von Moll nach Dur geht es aufwärts."}`
            : `Von ${grundName} bis zu dieser Taste ${Math.abs(d) <= 2 ? "ist" : "sind"} es ${halbtoeneText(Math.abs(d))}. Zähle noch einmal, wie weit die Paralleltonart entfernt liegt.`,
    });
  }
  return aus;
}

const PARALLEL_TASTE_ID = "mu6-parallel-taste";

function parallelTasteAufgabe(seed: number, stufe: Level): AufgabeK {
  const z = zufall(seed);
  const dur = tonartDM(z.pick(DUR_PAARE[stufe]));
  const t = z.next() < 0.5 ? dur : paralleltonart(dur);
  const p = paralleltonart(t);
  const mitNoten = stufe === 1;
  const schluessel: Schluessel = z.pick(["violin", "bass"] as const);
  const { toene } = mitNoten ? lageToene(z, t, schluessel) : { toene: tonleiterDM(t, z.pick([3, 4])) };
  const grund = midi(toene[0]);
  const nachUnten = t.geschlecht === "dur";
  const ziel = nachUnten ? grund - 3 : grund + 3;
  const lo = Math.min(grund, ziel);
  const hi = lo + 3;
  const bis = weissAuf(hi + 4);
  let von = weissAb(lo - 2);
  for (const v of [z.int(2, 5), 2, 3]) {
    const kandidat = weissAb(lo - v);
    let n = 0;
    for (let m = kandidat; m <= bis; m++) if (((m - ziel) % 12 + 12) % 12 === 0) n++;
    if (n === 1 && kandidat !== ziel) {
      von = kandidat;
      break;
    }
  }
  const falschTaste = nachUnten ? grund + 3 : grund + 4;
  const zielTon: Ton = { stamm: p.grundton.stamm, vz: p.grundton.vz, oktave: tonAusMidi(ziel).oktave };
  const zielName = nm(p.grundton);
  const reiz: Anzeige = mitNoten ? { art: "noten", schluessel, toene } : { art: "text", text: t.name };
  const richtung = nachUnten ? "abwärts" : "aufwärts";
  return {
    id: PARALLEL_TASTE_ID,
    seed,
    format: "K",
    ...kopf(ORT_PARALLEL),
    titel: "Der Grundton der Paralleltonart",
    auftrag: `Tippe den Grundton der Paralleltonart von ${t.name}.`,
    tipps: [
      "Paralleltonarten teilen sich alle Töne. Der Grundton der anderen Tonart ist einer dieser Töne.",
      "Von Dur nach Moll drei Halbtöne abwärts, von Moll nach Dur drei Halbtöne aufwärts. Schwarze Tasten zählen mit.",
      `Gehe von der Taste ${nm(t.grundton)} (Grundton) drei Tasten ${richtung}, schwarze Tasten zählen mit.`,
    ],
    erklaerung: `Die Paralleltonart von ${t.name} ist ${p.name}. ${zielName} liegt drei Halbtöne ${nachUnten ? "unter" : "über"} ${nm(t.grundton)}${nachUnten ? " und ist die 6. Stufe von " + t.name : " und ist die 3. Stufe von " + t.name}.${
      istSchwarz(ziel) ? ` Der Name ist ${zielName}, nicht ${nm(enharmonisch(zielTon) ?? zielTon)}, weil jeder Buchstabe in der Tonleiter genau einmal vorkommt. ${p.name} hat diese Töne:\n${tonText(tonleiterDM(p, 4).slice(0, 7))}` : ""
    }`,
    reiz,
    von,
    bis,
    ziel,
    zielTon,
    falsch: parallelTastenHinweise(von, bis, ziel, grund, nachUnten, falschTaste, nm(t.grundton)),
    vorgabe: [grund],
    namen: namenWeiss(grund),
    hinweis: "Zähle vom Grundton drei Halbtöne abwärts (Dur nach Moll) oder aufwärts (Moll nach Dur). Schwarze Tasten zählen mit.",
  };
}

const MOLL_VZ_ID = "mu6-moll-vorzeichen";

function mollVorzeichenAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const t = mollTonartBreit(z, stufe);
  const dur = paralleltonart(t);
  const n = t.anzahl;
  const eigene = reiheVon(t.art);
  const andereArt = t.art === "b" ? "kreuz" : "b";
  const andere = reiheVon(andereArt);
  const fragtVorzeichen = z.next() < 0.5;
  let auftrag: string;
  let reiz: Anzeige;
  let richtigText: string;
  let quellen: Falsch[];
  let tipp3: string;
  let erklaerung: string;
  if (fragtVorzeichen) {
    richtigText = vzListeText(vzNamen(t));
    const gleich = ALLE_TONARTEN_BIS_5.find((x) => x.geschlecht === "dur" && x.grundton.stamm === t.grundton.stamm && x.grundton.vz === t.grundton.vz);
    quellen = [];
    if (gleich && gleich.anzahl > 0 && gleich.anzahl <= 3) quellen.push({ text: vzListeText(vzNamen(gleich)), hinweis: "Das sind die Vorzeichen der gleichnamigen Dur-Tonart. Moll hat die Vorzeichen der Dur-Tonart, die drei Halbtöne höher beginnt.", fehlercode: "gleichnamig-statt-parallel" });
    if (n > 0) quellen.push({ text: "keine Vorzeichen", hinweis: "Nur a-Moll hat keine Vorzeichen. Bestimme die Dur-Tonart drei Halbtöne höher und lies dort die Vorzeichen ab.", fehlercode: "vorzeichen-vergessen" });
    if (n > 0) quellen.push({ text: liste(andere.slice(0, n)), hinweis: "Prüfe, ob diese Tonart Kreuze oder b hat.", fehlercode: "kreuz-b-verwechselt" });
    // Regel 2: Kein Hinweis zeigt auf „keine Vorzeichen“. Jeder nennt den Weg über die Dur-Paralleltonart.
    const ueberDur = `Bestimme zuerst die Dur-Tonart, die drei Halbtöne über ${nm(t.grundton)} beginnt, und lies dort die Vorzeichen ab.`;
    if (n === 0) quellen.push({ text: liste(andere.slice(0, 1)), hinweis: ueberDur, fehlercode: "anzahl-falsch" });
    const zahlen = n === 0 ? [1, 2] : [n - 1, n + 1, n + 2].filter((m) => m >= 1 && m <= 5);
    for (const m of zahlen) quellen.push({ text: liste(eigene.slice(0, m)), hinweis: n === 0 ? ueberDur : `Die Zahl stimmt nicht. ${ueberDur}`, fehlercode: "anzahl-falsch" });
    auftrag = "Welche Vorzeichen hat diese Tonart?";
    reiz = { art: "text", text: t.name };
    tipp3 = `${t.name} gehört zu ${dur.name}. ${n === 0 ? `${dur.name} hat keine Vorzeichen.` : `${dur.name} hat ${anzahlText(dur.art, n)}${n === 1 && dur.art === "b" ? "" : `, nämlich ${liste(vzNamen(dur))}`}.`}`;
    erklaerung =
      n === 0
        ? `${t.name} hat keine Vorzeichen. Die Paralleltonart ${dur.name} hat dieselben Töne.`
        : `${t.name} hat ${anzahlText(t.art, n)}${n === 1 && t.art === "b" ? "" : `, nämlich ${liste(vzNamen(t))}`}. Die Paralleltonart ${dur.name} hat dieselben Vorzeichen. Die ${artNomen(t.art) === "b" ? "b" : "Kreuze"} kommen immer in der Reihenfolge ${liste(eigene.slice(0, 5))} dazu.`;
  } else {
    richtigText = t.name;
    const andereT = ALLE_TONARTEN_BIS_5.find((x) => x.geschlecht === "moll" && x.art === andereArt && x.anzahl === n);
    const letzter = n > 0 ? vzNamen(t)[n - 1] : undefined;
    const sprung = letzter ? tonartAusTon(vzTon(letzter), "moll") : undefined;
    // Die Dur-Option kommt erst unten dazu (mitDurOption): Sie ist nicht immer die Paralleltonart der Lösung, sonst wäre die Lösung erratbar
    quellen = [];
    if (sprung && n > 0) {
      quellen.push({
        text: sprung,
        hinweis:
          t.art === "kreuz"
            ? "Das letzte Kreuz ist nicht der Grundton der Moll-Tonart. Bestimme erst die Dur-Tonart, ihr Grundton liegt einen Halbton über dem letzten Kreuz."
            : n === 1
              ? "Das b ist nicht der Grundton der Moll-Tonart. Bestimme erst die Dur-Tonart mit einem b und geh dann drei Halbtöne abwärts."
              : "Das letzte b ist nicht der Grundton der Moll-Tonart. Bestimme erst die Dur-Tonart, bei b ist ihr Grundton das vorletzte b.",
        fehlercode: t.art === "kreuz" ? "grundton-am-letzten-vorzeichen" : "grundton-falsch",
      });
    }
    if (andereT && n > 0) quellen.push({ text: andereT.name, hinweis: "Prüfe, ob diese Tonart Kreuze oder b hat.", fehlercode: "kreuz-b-verwechselt" });
    if (n === 0) {
      // Regel 3: Nicht beide Nachbarn d- und e-Moll, sonst stünde a-Moll immer in der Mitte der Kette. Zwei zufällige aus den
      // Tonarten bis zwei Vorzeichen: nur in einem von sechs Fällen liegt die Lösung zwischen zwei Ablenkern.
      const nah = MOLL_STUFEN[3].map(tonartDM).filter((x) => x.anzahl > 0 && x.anzahl <= 2);
      for (const x of z.auswahl(nah, 2)) quellen.push({ text: x.name, hinweis: "Diese Moll-Tonart hat Vorzeichen. Bestimme die Dur-Tonart ohne Vorzeichen und geh von ihrem Grundton drei Halbtöne abwärts.", fehlercode: "anzahl-falsch" });
    }
    // Füll-Optionen: Der Hinweis nennt Art oder Zahl der Vorzeichen dieser Tonart, nicht bloß „noch einmal zählen“
    const fuell = (x: TonartDM): Falsch => ({ text: x.name, hinweis: fuellHinweis(x, t, "Bestimme die Dur-Tonart zu den gezeigten Vorzeichen und geh drei Halbtöne abwärts.", true), fehlercode: x.art !== t.art && x.anzahl > 0 && n > 0 ? "kreuz-b-verwechselt" : "anzahl-falsch" });
    for (const nachbar of [quinteTiefer(t), quinteHoeher(t)]) if (nachbar) quellen.push(fuell(nachbar));
    for (const x of MOLL_STUFEN[3].map(tonartDM)) if (x.anzahl !== n) quellen.push(fuell(x));
    auftrag = "Welche Moll-Tonart hat diese Vorzeichen?";
    reiz = { art: "text", text: grossWort(vzBeschreibung(t, z.next() < 0.5)) };
    // Stufe 1 hat nur vier Tonarten: Die Vorzeichen stehen dort auch als Bild am Anfang eines Notensystems
    if (stufe === 1 && n > 0 && z.next() < 0.5) reiz = { art: "noten", schluessel: "violin", toene: [], vorzeichnung: { art: t.art === "b" ? "b" : "kreuz", anzahl: n } };
    tipp3 = n === 0 ? "Keine Vorzeichen gehören zu C-Dur. Die Moll-Paralleltonart beginnt drei Halbtöne tiefer." : `${grossWort(anzahlText(t.art, n))} ${n === 1 ? "gehört" : "gehören"} zu ${dur.name}. Die Moll-Paralleltonart beginnt drei Halbtöne tiefer.`;
    erklaerung =
      n === 0
        ? "Keine Vorzeichen gehören zu C-Dur und zu a-Moll. Gefragt war Moll. a-Moll beginnt drei Halbtöne unter c."
        : `${grossWort(anzahlText(t.art, n))}${n === 1 && t.art === "b" ? "" : ` (${liste(vzNamen(t))})`} ${n === 1 ? "gehört" : "gehören"} zu ${dur.name} und zu ${t.name}. Gefragt war Moll. ${t.name} beginnt drei Halbtöne unter ${nm(dur.grundton)}.`;
  }
  // Stufe 1: Der stärkste Ablenker bleibt, die übrigen wechseln, damit sich die Aufgaben nicht wiederholen
  // Bei der Frage nach den Vorzeichen bleibt eine Option derselben Art dabei, sonst wäre die Lösung die einzige mit Kreuz oder b
  if (stufe === 1) {
    const rest = z.mischen(quellen.slice(1));
    const gleicheArt = fragtVorzeichen && n > 0 ? rest.findIndex((q) => q.text.split(" ")[0] === eigene[0]) : -1;
    if (gleicheArt > 0) rest.unshift(...rest.splice(gleicheArt, 1));
    quellen = [quellen[0], ...rest];
  }
  const falsche = fragtVorzeichen ? waehle(richtigText, quellen) : mitDurOption(z, richtigText, waehle(richtigText, quellen, [], 2));
  const { optionen, richtig } = mischeOptionen(z, { text: richtigText }, falsche);
  return {
    id: MOLL_VZ_ID,
    seed,
    format: "S",
    ...kopf(ORT_PARALLEL),
    titel: "Moll-Tonarten und ihre Vorzeichen",
    auftrag,
    reiz,
    tipps: [
      "Überlege zuerst: Hat die Tonart Kreuze oder b?",
      "Moll hat dieselben Vorzeichen wie die Dur-Tonart, die drei Halbtöne höher beginnt (Paralleltonart). Bestimme erst die Dur-Tonart und lies dort die Vorzeichen ab.",
      tipp3,
    ],
    erklaerung,
    optionen,
    richtig,
  };
}

// ---------------------------------------------------------------- Einträge

export const JG6_4_EINTRAEGE: Katalogeintrag[] = [
  eintrag(ORT_AUFBAU, {
    id: "mu6-moll-schritt",
    format: "S",
    titel: "Wo liegen die Halbtonschritte?",
    beschreibung: "An einer notierten natürlichen Moll-Tonleiter die Stufen finden, zwischen denen die Halbtonschritte liegen.",
    stufen: { 1: `Noten oder Tasten von ${STUFEN_MOLL[1]}`, 2: STUFEN_MOLL[2], 3: STUFEN_MOLL[3] },
    generator: schrittAufgabe,
  }),
  eintrag(ORT_AUFBAU, {
    id: "mu6-moll-bauplan",
    format: "S",
    titel: "Der Bauplan von natürlichem Moll",
    beschreibung: "Den Bauplan der natürlichen Moll-Tonleiter anwenden, rechnen und von Dur unterscheiden.",
    stufen: { 1: "Schrittfolge, Halbtöne bis zu einer Stufe, ein Halbtonschritt in a-, e- und d-Moll.", 2: "Dazu h-Moll und g-Moll.", 3: "Dazu Vergleich mit Dur, fis-Moll und c-Moll." },
    generator: bauplanAufgabe,
  }),
  eintrag(ORT_AUFBAU, {
    id: "mu6-dur-oder-moll",
    format: "S",
    titel: "Dur oder Moll?",
    beschreibung: "An einer notierten Tonleiter erkennen, ob sie Dur oder natürliches Moll ist, und merken, wann man es nicht erkennen kann.",
    stufen: { 1: "Dur und Moll bis vier Vorzeichen, jeder Grundton in Dur und in Moll.", 2: "Dazu B-, H-Dur, h-, b-Moll, auch als Tasten, auch Ausschnitte mit Lücken.", 3: "Dazu Es-Dur, fis-Moll und verschieden lange Ausschnitte." },
    generator: durOderMollAufgabe,
  }),
  eintrag(ORT_BILDEN, {
    id: "mu6-moll-fehlender-ton",
    format: "S",
    titel: "Die Lücke in der natürlichen Moll-Tonleiter",
    beschreibung: "Den fehlenden Ton einer natürlichen Moll-Tonleiter mit der richtigen Schreibweise finden.",
    stufen: { 1: STUFEN_MOLL[1], 2: STUFEN_MOLL[2], 3: STUFEN_MOLL[3] },
    generator: lueckeAufgabe,
  }),
  eintrag(ORT_BILDEN, {
    id: "mu6-moll-taste",
    format: "K",
    titel: "Die fehlende Taste der natürlichen Moll-Tonleiter",
    beschreibung: "Die fehlende Taste einer natürlichen Moll-Tonleiter auf der Klaviatur tippen.",
    stufen: { 1: "Grundton und Nachbartasten der Lücke sind markiert.", 2: "Grundton und die Taste davor sind markiert.", 3: "Nur der Grundton ist markiert." },
    generator: tasteAufgabe,
  }),
  eintrag(ORT_BILDEN, {
    id: "mu6-moll-pruefen",
    format: "S",
    titel: "Welche Tonfolge ist natürliches Moll?",
    beschreibung: "Die richtig geschriebene natürliche Moll-Tonleiter unter ähnlichen Tonfolgen erkennen.",
    stufen: { 1: "a-, e-, d- und g-Moll.", 2: STUFEN_MOLL[2], 3: STUFEN_MOLL[3] },
    generator: pruefenAufgabe,
  }),
  eintrag(ORT_BILDEN, {
    id: "mu6-moll-note-setzen",
    format: "N",
    titel: "Eine Stufe der natürlichen Moll-Tonleiter setzen",
    beschreibung: "Eine Stufe einer natürlichen Moll-Tonleiter selbst ins Notensystem setzen.",
    stufen: { 1: "Nur Name und Vorzeichen zählen, ohne Vorgabe.", 2: "Die Oktave zählt, der Grundton ist gezeigt.", 3: "Auch Stufe 8, auch im Bassschlüssel." },
    generator: noteSetzenAufgabe,
  }),
  eintrag(ORT_PARALLEL, {
    id: "mu6-paralleltonart",
    format: "S",
    titel: "Dur und Moll mit denselben Vorzeichen",
    beschreibung: "Zu einer Dur-Tonart die Paralleltonart in Moll finden und umgekehrt.",
    stufen: { 1: "C-, G-, F-Dur mit a-, e-, d-Moll.", 2: "Dazu D-, B-Dur, h- und g-Moll.", 3: "Dazu A-, Es-Dur, fis- und c-Moll." },
    generator: parallelAufgabe,
  }),
  eintrag(ORT_PARALLEL, {
    id: "mu6-parallel-taste",
    format: "K",
    titel: "Der Grundton der Paralleltonart",
    beschreibung: "Den Grundton der Paralleltonart auf der Klaviatur tippen.",
    stufen: { 1: "Die Tonleiter ist als Noten gezeigt.", 2: "Nur die Tonart ist genannt, dazu D-, B-Dur, h- und g-Moll.", 3: "Dazu A-, Es-Dur, fis- und c-Moll." },
    generator: parallelTasteAufgabe,
  }),
  eintrag(ORT_PARALLEL, {
    id: "mu6-moll-vorzeichen",
    format: "S",
    titel: "Moll-Tonarten und ihre Vorzeichen",
    beschreibung: "Zu einer Moll-Tonart die Vorzeichen und zu Vorzeichen die Moll-Tonart finden.",
    stufen: { 1: "a-, e-, d- und g-Moll.", 2: STUFEN_MOLL[2], 3: STUFEN_MOLL[3] },
    generator: mollVorzeichenAufgabe,
  }),
];
