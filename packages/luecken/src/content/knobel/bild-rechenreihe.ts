// Rechenkarten von links nach rechts: „− 6“, „· (−3)“, „: 2“, „− deine Zahl“. Zwei Bilder dazu: „saeulenkette“ (eine Startzahl, Säulen über und unter
// der Null, mit der Marke des Computers) und „tricktabelle“ (drei Kinder mit eigenen Startzahlen, nach jeder Karte eine Spalte).
import { knobelKartenBild } from "./arten";
import { bruch, bruchLesen, bruchText, durch, gleich, mal, minus, plus, type Bruch } from "./bruch";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";
import type { Karte, KartenBrett, Teil } from "./typen";

export interface Saeulenkette { start: number; computer: number; /** nach jeder Karte höchstens */ decke?: number; /** Rand der Zeichnung oben und unten; was darüber hinausgeht, wird abgeschnitten gezeichnet */ hoch: number; tief: number }
declare module "./typen" {
  interface KartenBilder { saeulenkette: Saeulenkette; tricktabelle: { kinder: number[]; /** hier sollen alle landen; fehlt = jedes bei seiner eigenen Zahl */ ziel?: number } }
  interface KartenFormen { eigenezahl: true; rechenkarte: true }
}
export const EIGENE = "− deine Zahl";
/** eine Karte anwenden; eigene = Zahl, mit der das Kind angefangen hat */
export function wendeAn(karte: string, zahl: Bruch, eigene: Bruch): Bruch {
  if (karte === EIGENE) return minus(zahl, eigene);
  const b = bruchLesen(karte.slice(2).replace(/[()]/g, ""));
  if (!b) throw new Error(`Rechenkarte ${karte}`);
  return karte[0] === "+" ? plus(zahl, b) : karte[0] === "−" ? minus(zahl, b) : karte[0] === "·" ? mal(zahl, b) : durch(zahl, b)!;
}
/** Zahlen nach jeder Karte, vorn der Anfang; hört am ersten leeren Platz auf */
export function rechenlauf(start: number, karten: readonly (string | null)[]): Bruch[] {
  const s = bruch(start), lauf: Bruch[] = [s];
  for (const k of karten) { if (k === null) break; lauf.push(wendeAn(k, lauf[lauf.length - 1], s)); }
  return lauf;
}
export const gelegt = (v: Versuch): (string | null)[] => Array.from({ length: v.plaetze }, (_, i) => v.text(i));
export const rechenKarte = (text: string): Karte => (text === EIGENE ? { text, form: "eigenezahl" } : { text, form: "rechenkarte" });
const minuszeichen = (n: number) => String(n).replace("-", "−");

knobelKartenBild("saeulenkette", (b) => `Anfang ${minuszeichen(b.start)}, die Karten rechnen von links nach rechts. Der Computer landet bei ${minuszeichen(b.computer)}.${b.decke === undefined ? "" : ` Nie größer als ${b.decke}.`}`);
knobelKartenBild("tricktabelle", (b) => `Drei Kinder starten mit ${b.kinder.map(minuszeichen).join(", ")}, die Karten rechnen von links nach rechts.`);

/** letzte Zahl. Daten: start */
knobelMessung("reihe.ende", (v, d) => { const l = rechenlauf(Number(d.start), gelegt(v)); return l.length === v.plaetze + 1 ? bruchText(l[l.length - 1]) : null; });
/** Keine Zahl nach einer Karte über der Decke. Daten: start, decke */
knobelRegel("reihe.decke", (v, d) => {
  const k = gelegt(v), l = rechenlauf(Number(d.start), k), bei = l.findIndex((z, i) => i > 0 && z[0] > Number(d.decke) * z[1]);
  return bei < 0 ? null : `Nach der Karte „${k[bei - 1]}“ hast du ${bruchText(l[bei])}. Erlaubt ist höchstens ${Number(d.decke)}.`;
});
/** Tiefer als der Computer. Daten: start, computer */
knobelRegel("reihe.tiefer", (v, d) => {
  const l = rechenlauf(Number(d.start), gelegt(v)), ende = l[l.length - 1], c = Number(d.computer);
  if (ende[0] < c * ende[1]) return null;
  return gleich(ende, bruch(c)) ? `Du landest wie der Computer bei ${minuszeichen(c)}. Du sollst tiefer landen.` : `Du landest bei ${bruchText(ende)}. Du sollst tiefer als ${minuszeichen(c)} landen.`;
});
/** tiefste mögliche Zahl erreicht (Bedingung für den Schlusssatz). Daten: start, beste */
knobelRegel("reihe.beste", (v, d) => { const l = rechenlauf(Number(d.start), gelegt(v)); return gleich(l[l.length - 1], bruch(Number(d.beste))) ? null : "Es geht noch tiefer."; });
/** Alle Kinder landen beim Ziel (fehlt = bei der eigenen Zahl). Daten: kinder, ziel? */
knobelRegel("trick.ende", (v, d) => {
  const kinder = d.kinder as number[], k = gelegt(v), enden = kinder.map((s) => { const l = rechenlauf(s, k); return l[l.length - 1]; }), eigene = d.ziel === undefined;
  if (enden.every((e, i) => gleich(e, bruch(eigene ? kinder[i] : Number(d.ziel))))) return null;
  const alleGleich = enden.every((e) => gleich(e, enden[0])), [a, b, c] = enden.map((e) => bruchText(e)), soll = eigene ? "Jedes Kind soll wieder seine eigene Zahl haben." : `${alleGleich ? "Sie" : "Alle"} sollen bei ${minuszeichen(Number(d.ziel))} landen.`;
  return `${alleGleich ? `Alle landen bei ${a}.` : `Am Ende stehen ${a}, ${b} und ${c}.`} ${soll}`;
});

/** Spalte je Karte, vorn der Anfang */
const SPALTE = 1.08, ANFANG = 1.2;
const plaetzeReihe = (n: number, y: number, x0: number, fest?: number): Teil[] => Array.from({ length: n }, (_, i): Teil => ({ k: "platz", x: x0 + ANFANG + i * SPALTE + 0.04, y, name: `${i + 1}`, ...(fest !== undefined && i === n - 1 ? { fest } : {}) }));
export function saeulenBrett(karten: readonly string[], bild: Saeulenkette): KartenBrett {
  // ohne Decke steht die Marke des Computers rechts neben den Säulen, sonst wären sechs Karten zu klein
  const n = karten.length, ganz = ANFANG + n * SPALTE + (bild.decke === undefined ? 1.15 : 0), breite = Math.max(6.9, ganz + 0.1), x0 = (breite - ganz) / 2, h = 4.1;
  return { art: "karten", breite, hoehe: h + 1.1, karten: karten.map(rechenKarte), teile: [{ k: "bild", x: x0, y: 0, b: ganz, h, bild: { art: "saeulenkette", ...bild } }, ...plaetzeReihe(n, h + 0.08, x0)], fehlt: "Lege alle Karten in die Reihe." };
}
/** fest = der letzte Platz ist mit „− deine Zahl“ belegt, davor so viele freie Plätze */
export function trickBrett(kinder: number[], karten: readonly string[], ziel: number | undefined, plaetze: number, fest: boolean): KartenBrett {
  const alle = fest ? [...karten, EIGENE] : karten, ganz = ANFANG + plaetze * SPALTE, breite = Math.max(6.9, ganz + 0.1), x0 = (breite - ganz) / 2;
  return { art: "karten", breite, hoehe: 4.0, karten: alle.map(rechenKarte), teile: [{ k: "bild", x: x0, y: 1.15, b: ganz, h: 2.85, bild: { art: "tricktabelle", kinder, ...(ziel === undefined ? {} : { ziel }) } }, ...plaetzeReihe(plaetze, 0.05, x0, fest ? karten.length : undefined)], ...(fest ? {} : { fehlt: "Lege alle Karten in die Reihe." }) };
}
