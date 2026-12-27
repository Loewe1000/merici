// knobel-qschar-extrema: Das rohe Ei. Über den Berg geht es nicht, der Berg muss verschwinden: Bei manchen a und b hat der Graph nur ein Tal, und dort gehört
// das Ei zu keiner Seite. Start, Ziel und den kürzesten Weg sucht der Generator selbst.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { eiLoesung, eiTermText, eiWeg, fWert, KNOPF, type RoheseiBrett, taeler, talName, tiefpunkt, zugGruppen } from "@schule/luecken/src/content/knobel/art-rohesei";
import type { Level, Rng } from "../../types";
import { type Draft, fmt, pick, raetselBlock, randInt } from "../util-knobel5";
import { oft } from "./oft";

type Familie = Pick<RoheseiBrett, "kubik" | "sechs" | "schritt" | "aBereich" | "bBereich">;
const FAMILIEN: Familie[][] = [
  [{ kubik: 0, schritt: [1, 1], aBereich: [-5, 2], bBereich: [-6, 6] }, { kubik: 0, schritt: [2, 2], aBereich: [-8, 4], bBereich: [-16, 16] }],
  [-2, 2].map((kubik) => ({ kubik, schritt: [1, 1], aBereich: [-4, 4], bBereich: [-7, 7] }) as Familie).concat([{ kubik: -4, schritt: [1, 1], aBereich: [1, 8], bBereich: [-10, 6] }, { kubik: 4, schritt: [1, 1], aBereich: [1, 8], bBereich: [-6, 10] }]),
  [
    { kubik: 0, sechs: 6, schritt: [4, 8], aBereich: [2, 26], bBereich: [-32, 32] }, { kubik: 0, sechs: 5, schritt: [3, 5], aBereich: [1, 19], bBereich: [-20, 20] },
    { kubik: 0, sechs: 4, schritt: [2, 4], aBereich: [1, 11], bBereich: [-12, 12] }, { kubik: 0, sechs: 3, schritt: [1, 2], aBereich: [0, 7], bBereich: [-6, 6] },
    { kubik: 0, sechs: 7, schritt: [5, 10], aBereich: [3, 38], bBereich: [-50, 50] }, { kubik: 0, sechs: 6, schritt: [3, 8], aBereich: [2, 26], bBereich: [-32, 32] },
  ],
];
const KURZ = [6, 10, 14], LANG = [16, 18, 24];

/** So tief ist das flachere der beiden Täler, verglichen mit dem ganzen Bild: Zu flache sieht man nicht. */
function sichtbar(b: RoheseiBrett): boolean {
  const [p, q] = [b.tal, b.ziel].map((i) => tiefpunkt(b, ...b.start, i)).sort((x, y) => x - y), f = (x: number) => fWert(b, ...b.start, x), werte = Array.from({ length: 41 }, (_, i) => f(p + ((q - p) * i) / 40));
  return Math.max(...werte) - Math.max(f(p), f(q)) >= 0.07 * (Math.max(...werte) - Math.min(...werte) + 4);
}
function rohes(level: Level, rng: Rng): { brett: RoheseiBrett; weg: string } | null {
  const f = pick(rng, FAMILIEN[level - 1]), wert = ([von, bis]: [number, number], s: number) => von + s * randInt(rng, 0, (bis - von) / s), start: [number, number] = [wert(f.aBereich, f.schritt[0]), wert(f.bBereich, f.schritt[1])], da = taeler(f, ...start);
  if (da.length < 2) return null;
  const tal = pick(rng, da), ziel = pick(rng, da.filter((i) => i !== tal)), brett: RoheseiBrett = { art: "rohesei", ...f, start, tal, ziel };
  if (!sichtbar(brett)) return null;
  const weg = eiLoesung(brett);
  return weg && weg.length >= KURZ[level - 1] && weg.length <= LANG[level - 1] ? { brett: level === 1 ? brett : { ...brett, zuege: weg.length + 4 }, weg } : null;
}

function erzeuge(level: Level, rng: Rng): Draft {
  const { brett, weg } = oft(() => rohes(level, rng)), { start, tal, ziel } = brett, oben = Math.max(...eiWeg(brett, weg)!.lagen.map((l) => l.a)), knopf = ziel > tal ? "b" : "B";
  // nur b in Richtung Zieltal: nach so vielen Zügen rollt das Ei
  const rollt = Array.from({ length: 16 }, (_, i) => i + 1).find((n) => eiWeg(brett, knopf.repeat(n))?.bruch);
  return knobelAufgabe({
    frage: `Das rohe Ei liegt im ${talName(brett, tal)} Tal. Verändere den Graphen mit a und b, bis es im ${talName(brett, ziel)} liegt, ohne dass es je hinunterrollt. Am Ende stehen a und b wieder wie jetzt.`,
    regelzeile: `$f(x) = ${eiTermText(brett).replaceAll("⁴", "^4").replaceAll("⁶", "^6").replaceAll("³", "^3").replaceAll("²", "^2").replaceAll("−", "-").replaceAll("·", "\\cdot")}$${brett.zuege ? `, höchstens ${brett.zuege} Züge` : ""}`,
    brett, regeln: [{ r: "rohesei.amZiel" }], loesung: { art: "rohesei", zuege: weg }, formeln: true, ablauf: { dauer: 4, wann: "geloest" },
    tipps: [
      "Drück nur auf $b$, bis das Ei rollt. Was ist kurz davor mit seinem Tal passiert?",
      level === 3 ? "Zwei Täler können zu einem verschmelzen, ohne dass etwas rollt. Such dafür Werte, bei denen es zwischen ihnen keinen Hochpunkt mehr gibt, und teil sie danach wieder."
        : "Es gibt Werte, bei denen der Graph nur noch ein einziges Tal hat. Bring das Ei dorthin und lass danach zwei Täler wieder entstehen.",
      `Bei einer Lösung wird $a$ unterwegs bis auf ${fmt(oben)} vergrößert.`,
    ],
    weg: [
      { titel: "Eine Zahl reicht nicht", text: rollt ? `Bei $b = ${fmt(start[1] + KNOPF[knopf][1] * rollt * brett.schritt[1]).replace("−", "-")}$ hat das Tal mit dem Ei keinen Tiefpunkt mehr, das Ei rollt.` : "Mit $b$ allein bleibt das Ei in seinem Tal, bis dieses verschwindet und es rollt." },
      { titel: "Den Berg verschwinden lassen", text: "Mit größerem $a$ wird der Berg zwischen den Tälern flacher, bis Hochpunkt und Tiefpunkt zusammenfallen und verschwinden." },
      { titel: "Drüben wieder teilen", text: "Dann gehört das Ei zu keinem bestimmten Tal mehr. Mit $b$ schiebst du es auf die andere Seite, mit $a$ teilst du das Tal wieder." },
      { titel: "Zugfolge", text: `So geht es mit ${weg.length} Zügen:`, rechnung: zugGruppen(weg).map((z) => z.replace(/ ([ab]) /, " $$$1$$ ")) },
    ],
    ueberraschung: level === 1 ? "Alle Zahlen stehen wieder wie am Anfang, der Graph ist derselbe, und trotzdem liegt das Ei woanders."
      : level === 2 ? "Dem Graphen sieht man nicht an, welchen Weg $a$ und $b$ genommen haben. Das verrät nur das Ei." : `Im Plan bist du um ${Math.abs(ziel - tal) === 2 ? "beide Spitzen" : "eine Spitze"} des gefärbten Bereichs herumgelaufen. An jeder Spitze fallen zwei Tiefpunkte und ein Hochpunkt zusammen.`,
  });
}
export const dasRoheEi = raetselBlock("knobel-qschar-extrema", erzeuge);
