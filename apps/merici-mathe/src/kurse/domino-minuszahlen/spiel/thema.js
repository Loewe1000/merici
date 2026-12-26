// Thema „Rationale Zahlen“ (Klasse 7). Terme haben höchstens zwei Zahlen: "−3+5", "4−(−2)", "−2·(−3)", "−12:4", "−(−6)", "−1,5".
// Eine negative Zahl nach einem Rechenzeichen steht in Klammern. Wert als ganze Zahl oder Dezimalzahl mit dem Minus − davor.
import { neben, zeichenBild } from "../../maulwurf-domino/spiel/pixelbild.js";
import { satzHtml } from "../../maulwurf-domino/spiel/schrift.js";

const ZAHL = "(\\d+(?:,\\d+)?)",
  ZWEI = new RegExp(`^(−?)${ZAHL}([+−·:])(?:\\(−${ZAHL}\\)|${ZAHL})$`),
  EINS = new RegExp(`^(−?)(?:\\(−${ZAHL}\\)|${ZAHL})$`);
const num = (t) => +t.replace(",", "."),
  /** 1.5 → "1,5", −0.3 → "−0,3". Rundet Rechenreste weg */
  schreib = (x) => {
    const y = Math.round(Math.abs(x) * 1000) / 1000;
    return (x < 0 && y ? "−" : "") + String(y).replace(".", ",");
  };
/**
 * { a, op, b, vorn, innen }: a und b ohne Vorzeichen, vorn: Minus vor a, innen: Minus in der Klammer vor b.
 * „−(−6)“ und einzelne Zahlen haben kein op.
 */
function lies(text) {
  const z = ZWEI.exec(text);
  if (z) return { vorn: !!z[1], a: num(z[2]), op: z[3], innen: !!z[4], b: num(z[4] ?? z[5]) };
  const e = EINS.exec(text);
  if (!e) throw new Error("kein Term mit rationalen Zahlen: " + text);
  return { vorn: !!e[1], a: num(e[2] ?? e[3]), innen: !!e[2] };
}
function rechne({ vorn, a, op, innen, b }) {
  if (!op) return vorn !== innen ? -a : a;
  const x = vorn ? -a : a,
    y = innen ? -b : b;
  return op === "+" ? x + y : op === "−" ? x - y : op === "·" ? x * y : x / y;
}
const wert = (text) => schreib(rechne(lies(text))),
  strich = (t) => t.op === "+" || t.op === "−",
  /** 4−(−2) → 4+2 und −1+(−5) → −1−5 */
  ohneKlammer = (t) => (strich(t) && t.innen ? { ...t, op: t.op === "+" ? "−" : "+", innen: false } : t),
  zeige = ({ vorn, a, op, b }) => (vorn ? "−" : "") + schreib(a) + op + schreib(b);
/**
 * Ein Schritt, dann der Wert, so wie in den Übungen des Kapitels:
 *   4−(−2) = 4+2 = 6      2−7 = −(7−2) = −5      −3−4 = −(3+4) = −7      −3+5 = 5−3 = 2      2·(−3) = −(2·3) = −6
 * kurz: nur das Auflösen der Klammer bleibt stehen
 */
function kette(text, kurz) {
  const t = lies(text),
    ende = wert(text);
  if (!t.op) return text === ende ? [text] : [text, ende];
  const { vorn, a, op, innen, b } = t;
  if (strich(t) && innen) return [text, zeige(ohneKlammer(t)), ende];
  const minus = ende.startsWith("−"),
    betrag = !strich(t) ? schreib(a) + op + schreib(b)
      : vorn === (op === "−") ? `${schreib(a)}+${schreib(b)}`
        : `${schreib(Math.max(a, b))}−${schreib(Math.min(a, b))}`,
    schritt = minus ? `−(${betrag})` : betrag;
  return kurz || schritt === text ? [text, ende] : [text, schritt, ende];
}

// ---------- Fehlvorstellungen ----------
/** Vorzeichen vorn gilt für die ganze Rechnung, sonst kleinere von größerer Zahl: −3+5 = −8, −3−5 = −2, 2−7 = 5 */
const vornFuerAlles = ({ vorn, a, op, b }) => (vorn ? -1 : 1) * (op === "+" ? a + b : Math.abs(a - b));
const irrtuemer = {
  /** alles zusammen, wie es in Heften steht: −3−4 = 7, −3+5 = −8, 2−7 = 5, 4−(−2) = 2, −2·(−3) = −6 */
  typisch(text) {
    const t = { ...lies(text), innen: false };
    if (lies(text).op === undefined) return lies(text).innen ? schreib(-t.a) : wert(text);
    if (!strich(t)) return schreib(rechne(t));
    return schreib(t.vorn && t.op === "−" ? t.a + t.b : vornFuerAlles(t));
  },
  /** Das Vorzeichen vorn gilt für die ganze Rechnung */
  vorn(text) {
    const t = ohneKlammer(lies(text));
    return strich(t) ? schreib(vornFuerAlles(t)) : wert(text);
  },
  /** „Minus und Minus ergibt Plus“, auch wo nur addiert wird: −3−4 = 7, −1+(−5) = 6 */
  immerPlus(text) {
    const t = lies(text);
    return strich(t) && text.split("−").length === 3 ? schreib(t.a + t.b) : wert(text);
  },
  /** übersieht das Minus in der Klammer: 4−(−2) = 2, −2·(−3) = −6 */
  klammer: (text) => schreib(rechne({ ...lies(text), innen: false })),
  /** achtet nicht auf das Vorzeichen des Ergebnisses */
  egal: (text) => wert(text).replace("−", ""),
};

export const THEMA = {
  wert,
  kette,
  /** 3+5 geht im Kopf: Der Tipp nennt das Ergebnis nicht */
  ansatz: (text) => (/^\d+\+\d+$/.test(text) ? [] : undefined),
  irrtuemer,
  karten: {
    klammer: { text: "Neu sind Klammern um negative Zahlen. Plus vor einer negativen Zahl wird Minus:<br>" +
        "−1+(−5) = −1−5 = −6<br>Minus vor einer negativen Zahl wird Plus:", zeige: "4−(−2)" },
    mal: { text: "Neu ist Mal. Bei gleichen Vorzeichen ist das Ergebnis positiv, bei verschiedenen negativ:", zeige: "2·(−3)" },
    geteilt: { text: "Neu ist Geteilt. Für das Vorzeichen gilt dieselbe Regel wie bei Mal:", zeige: "−12:(−4)" },
    komma: { text: "Neu sind Dezimalzahlen. Die Regeln für das Vorzeichen bleiben gleich:", zeige: "−3·(−0,5)" },
  },
  tracht: { weste: 0x3f73a8, tief: 0x2b5078, fliege: 0xe0a53a },
  einfuehrung: { level: "minusdomino-1", grund: () => satzHtml("Von 3 aus 5 nach links geht es 3 bis zur 0 und noch 2 weiter. Darum gilt:") },
  /** Mosaik: die Nummer des Levels mit goldenem Minus, so kräftig wie die Ziffer */
  bild(nr) {
    const zahl = zeichenBild(nr),
      mitte = Math.floor(zahl.length / 2);
    return neben(zahl.map((_, y) => (y === mitte || y === mitte - 1 ? "wwwww" : ".....")), zahl);
  },
};
