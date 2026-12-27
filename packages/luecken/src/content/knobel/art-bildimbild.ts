// Brettart „bildimbild“: Kästchen färben oder das ganze Bild verkleinert hineinsetzen, ohne Ende. Gezählt wird der Anteil einer Farbe an der ganzen
// Fläche, exakt als Bruch; gleiche Farben dürfen sich an keiner Seite berühren, auch nicht im kleinen Bild.
import { knobelArt } from "./arten";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";
import type { Brett } from "./typen";

/** Inhalt eines Kästchens: 0 = leer, 1 = Rot, 2 = Blau, 3 = das ganze Bild */
export const BILD = 3;
export interface BildimbildBrett { art: "bildimbild"; /** Kästchen je Seite */ n: 3 | 4; /** 2 = Rot und Blau */ farben: 1 | 2; /** Kästchen mit Schloss: [Nummer, Inhalt] */ fest: [number, number][]; /** gesuchter Anteil von Rot (und Blau): "1/2"; als Marke am Balken */ ziel: string[] }
export interface BildimbildStand { art: "bildimbild"; felder: number[] }
declare module "./typen" {
  interface BrettArten { bildimbild: BildimbildBrett }
  interface StandArten { bildimbild: BildimbildStand }
}
export const FARBEN = ["", "Rot", "Blau"] as const;

const ggt = (a: number, b: number): number => (b ? ggt(b, a % b) : a);
/** Anteil einer Farbe: Bilder zählen nicht mit. null = es gibt nur Bilder */
export function anteilVon(felder: readonly number[], farbe: number): [number, number] | null {
  const z = felder.filter((f) => f === farbe).length, n = felder.filter((f) => f !== BILD).length;
  if (!n) return null;
  const t = ggt(z, n);
  return [z / t, n / t];
}
/** „1/2“, „0“, „1“ */
export const anteilText = (a: readonly [number, number] | null): string => (!a ? "?" : a[1] === 1 ? `${a[0]}` : `${a[0]}/${a[1]}`);
/**
 * Figur in so vielen Stufen, Zeile für Zeile. Jedes Feld nennt Inhalt und Größe des Kästchens, zu dem es gehört: Inhalt + 4 * Nummer, damit zwei Felder
 * desselben Kästchens zu erkennen sind. Auf der letzten Stufe bleibt der Inhalt 3 = Bild stehen.
 */
function entfaltet(n: number, felder: readonly number[], stufen: number): number[] {
  if (stufen === 1) return felder.map((f, i) => f + 4 * i);
  const klein = entfaltet(n, felder, stufen - 1), k = n ** (stufen - 1), g = n * k;
  return Array.from({ length: g * g }, (_, i) => {
    const x = i % g, y = Math.floor(i / g), z = Math.floor(y / k) * n + Math.floor(x / k);
    return felder[z] === BILD ? klein[(y % k) * k + (x % k)] + 4 * n * n * 100 ** (stufen - 1) * (z + 1) : felder[z] + 4 * z;
  });
}
/**
 * Erste Stelle, an der sich gleiche Farben an einer Seite berühren: Mitte der gemeinsamen Seite, in Kästchen des ganzen Bilds. Drei Stufen genügen: Zwei
 * Bilder berühren sich über Farbe an Farbe (Stufe 2) oder Farbe an Bild (Stufe 3), Bild an Bild wiederholt nur, was schon geprüft ist.
 */
export function beruehrung(n: number, felder: readonly number[], farbe: number): { x: number; y: number; lang: number; quer: boolean } | null {
  for (const stufen of [1, 2, 3]) {
    const bild = entfaltet(n, felder, stufen), g = n ** stufen, je = n / g;
    for (let i = 0; i < g * g; i++) {
      if (bild[i] % 4 !== farbe) continue;
      const x = i % g, y = Math.floor(i / g), beruehrt = (j: number) => bild[j] % 4 === farbe && bild[j] !== bild[i];
      if (x < g - 1 && beruehrt(i + 1)) return { x: (x + 1) * je, y: (y + 0.5) * je, lang: je, quer: false };
      if (y < g - 1 && beruehrt(i + g)) return { x: (x + 0.5) * je, y: (y + 1) * je, lang: je, quer: true };
    }
  }
  return null;
}

const b = (v: Versuch) => v.brett as Brett as BildimbildBrett, felder = (v: Versuch) => (v.stand as BildimbildStand).felder;
const ZAEHLER = ["", "ein", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun", "zehn"], NENNER = ["", "", "", "Drittel", "Viertel", "Fünftel", "Sechstel", "Siebtel", "Achtel", "Neuntel", "Zehntel", "Elftel", "Zwölftel"];
/** Anteil in Worten („die Hälfte“, „drei Siebtel“), darüber hinaus als Bruch */
export const anteilWort = (text: string): string => { const [z, n] = text.split("/").map(Number); return text === "1/2" ? "die Hälfte" : ZAEHLER[z] && NENNER[n] ? `${ZAEHLER[z]} ${NENNER[n]}` : text; };
/** „Gesucht ist die Hälfte.“, „Gesucht sind 3/7.“ */
const gesucht = (ziel: string): string => `Gesucht ${/^(die|ein) /.test(anteilWort(ziel)) ? "ist" : "sind"} ${anteilWort(ziel)}.`;
knobelArt("bildimbild", {
  leer: (w) => ({ art: "bildimbild", felder: Array.from({ length: w.n * w.n }, (_, i) => w.fest.find(([k]) => k === i)?.[1] ?? 0) }),
  istStand: (w) => Array.isArray(w.felder) && w.felder.length <= 16 && w.felder.every((f) => Number.isInteger(f) && (f as number) >= 0 && (f as number) <= 3),
  passt: (w, s) => s.felder.length === w.n * w.n && s.felder.every((f) => f === BILD || f <= w.farben) && w.fest.every(([i, f]) => s.felder[i] === f),
  fehlt: (w, s) => (s.felder.some((f, i) => f && !w.fest.some(([k]) => k === i)) ? null : "Färbe zuerst ein Kästchen oder setze ein Bild hinein."),
  brettText: (w) => `Bild aus ${w.n} mal ${w.n} Kästchen. Möglich sind leer, rot${w.farben === 2 ? ", blau" : ""} und das ganze Bild verkleinert.${w.fest.length ? ` Fest: ${w.fest.map(([i, f]) => `Zeile ${Math.floor(i / w.n) + 1} Kästchen ${(i % w.n) + 1} ${["leer", "rot", "blau", "Bild"][f]}`).join(", ")}.` : ""}`,
  standText: (w, s) => Array.from({ length: w.n }, (_, y) => s.felder.slice(y * w.n, (y + 1) * w.n).map((f) => ".RB*"[f]).join("")).join(" / "),
  nachbarn: (w, l) => l.felder.flatMap((f, i): BildimbildStand[] => (w.fest.some(([k]) => k === i) ? [] : [{ art: "bildimbild", felder: l.felder.map((g, j) => (j === i ? (f ? 0 : 1) : g)) }])),
  teile: (s) => s.felder.map((f, i) => `${i}.${f}`),
  maengel: (w) => (w.ziel.length !== w.farben ? ["Je Farbe ein Ziel"] : w.fest.some(([i, f]) => i < 0 || i >= w.n * w.n || (f !== BILD && f > w.farben)) ? ["Vorgegebenes Kästchen passt nicht zum Brett"] : []),
});
/** { m: "bildimbild.anteil", farbe: 1 } → „3/8“ */
knobelMessung("bildimbild.anteil", (v, d) => { const a = anteilVon(felder(v), Number(d.farbe ?? 1)); return a ? anteilText(a) : null; });
knobelRegel("bildimbild.beruehrung", (v) => {
  for (let f = 1; f <= b(v).farben; f++) if (beruehrung(b(v).n, felder(v), f)) return `Zwei ${["", "rote", "blaue"][f]} Flächen berühren sich an einer Seite.`;
  return null;
});
knobelRegel("bildimbild.anteil", (v) => {
  const soll = b(v).ziel, ist = soll.map((_, k) => anteilVon(felder(v), k + 1));
  if (!ist[0]) return "Es gibt nur Bilder im Bild. Dann ist nirgends eine Farbe.";
  const k = soll.findIndex((s, i) => anteilText(ist[i]) !== s);
  if (k < 0) return null;
  const text = anteilText(ist[k]), eins = ist[k]![0] === 1 && ist[k]![1] > 1;
  if (text === "0") return `Es ist noch nichts ${["rot", "blau"][k]}. ${gesucht(soll[k])}`;
  return `${k ? "Rot passt. " : ""}${FARBEN[k + 1]} ${text === "1" ? "ist die ganze Fläche" : `${eins ? "ist" : "sind"} ${anteilWort(text)} der Fläche`}. ${gesucht(soll[k])}`;
});
