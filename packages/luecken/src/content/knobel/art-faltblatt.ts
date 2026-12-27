// Gefaltetes Blatt: Kästchen ausschneiden und erst nach „Prüfen“ aufklappen. Zu sehen ist das linke obere Viertel des Blatts: links und oben ist
// Papierrand, rechts und unten liegen die Falten. Bei dreimal liegt dazu eine schräge Falte an den Kästchen mit Spalte = Zeile.
import { knobelArt } from "./arten";
import { knobelRegel, type Versuch } from "./regeln";
import type { Brett, Zelle } from "./typen";

export interface FaltBrett {
  art: "faltblatt";
  /** Kästchen des gefalteten Blatts */
  spalten: number;
  zeilen: number;
  /** auch schräg gefaltet: nur Kästchen mit Spalte ≤ Zeile (spalten = zeilen) */
  dreimal?: true;
  /** so viele Schnitte sind höchstens möglich */
  schnitte: number;
  /** diese Kästchen (mit Stern) bleiben drin */
  heil?: Zelle[];
  /** was auf dem aufgeklappten Blatt nummeriert wird */
  zaehlt: "loecher" | "teile";
}
/** ausgeschnittene Kästchen als Nummern Zeile · Spalten + Spalte, aufsteigend */
export interface FaltStand { art: "faltblatt"; weg: number[] }
declare module "./typen" { interface BrettArten { faltblatt: FaltBrett } interface StandArten { faltblatt: FaltStand } }

export const imBlatt = (b: FaltBrett, x: number, y: number): boolean => x >= 0 && y >= 0 && x < b.spalten && y < b.zeilen && (!b.dreimal || x <= y);
export const bleibtHeil = (b: FaltBrett, x: number, y: number): boolean => (b.heil ?? []).some(([a, c]) => a === x && c === y);
/** Kästchen des gefalteten Blatts, unter dem das Kästchen (x, y) des ganzen Blatts liegt */
export function gefaltet(b: FaltBrett, x: number, y: number): Zelle {
  const a = Math.min(x, 2 * b.spalten - 1 - x), c = Math.min(y, 2 * b.zeilen - 1 - y);
  return b.dreimal && a > c ? [c, a] : [a, c];
}

/** zusammenhängende Gruppen gleicher Kästchen; schraeg = auch über Ecken */
function gruppen(breit: number, hoch: number, drin: (x: number, y: number) => boolean, schraeg: boolean): Zelle[][] {
  const gesehen = new Set<number>(), out: Zelle[][] = [];
  for (let y = 0; y < hoch; y++) for (let x = 0; x < breit; x++) {
    if (gesehen.has(y * breit + x) || !drin(x, y)) continue;
    const gruppe: Zelle[] = [[x, y]];
    gesehen.add(y * breit + x);
    for (let i = 0; i < gruppe.length; i++) for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      const nx = gruppe[i][0] + dx, ny = gruppe[i][1] + dy, k = ny * breit + nx;
      if ((!schraeg && dx !== 0 && dy !== 0) || nx < 0 || ny < 0 || nx >= breit || ny >= hoch || gesehen.has(k) || !drin(nx, ny)) continue;
      gesehen.add(k);
      gruppe.push([nx, ny]);
    }
    out.push(gruppe);
  }
  return out;
}

export interface Aufgeklappt { breit: number; hoch: number; weg: boolean[][]; loecher: Zelle[][]; kerben: Zelle[][]; teile: Zelle[][] }
/** ganzes Blatt: Löcher (über Ecken verbunden, ohne Papierrand), Kerben am Rand und Papierteile (nur über Seiten verbunden) */
export function klappeAuf(b: FaltBrett, weg: readonly number[]): Aufgeklappt {
  const breit = 2 * b.spalten, hoch = 2 * b.zeilen, raus = new Set(weg);
  const karte = Array.from({ length: hoch }, (_, y) => Array.from({ length: breit }, (_, x) => { const [a, c] = gefaltet(b, x, y); return raus.has(c * b.spalten + a); }));
  const ausschnitte = gruppen(breit, hoch, (x, y) => karte[y][x], true), amRand = ([x, y]: Zelle) => x === 0 || y === 0 || x === breit - 1 || y === hoch - 1;
  return { breit, hoch, weg: karte, loecher: ausschnitte.filter((g) => !g.some(amRand)), kerben: ausschnitte.filter((g) => g.some(amRand)), teile: gruppen(breit, hoch, (x, y) => !karte[y][x], false) };
}

/** schneidet ein Kästchen aus bzw. setzt es wieder ein; null = kein Schnitt mehr übrig oder nicht erlaubt */
export function schneide(b: FaltBrett, s: FaltStand, x: number, y: number): FaltStand | null {
  const k = y * b.spalten + x;
  if (!imBlatt(b, x, y) || bleibtHeil(b, x, y)) return null;
  if (s.weg.includes(k)) return { ...s, weg: s.weg.filter((q) => q !== k) };
  return s.weg.length >= b.schnitte ? null : { ...s, weg: [...s.weg, k].sort((p, q) => p - q) };
}

const ZAHL = ["erste", "zweite", "dritte", "vierte", "fünfte", "sechste"];
/** Ort eines Kästchens in Worten: „in der untersten Reihe das zweite von links“ */
export function kaestchenOrt(b: FaltBrett, [x, y]: Zelle): string {
  const reihe = y === 0 ? "in der obersten Reihe" : y === b.zeilen - 1 ? "in der untersten Reihe" : `in der ${ZAHL[y]}n Reihe von oben`, anzahl = b.dreimal ? y + 1 : b.spalten;
  return anzahl === 1 ? `${reihe} das einzige` : `${reihe} das ${x === anzahl - 1 && x > 1 ? "letzte ganz rechts" : `${ZAHL[x]} von links`}`;
}

const lies = (v: Versuch) => { const brett = v.brett as Brett as FaltBrett, { weg } = v.stand as FaltStand; return { brett, weg, blatt: klappeAuf(brett, weg) }; };

knobelArt("faltblatt", {
  leer: () => ({ art: "faltblatt", weg: [] }),
  istStand: (w) => Array.isArray(w.weg) && w.weg.length <= 60 && w.weg.every((k, i, liste) => Number.isInteger(k) && k >= 0 && k < 100 && (i === 0 || liste[i - 1] < k)),
  passt: (b, s) => s.weg.length <= b.schnitte && s.weg.every((k) => { const x = k % b.spalten, y = Math.floor(k / b.spalten); return imBlatt(b, x, y) && !bleibtHeil(b, x, y); }),
  fehlt: (_, s) => (s.weg.length ? null : "Schneide zuerst ein Kästchen aus."),
  brettText: (b) => `${b.dreimal ? "Dreimal" : "Zweimal"} gefaltetes Blatt mit ${b.spalten} Spalten und ${b.zeilen} Zeilen${b.dreimal ? ", davon nur die Kästchen mit Spalte höchstens so groß wie Zeile" : ""}. Links ${b.dreimal ? "ist" : "und oben ist"} Papierrand, ${b.dreimal ? "unten und schräg" : "rechts und unten"} sind Falten.${b.heil?.length ? ` Mit Stern (Spalte | Zeile): ${b.heil.map(([x, y]) => `(${x + 1} | ${y + 1})`).join(", ")}.` : ""}`,
  standText: (b, s) => { const blatt = klappeAuf(b, s.weg); return `ausgeschnitten (Spalte | Zeile): ${s.weg.map((k) => `(${(k % b.spalten) + 1} | ${Math.floor(k / b.spalten) + 1})`).join(", ") || "nichts"}, aufgeklappt ${blatt.loecher.length} Löcher, ${blatt.teile.length} Teile`; },
  nachbarn: (b, l) => l.weg.flatMap((k) => [{ ...l, weg: l.weg.filter((q) => q !== k) }, ...[k - 1, k + 1, k - b.spalten, k + b.spalten].filter((n) => n >= 0 && !l.weg.includes(n)).map((n) => ({ ...l, weg: [...l.weg.filter((q) => q !== k), n].sort((p, q) => p - q) }))]),
  teile: (s) => s.weg,
});

/** Zahl der Löcher auf dem aufgeklappten Blatt. Daten: ziel */
knobelRegel("falten.loecher", (v, d) => { const n = lies(v).blatt.loecher.length; return n === d.ziel ? null : `Aufgeklappt ${n === 1 ? "ist es ein Loch" : n === 0 ? "ist kein Loch im Blatt" : `sind es ${n} Löcher`}. Gesucht ${d.ziel === 1 ? "ist eins" : `sind ${d.ziel}`}.`; });
/** Zahl der Teile. Daten: ziel */
knobelRegel("falten.teile", (v, d) => { const n = lies(v).blatt.teile.length; return n === d.ziel ? null : `Aufgeklappt ${n === 1 ? "ist es noch ein Teil" : `sind es ${n} Teile`}. Gesucht sind ${d.ziel}.`; });
/** das Blatt bleibt ein Stück */
knobelRegel("falten.ganz", (v) => { const n = lies(v).blatt.teile.length; return n <= 1 ? null : `Das Blatt ist in ${n} Teile zerfallen. Es soll ganz bleiben.`; });
/** genau so viele Kästchen ausgeschnitten. Daten: ziel */
knobelRegel("falten.schnitte", (v, d) => { const n = lies(v).weg.length; return n === d.ziel ? null : `Du hast ${n} Kästchen ausgeschnitten. Es sollen ${d.ziel} sein.`; });
