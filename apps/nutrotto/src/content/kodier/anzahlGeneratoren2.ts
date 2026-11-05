/**
 * BI4 „Wie viele Zahlen passen hinein?“, zweite Gruppe (Plan Binaerkodierung.md, Nr. 4 bis 7, P2):
 * bi4-zahlenbereich (B), bi4-passt-nicht (S), bi4-liste-fehler (F, Sequenz) und bi4-plus-eins (E, Schalterreihe).
 * Die Rechenhilfen (2 hoch n, Zahlschreibweise) stehen in anzahlHilfe.ts, die Rückmeldungen in anzahlHilfe2.ts.
 * Die Rahmen sprechen nur von Schaltern, Byte wird im Auftrag erklärt: Hex und Farbe kommen im Kapitel erst danach.
 */
import type { AufgabeB, AufgabeE, AufgabeF, AufgabeS } from "./aufgaben";
import type { Katalogeintrag } from "./katalog";
import { zufall, type Zufall } from "./zufall";
import { muster } from "./anzahlHilfe";
import { zuBasis } from "./zahlen";

const STATION = "Schalterreihe";
const ZAHLWORT: Record<number, string> = { 2: "zwei", 3: "drei", 4: "vier", 5: "fünf", 6: "sechs", 7: "sieben", 8: "acht" };
const stellenwerte = (n: number): number[] => Array.from({ length: n }, (_, i) => 2 ** (n - 1 - i));
/** Die Stellenwerte der Einsen als Summe: „4 + 1“ */
const summeText = (wert: number, n: number): string => stellenwerte(n).filter((w) => wert & w).join(" + ");

// ---------------------------------------------------------------------------------------------------------------------
// bi4-zahlenbereich (B): Von null bis zur größten Zahl

interface BereichRahmen {
  n: (z: Zufall) => number;
  /** „die Kette kann“ */
  ding: string;
  auftrag: (n: number) => string;
}

const BEREICH_RAHMEN: readonly BereichRahmen[] = [
  { n: (z) => z.int(3, 8), ding: "die Kette", auftrag: (n) => `Nutrottos Kette hat ${ZAHLWORT[n]} Schalter. Welche Zahlen kann sie zeigen?` },
  { n: () => 4, ding: "das Schloss", auftrag: () => "Nutrottos Zahlenschloss hat vier Schalter. Welche Zahlen kann es zeigen?" },
  { n: () => 8, ding: "der Speicher", auftrag: () => "Nutrottos Speicher hat acht Schalter. Acht Schalter zusammen heißen ein Byte. Welche Zahlen kann ein Byte zeigen?" },
];

function bi4Zahlenbereich(seed: number): AufgabeB {
  const z = zufall(seed);
  const r = z.next();
  const rahmen = r < 0.25 ? BEREICH_RAHMEN[1] : r < 0.5 ? BEREICH_RAHMEN[2] : BEREICH_RAHMEN[0];
  const n = rahmen.n(z);
  const anzahl = muster(n);
  const groesste = anzahl - 1;
  const woerter = ["eins kleiner", "eins größer", "gleich groß"];
  return {
    id: "bi4-zahlenbereich",
    seed,
    format: "B",
    station: STATION,
    kompetenz: "BI4",
    titel: "Von null bis zur größten Zahl",
    auftrag: `${rahmen.auftrag(n)} Tippe eine Lücke an und wähle die Antwort.`,
    tipps: [
      "Welche Zahl zeigen die Schalter, wenn alles aus ist?",
      `Die Stellenwerte bei ${ZAHLWORT[n]} Schaltern sind ${stellenwerte(n).join(", ")}. Was ergibt die Summe, wenn alle an sind?`,
      "Die 0 gehört dazu. Sie ist die erste Zahl, nicht die nullte. Zähle die Zahlen von 0 bis zur größten, ohne eine auszulassen.",
    ],
    erklaerung: `Alle ${ZAHLWORT[n]} Schalter an:\n${stellenwerte(n).join(" + ")} = ${groesste}\nDie 0 zählt mit, deshalb ist die Anzahl um eins größer.`,
    teile: [
      "Alle Schalter aus zeigen die Zahl ",
      { luecke: 0 },
      ". Alle Schalter an zeigen die Zahl ",
      { luecke: 1 },
      `. Insgesamt kann ${rahmen.ding} `,
      { luecke: 2 },
      " verschiedene Zahlen zeigen. Die größte Zahl ist immer ",
      { luecke: 3 },
      " als die Anzahl der Zahlen.",
    ],
    wortliste: z.mischen(["0", "1", String(groesste), String(anzahl), String(anzahl + 1), ...woerter]),
    loesung: ["0", String(groesste), String(anzahl), "eins kleiner"],
    buehne: { art: "bits", bits: Array.from({ length: n }, () => 1) },
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// bi4-passt-nicht (S): Was passt nicht mehr?

const PASST_RAHMEN: readonly { n: readonly [number, number]; auftrag: (n: number) => string }[] = [
  { n: [3, 8], auftrag: (n) => `Nutrottos Kette hat nur ${ZAHLWORT[n]} Schalter. Eine dieser vier Zahlen kann sie nicht mehr zeigen. Welche ist es?` },
  { n: [3, 8], auftrag: (n) => `Nutrottos Zahlenschloss hat ${ZAHLWORT[n]} Schalter. Eine dieser vier Zahlen lässt sich damit nicht einstellen. Welche ist es?` },
  { n: [8, 8], auftrag: () => "Nutrottos Lautstärkeregler besteht aus acht Schaltern. Eine dieser vier Zahlen lässt sich damit nicht einstellen. Welche ist es?" },
];

function bi4PasstNicht(seed: number): AufgabeS {
  const z = zufall(seed);
  const rahmen = z.pick(PASST_RAHMEN);
  const n = z.int(rahmen.n[0], rahmen.n[1]);
  const anzahl = muster(n);
  const groesste = anzahl - 1;
  // Drei Zahlen, die noch passen (in der Hälfte der Fälle ist die größte dabei), und eine, die nicht mehr passt
  const mitGrenze = z.next() < 0.5;
  const kleinere = z.auswahl(Array.from({ length: groesste }, (_, i) => i), mitGrenze ? 2 : 3);
  const passen = mitGrenze ? [...kleinere, groesste] : kleinere;
  const zuGross = z.next() < 0.5 ? anzahl : anzahl + z.int(1, anzahl / 2);
  const optionen = z.mischen([...passen, zuGross]).map((wert, i) => {
    const text = String(wert);
    const grund =
      wert === zuGross
        ? undefined
        : wert === groesste
          ? { fehlercode: "passt-grenze", hinweis: `${wert} passt noch. Wenn alle ${ZAHLWORT[n]} Schalter an sind, zeigen sie genau ${wert}.` }
          : { fehlercode: "passt-doch", hinweis: `${wert} ist kleiner als die größte Zahl, die ${ZAHLWORT[n]} Schalter zeigen. Wie groß ist die?` };
    return { id: `o${i}`, anzeige: { art: "text" as const, text }, text, ...grund };
  });
  return {
    id: "bi4-passt-nicht",
    seed,
    format: "S",
    station: STATION,
    kompetenz: "BI4",
    titel: "Was passt nicht mehr?",
    auftrag: rahmen.auftrag(n),
    tipps: [
      `Wie groß ist die größte Zahl, die ${ZAHLWORT[n]} Schalter zeigen? Denke an alle Schalter an.`,
      `Alle Schalter an: Addiere die Stellenwerte ${stellenwerte(n).join(", ")}.`,
      "Das ist die größte Zahl, die passt. Welche Zahl in der Liste ist größer?",
    ],
    erklaerung: `Die größte Zahl bekommst du, wenn alle ${ZAHLWORT[n]} Schalter an sind:\n${stellenwerte(n).join(" + ")} = ${groesste}`,
    reiz: { art: "bits", bits: Array.from({ length: n }, () => 0) },
    optionen,
    richtig: optionen.find((o) => o.text === String(zuGross))!.id,
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// bi4-liste-fehler (F, Sequenz): Alle Muster aufgezählt

type ListenFehler = "bit" | "doppelt" | "vertauscht";

function bi4ListeFehler(seed: number): AufgabeF {
  const z = zufall(seed);
  const r = z.next();
  const n = r < 0.7 ? 3 : r < 0.8 ? 2 : 4;
  const anzahl = n === 4 ? 8 : muster(n);
  const start = n === 4 ? z.int(4, 8) : 0;
  const werte = Array.from({ length: anzahl }, (_, i) => start + i);
  const richtig = werte.map((w) => zuBasis(w, 2, n));
  const index = z.int(0, anzahl - 1);
  const wunsch = z.pick<ListenFehler>(["bit", "doppelt", "vertauscht"]);
  const soll = [...richtig[index]];
  let art: ListenFehler = wunsch;
  let gezeigt = "";
  if (wunsch === "doppelt") {
    const nachbarn = [index - 1, index + 1].filter((i) => i >= 0 && i < anzahl);
    gezeigt = richtig[z.pick(nachbarn)];
  } else if (wunsch === "vertauscht") {
    const paare: [number, number][] = [];
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (soll[i] !== soll[j]) paare.push([i, j]);
    if (paare.length === 0) art = "bit";
    else {
      const [i, j] = z.pick(paare);
      const kopie = [...soll];
      [kopie[i], kopie[j]] = [kopie[j], kopie[i]];
      gezeigt = kopie.join("");
    }
  }
  if (art === "bit") {
    const kopie = [...soll];
    const p = z.int(0, n - 1);
    kopie[p] = kopie[p] === "1" ? "0" : "1";
    gezeigt = kopie.join("");
  }
  const tokens = richtig.map((t, i) => (i === index ? gezeigt : t));
  const w = werte[index];
  return {
    id: "bi4-liste-fehler",
    seed,
    format: "F",
    art: "sequenz",
    station: STATION,
    kompetenz: "BI4",
    titel: "Alle Muster aufgezählt",
    auftrag:
      (n === 4
        ? `Nutrotto zählt mit vier Schaltern von ${werte[0]} bis ${werte[anzahl - 1]} und schreibt jedes Muster auf.`
        : `Nutrotto hat alle Muster von ${ZAHLWORT[n]} Schaltern aufgeschrieben, von klein nach groß.`) +
      " Bei einem hat er sich vertan. Tippe es an.",
    regel: { titel: "So findest du den Fehler:", schritte: ["Über jedem Muster steht die Zahl, die es zeigen soll.", "Genau ein Muster zeigt eine andere Zahl."] },
    tipps: [
      "Lies jedes Muster als Zahl. Stimmt sie mit der Zahl darüber überein?",
      `Rechne mit den Stellenwerten ${stellenwerte(n).join(", ")} von links nach rechts.`,
      `Die Muster mit nur einer Eins gehören zu den Zahlen ${stellenwerte(n).slice().reverse().join(", ")}. Prüfe danach die anderen.`,
    ],
    erklaerung:
      w === 0 ? "Bei der 0 sind alle Schalter aus." : `Die ${w} setzt sich so zusammen:\n${summeText(w, n)}`,
    tokens,
    richtig,
    oben: werte.map(String),
    fehlerIndex: index,
    fehlerCode: art,
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// bi4-plus-eins (E): Nutrotto zählt weiter

const ZAEHLER: readonly { name: string; weiter: string }[] = [
  { name: "Kilometerzähler", weiter: "Jetzt fährt er einen Kilometer weiter." },
  { name: "Besucherzähler", weiter: "Jetzt kommt ein Besucher dazu." },
  { name: "Rundenzähler", weiter: "Jetzt läuft er eine Runde weiter." },
];

function bi4PlusEins(seed: number): AufgabeE {
  const z = zufall(seed);
  const r = z.next();
  const n = r < 0.6 ? 4 : r < 0.8 ? 5 : 6;
  const szene = z.pick(ZAEHLER);
  const ueberlauf = z.next() < 1 / 6;
  let start: number[];
  let einsen: number;
  if (ueberlauf) {
    einsen = n;
    start = Array.from({ length: n }, () => 1);
  } else {
    einsen = z.int(0, n - 1);
    // links von den Einsen steht eine 0, davor beliebig
    const vorn = Array.from({ length: n - einsen - 1 }, () => z.int(0, 1));
    start = [...vorn, 0, ...Array.from({ length: einsen }, () => 1)];
  }
  const startWert = start.reduce((s, b) => s * 2 + b, 0);
  const ziel = ueberlauf ? 0 : startWert + 1;
  const startText = start.join("");
  return {
    id: "bi4-plus-eins",
    seed,
    format: "E",
    station: STATION,
    kompetenz: "BI4",
    titel: "Nutrotto zählt weiter",
    auftrag: ueberlauf
      ? `Nutrottos ${szene.name} zeigt ${startText}, das ist die Zahl ${startWert}. ${szene.weiter} Er hat nur ${n} Stellen. Stelle ein, was er danach zeigt.`
      : `Nutrottos ${szene.name} zeigt ${startText}, das ist die Zahl ${startWert}. ${szene.weiter} Stelle die nächste Zahl ein.`,
    tipps: ueberlauf
      ? [
          "Binär zählt man wie dezimal: Wenn eine Stelle voll ist, wandert eine 1 nach links. Bei Dezimal ist das nach der 9, bei Binär schon nach der 1.",
          "Ganz rechts ist 1 plus 1 gleich 10: Schreibe 0 und gib die 1 an die nächste Stelle weiter.",
          "Das geht durch alle Stellen. Überlege, was mit der letzten 1 passiert, wenn links kein Platz mehr ist.",
        ]
      : [
          "Binär zählt man wie dezimal: Wenn eine Stelle voll ist, wandert eine 1 nach links. Bei Dezimal ist das nach der 9, bei Binär schon nach der 1.",
          einsen === 0
            ? "Schau auf die Stelle ganz rechts. Sie ist noch nicht voll."
            : "Ganz rechts steht schon eine 1. 1 plus 1 ist 10: Schreibe 0 und gib die 1 an die nächste Stelle weiter.",
          einsen === 0
            ? "Aus der 0 ganz rechts wird eine 1. Weiter links ändert sich nichts."
            : "Das geht weiter, bis du eine Stelle mit einer 0 erreichst. Dort wird aus 0 eine 1.",
        ],
    erklaerung: ueberlauf
      ? `Das Ergebnis hätte ${n + 1} Stellen, der Zähler hat nur ${n}. Die vorderste 1 fällt weg.`
      : einsen === 0
        ? "Ganz rechts steht eine 0. Aus ihr wird eine 1, mehr ändert sich nicht."
        : "Ganz rechts ergibt 1 + 1 die Ziffer 0 und die 1 wandert nach links, bis eine 0 kommt. Aus ihr wird eine 1.",
    geraet: "schalter",
    stellen: n,
    start,
    ziel,
    zielNichtZeigen: true,
  };
}

export const ANZAHL2_EINTRAEGE: readonly Katalogeintrag[] = [
  { id: "bi4-liste-fehler", format: "F", kompetenz: "BI4", station: STATION, titel: "Alle Muster aufgezählt", generator: bi4ListeFehler, reihenfolge: 2 },
  { id: "bi4-passt-nicht", format: "S", kompetenz: "BI4", station: STATION, titel: "Was passt nicht mehr?", generator: bi4PasstNicht, reihenfolge: 3 },
  { id: "bi4-zahlenbereich", format: "B", kompetenz: "BI4", station: STATION, titel: "Von null bis zur größten Zahl", generator: bi4Zahlenbereich, reihenfolge: 4 },
  { id: "bi4-plus-eins", format: "E", kompetenz: "BI4", station: STATION, titel: "Nutrotto zählt weiter", generator: bi4PlusEins, reihenfolge: 6 },
];
