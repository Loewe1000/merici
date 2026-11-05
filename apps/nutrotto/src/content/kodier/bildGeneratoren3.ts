/**
 * Bildkodierung, P3: bk3-pbm-lesen (S), „Die Bilddatei lesen“. Der Text einer PBM-Datei (Format P1: Zeile 1 `P1`, Zeile 2
 * Breite und Höhe, danach die Pixel Zeile für Zeile) wird als Dateitext gezeigt. Je Aufgabe eine Frage (nach Seed):
 * Breite, Zahl der Zeilen, Zahl der Pixel, Bedeutung von P1 oder „Warum zeigt der Computer ein falsches Bild?“ (der Kopf
 * passt nicht zu den Pixeln). Zählweise wie überall: weiß = 0, schwarz = 1 (steht im Auftrag). Nur Pixel, Bit, Byte.
 * Jede falsche Option kennt ihren Denkfehler (eigener Hinweis und eigener Fehlercode).
 */
import type { AufgabeS } from "./aufgaben";
import { STATION, bildFuer, seedFuer } from "./bildGeneratoren";
import { rasterZeilen } from "./raster";
import type { WeitererGenerator } from "./weitereGeneratoren";
import { zufall } from "./zufall";

export type PbmFrage = "breite" | "zeilen" | "pixel" | "bedeutung" | "kopf";
const FRAGEN: readonly PbmFrage[] = ["breite", "zeilen", "pixel", "bedeutung", "kopf"];

/** (Breite, Höhe): Breite und Höhe verschieden, Dateizeilen bleiben schmal genug für das Handy */
const FORMEN: readonly (readonly [number, number])[] = [[6, 4], [7, 4], [8, 4], [8, 5], [6, 3], [7, 3], [5, 4], [8, 6], [7, 5], [6, 5], [8, 3]];

interface Option { id: string; text: string; hinweis?: string; fehlercode?: string }

/** Welche Frage und wie die Datei aussieht (für Tests und Rückmeldungen aus dem Seed zurückrechenbar) */
export interface PbmPlan {
  frage: PbmFrage;
  breite: number;
  hoehe: number;
  /** nur bei „kopf“: fehlt eine ganze Zeile, oder ist die letzte Zeile zu kurz */
  defekt?: "zeile-fehlt" | "zeile-kurz";
}

export function pbmPlan(seed: number): PbmPlan {
  const z = zufall(seedFuer(seed, "bk3-pbm-lesen"));
  const frage = z.pick(FRAGEN);
  const [breite, hoehe] = z.pick(FORMEN);
  return { frage, breite, hoehe, ...(frage === "kopf" ? { defekt: z.next() < 0.5 ? ("zeile-fehlt" as const) : ("zeile-kurz" as const) } : {}) };
}

const optionenAus = (liste: readonly Option[], z: ReturnType<typeof zufall>): AufgabeS["optionen"] =>
  z.mischen(liste).map((o) => ({
    id: o.id,
    anzeige: { art: "text" as const, text: o.text },
    text: o.text,
    ...(o.hinweis ? { hinweis: o.hinweis, fehlercode: o.fehlercode } : {}),
  }));

function bk3PbmLesen(seed: number): AufgabeS {
  const plan = pbmPlan(seed);
  const { frage, breite: b, hoehe: h } = plan;
  const z = zufall(seedFuer(seed, "bk3-pbm-lesen-optionen"));
  const r = bildFuer(z, b, h, 1, 0.5);
  let zeilen = rasterZeilen(r);
  if (plan.defekt === "zeile-fehlt") zeilen = zeilen.slice(0, h - 1);
  if (plan.defekt === "zeile-kurz") zeilen = zeilen.map((s, i) => (i === h - 1 ? s.slice(0, b - 1) : s));
  const datei = ["P1", `${b} ${h}`, ...zeilen].join("\n");
  const ziffern = zeilen.join("").length;
  const pixel = b * h;
  const wz = "Weiß ist 0, schwarz ist 1.";
  const intro = `Nutrotto zeigt dir den Text einer Bilddatei im Format PBM. ${wz}`;

  let auftrag = "";
  let tipps: [string, string, string];
  let erklaerung = "";
  let optionen: Option[] = [];
  let richtig = "";

  if (frage === "breite") {
    auftrag = `${intro} Wie breit ist das Bild?`;
    tipps = [
      "In einer PBM-Datei steht in der zweiten Zeile die Größe des Bildes: zwei Zahlen.",
      "Die erste der beiden Zahlen ist die Breite, die zweite die Höhe.",
      `Zähle zur Kontrolle die Ziffern in einer Pixelzeile. Eine Zeile hat so viele Ziffern, wie das Bild breit ist.`,
    ];
    erklaerung = "In der zweiten Zeile steht zuerst die Breite, dann die Höhe. Jede Pixelzeile hat so viele Ziffern wie die Breite.";
    richtig = `${b}`;
    optionen = [
      { id: `${b}`, text: `${b}` },
      { id: `${h}`, text: `${h}`, fehlercode: "pbm-breite-hoehe", hinweis: `${h} ist die zweite Zahl, die Höhe. Die Breite steht zuerst.` },
      { id: `${pixel}`, text: `${pixel}`, fehlercode: "pbm-breite-pixel", hinweis: "Das ist Breite mal Höhe, die Zahl aller Pixel. Gefragt ist nur die Breite." },
      { id: `${b + h}`, text: `${b + h}`, fehlercode: "pbm-breite-summe", hinweis: "Breite und Höhe werden hier nicht addiert. Sieh dir die beiden Zahlen einzeln an." },
    ];
  } else if (frage === "zeilen") {
    auftrag = `${intro} Wie viele Zeilen hat das Bild? Gemeint sind die Pixelzeilen.`;
    tipps = [
      "In der zweiten Zeile der Datei stehen Breite und Höhe. Die Höhe ist die Zahl der Pixelzeilen.",
      "Die Zeilen mit P1 und mit der Größe gehören nicht zum Bild. Zähle nur die Pixelzeilen.",
      "Zähle zur Kontrolle die Pixelzeilen unter der Größe. Es müssen so viele sein wie die zweite Zahl.",
    ];
    erklaerung = "Die zweite Zahl im Kopf ist die Höhe. P1 und die Größe sind keine Pixelzeilen.";
    richtig = `${h}`;
    optionen = [
      { id: `${h}`, text: `${h}` },
      { id: `${b}`, text: `${b}`, fehlercode: "pbm-zeilen-breite", hinweis: `${b} ist die erste Zahl, die Breite. Die Zahl der Zeilen ist die Höhe, die zweite Zahl.` },
      { id: `${h + 2}`, text: `${h + 2}`, fehlercode: "pbm-zeilen-kopf-mitgezaehlt", hinweis: "Du hast die Zeile mit P1 und die Zeile mit der Größe mitgezählt. Sie gehören nicht zum Bild." },
      { id: `${pixel}`, text: `${pixel}`, fehlercode: "pbm-zeilen-pixel", hinweis: "Das ist die Zahl aller Pixel. Gefragt ist die Zahl der Zeilen." },
    ];
    // h + 2 darf nicht mit der Breite zusammenfallen
    if (h + 2 === b) optionen[2] = { id: `${h + 3}`, text: `${h + 3}`, fehlercode: "pbm-zeilen-kopf-mitgezaehlt", hinweis: "Du hast mehr Zeilen gezählt, als das Bild hat. P1 und die Größe gehören nicht zum Bild." };
  } else if (frage === "pixel") {
    auftrag = `${intro} Wie viele Pixel hat das Bild?`;
    tipps = [
      "Die Zahl der Pixel ergibt sich aus der Größe in der zweiten Zeile.",
      "Rechne Breite mal Höhe.",
      "Zur Kontrolle: Jede Pixelzeile hat so viele Ziffern wie die Breite. Das mal die Zahl der Zeilen gibt alle Ziffern.",
    ];
    erklaerung = `Die Pixel sind Breite mal Höhe:\n${b} · ${h} = ${pixel}`;
    richtig = `${pixel}`;
    optionen = [
      { id: `${pixel}`, text: `${pixel}` },
      { id: `${b + h}`, text: `${b + h}`, fehlercode: "pbm-pixel-summe", hinweis: "Du hast Breite und Höhe addiert. Die Pixel liegen in Zeilen und Spalten, darum rechnet man mal." },
      { id: `${b}`, text: `${b}`, fehlercode: "pbm-pixel-eine-zeile", hinweis: "Das sind nur die Pixel einer Zeile. Das Bild hat mehrere Zeilen." },
      { id: `${b * (h + 2)}`, text: `${b * (h + 2)}`, fehlercode: "pbm-pixel-kopf-mitgezaehlt", hinweis: "Du hast die Zeile mit P1 und die Zeile mit der Größe als Pixelzeilen mitgezählt. Sie gehören nicht zum Bild." },
    ];
  } else if (frage === "bedeutung") {
    auftrag = `${intro} In der ersten Zeile steht P1. Was bedeutet das?`;
    tipps = [
      "Die erste Zeile verrät das Format der Datei, nicht die Größe.",
      "Sieh dir die Pixelzeilen an: Welche Ziffern kommen darin vor? Was heißt das für die Zahl der Bit je Pixel?",
      "Nur 0 und 1: Ein Bit je Pixel genügt, es gibt zwei Möglichkeiten, weiß und schwarz.",
    ];
    erklaerung = "P1 sagt, wie die Pixel gespeichert sind: nur 0 und 1. Die Größe steht erst in der zweiten Zeile.";
    richtig = "sw";
    optionen = [
      { id: "sw", text: "Schwarzweißbild, 1 Bit je Pixel" },
      { id: "breite", text: "Das Bild ist 1 Pixel breit", fehlercode: "pbm-p1-breite", hinweis: "Die Breite steht in der zweiten Zeile, zusammen mit der Höhe. P1 sagt, wie die Pixel gespeichert sind." },
      { id: "grau", text: "Das Bild hat vier Graustufen", fehlercode: "pbm-p1-grau", hinweis: "Vier Graustufen brauchen 2 Bit je Pixel. Hier stehen nur 0 und 1, also 1 Bit je Pixel." },
      { id: "farbe", text: "Das Bild hat drei Farben", fehlercode: "pbm-p1-farbe", hinweis: "In den Pixelzeilen kommen nur 0 und 1 vor, also nur zwei Möglichkeiten: weiß und schwarz." },
    ];
  } else {
    auftrag = `${intro} Der Computer kann die Datei nicht richtig anzeigen. Warum?`;
    const warum =
      plan.defekt === "zeile-fehlt"
        ? `Im Kopf stehen ${b} mal ${h}, das sind ${pixel} Pixel. In den Pixelzeilen stehen aber nur ${ziffern} Ziffern, eine Zeile fehlt.`
        : `Im Kopf stehen ${b} mal ${h}, das sind ${pixel} Pixel. In den Pixelzeilen stehen aber nur ${ziffern} Ziffern, die letzte Zeile ist zu kurz.`;
    tipps = [
      "Die Größe in der zweiten Zeile verspricht eine bestimmte Zahl von Pixeln. Die Datei muss so viele Ziffern enthalten.",
      "Rechne Breite mal Höhe. Zähle dann die Ziffern in den Pixelzeilen.",
      plan.defekt === "zeile-fehlt"
        ? "Zähle die Pixelzeilen und vergleiche mit der Höhe in der zweiten Zeile."
        : "Zähle die Ziffern in jeder Pixelzeile und vergleiche mit der Breite in der zweiten Zeile.",
    ];
    erklaerung = warum;
    richtig = "zahl";
    optionen = [
      { id: "zahl", text: "Die Zahl der Ziffern passt nicht zu Breite mal Höhe" },
      { id: "p1", text: "P1 darf nicht in der ersten Zeile stehen", fehlercode: "pbm-fehler-p1", hinweis: "P1 gehört in die erste Zeile. Das ist bei jeder Schwarzweiß-Datei so und kein Fehler." },
      { id: "ziffern", text: "In den Pixelzeilen stehen Nullen und Einsen statt Farben", fehlercode: "pbm-fehler-ziffern", hinweis: "Genau mit 0 und 1 wird ein Schwarzweißbild gespeichert. Das ist kein Fehler. Zähle lieber die Ziffern." },
      { id: "vertauscht", text: "Breite und Höhe sind vertauscht", fehlercode: "pbm-fehler-vertauscht", hinweis: "Vertauscht man Breite und Höhe, bleibt das Produkt gleich. Rechne Breite mal Höhe und zähle die Ziffern." },
    ];
  }

  return {
    id: "bk3-pbm-lesen",
    seed,
    format: "S",
    station: STATION,
    kompetenz: "BK3",
    titel: "Die Bilddatei lesen",
    auftrag,
    tipps,
    erklaerung,
    reiz: { art: "text", text: datei },
    optionen: optionenAus(optionen, z),
    richtig,
  };
}

export const BILD_GENERATOREN_3: readonly WeitererGenerator[] = [
  { id: "bk3-pbm-lesen", format: "S", kompetenz: "BK3", station: STATION, titel: "Die Bilddatei lesen", generator: bk3PbmLesen },
];
