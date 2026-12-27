// Brettart „stempel“: ein kleines Muster färben. Beim Stempeln wird jedes gefärbte Kästchen durch das ganze Muster ersetzt. Gezählt werden Teile,
// Löcher und Rand der gestempelten Figur.
import { knobelArt } from "./arten";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";
import type { Brett } from "./typen";

export interface StempelBrett { art: "stempel"; /** Kästchen je Seite */ n: 3 | 4; /** Kästchen, die frei bleiben (Nummern, Zeile für Zeile von oben) */ sperre: number[]; /** so viele Kästchen werden gefärbt */ soll: number }
export interface StempelStand { art: "stempel"; farben: number[] }
declare module "./typen" {
  interface BrettArten { stempel: StempelBrett }
  interface StandArten { stempel: StempelStand }
}

/** Figur nach so vielen Stufen (1 = das Muster selbst, 2 = einmal gestempelt), Zeile für Zeile */
export function gestempelt(n: number, muster: readonly number[], stufe = 2): number[] {
  if (stufe <= 1) return [...muster];
  const klein = gestempelt(n, muster, stufe - 1), k = Math.round(Math.sqrt(klein.length)), g = n * k;
  return Array.from({ length: g * g }, (_, i) => { const x = i % g, y = Math.floor(i / g); return muster[Math.floor(y / k) * n + Math.floor(x / k)] && klein[(y % k) * k + (x % k)] ? 1 : 0; });
}
/** Zusammenhängende Flecken mit diesem Wert: je Kästchen die Nummer des Flecks (ab 0, von oben nach unten) oder −1 */
export function flecken(g: number, figur: readonly number[], wert: number, ecken = false): { nummer: number[]; anzahl: number } {
  const nummer: number[] = Array(g * g).fill(-1);
  let anzahl = 0;
  for (let s = 0; s < g * g; s++) {
    if (figur[s] !== wert || nummer[s] >= 0) continue;
    const stapel = [s];
    nummer[s] = anzahl;
    while (stapel.length) {
      const i = stapel.pop()!, x = i % g, y = Math.floor(i / g);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if ((dx && dy && !ecken) || x + dx < 0 || y + dy < 0 || x + dx >= g || y + dy >= g) continue;
        const j = i + dy * g + dx;
        if (figur[j] === wert && nummer[j] < 0) { nummer[j] = anzahl; stapel.push(j); }
      }
    }
    anzahl++;
  }
  return { nummer, anzahl };
}
/** Löcher: freie Flecken (auch über Ecken), die nicht bis an den Rand reichen. Nummern neu ab 0, −1 = kein Loch */
export function loecher(g: number, figur: readonly number[]): { nummer: number[]; anzahl: number } {
  const { nummer, anzahl } = flecken(g, figur, 0, true), offen = new Set<number>();
  nummer.forEach((f, i) => { const x = i % g, y = Math.floor(i / g); if (f >= 0 && (!x || !y || x === g - 1 || y === g - 1)) offen.add(f); });
  const neu = new Map<number, number>();
  for (let f = 0; f < anzahl; f++) if (!offen.has(f)) neu.set(f, neu.size);
  return { nummer: nummer.map((f) => neu.get(f) ?? -1), anzahl: neu.size };
}
/** Rand in Kästchenseiten, innere Ränder zählen mit */
export const randVon = (g: number, figur: readonly number[]): number => figur.reduce((s, f, i) => {
  if (!f) return s;
  const x = i % g;
  return s + (x && figur[i - 1] ? 0 : 1) + (x < g - 1 && figur[i + 1] ? 0 : 1) + (figur[i - g] ? 0 : 1) + (figur[i + g] ? 0 : 1);
}, 0);
/** Rand nach vielen Stufen, geteilt durch den Rand des ganzen Quadrats: ohne Zeichnen, aus den Berührungen im Muster und an den Nähten */
export function randWeit(n: number, m: readonly number[], stufe: number): number {
  const alle = Array.from({ length: n }, (_, i) => i), f = m.filter(Boolean).length, da = (x: number, y: number) => m[y * n + x];
  const waag = alle.flatMap((y) => alle.slice(1).filter((x) => da(x, y) && da(x - 1, y))).length, senk = alle.flatMap((x) => alle.slice(1).filter((y) => da(x, y) && da(x, y - 1))).length;
  const nahtW = alle.filter((y) => da(0, y) && da(n - 1, y)).length, nahtS = alle.filter((x) => da(x, 0) && da(x, n - 1)).length;
  let w = waag, s = senk;
  for (let k = 1; k < stufe; k++) { w = f ** k * waag + nahtW * w; s = f ** k * senk + nahtS * s; }
  return (4 * f ** stufe - 2 * (w + s)) / (4 * n ** stufe);
}

const b = (v: Versuch) => v.brett as Brett as StempelBrett, farben = (v: Versuch) => (v.stand as StempelStand).farben;
const figur = (v: Versuch) => gestempelt(b(v).n, farben(v)), seite = (v: Versuch) => b(v).n ** 2;
const stueck = (n: number) => (n === 1 ? "einem Teil" : `${n} Teilen`);
knobelArt("stempel", {
  leer: (w) => ({ art: "stempel", farben: Array(w.n * w.n).fill(0) }),
  istStand: (w) => Array.isArray(w.farben) && w.farben.length <= 16 && w.farben.every((f) => f === 0 || f === 1),
  passt: (w, s) => s.farben.length === w.n * w.n && w.sperre.every((i) => !s.farben[i]),
  fehlt: (w, s) => { const n = s.farben.filter(Boolean).length; return n === w.soll ? null : n ? `Du hast ${n} Kästchen gefärbt. Es sollen genau ${w.soll} sein.` : `Färbe zuerst ${w.soll} Kästchen.`; },
  brettText: (w) => `Muster aus ${w.n} mal ${w.n} Kästchen.${w.sperre.length ? ` Frei bleiben: ${w.sperre.map((i) => `Zeile ${Math.floor(i / w.n) + 1} Kästchen ${(i % w.n) + 1}`).join(", ")}.` : ""}`,
  standText: (w, s) => Array.from({ length: w.n }, (_, y) => s.farben.slice(y * w.n, (y + 1) * w.n).map((f) => (f ? "#" : ".")).join("")).join(" / "),
  // ein Kästchen wandert: die Zahl bleibt gleich
  nachbarn: (w, l) => l.farben.flatMap((f, i): StempelStand[] => (f ? l.farben.flatMap((g, j) => (g || w.sperre.includes(j) ? [] : [{ art: "stempel" as const, farben: l.farben.map((h, k) => (k === i ? 0 : k === j ? 1 : h)) }])) : [])),
  teile: (s) => s.farben.map((f, i) => `${i}.${f}`),
  maengel: (w, l) => (l.farben.filter(Boolean).length === w.soll ? [] : ["Musterlösung hat nicht die verlangte Zahl von Kästchen"]),
});
/** Teile der gestempelten Figur, stufe 3 = noch einmal gestempelt */
knobelMessung("stempel.teile", (v, d) => { const k = Number(d.stufe ?? 2); return flecken(b(v).n ** k, gestempelt(b(v).n, farben(v), k), 1).anzahl; });
knobelMessung("stempel.loecher", (v) => loecher(seite(v), figur(v)).anzahl);
knobelMessung("stempel.rand", (v) => randVon(seite(v), figur(v)));
/** wievielmal so lang wie der Rand des ganzen Quadrats, auf der zehnten Stufe, gerundet */
knobelMessung("stempel.randweit", (v) => Math.round(randWeit(b(v).n, farben(v), 10)));
/** { r: "stempel.teile", soll: 5 } */
knobelRegel("stempel.teile", (v, d) => {
  const n = flecken(seite(v), figur(v), 1).anzahl;
  return n === d.soll ? null : `Deine Figur besteht nach dem Stempeln aus ${stueck(n)}. ${d.soll === 1 ? "Gesucht ist ein Stück." : `Gesucht sind ${d.soll}.`}`;
});
/** { r: "stempel.loecher", soll: 3 } */
knobelRegel("stempel.loecher", (v, d) => {
  const n = loecher(seite(v), figur(v)).anzahl;
  return n === d.soll ? null : `Deine Figur hat ${n === 0 ? "kein Loch" : n === 1 ? "ein Loch" : `${n} Löcher`}. ${d.soll === 0 ? "Gesucht ist eine ohne Loch." : d.soll === 1 ? "Gesucht ist genau eins." : `Gesucht sind ${d.soll}.`}`;
});
/** { r: "stempel.rand", soll: 234 } */
knobelRegel("stempel.rand", (v, d) => { const n = randVon(seite(v), figur(v)); return n >= Number(d.soll) ? null : `Der Rand ist ${n} Kästchenseiten lang. Gesucht sind mindestens ${d.soll}.`; });
