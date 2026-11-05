/**
 * Welle 3, Morsecode (P2): Muster in der Ziffern-Tafel (zc2-morse-ziffer-muster, S), Dauer eines Morsesignals
 * (zc3-morse-dauer, T) und Morsefolgen ohne Pausen (zc3-morse-ohne-pausen, S). Die Rückmeldung für die Dauer steht in
 * morseDauerHilfe.ts; die Auswahl-Rückmeldungen hängen als Hinweis an jeder Option.
 */
import type { AufgabeS, AufgabeT } from "./aufgaben";
import { MORSE } from "./codes";
import type { Katalogeintrag } from "./katalog";
import { buchstabenRechnung, dauerVon } from "./morseDauerHilfe";
import { CODE_WOERTER } from "./weitereGeneratoren";
import { zufall } from "./zufall";

const ohnePausen = (wort: string): string => [...wort].map((b) => MORSE[b]).join("");
const mitPausen = (wort: string): string => [...wort].map((b) => MORSE[b]).join(" ");

/* ------------------------------------------------------------------------------------------------------------------ */
/* zc2-morse-ziffer-muster                                                                                            */
/* ------------------------------------------------------------------------------------------------------------------ */

const ERSTE_HAELFTE = ["1", "2", "3", "4", "5"] as const;
const ZWEITE_HAELFTE = ["6", "7", "8", "9", "0"] as const;

/** Die Ziffer, deren Folge die gespiegelte Folge ist (Punkte und Striche getauscht): 3 und 8, 5 und 0 … */
const GEGENSTUECK: Readonly<Record<string, string>> = { "1": "6", "2": "7", "3": "8", "4": "9", "5": "0", "6": "1", "7": "2", "8": "3", "9": "4", "0": "5" };

/** Wie viele Punkte (erste Hälfte) oder Striche (zweite Hälfte) stehen vorn? */
const vorneAnzahl = (ziffer: string): number => (ziffer === "0" ? 5 : Number(ziffer) <= 5 ? Number(ziffer) : Number(ziffer) - 5);

const MUSTER_RAHMEN: readonly { erste: string; zweite: string }[] = [
  {
    erste: "Ein Stück der Ziffern-Tafel ist abgerissen. Von den Ziffern 1 bis 5 siehst du noch vier.",
    zweite: "Ein Stück der Ziffern-Tafel ist abgerissen. Von den Ziffern 6, 7, 8, 9 und 0 siehst du noch vier.",
  },
  {
    erste: "Die Ziffern-Tafel im Funkraum ist zerrissen. Von den Ziffern 1 bis 5 sind noch vier zu sehen.",
    zweite: "Die Ziffern-Tafel im Funkraum ist zerrissen. Von den Ziffern 6, 7, 8, 9 und 0 sind noch vier zu sehen.",
  },
];

/** ZC2 · S: Die abgerissene Ziffer aus dem Muster der anderen ergänzen. */
export function zc2MorseZifferMuster(seed: number): AufgabeS {
  const z = zufall(seed);
  const zweite = z.int(0, 1) === 1;
  const haelfte = zweite ? ZWEITE_HAELFTE : ERSTE_HAELFTE;
  const ziel = z.pick(haelfte);
  const sichtbar = haelfte.filter((d) => d !== ziel);
  const richtig = MORSE[ziel];
  const gespiegeltZiffer = GEGENSTUECK[ziel];
  const gespiegelt = MORSE[gespiegeltZiffer];
  const verlaengerung = zweite ? "." : "-";
  const kurz = richtig.slice(0, -1);
  const lang = richtig + verlaengerung;
  const vorn = zweite ? "Striche" : "Punkte";
  const spiegelRegel = zweite ? "Bei den Ziffern 6 bis 9 und der 0 stehen vorn die Striche." : "Bei den Ziffern 1 bis 5 stehen vorn die Punkte.";
  const roh = [
    { code: richtig, hinweis: undefined as string | undefined, fehlercode: undefined as string | undefined },
    { code: kurz, hinweis: `Diese Folge hat nur ${kurz.length} Zeichen. Alle Ziffern haben 5.`, fehlercode: "muster-laenge" },
    { code: lang, hinweis: `Diese Folge hat ${lang.length} Zeichen. Alle Ziffern haben 5.`, fehlercode: "muster-laenge" },
    { code: gespiegelt, hinweis: `Das ist die Folge für die ${gespiegeltZiffer}. ${spiegelRegel}`, fehlercode: "muster-gespiegelt" },
  ];
  const optionen = z.mischen(roh).map((o, i) => ({
    id: `o${i}`,
    anzeige: { art: "morse" as const, code: o.code },
    text: o.code,
    ...(o.hinweis ? { hinweis: o.hinweis, fehlercode: o.fehlercode } : {}),
  }));
  const [a1, a2] = sichtbar.filter((d) => d !== "0");
  const nenne = (n: number) => `${n} ${zweite ? (n === 1 ? "Strich" : "Striche") : n === 1 ? "Punkt" : "Punkte"}`;
  const beispielTipp = `Bei der ${a1} stehen ${nenne(vorneAnzahl(a1))} vorn, bei der ${a2} stehen ${nenne(vorneAnzahl(a2))} vorn. Wie viele braucht die ${ziel}?`;
  const regelSatz = zweite
    ? `Die Ziffern 6 bis 9 beginnen mit Strichen. Es sind so viele, wie die Ziffer minus 5 sagt. Danach kommen Punkte, bis es fünf Zeichen sind. Die 0 hat fünf Striche.`
    : `Die Ziffern 1 bis 5 beginnen mit so vielen Punkten, wie die Ziffer sagt. Danach kommen Striche, bis es fünf Zeichen sind.`;
  return {
    id: "zc2-morse-ziffer-muster",
    seed,
    format: "S",
    station: "Zeichencodes",
    kompetenz: "ZC2",
    titel: "Die zerrissene Tafel",
    auftrag: `${z.pick(MUSTER_RAHMEN)[zweite ? "zweite" : "erste"]} Wie funkt Nutrotto die ${ziel}?`,
    tipps: [
      "Zähle bei jeder Ziffer die Punkte und die Striche. Was fällt dir auf?",
      `Jede Folge hat fünf Zeichen. Wie viele ${vorn} vorn stehen, hängt mit der Ziffer zusammen.`,
      beispielTipp,
    ],
    erklaerung: regelSatz,
    reiz: { art: "morse", code: sichtbar.map((d) => MORSE[d]).join(" "), kopf: sichtbar },
    optionen,
    richtig: optionen.find((o) => o.text === richtig)!.id,
    hinweis: "Zähle bei den Ziffern, die du siehst, die Punkte und die Striche. Das Muster hilft dir mehr als die Tafel.",
  };
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* zc3-morse-dauer                                                                                                    */
/* ------------------------------------------------------------------------------------------------------------------ */

/** Buchstaben mit mindestens zwei Zeichen: Dort kommen Pausen innerhalb des Buchstabens vor. */
export const DAUER_BUCHSTABEN: readonly string[] = [..."ABCDFGHIJKLMNPQRSUVWXYZ"];
/** Kurze Wörter für Stufe 2 (zwei Buchstaben) */
const DAUER_ZWEI: readonly string[] = ["ER", "IN", "OH", "AB", "AM", "IM", "UM", "ZU", "DA", "SO", "JA", "WO"];
const zeichenZahl = (wort: string): number => [...wort].reduce((s, b) => s + MORSE[b].length, 0);
/** Wörter mit zwei oder drei Buchstaben, höchstens 7 Zeichen */
export const DAUER_KURZ: readonly string[] = [...DAUER_ZWEI, ...CODE_WOERTER.filter((w) => w.length === 3 && zeichenZahl(w) <= 7)];
/** Wörter mit vier Buchstaben, Dauer höchstens 45 Einheiten */
export const DAUER_LANG: readonly string[] = CODE_WOERTER.filter((w) => w.length === 4 && dauerVon(mitPausen(w)) <= 45);

const DAUER_RAHMEN: readonly ((was: string) => string)[] = [
  (was) => `Nutrotto blinkt ${was} mit der Taschenlampe.`,
  (was) => `Der Leuchtturm blinkt ${was}.`,
  (was) => `Nutrotto blinkt ${was} mit der Lampe vom Zelt aus.`,
];

const einheiten = (n: number): string => `${n} ${n === 1 ? "Einheit" : "Einheiten"}`;

/** ZC3 · T: Wie lange dauert ein Buchstabe oder Wort als Lichtsignal? */
export function zc3MorseDauer(seed: number): AufgabeT {
  const z = zufall(seed);
  const stufe = z.pick([1, 1, 2, 2, 2, 2, 3, 3]);
  const text = stufe === 1 ? z.pick(DAUER_BUCHSTABEN) : stufe === 2 ? z.pick(DAUER_KURZ) : z.pick(DAUER_LANG);
  const code = mitPausen(text);
  const gruppen = code.split(" ");
  const ergebnis = dauerVon(code);
  const rahmen = z.pick(DAUER_RAHMEN);
  const einzeln = stufe === 1;
  const regeln = einzeln
    ? ["Ein Punkt dauert 1 Einheit, ein Strich 3.", "Zwischen zwei Zeichen eines Buchstabens ist 1 Einheit Pause."]
    : ["Ein Punkt dauert 1 Einheit, ein Strich 3.", "Zwischen zwei Zeichen eines Buchstabens ist 1 Einheit Pause.", "Zwischen zwei Buchstaben sind es 3 Einheiten Pause."];
  const rechnungen = gruppen.map((g) => ({ g, summe: dauerVon(g), rechnung: buchstabenRechnung(g) }));
  const buchstabenZeilen = rechnungen.map((r, i) => {
    const b = text[i];
    return r.g.length === 1 ? `${b} dauert ${einheiten(r.summe)}.` : `${b} dauert ${r.rechnung} = ${einheiten(r.summe)}.`;
  });
  const pausen = gruppen.length - 1;
  const zwischen = pausen > 0 ? [pausen === 1 ? "Zwischen den Buchstaben ist 1 Pause. Sie dauert 3 Einheiten." : `Zwischen den Buchstaben sind ${pausen} Pausen, also ${Array(pausen).fill(3).join(" + ")} = ${einheiten(pausen * 3)}.`] : [];
  const summanden = [...rechnungen.map((r) => r.summe), ...(pausen > 0 ? [pausen * 3] : [])];
  const zusammen = summanden.length > 1 ? [`Zusammen ${summanden.join(" + ")} = ${einheiten(ergebnis)}.`] : [];
  const ersterTipp = rechnungen[0];
  return {
    id: "zc3-morse-dauer",
    seed,
    format: "T",
    station: "Zeichencodes",
    kompetenz: "ZC3",
    titel: "Wie lange blinkt das?",
    auftrag: einzeln
      ? `${rahmen(`den Buchstaben ${text}`)} Wie viele Einheiten dauert er?`
      : `${rahmen(`das Wort ${text}`)} Wie viele Einheiten dauert das ganze Wort?`,
    regel: { titel: "So lange dauert es:", schritte: regeln },
    tipps: einzeln
      ? [
          "Zähle zuerst die Punkte und Striche. Ein Strich zählt 3 Einheiten.",
          "Zwischen zwei Zeichen ist jeweils 1 Einheit Pause. Zähle die Pausen und addiere sie.",
          `Das erste Zeichen dauert ${einheiten(ersterTipp.g[0] === "." ? 1 : 3)}. Dann folgt eine Pause von 1 Einheit.`,
        ]
      : [
          "Rechne zuerst jeden Buchstaben einzeln. Zähle Punkte, Striche und die kleinen Pausen dazwischen.",
          "Danach kommen die Pausen zwischen den Buchstaben. Jede zählt 3 Einheiten.",
          `${text[0]} dauert ${einheiten(ersterTipp.summe)}. Rechne die anderen Buchstaben genauso.`,
        ],
    erklaerung: [...buchstabenZeilen, ...zwischen, ...zusammen].join("\n"),
    reiz: [{ art: "morse", code }],
    eingabe: { label: "Einheiten", platzhalter: "", art: "zahl" },
    erwartet: [String(ergebnis)],
    tafel: "morse",
    tafelOffen: true,
  };
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* zc3-morse-ohne-pausen                                                                                              */
/* ------------------------------------------------------------------------------------------------------------------ */

/**
 * Wörter, die ohne Pausen dieselbe Folge ergeben (von Hand ausgewählt aus einer Wortliste, im Test gegen codes.ts
 * geprüft). Jede Gruppe ist vollständig bezogen auf WOERTER_POOL.
 */
export const DOPPELGAENGER: readonly (readonly string[])[] = [
  ["ER", "IN"],
  ["NEU", "DU", "TEST"],
  ["AB", "WIE"],
  ["EIS", "SIE"],
  ["MEER", "MEIN", "MIR"],
  ["TIER", "NEIN", "DER"],
  ["NASE", "NAH"],
  ["DIR", "BIN", "DEIN", "TIEF"],
  ["HIN", "HER", "SEIN", "SEITE"],
  ["KANN", "KANTE"],
  ["SEID", "ESEL"],
  ["EISEN", "IHR"],
  ["OBEN", "ODER"],
  ["ESSEN", "HIER"],
  ["LAND", "RUND"],
];

/** Weitere einfache Wörter, die als falsche Antworten dienen können (zusammen mit CODE_WOERTER und den Gruppen). */
const KURZE_WOERTER: readonly string[] = [
  "ES", "IM", "AM", "UM", "SO", "DA", "AN", "JA", "WO", "OH", "IST", "BIS", "MIT", "AUS", "UND", "ICH", "WIR", "SIE", "HIN", "NUR",
  "AUCH", "NOCH", "SEHR", "VIEL", "ALLE", "KEIN", "GEH", "HEUTE", "OFT", "NIE", "LINKS", "RECHTS", "UNTEN", "ZAHL", "WEG", "FEST",
  "TANNE", "KATZE", "HAUS", "LAMPE", "NACHT", "NAME", "WASSER", "LIED", "KINN", "FUCHS",
];

export const WOERTER_POOL: readonly string[] = [...new Set([...CODE_WOERTER, ...KURZE_WOERTER, ...DOPPELGAENGER.flat()])];

const RAHMEN_PAUSEN: readonly ((w: string) => string)[] = [
  (w) => `Nutrotto hat das Wort ${w} gefunkt.`,
  (w) => `Vom Nachbarberg wurde das Wort ${w} gefunkt.`,
  (w) => `Der Leuchtturm hat das Wort ${w} geblinkt.`,
];

/** ZC3 · S: Beim Empfänger sind die Pausen weg. Welches andere Wort ergibt dieselbe Folge? */
export function zc3MorseOhnePausen(seed: number): AufgabeS {
  const z = zufall(seed);
  const gruppe = z.pick(DOPPELGAENGER);
  const [wort, richtig] = z.auswahl(gruppe, 2);
  const folge = ohnePausen(wort);
  const laenge = folge.length;
  // Ablenker: nie ein Wort aus der Gruppe, nie mit derselben Folge. Einer gleich lang und möglichst ähnlich, die anderen ±1.
  const kandidaten = WOERTER_POOL.filter((w) => !gruppe.includes(w) && ohnePausen(w) !== folge);
  const aehnlichkeit = (w: string) => [...ohnePausen(w)].filter((c, i) => c === folge[i]).length;
  const gleich = z.mischen(kandidaten.filter((w) => ohnePausen(w).length === laenge)).sort((a, b) => aehnlichkeit(b) - aehnlichkeit(a));
  const erster = gleich.length ? z.pick(gleich.slice(0, 3)) : undefined;
  const nah = z.mischen(kandidaten.filter((w) => w !== erster && Math.abs(ohnePausen(w).length - laenge) <= 1));
  const rest = z.mischen(kandidaten.filter((w) => w !== erster && !nah.slice(0, 2).includes(w) && Math.abs(ohnePausen(w).length - laenge) <= 2));
  const falsche = [...(erster ? [erster] : []), ...nah, ...rest].filter((w, i, l) => l.indexOf(w) === i).slice(0, 3);
  const optionen = z.mischen([richtig, ...falsche]).map((text, i) => {
    const f = ohnePausen(text);
    const hinweis =
      text === richtig
        ? undefined
        : f.length === laenge
          ? `Das Wort ${text} hat ohne Pausen auch ${laenge} Zeichen. Aber das ${[...f].findIndex((c, k) => c !== folge[k]) + 1}. Zeichen ist anders. Vergleiche Zeichen für Zeichen.`
          : `Das Wort ${text} ergibt ohne Pausen ${f.length} Zeichen. Die Folge hat ${laenge}.`;
    return {
      id: `o${i}`,
      anzeige: { art: "text" as const, text },
      text,
      ...(hinweis ? { hinweis, fehlercode: f.length === laenge ? "pausen-zeichen" : "pausen-zeichenzahl" } : {}),
    };
  });
  const gleichLang = optionen.filter((o) => ohnePausen(o.text).length === laenge).length;
  return {
    id: "zc3-morse-ohne-pausen",
    seed,
    format: "S",
    station: "Zeichencodes",
    kompetenz: "ZC3",
    titel: "Die Pausen sind weg",
    auftrag: `${z.pick(RAHMEN_PAUSEN)(wort)} Alle Pausen sind verschwunden, nur ${laenge} Zeichen sind übrig. Welches andere Wort passt zur selben Folge?`,
    tipps: [
      "Codiere jedes der vier Wörter mit der Tafel, aber lass die Pausen weg.",
      `Zähle, aus wie vielen Zeichen die Folge besteht. Es sind ${laenge}.`,
      `${gleichLang === 1 ? "Nur ein Wort hat" : `${gleichLang} Wörter haben`} ohne Pausen ${laenge} Zeichen. Vergleiche ${gleichLang === 1 ? "es" : "sie"} Zeichen für Zeichen mit der Folge.`,
    ],
    erklaerung: "Ohne Pausen ergeben beide Wörter dieselbe Folge. Darum gehört die Pause zum Code: Sie trennt die Buchstaben.",
    reiz: { art: "morse", code: folge },
    optionen,
    richtig: optionen.find((o) => o.text === richtig)!.id,
    tafel: "morse",
    tafelOffen: true,
    hinweis: "Codiere die Wörter mit der Tafel und lass die Pausen weg. Dann vergleichst du die Folgen.",
  };
}

export const MORSE3_EINTRAEGE: readonly Katalogeintrag[] = [
  { id: "zc2-morse-ziffer-muster", format: "S", kompetenz: "ZC2", station: "Zeichencodes", titel: "Die zerrissene Tafel", generator: zc2MorseZifferMuster, reihenfolge: 4.5 },
  { id: "zc3-morse-dauer", format: "T", kompetenz: "ZC3", station: "Zeichencodes", titel: "Wie lange blinkt das?", generator: zc3MorseDauer, reihenfolge: 5 },
  { id: "zc3-morse-ohne-pausen", format: "S", kompetenz: "ZC3", station: "Zeichencodes", titel: "Die Pausen sind weg", generator: zc3MorseOhnePausen, reihenfolge: 5.5 },
];
