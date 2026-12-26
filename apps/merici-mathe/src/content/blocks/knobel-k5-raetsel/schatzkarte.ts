// knobel-zahl-massstab-detektiv: Schatz auf einer Karte finden, von der man nur die Meter kennt, nicht die Länge eines Kästchens.
import { knobelAufgabe, type OrtBild, type PunkteBrett, weglaenge, type Zelle } from "@schule/luecken/src/content/knobel";
import type { Level, Rng } from "../../types";
import { type Draft, fmt, pick, raetselBlock } from "../util-knobel5";
import { reihe } from "./suche";

const XMAX = 10, YMAX = 7;
const ORTE: { name: string; bild: OrtBild; von: string }[] = [
  { name: "Turm", bild: "turm", von: "vom Turm" }, { name: "Eiche", bild: "eiche", von: "von der Eiche" },
  { name: "Brunnen", bild: "brunnen", von: "vom Brunnen" }, { name: "Mühle", bild: "muehle", von: "von der Mühle" },
];
export interface Karte { orte: Zelle[]; meter: number[] }
/** je Aufgabe erst die Orte (x y), dann die Meter in derselben Reihenfolge */
const lies = (n: number, text: string): Karte[] => text.split("; ").map((a) => { const z = a.split(" ").map(Number); return { orte: Array.from({ length: n }, (_, i): Zelle => [z[2 * i], z[2 * i + 1]]), meter: z.slice(2 * n) }; });

/** Stufe 1 hat 3 bis 8 passende Plätze, Stufe 2 und 3 genau einen (alle Kreuzungen und jede Kästchenlänge geprüft) */
export const KARTEN: Record<Level, Karte[]> = {
  1: lies(2,
    "6 1 4 3 180 120; 6 2 1 6 60 240; 7 1 5 5 120 60; 8 6 7 3 120 60; 6 1 4 5 240 60; 2 3 7 1 240 180; 4 2 6 4 180 60; 2 4 4 6 60 180; 5 3 2 2 180 240; 5 2 8 1 180 60; " +
    "1 2 2 6 180 120; 9 2 4 5 120 180; 4 3 6 5 120 60; 5 2 1 6 60 180; 1 3 8 6 60 180; 4 3 8 1 60 120; 6 2 5 5 180 240; 2 3 6 5 180 120; 7 3 1 6 60 240; 3 6 2 1 60 180; " +
    "9 4 6 6 120 60; 2 2 3 6 180 240; 7 4 8 1 180 60; 5 1 7 5 120 60; 6 2 1 5 120 180; 2 1 6 2 120 60; 3 3 2 6 120 60; 9 1 6 3 120 60; 1 5 5 1 60 180; 5 5 2 6 240 180; " +
    "1 4 4 3 180 60; 3 6 8 3 180 120; 9 2 3 6 240 180; 4 4 2 1 60 120; 3 3 7 1 240 180; 5 6 4 1 180 60; 5 3 9 5 60 180; 5 4 8 3 60 180; 4 1 7 6 180 120; 2 3 8 6 60 120",
  ),
  2: lies(3,
    "1 2 9 3 0 5 60 330 180; 5 0 2 1 0 3 225 125 75; 1 3 2 5 8 4 60 70 80; 0 5 1 1 9 5 110 80 40; 1 6 9 3 7 4 275 150 125; 9 3 1 1 8 6 225 125 175; 5 7 1 2 4 0 50 40 70; " +
    "5 5 7 3 8 1 100 60 30; 8 5 3 6 7 7 270 90 240; 6 4 6 1 8 7 150 175 275; 2 1 0 0 6 0 120 160 320; 8 3 4 7 2 2 60 100 120; 0 2 7 0 9 5 105 120 75; 10 5 5 1 2 5 150 105 30; " +
    "9 6 4 7 0 4 60 240 270; 6 1 9 7 5 6 270 180 90; 6 2 1 3 9 7 150 200 100; 2 5 4 4 6 1 360 240 120; 1 0 3 5 10 3 30 60 90; 9 2 10 7 5 6 240 400 160; 5 0 8 3 0 5 300 100 400; " +
    "10 1 4 5 9 6 300 200 400; 10 7 2 1 2 5 100 40 60; 10 0 5 1 10 6 200 120 80; 7 5 1 1 6 0 160 400 240; 1 2 6 3 8 5 120 180 300; 1 0 7 0 9 2 80 320 400; 1 2 9 4 7 6 160 40 120; " +
    "10 6 9 3 0 4 150 90 60; 4 1 3 4 4 7 80 40 120",
  ),
  3: lies(4,
    "1 0 6 7 4 5 7 1 105 120 60 75; 6 2 4 7 8 5 0 7 150 300 100 350; 1 7 0 3 1 0 10 3 150 150 125 175; 6 5 9 5 4 7 1 2 120 240 160 120; 10 2 6 5 2 7 0 0 60 90 135 150; 10 6 6 4 1 0 8 3 105 45 90 30; " +
    "10 0 1 1 4 7 1 4 125 175 125 200; 10 4 3 0 5 7 5 4 160 40 80 60; 5 3 1 2 2 7 10 7 200 200 550 450; 6 1 2 3 4 5 3 1 120 200 120 360; 10 4 7 6 2 3 4 0 75 275 250 175; 1 4 5 6 2 2 6 3 200 100 150 300; " +
    "7 6 6 0 3 5 1 4 300 550 250 100; 6 0 9 1 5 7 9 6 300 400 150 450; 5 2 8 3 5 6 6 4 160 160 120 140; 3 3 10 0 8 1 6 4 140 200 140 160; 10 3 4 2 5 4 7 5 500 200 250 300; 5 5 7 1 0 3 0 0 200 300 300 300; " +
    "7 0 0 1 4 2 4 5 50 110 30 50; 10 7 10 2 0 6 7 0 500 450 250 550; 2 1 1 7 2 5 9 7 210 330 150 180; 10 5 3 0 5 7 1 1 60 300 150 240; 7 3 10 5 0 3 7 0 100 150 125 125; 6 7 4 4 1 5 7 1 400 80 280 200; " +
    "6 3 3 5 6 7 10 0 150 200 350 250; 8 4 3 5 5 0 3 2 80 60 120 40; 5 5 8 6 3 4 10 2 250 250 150 150; 8 4 5 5 3 7 8 7 250 350 500 100; 0 3 10 2 3 5 5 7 250 550 150 350; 5 2 1 6 0 0 7 7 300 200 550 300",
  ),
};

/** Kreuzungen, an denen genau so viele Wege zu einer gemeinsamen Kästchenlänge passen, und diese Länge */
export function plaetze({ orte, meter }: Karte, genau: number): { punkt: Zelle; kaestchen: number[]; laenge: number }[] {
  const alle = Array.from({ length: (XMAX + 1) * (YMAX + 1) }, (_, i): Zelle => [i % (XMAX + 1), Math.floor(i / (XMAX + 1))]);
  return alle.filter((p) => !orte.some((o) => o[0] === p[0] && o[1] === p[1])).flatMap((punkt) => {
    const kaestchen = orte.map((o) => weglaenge(o, punkt)), laengen = kaestchen.map((k, i) => meter[i] / k);
    const laenge = laengen.find((l) => laengen.filter((q) => Math.abs(q - l) < 1e-9).length === genau);
    return laenge === undefined ? [] : [{ punkt, kaestchen, laenge }];
  });
}

const ggt = (a: number, b: number): number => (b ? ggt(b, a % b) : a);
const m = (n: number) => `${fmt(n)} m`;
const mal = (k: number, laenge: number) => `${k} · ${m(laenge)} = ${m(k * laenge)}`;

function erzeuge(level: Level, rng: Rng): Draft {
  const karte = pick(rng, KARTEN[level]), { orte, meter } = karte, n = orte.length, richtig = level === 3 ? 3 : n;
  const alle = plaetze(karte, richtig).sort((a, b) => a.kaestchen[0] - b.kaestchen[0]);
  // Musterlösung: nicht der kürzeste und nicht der längste Weg
  const { punkt, kaestchen, laenge } = alle[Math.floor((alle.length - 1) / 2)];
  const von = ORTE.slice(0, n).map((o) => o.von), wege = von.map((v, i) => `${v} ${m(meter[i])}`);
  const brett: PunkteBrett = {
    art: "punkte", xMax: XMAX, yMax: YMAX, hoechstens: 1, marke: "schatz", fest: orte.map((bei, i) => ({ bei, name: ORTE[i].name, bild: ORTE[i].bild })),
    wege: { meter, ...(level === 3 ? { streichen: true as const } : {}) },
  };
  const gleich = { brett, regeln: [{ r: "massstab", ...(level === 3 ? { genau: 3 } : {}) }], loesung: { art: "punkte" as const, punkte: [punkt] }, regelzeile: "Tippe auf eine Kreuzung. Man geht nur auf den Linien. Alle Kästchen sind gleich lang, aber niemand weiß, wie lang." };

  if (level === 1) {
    const g = ggt(meter[0], meter[1]), [p, q] = meter.map((x) => x / g), [ka, kb] = kaestchen, laengen = [...new Set(alle.map((a) => a.laenge))].sort((a, b) => a - b);
    return knobelAufgabe({
      ...gleich,
      frage: `Zum Schatz sind es ${reihe(wege)}. Wo kann er liegen?`,
      tipps: [
        "Setze den Schatz irgendwohin und schau auf die Kästchen. Welcher Weg müsste länger sein, und wie viel länger?",
        `Immer ${p} Kästchen ${von[0]} ${p === 1 ? "gehört" : "gehören"} zu ${q} ${von[1]}. Es können auch doppelt oder dreimal so viele sein.`,
        `Der Schatz könnte ${ka} Kästchen ${von[0]} entfernt sein.`,
      ],
      weg: [
        { titel: "Meter vergleichen", text: Math.min(p, q) === 1 ? `${m(Math.max(...meter))} sind ${["", "", "doppelt", "dreimal", "viermal"][Math.max(p, q)]} so viel wie ${m(Math.min(...meter))}. Also hat auch der Weg ${von[p > q ? 0 : 1]} ${["", "", "doppelt", "dreimal", "viermal"][Math.max(p, q)]} so viele Kästchen.` : `${m(meter[0])} sind ${p}-mal ${m(g)}, ${m(meter[1])} sind ${q}-mal ${m(g)}. Auf je ${p} Kästchen ${von[0]} kommen also ${q} ${von[1]}.` },
        { titel: "Platz suchen", text: `Hier sind es ${ka} und ${kb} Kästchen. Ein Kästchen ist dann ${m(laenge)} lang.`, rechnung: [mal(ka, laenge), mal(kb, laenge)] },
      ],
      ueberraschungen: laengen.map((l) => ({
        text: `Es gibt ${alle.length} passende Plätze. ${laengen.length === 1 ? `Bei allen ist ein Kästchen ${m(l)} lang.` : `Bei deinem ist ein Kästchen ${m(l)} lang, bei einem anderen ${m(laengen.find((x) => x !== l)!)}.`}`,
        wenn: [{ r: "soll", wert: { m: "kaestchenlaenge" }, ziel: l }],
      })),
      weiterspielen: true,
    });
  }
  if (level === 2) {
    const g = meter.reduce(ggt), teile = meter.map((x) => x / g), oft = kaestchen[0] / teile[0];
    return knobelAufgabe({
      ...gleich,
      frage: `Zum Schatz sind es ${reihe(wege)}. Wo liegt er?`,
      tipps: [
        "Vergleiche die Meter miteinander. Welcher Weg ist länger, und wie viel länger?",
        "Setze den Schatz irgendwohin. Teile bei jedem Weg die Meter durch die Kästchen. Kommt überall dasselbe heraus?",
        `Ein Kästchen ist ${m(laenge)} lang.`,
      ],
      weg: [
        { titel: "Meter vergleichen", text: `In allen drei Wegen steckt die ${g}.`, rechnung: meter.map((x, i) => `${m(x)} = ${teile[i]} · ${m(g)}`) },
        { titel: "Platz suchen", text: oft === 1 ? `Es gibt genau einen Platz mit ${reihe(kaestchen)} Kästchen.` : `${reihe(teile)} Kästchen geht auf dieser Karte an keinem Platz. Mit ${["", "", "doppelt", "dreimal", "viermal"][oft] ?? `${oft}-mal`} so vielen geht es, nämlich mit ${reihe(kaestchen)}.` },
        { titel: "Nachrechnen", text: `Ein Kästchen ist ${m(laenge)} lang.`, rechnung: kaestchen.map((k) => mal(k, laenge)) },
      ],
      ueberraschung: `Ein Kästchen ist ${m(laenge)} lang. Ist es auf dem Papier 1 cm breit, dann heißt der Maßstab 1 : ${fmt(100 * laenge)}.`,
    });
  }
  const falsch = kaestchen.findIndex((k, i) => k * laenge !== meter[i]), gut = [0, 1, 2, 3].filter((i) => i !== falsch);
  return knobelAufgabe({
    ...gleich,
    frage: `Vier Kinder sagen, wie weit es zum Schatz ist: ${wege.join(", ")}. Genau eines irrt sich. Wo liegt der Schatz?`,
    tipps: [
      "Ein Hinweis ist falsch, drei sind richtig. Suche also einen Punkt, an dem drei gut zusammenpassen.",
      "Streiche einen Hinweis und suche mit den anderen drei. Klappt es nicht, streiche einen anderen.",
      `Der Hinweis ${von[falsch]} ist falsch.`,
    ],
    weg: [
      { titel: "Einen Hinweis weglassen", text: `Ohne den Hinweis ${von[falsch]} gibt es einen Platz, an dem alles passt. Ein Kästchen ist dort ${m(laenge)} lang.`, rechnung: gut.map((i) => mal(kaestchen[i], laenge)) },
      { titel: "Den falschen Hinweis prüfen", text: `${von[falsch][0].toUpperCase()}${von[falsch].slice(1)} sind es ${kaestchen[falsch]} Kästchen. Das wären ${m(kaestchen[falsch] * laenge)} statt ${m(meter[falsch])}.` },
    ],
    ueberraschung: `Der Hinweis ${von[falsch]} war falsch. In Wirklichkeit sind es von dort ${m(kaestchen[falsch] * laenge)}.`,
  });
}

export const schatzkarte = raetselBlock("knobel-zahl-massstab-detektiv", erzeuge);
