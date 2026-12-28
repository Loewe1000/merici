// knobel-winkel-gerade-ebene: Auf der Kippe. Ein Körper kippt so, dass seine Ecken gleichmäßig verteilt übereinander liegen. Höhen sind Skalarprodukte mit dem Pfeil.
// Fassungen: x₁ und x₂ tauschen und jede für sich spiegeln (x₃ nicht, das Haus soll stehen). Alle Pfeile probiert der Generator selbst durch.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { huelle } from "@schule/luecken/src/content/knobel/art-haut";
import { istTreppe, treppe, type KippkoerperBrett } from "@schule/luecken/src/content/knobel/art-kippkoerper";
import { minus3, skalar, type V3 } from "@schule/luecken/src/content/knobel/raum";
import type { Level, Rng } from "../../types";
import { coin, type Draft, pick, raetselBlock } from "../util-knobel5";
import { reihung } from "../knobel-k10-raetsel/fassungen";
import { vektorTex } from "./raumlage";

const BIS = 9;
/** Buchstabe = Körper, dahinter seine Maße (siehe eckenVon) */
const RAETSEL: Record<Level, string> = {
  1: `P23001 O321 P23002 D34001 O112 D14022 D16022 P23003 D23004 D14002 D34023 P24124 P62313 P34001 D43002 P54005 P64322 D12024 P64324 D55034 D46031 D24011
    O113 D55033 P32004 P24001 O432 P64325 P42212 O211`,
  2: `Q331 T3301303 Q322 S23113 T3302212 Q433 Q554 Q632 T3301202 Q521 Q541 T2303323 T1303323 T1303121 S33104 S54111 T1302313 T2301303 Q311 Q542 T2302313
    Q621 T2302111 Q332 Q611 Q661 S12303 S32113 S34213 Q432`,
  3: `H320221602 W44212 H220241704 W44213 H120241704 H240442704 H220221602 H260623602 H140442704 H120211301 H240412301 H340422602 H260643704 W24113
    H320211301 H120221602 H140412301 H160643704 Z441225 H220211301 W24111 W24112 Z221115 H140422602 H360643704 H340412301 H160613301 H360613301`,
};
interface Koerper { /** „die Pyramide“, im Auftrag */ frage: string; tipp: string; ueber: string }
const KOERPER: Record<string, Koerper> = {
  P: { frage: "die Pyramide so, dass ihre fünf Ecken", tipp: "Die vier Ecken der Grundfläche haben die Höhen h, h + u, h + v und h + u + v. Welche vier der Zahlen 0 bis 4 passen dazu?", ueber: "Die Spitze der Pyramide liegt dabei ganz oben, ganz unten oder genau in der Mitte. Etwas anderes geht nicht." },
  D: { frage: "das Prisma so, dass seine sechs Ecken", tipp: "Vorder- und Rückseite sind gleich. Die sechs Höhen 0 bis 5 zerfallen also in zwei gleiche Dreiergruppen, die nur verschoben sind.", ueber: "Es gibt nur zwei Sorten von Lösungen: Eine Dreiecksfläche liegt ganz über der anderen, oder die Ecken der beiden wechseln sich ab." },
  O: { frage: "die Doppelpyramide so, dass ihre sechs Ecken", tipp: "Gegenüberliegende Ecken liegen gleich weit über und unter der Mitte. Wie liegen dann sechs gleichmäßige Höhen um die Mitte herum?", ueber: "Von der Mitte aus gezählt liegen die Ecken eine halbe, anderthalb und zweieinhalb Stufen hoch und ebenso tief." },
  Q: { frage: "den Quader so, dass seine acht Ecken", tipp: "Jede Höhe ist eine Summe aus den Höhen der drei Kanten, die an einer Ecke beginnen. Aus drei Zahlen sollen alle Höhen von 0 bis 7 entstehen.", ueber: "In den Höhen steckt das Zweiersystem: Mit 1, 2 und 4 lässt sich jede Zahl von 0 bis 7 auf genau eine Art zusammensetzen." },
  T: { frage: "den Balken so, dass seine acht Ecken", tipp: "Vorder- und Rückseite sind zwei gleiche Vierergruppen, nur verschoben. Und die lange Seite des Trapezes überwindet dreimal so viel wie die kurze.", ueber: "Das klappt nur bei ganz wenigen Trapezen. Hier ist die lange Seite dreimal so lang wie die kurze, beim Verhältnis 2 : 1 ginge es nie." },
  S: { frage: "die schiefe Kiste so, dass ihre acht Ecken", tipp: "Jede Höhe ist eine Summe aus den Höhen der drei Kanten, die an einer Ecke beginnen. Aus drei Zahlen sollen alle Höhen von 0 bis 7 entstehen.", ueber: "Auch schief gilt das Zweiersystem: Die drei Kanten an einer Ecke überwinden 1, 2 und 4 Stufen." },
  H: { frage: "das Haus so, dass seine zehn Ecken", tipp: "Vorder- und Rückseite sind gleich. Die zehn Höhen 0 bis 9 zerfallen also in zwei gleiche Fünfergruppen, die nur verschoben sind.", ueber: "Zehn Ecken, zehn gleiche Stufen. Das geht nur bei ganz wenigen Dachformen." },
  W: { frage: "das Dach so, dass seine sechs Ecken", tipp: "Der First ist parallel zu einer Seite der Grundfläche, nur kürzer. In welchem Verhältnis stehen dann ihre Höhenunterschiede?", ueber: "Alle sechs Ecken gleichmäßig zu staffeln geht nur bei wenigen Dachformen. Diese ist eine davon." },
  Z: { frage: "den Turm so, dass seine neun Ecken", tipp: "Die acht Ecken unter dem Dach sind ein Quader. Welche Höhe von 0 bis 8 kann man weglassen, sodass acht passende übrig bleiben?", ueber: "Neun Ecken, neun Stufen: Die Spitze passt nur in die eine Lücke, die der Quader frei lässt." },
};
function eckenVon(z: string): V3[] {
  const r = [...z.slice(1)].map(Number), [a, b, c, d, e, f] = r, quader = (): V3[] => [0, a].flatMap((x) => [0, b].flatMap((y) => [0, c].map((h): V3 => [x, y, h])));
  switch (z[0]) {
    case "P": return [[0, 0, 0], [a, 0, 0], [a, b, 0], [0, b, 0], [c, d, e]]; // Grundfläche a mal b, Spitze (c, d, e)
    case "O": return [[a, 0, 0], [-a, 0, 0], [0, b, 0], [0, -b, 0], [0, 0, c], [0, 0, -c]];
    case "Q": return quader();
    case "Z": return [...quader(), [d, e, f]];
    case "S": return [0, b].flatMap((y) => ([[0, 0], [a, 0], [a, 1], [0, 1]] as const).map(([x, u]): V3 => [x + u * c, y + u * d, u * e]));
    case "W": return [[0, 0, 0], [a, 0, 0], [a, b, 0], [0, b, 0], [c, d, e], [c, b - d, e]];
    default: { const v = Array.from({ length: r.length >> 1 }, (_, i) => [r[2 * i + 1], r[2 * i + 2]]); return [0, a].flatMap((y) => [[0, 0], ...v].map(([x, h]): V3 => [x, y, h])); } // Prisma: Tiefe a, dann die Ecken der Vorderseite
  }
}
const kosten = (v: V3): number => v.reduce((s, n) => s + Math.abs(n) + (n < 0 ? 0.4 : 0), 0);
/** alle Pfeile, einfache zuerst */
const PFEILE = Array.from({ length: (2 * BIS + 1) ** 3 }, (_, i): V3 => [i % 19, Math.floor(i / 19) % 19, Math.floor(i / 361)].map((n) => n - BIS) as V3).sort((a, b) => kosten(a) - kosten(b));

function erzeuge(level: Level, rng: Rng): Draft {
  const z = pick(rng, RAETSEL[level].split(/\s+/)), k = KOERPER[z[0]], roh = eckenVon(z), tausch = coin(rng), um = [coin(rng), coin(rng)], von = [0, 1].map((a) => { const l = roh.map((p) => p[a]); return Math.min(...l) + Math.max(...l); });
  const ecken = roh.map((p): V3 => { const [x, y] = [0, 1].map((a) => (um[a] ? von[a] - p[a] : p[a])); return tausch ? [y, x, p[2]] : [x, y, p[2]]; }), namen = "ABCDEFGHKL".slice(0, ecken.length), name = (i: number) => namen[i];
  const pfeil = PFEILE.find((n) => istTreppe(ecken, n))!, stufen = treppe(ecken, pfeil), lage = ecken.map((_, i) => stufen.findIndex((s) => s.ecken[0] === i)), tief = stufen[0].ecken[0], stufe = stufen[1].hoehe, n = ecken.length;
  const nachbarn = [...new Set(huelle(ecken).flatMap(({ ecken: e }) => { const i = e.indexOf(tief); return i < 0 ? [] : [e[(i + 1) % e.length], e[(i + e.length - 1) % e.length]]; }))].sort((a, b) => a - b);
  const brett: KippkoerperBrett = { art: "kippkoerper", ecken, namen, bis: BIS };
  return knobelAufgabe({
    frage: `Kippe ${k.frage} alle verschieden hoch liegen, jede um dasselbe Stück höher als die vorige.`,
    regelzeile: "Du stellst einen Pfeil ein. Der Körper kippt, bis der Pfeil senkrecht nach oben zeigt.",
    brett, loesung: { art: "kippkoerper", pfeil }, formeln: true, ablauf: { dauer: 3.6 }, regeln: [{ r: "kippkoerper.treppe" }],
    tipps: [
      "Parallele Kanten derselben Länge überwinden beim Kippen immer denselben Höhenunterschied. Welche sind das hier?",
      k.tipp,
      `Bei einer Lösung liegen die Ecken A, B und C auf den Stufen ${lage[0]}, ${lage[1]} und ${lage[2]}. Gezählt wird von unten ab 0.`,
    ],
    weg: [
      { titel: "Höhe und Skalarprodukt", text: "Zeigt der Pfeil nach oben, dann ist das Skalarprodukt aus Pfeil und Kantenvektor der Höhenunterschied an dieser Kante, bis auf einen gemeinsamen Faktor." },
      { titel: "Reihenfolge", text: `Verteile zuerst die Stufen 0 bis ${n - 1}. Eine passende Reihenfolge von unten nach oben ist\n${stufen.map((s) => name(s.ecken[0])).join(", ")}` },
      { titel: "Pfeil", text: `Von der tiefsten Ecke ${name(tief)} gehen Kanten zu ${reihung(nachbarn.map(name))}. Für jede wird das Skalarprodukt aus Kantenvektor und Pfeil berechnet.`, rechnung: nachbarn.map((i) => { const v = minus3(ecken[i], ecken[tief]); return `$\\text{${name(tief)} nach ${name(i)}}\\quad ${vektorTex(v)}\\cdot${vektorTex(pfeil)}=${skalar(v, pfeil)}$`; }) },
      { titel: "Probe", text: `Eine Stufe ist hier ${stufe}. Damit liegen ${reihung(nachbarn.map(name))} auf den Stufen ${reihung(nachbarn.map((i) => lage[i]))}.` },
    ],
    ueberraschung: k.ueber,
  });
}
export const aufDerKippe = raetselBlock("knobel-winkel-gerade-ebene", erzeuge);
