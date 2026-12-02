// Je-desto mit Bildvergleich (Übung „je-desto“, Stufe 1): zwei Bilder nebeneinander, Bodenlinie und Zollstock; das Kind tippt das
// Bild an, in dem mehr von einer Energieart steckt, und wählt danach den passenden Je-desto-Satz aus drei fertigen Sätzen.
// Plan: docs/physik/NEUE-AUFGABENTYPEN.md („Je-desto mit Bildvergleich“). Gezeichnet wird als Sachskizze (t: "sketch") in Auswahl-Kärtchen.
// Das Massenbild (Station 7, „Je schwerer, desto mehr Höhenenergie“) zeigt zwei gleich hohe Kugeln mit den Massen 200 g und 500 g.
import type { Content, EnergyForm, Rng, SketchContent, SketchItem } from "../types";
import { choiceOf, E, line, pick, step, text, type Opt } from "./util-energie";

type Choice = Extract<Content, { t: "choice" }>;
type Gen = { context?: string; intro?: Content[]; steps: ReturnType<typeof step>[] };

const RICHTUNG = "Das passt nicht zusammen. Wird das Erste mehr oder größer, wird auch das Zweite mehr oder größer. Wird das Erste weniger oder kleiner, wird auch das Zweite weniger oder kleiner.";

// ---------------------------------------------------------------------------
// Zollstock und Bodenlinie

/** senkrechter Zollstock links (Nullpunkt am Boden); 1 Einheit = 10 cm, Zahlen alle 2 Einheiten */
function rulerUp(n: number): SketchItem[] {
  const items: SketchItem[] = [{ k: "rect", at: [0.15, 0], w: 0.75, h: n, fill: "muted" }];
  for (let y = 1; y <= n; y++) items.push({ k: "line", from: [0.15, y], to: [y % 2 === 0 ? 0.9 : 0.55, y] });
  for (let y = 0; y <= n; y += 2) items.push({ k: "text", at: [1.05, y], text: String(y * 10), place: "e" });
  items.push({ k: "text", at: [1.05, n + 0.55], text: "cm", place: "e" });
  return items;
}

/** waagerechter Zollstock unter dem Boden; 1 Einheit = 1 cm, Zahlen alle 2 Einheiten */
function rulerFlat(x0: number, n: number): SketchItem[] {
  const items: SketchItem[] = [{ k: "rect", at: [x0, -0.9], w: n, h: 0.75, fill: "muted" }];
  for (let x = 0; x <= n; x++) items.push({ k: "line", from: [x0 + x, -0.15], to: [x0 + x, x % 2 === 0 ? -0.6 : -0.4] });
  for (let x = 0; x <= n; x += 2) items.push({ k: "text", at: [x0 + x, -1.2], text: String(x), place: "s" });
  items.push({ k: "text", at: [x0 + n + (n % 2 === 0 ? 0.6 : 0), -1.2], text: "cm", place: "s" });
  return items;
}

/** Zahl mit Komma */
const zahl = (n: number) => String(n).replace(".", ",");

const sketch = (width: number, height: number, items: SketchItem[], alt: string): SketchContent => ({ t: "sketch", width, height, items, alt });

// ---------------------------------------------------------------------------
// Bilder

/** Kugel auf einem Regalbrett in der Höhe h (Einheiten à 10 cm) */
function shelfBall(h: number, label?: string): SketchContent {
  const items: SketchItem[] = [
    { k: "ground", from: [0, 0], to: [8.4, 0] },
    ...rulerUp(8),
    { k: "line", from: [2.9, 0], to: [2.9, h - 0.3], thick: true },
    { k: "line", from: [7.6, 0], to: [7.6, h - 0.3], thick: true },
    { k: "rect", at: [2.6, h - 0.3], w: 5.4, h: 0.3, fill: "muted" },
    { k: "line", from: [0.9, h], to: [2.6, h], color: "aux", dashed: true },
    { k: "icon", name: "ball", at: [5.3, h], h: 1.1, ...(label ? { label } : {}) },
  ];
  return sketch(8.4, label ? 9.6 : 9, items, label ? `Zollstock links, Kugel mit der Masse ${label} auf einem Regalbrett in ${h * 10} cm Höhe.` : `Zollstock links, Kugel auf einem Regalbrett in ${h * 10} cm Höhe.`);
}

/** gleiche Feder an der Wand, am freien Ende ein Klotz; len = Länge der Feder in cm */
function springWall(len: number): SketchContent {
  const x0 = 0.5, bx = x0 + len;
  const items: SketchItem[] = [
    { k: "line", from: [0, 0], to: [7.4, 0], thick: true },
    { k: "rect", at: [0, 0], w: x0, h: 1.9, hatch: "muted" },
    ...rulerFlat(x0, 6),
    { k: "spring", from: [x0, 0.7], to: [bx, 0.7], coils: 5 },
    { k: "rect", at: [bx, 0], w: 1.2, h: 1.4, fill: "muted" },
  ];
  return sketch(7.4, 2, items, `Eine Feder hängt an der Wand und ist am Zollstock bis ${zahl(len)} cm lang gedehnt.`);
}

// ---------------------------------------------------------------------------
// Szenen

interface Pair { big: number; small: number }
interface Scene {
  id: "hoehe" | "spann" | "masse";
  form: EnergyForm;
  /** welche Bilder gibt es: Paare aus größerem und kleinerem Wert (Höhe in Einheiten, Länge in cm, Masse in g) */
  pairs: Pair[];
  draw: (value: number) => SketchContent;
  intro: string;
  /** Unterschied der Bilder in Worten, für den Lösungsweg: (Seite mit mehr, Seite mit weniger, Werte) */
  diff: (more: string, less: string, p: Pair) => string;
  cause: readonly [string, string];
  effect: readonly [string, string];
  /** Tipp zur Bildfrage (verrät die Lösung nicht) */
  look: string;
  /** Rückmeldung bei falschem Bild: eine andere Frage als der Tipp, verrät die Lösung nicht */
  lookMsg: string;
  /** falsche Energieart im Satz und die Rückmeldung dazu */
  other: EnergyForm;
  otherMsg: string;
  why: string;
}

const SCENES: Scene[] = [
  {
    id: "hoehe", form: "hoehe",
    pairs: [{ big: 6, small: 2 }, { big: 6.5, small: 2.5 }, { big: 7, small: 3 }, { big: 5.5, small: 2 }, { big: 7, small: 2 }],
    draw: (h) => shelfBall(h),
    intro: "Zweimal dieselbe Kugel auf einem Regal. Der Zollstock zeigt die Höhe über dem Boden.",
    diff: (more, less, p) => `Im ${more} Bild liegt die Kugel höher: ${p.big * 10} cm über dem Boden, im ${less} Bild nur ${p.small * 10} cm.`,
    cause: ["Je höher die Kugel liegt,", "Je niedriger die Kugel liegt,"], effect: [" desto mehr Höhenenergie hat sie.", " desto weniger Höhenenergie hat sie."],
    look: "Wie hoch liegt die Kugel im linken Bild, wie hoch im rechten? Lies es am Zollstock ab.",
    lookMsg: "Die beiden Höhen am Zollstock sind verschieden. Welche Zahl ist die größere?",
    other: "spann", otherMsg: "Hier ist nichts gedehnt oder zusammengedrückt. Welche Energieart hängt davon ab, wie hoch etwas liegt?",
    why: "Je höher ein Körper liegt, desto mehr Höhenenergie hat er.",
  },
  {
    id: "spann", form: "spann",
    pairs: [{ big: 4.6, small: 3 }, { big: 4.4, small: 2.8 }, { big: 4.8, small: 3.2 }, { big: 4.8, small: 2.6 }],
    draw: (l) => springWall(l),
    intro: "Zweimal dieselbe Feder, links an der Wand befestigt. Am Zollstock siehst du, wie lang sie jeweils ist.",
    diff: (more, _less, p) => `Im ${more} Bild ist die Feder länger gezogen: ${zahl(p.big)} cm statt ${zahl(p.small)} cm. Sie ist dort stärker gedehnt.`,
    cause: ["Je stärker die Feder gedehnt ist,", "Je schwächer die Feder gedehnt ist,"], effect: [" desto mehr Spannenergie steckt in ihr.", " desto weniger Spannenergie steckt in ihr."],
    look: "Vergleiche, wie lang die Feder in den beiden Bildern ist. Der Zollstock hilft dir.",
    lookMsg: "Die Feder ist in den Bildern verschieden lang gezogen. In welchem Bild ist sie weiter auseinander?",
    other: "hoehe", otherMsg: "Die Feder liegt in beiden Bildern gleich hoch. Welche Energieart steckt in etwas Gedehntem?",
    why: "Je stärker eine Feder gedehnt ist, desto mehr Spannenergie steckt in ihr.",
  },
  {
    id: "masse", form: "hoehe",
    pairs: [{ big: 500, small: 200 }, { big: 400, small: 100 }, { big: 600, small: 300 }],
    draw: (g) => shelfBall(4, `${g} g`),
    intro: "Zweimal ein Regal. Die Kugeln liegen gleich hoch, ihre Masse steht darüber.",
    diff: (more, _less, p) => `Beide Kugeln liegen gleich hoch. Im ${more} Bild ist die Kugel schwerer: ${p.big} g statt ${p.small} g.`,
    cause: ["Je schwerer die Kugel ist,", "Je leichter die Kugel ist,"], effect: [" desto mehr Höhenenergie hat sie.", " desto weniger Höhenenergie hat sie."],
    look: "Beide Kugeln liegen gleich hoch. Was ist an den beiden Bildern noch verschieden?",
    lookMsg: "Die Kugeln liegen gleich hoch. Was verraten dir die Angaben über den Kugeln?",
    other: "bewegung", otherMsg: "Beide Kugeln liegen ruhig auf dem Regal. Welche Energieart hängt davon ab, wie hoch etwas liegt und wie schwer es ist?",
    why: "Bei gleicher Höhe hat die schwerere Kugel mehr Höhenenergie.",
  },
];

/** die Szene „Massen“ zeigt nur Höhenenergie; die Frage nennt die Energieart der Szene */
const fragen = (s: Scene) => `Wo ist mehr ${E(s.form)}?`;

// ---------------------------------------------------------------------------
// Aufgabe

export function bildvergleichTask(rng: Rng): Gen {
  const sc = pick(rng, SCENES);
  const p = pick(rng, sc.pairs);
  const bigLeft = rng() < 0.5;
  const pos = rng() < 0.5; // Richtung des richtigen Satzes
  const [left, right] = bigLeft ? [p.big, p.small] : [p.small, p.big];
  const cardL = sc.draw(left), cardR = sc.draw(right);
  const right1 = bigLeft ? 0 : 1;
  const more = bigLeft ? "linken" : "rechten", less = bigLeft ? "rechten" : "linken";
  const pictures: Content = { t: "figrow", cols: 2, phoneCols: 2, items: [{ content: cardL, label: "Linkes Bild" }, { content: cardR, label: "Rechtes Bild" }] };

  const choice1: Choice = {
    t: "choice", options: ["Linkes Bild", "Rechtes Bild"], answer: [right1], cards: [cardL, cardR],
    mistakes: [{ option: 1 - right1, message: sc.lookMsg, tag: "genauer hinsehen" }],
  };

  const sentence = (i: 0 | 1, j: 0 | 1) => `${sc.cause[i]}${sc.effect[j]}`;
  const k = pos ? 0 : 1;
  const otherText = (i: 0 | 1) => {
    // Aussage mit einer anderen Energieart: gleiche Richtung, aber die Energieart passt nicht zu den Bildern
    const word = i === 0 ? "mehr" : "weniger";
    const verb = sc.id === "spann" ? "steckt in ihr" : "hat sie";
    return `${sc.cause[i]} desto ${word} ${E(sc.other)} ${verb}.`;
  };
  const opts: Opt[] = [
    { label: sentence(k, k), ok: true },
    { label: sentence(k, (1 - k) as 0 | 1), ok: false, wrong: { tag: "Richtung passt nicht", message: RICHTUNG } },
    { label: otherText(k), ok: false, wrong: { tag: "andere Energieart", message: sc.otherMsg } },
  ];
  const choice2 = choiceOf(rng, opts);
  const good = sentence(k, k), alt = sentence((1 - k) as 0 | 1, (1 - k) as 0 | 1);

  const shown = [pictures];
  return {
    context: `Bildvergleich: ${sc.id}`,
    intro: [text(sc.intro)],
    steps: [
      step(`${fragen(sc)} Tippe das Bild an.`, [choice1], sc.look, `${sc.diff(more, less, p)} Dort ist mehr ${E(sc.form)}.`, {
        worked: [
          line("Die Bilder vergleichen", sc.diff(more, less, p), shown),
        ],
      }),
      step("Welcher Je-desto-Satz passt zu den Bildern? Tippe ihn an.", [pictures, choice2], "Prüfe zwei Dinge: Stimmt die Energieart? Wird im Satz das Richtige mehr oder weniger?", good, {
        worked: [
          line("Der Satz", good),
          line("Auch richtig", alt),
          line("Warum?", sc.why),
        ],
      }),
    ],
  };
}
