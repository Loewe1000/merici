// Potenz-Duell (Klasse 10 · Kapitel 2 Potenzen): Beide Seiten haben sieben Karten mit Potenzen. In jeder Runde legt die App
// eine Karte offen auf den Tisch, das Kind antwortet mit einer seiner Karten. Die Karte mit dem größeren Wert gewinnt die Runde,
// jede Karte wird nur einmal gespielt. Wer fünf Runden gewinnt, hat das Duell gewonnen.
// Reine Logik ohne React (Oberfläche: ui/PotenzDuell.tsx).
//
// Der Spielwitz: Die starken Karten sparen, die schwachen opfern. Dafür muss das Kind alle Potenzen wirklich ausrechnen
// (negative und rationale Exponenten, Brüche als Basis). Die Reihenfolge der App ist zufällig, aber jede Hand ist so gebaut,
// dass es einen Plan gibt, der mindestens fünf Runden gewinnt.

export type Stufe = 1 | 2 | 3;
export interface Karte { tex: string; wert: number; text: string }
const K = (tex: string, wert: number, text: string): Karte => ({ tex, wert, text });

/** Stufe 1: natürliche Exponenten, auch 0 und 1 */
const POOL_1: Karte[] = [
  K("2^3", 8, "8"), K("3^2", 9, "9"), K("2^5", 32, "32"), K("5^2", 25, "25"), K("10^0", 1, "1"), K("7^1", 7, "7"),
  K("4^3", 64, "64"), K("3^3", 27, "27"), K("2^4", 16, "16"), K("6^2", 36, "36"), K("10^2", 100, "100"), K("5^3", 125, "125"),
  K("3^4", 81, "81"), K("2^7", 128, "128"), K("11^2", 121, "121"), K("9^0", 1.0001, "1"), K("2^2", 4, "4"), K("3^1", 3, "3"),
  K("2^6", 64.0001, "64"), K("4^2", 16.0001, "16"),
];
/** Stufe 2: negative Exponenten, Brüche als Basis */
const POOL_2: Karte[] = [
  K("2^{-3}", 1 / 8, "1/8"), K("10^{-2}", 0.01, "0,01"), K("5^{-1}", 0.2, "0,2"), K("\\left(\\frac{1}{2}\\right)^{-2}", 4, "4"),
  K("\\left(\\frac{1}{3}\\right)^{-2}", 9, "9"), K("3^{-2}", 1 / 9, "1/9"), K("4^{-1}", 0.25, "0,25"), K("10^{-1}", 0.1, "0,1"),
  K("2^{-1}", 0.5, "0,5"), K("\\left(\\frac{2}{3}\\right)^{-1}", 1.5, "1,5"), K("\\left(0{,}1\\right)^{-2}", 100, "100"), K("10^0", 1, "1"),
  K("2^{-5}", 1 / 32, "1/32"), K("\\left(\\frac{1}{5}\\right)^{-1}", 5, "5"), K("2^4", 16, "16"), K("\\left(\\frac{3}{2}\\right)^{-2}", 4 / 9, "4/9"),
  K("\\left(\\frac{1}{4}\\right)^{-3}", 64, "64"), K("7^{-1}", 1 / 7, "1/7"), K("\\left(0{,}5\\right)^{-3}", 8, "8"), K("6^{-2}", 1 / 36, "1/36"),
];
/** Stufe 3: rationale Exponenten, Wurzeln */
const POOL_3: Karte[] = [
  K("16^{\\frac{1}{2}}", 4, "4"), K("8^{\\frac{1}{3}}", 2, "2"), K("27^{\\frac{2}{3}}", 9, "9"), K("4^{-\\frac{1}{2}}", 0.5, "0,5"),
  K("9^{\\frac{3}{2}}", 27, "27"), K("81^{\\frac{1}{4}}", 3, "3"), K("100^{\\frac{1}{2}}", 10, "10"), K("125^{\\frac{1}{3}}", 5, "5"),
  K("16^{\\frac{3}{4}}", 8, "8"), K("16^{-\\frac{1}{2}}", 0.25, "0,25"), K("27^{-\\frac{1}{3}}", 1 / 3, "1/3"), K("49^{\\frac{1}{2}}", 7, "7"),
  K("25^{-\\frac{1}{2}}", 0.2, "0,2"), K("36^{\\frac{1}{2}}", 6, "6"), K("64^{\\frac{2}{3}}", 16, "16"), K("49^{\\frac{3}{2}}", 343, "343"),
  K("1000^{\\frac{2}{3}}", 100, "100"), K("32^{\\frac{3}{5}}", 8.0001, "8"), K("8^{-\\frac{2}{3}}", 0.25001, "0,25"), K("\\sqrt[3]{64}", 4.0001, "4"), K("\\sqrt{121}", 11, "11"), K("\\sqrt{144}", 12, "12"), K("\\sqrt[3]{512}", 8.0002, "8"), K("\\sqrt{81}", 9.0001, "9"), K("\\sqrt[4]{16}", 2.0001, "2"),
];
const POOLS: Record<Stufe, Karte[]> = { 1: POOL_1, 2: POOL_2, 3: POOL_3 };

export interface Duell { kind: Karte[]; app: Karte[]; reihenfolge: number[] }

export const SIEGE = 5;
export const RUNDEN_DUELL = 7;

type Rnd = () => number;
function mische<T>(rnd: Rnd, xs: readonly T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/** Höchstzahl gewonnener Runden, wenn man die Reihenfolge der Gegnerkarten schon kennt (zwei Zeiger über sortierte Listen) */
export function besterPlan(kind: readonly Karte[], app: readonly Karte[]): number {
  const k = kind.map((c) => c.wert).sort((a, b) => a - b);
  const a = app.map((c) => c.wert).sort((x, y) => x - y);
  let i = 0, siege = 0;
  for (const wert of k) if (i < a.length && wert > a[i]) { siege++; i++; }
  return siege;
}

/** Kleinste eigene Karte (Index in `rest`), die die Gegnerkarte schlägt; sonst die kleinste überhaupt */
export function klugerZug(rest: readonly Karte[], gegner: Karte): number {
  let beste = -1, kleinste = 0;
  rest.forEach((c, i) => {
    if (c.wert < rest[kleinste].wert) kleinste = i;
    if (c.wert > gegner.wert && (beste < 0 || c.wert < rest[beste].wert)) beste = i;
  });
  return beste >= 0 ? beste : kleinste;
}

function spiele(kind: Karte[], app: Karte[], reihenfolge: number[], zug: (rest: Karte[], g: Karte) => number): number {
  const rest = [...kind];
  let siege = 0;
  for (const idx of reihenfolge) {
    const g = app[idx];
    const i = zug(rest, g);
    if (rest[i].wert > g.wert) siege++;
    rest.splice(i, 1);
  }
  return siege;
}

export function neuesDuell(stufe: Stufe, rnd: Rnd): Duell {
  const pool = POOLS[stufe];
  for (let versuch = 0; versuch < 5000; versuch++) {
    const gemischt = mische(rnd, pool);
    const gewaehlt: Karte[] = [];
    for (const k of gemischt) {
      if (gewaehlt.every((g) => Math.abs(g.wert - k.wert) > 1e-6 && g.text !== k.text)) gewaehlt.push(k);
      if (gewaehlt.length === 14) break;
    }
    if (gewaehlt.length < 14) continue;
    const kind = gewaehlt.slice(0, 7);
    const app = gewaehlt.slice(7);
    const plan = besterPlan(kind, app);
    if (plan !== 6) continue;
    // ausgeglichene Hände: Bei zufälliger Wahl gewinnt das Kind im Schnitt nur etwa jede zweite Runde
    const paare = kind.reduce((n, k) => n + app.filter((a) => k.wert > a.wert).length, 0);
    if (paare > 22) continue;
    const reihenfolge = mische(rnd, [0, 1, 2, 3, 4, 5, 6]);
    // der kluge Plan holt wirklich alle möglichen Siege, die stärkste Karte zuerst spielen dagegen nicht
    if (spiele(kind, app, reihenfolge, klugerZug) !== plan) continue;
    const gierig = spiele(kind, app, reihenfolge, (rest) => rest.reduce((m, c, i) => (c.wert > rest[m].wert ? i : m), 0));
    if (gierig >= SIEGE) continue;
    // auch „immer die kleinste Karte“ und ein einfaches Raten reichen nicht
    const schwach = spiele(kind, app, reihenfolge, (rest) => rest.reduce((m, c, i) => (c.wert < rest[m].wert ? i : m), 0));
    if (schwach >= SIEGE) continue;
    return { kind: mische(rnd, kind), app, reihenfolge };
  }
  throw new Error("Kein Duell gefunden");
}

/** Gewinnt die Kinderkarte? (Gleichstand kommt nicht vor: alle Werte sind verschieden) */
export const schlaegt = (kind: Karte, app: Karte) => kind.wert > app.wert;

/** Hätte eine kleinere Karte aus `rest` die Runde auch gewonnen? */
export function haetteKleinereGereicht(rest: readonly Karte[], gespielt: Karte, gegner: Karte): boolean {
  return gespielt.wert > gegner.wert && rest.some((c) => c !== gespielt && c.wert > gegner.wert && c.wert < gespielt.wert);
}
