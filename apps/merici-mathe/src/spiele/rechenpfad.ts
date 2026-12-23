// Rechenpfad (Klasse 5, Kapitel 2 „Rechnen mit natürlichen Zahlen“). Rein rechnerisch, ohne React; Oberfläche: ui/Rechenpfad.tsx.
//
// Ein Gitter aus Rechenfeldern („+ 4“, „· 3“, „: 2“). Das Kind geht von oben links nach unten rechts, immer nach rechts oder
// nach unten. Jedes betretene Feld rechnet mit. Am Ende muss genau die Zielzahl herauskommen. Jede Runde hat genau einen
// Weg zum Ziel (die Aufgaben werden so erzeugt), Raten lohnt also nicht.
//   Stufe 1: 3 × 3 Felder, nur +, − und kleines Einmaleins. Die Zwischenergebnisse erscheinen erst, wenn der Weg am Ziel ist
//            (sonst ließen sich alle Wege ohne Rechnen abklappern).
//   Stufe 2: 3 × 4 Felder mit auch Division. Die Zwischenergebnisse werden nicht gezeigt: das Kind rechnet selbst.
//   Stufe 3: Die Felder bilden einen Term, es gilt Punkt vor Strich. Klammerfelder wie „· (6 − 2)“, mindestens eines auf dem Lösungsweg. Falle: von links nach
//            rechts gerechnet käme bei einem anderen Weg die Zielzahl heraus.
import type { GegnerStufe } from "@schule/kern/src/spiele/types";

export type Op = "+" | "−" | "·" | ":";

export interface Feld {
  op: Op;
  /** Wert des Operanden (bei Klammerfeldern der Wert der Klammer) */
  n: number;
  /** was auf dem Feld steht, z. B. „+ 4“ oder „· (6 − 2)“ */
  text: string;
}

export interface PfadRunde {
  stufe: GegnerStufe;
  start: number;
  ziel: number;
  zeilen: number;
  spalten: number;
  felder: Feld[][];
  /** true: Punkt vor Strich (Stufe 3); false: Schritt für Schritt von links nach rechts */
  punktVorStrich: boolean;
  /** Zwischenergebnisse zeigen, sobald der Weg am Ziel angekommen ist */
  zeigeZwischen: boolean;
  /** der einzige Weg zum Ziel (nur für Tests und die Auswertung) */
  loesung: [number, number][];
}

export interface Zufall { (): number }
const ganz = (rnd: Zufall, von: number, bis: number) => von + Math.floor(rnd() * (bis - von + 1));
const waehle = <T,>(rnd: Zufall, xs: readonly T[]): T => xs[Math.floor(rnd() * xs.length)];

/** Zahl so zeigen wie die App (Tausenderabstand ab fünf Ziffern) */
export const zahlText = (n: number): string => {
  const s = String(Math.abs(n));
  return (n < 0 ? "−" : "") + (s.length > 4 ? s.replace(/\B(?=(\d{3})+(?!\d))/g, " ") : s);
};

export type Ergebnis = { ok: true; wert: number } | { ok: false; grund: string };

/** Schritt für Schritt von links nach rechts; Zwischenergebnisse müssen natürliche Zahlen bleiben */
export function wertLinks(start: number, felder: readonly Feld[]): Ergebnis {
  let w = start;
  for (const f of felder) {
    if (f.op === "+") w += f.n;
    else if (f.op === "−") w -= f.n;
    else if (f.op === "·") w *= f.n;
    else {
      if (f.n === 0 || w % f.n !== 0) return { ok: false, grund: `${zahlText(w)} : ${zahlText(f.n)} geht nicht auf, es bleibt ein Rest.` };
      w /= f.n;
    }
    if (w < 0) return { ok: false, grund: "Auf diesem Weg wird eine Zwischenzahl negativ. Das gibt es bei natürlichen Zahlen nicht." };
  }
  return { ok: true, wert: w };
}

/** Punkt vor Strich; jede Division geht auf, Zwischenergebnisse der Summe bleiben natürliche Zahlen */
export function wertPunkt(start: number, felder: readonly Feld[]): Ergebnis {
  let summe = 0;
  let vorzeichen = 1;
  let aktuell = start;
  const abschliessen = (): string | null => {
    summe += vorzeichen * aktuell;
    return summe < 0 ? "Auf diesem Weg wird eine Zwischenzahl negativ. Das gibt es bei natürlichen Zahlen nicht." : null;
  };
  for (const f of felder) {
    if (f.op === "+" || f.op === "−") {
      const fehler = abschliessen();
      if (fehler) return { ok: false, grund: fehler };
      vorzeichen = f.op === "+" ? 1 : -1;
      aktuell = f.n;
    } else if (f.op === "·") aktuell *= f.n;
    else {
      if (f.n === 0 || aktuell % f.n !== 0) return { ok: false, grund: `${zahlText(aktuell)} : ${zahlText(f.n)} geht nicht auf, es bleibt ein Rest.` };
      aktuell /= f.n;
    }
  }
  const fehler = abschliessen();
  if (fehler) return { ok: false, grund: fehler };
  return { ok: true, wert: summe };
}

export const wert = (r: Pick<PfadRunde, "start" | "punktVorStrich">, felder: readonly Feld[]): Ergebnis =>
  r.punktVorStrich ? wertPunkt(r.start, felder) : wertLinks(r.start, felder);

/** alle Wege (nach rechts oder unten) von oben links nach unten rechts */
export function alleWege(zeilen: number, spalten: number): [number, number][][] {
  const out: [number, number][][] = [];
  const geh = (z: number, s: number, weg: [number, number][]) => {
    const w: [number, number][] = [...weg, [z, s]];
    if (z === zeilen - 1 && s === spalten - 1) { out.push(w); return; }
    if (s + 1 < spalten) geh(z, s + 1, w);
    if (z + 1 < zeilen) geh(z + 1, s, w);
  };
  geh(0, 0, []);
  return out;
}

const felderAufWeg = (felder: Feld[][], weg: readonly [number, number][]): Feld[] => weg.map(([z, s]) => felder[z][s]);

// ---------------------------------------------------------------------------------------------------------------
// Erzeugen

interface Spez { zeilen: number; spalten: number; punkt: boolean; max: number }
const SPEZ: Record<GegnerStufe, Spez> = {
  1: { zeilen: 3, spalten: 3, punkt: false, max: 60 },
  2: { zeilen: 3, spalten: 4, punkt: false, max: 200 },
  3: { zeilen: 3, spalten: 4, punkt: true, max: 120 },
};

function zufallsFeld(rnd: Zufall, stufe: GegnerStufe): Feld {
  if (stufe === 1) {
    const art = waehle(rnd, ["+", "+", "−", "·"] as const);
    if (art === "+") { const n = ganz(rnd, 1, 9); return { op: "+", n, text: `+ ${n}` }; }
    if (art === "−") { const n = ganz(rnd, 1, 6); return { op: "−", n, text: `− ${n}` }; }
    const n = ganz(rnd, 2, 3);
    return { op: "·", n, text: `· ${n}` };
  }
  if (stufe === 2) {
    const art = waehle(rnd, ["+", "+", "−", "·", "·", ":"] as const);
    if (art === "+") { const n = ganz(rnd, 2, 19); return { op: "+", n, text: `+ ${n}` }; }
    if (art === "−") { const n = ganz(rnd, 2, 15); return { op: "−", n, text: `− ${n}` }; }
    if (art === "·") { const n = ganz(rnd, 2, 6); return { op: "·", n, text: `· ${n}` }; }
    const n = ganz(rnd, 2, 5);
    return { op: ":", n, text: `: ${n}` };
  }
  const art = waehle(rnd, ["+", "+", "−", "−", "·", "·", "k", "k", ":"] as const);
  if (art === "+") { const n = ganz(rnd, 2, 12); return { op: "+", n, text: `+ ${n}` }; }
  if (art === "−") { const n = ganz(rnd, 2, 12); return { op: "−", n, text: `− ${n}` }; }
  if (art === "·") { const n = ganz(rnd, 2, 5); return { op: "·", n, text: `· ${n}` }; }
  if (art === ":") { const n = ganz(rnd, 2, 4); return { op: ":", n, text: `: ${n}` }; }
  // Klammerfeld: der Wert der Klammer ist der Operand
  const n = ganz(rnd, 2, 5);
  const b = ganz(rnd, 1, 6);
  if (waehle(rnd, [0, 1]) === 0) return { op: "·", n, text: `· (${n + b} − ${b})` };
  const a = ganz(rnd, 1, n - 1);
  return { op: "·", n, text: `· (${a} + ${n - a})` };
}

/** Runde erzeugen: genau ein Weg ergibt die Zielzahl (Stufe 3: dazu möglichst eine „Links-nach-rechts-Falle“) */
export function erzeugePfad(stufe: GegnerStufe, rnd: Zufall): PfadRunde {
  const sp = SPEZ[stufe];
  const wege = alleWege(sp.zeilen, sp.spalten);
  let beste: PfadRunde | null = null;
  for (let versuch = 0; versuch < 4000; versuch++) {
    const start = stufe === 1 ? ganz(rnd, 2, 9) : stufe === 2 ? ganz(rnd, 4, 30) : ganz(rnd, 2, 12);
    const felder: Feld[][] = Array.from({ length: sp.zeilen }, () => Array.from({ length: sp.spalten }, () => zufallsFeld(rnd, stufe)));
    const gerechnet = wege.map((w) => ({ w, e: wert({ start, punktVorStrich: sp.punkt }, felderAufWeg(felder, w)) }));
    const gueltig = gerechnet.filter((x): x is { w: [number, number][]; e: { ok: true; wert: number } } => x.e.ok);
    if (gueltig.length < wege.length - (stufe === 1 ? 0 : Math.floor(wege.length / 3))) continue;
    // Stufe 1: alle Wege müssen aufgehen
    if (stufe === 1 && gueltig.length !== wege.length) continue;
    const w0 = waehle(rnd, gueltig);
    const ziel = w0.e.wert;
    if (ziel < 1 || ziel > sp.max || ziel === start) continue;
    if (gueltig.filter((x) => x.e.wert === ziel).length !== 1) continue;
    // Das Ziel soll ein Weg sein, der nicht nur „alles Plus“ ist (sonst ist der Weg zu leicht zu erraten)
    const ops = felderAufWeg(felder, w0.w);
    if (ops.every((f) => f.op === "+")) continue;
    // Stufe 3: die Klammer soll wirklich vorkommen, also auf dem Lösungsweg liegen
    if (stufe === 3 && !ops.some((f) => f.text.includes("("))) continue;
    const runde: PfadRunde = { stufe, start, ziel, zeilen: sp.zeilen, spalten: sp.spalten, felder, punktVorStrich: sp.punkt, zeigeZwischen: stufe === 1, loesung: w0.w };
    if (stufe !== 3) return runde;
    // Falle: ein anderer Weg ergibt von links nach rechts gerechnet das Ziel, mit Punkt vor Strich aber nicht
    const falle = gueltig.some((x) => {
      if (x.w === w0.w) return false;
      const l = wertLinks(start, felderAufWeg(felder, x.w));
      return l.ok && l.wert === ziel;
    });
    // und die Lösung selbst unterscheidet sich von links nach rechts gerechnet (sonst fehlt der Punkt-vor-Strich-Kern)
    const l0 = wertLinks(start, ops);
    const kern = !l0.ok || l0.wert !== ziel;
    if (falle && kern) return runde;
    if (kern && !beste) beste = runde;
  }
  if (beste) return beste;
  throw new Error(`Rechenpfad Stufe ${stufe}: keine Runde gefunden`);
}

// ---------------------------------------------------------------------------------------------------------------
// Spielzüge

/** darf das Feld (z, s) als Nächstes betreten werden? */
export function darfBetreten(weg: readonly [number, number][], z: number, s: number): boolean {
  if (weg.length === 0) return z === 0 && s === 0;
  const [lz, ls] = weg[weg.length - 1];
  return (z === lz && s === ls + 1) || (z === lz + 1 && s === ls);
}

export const amZiel = (r: PfadRunde, weg: readonly [number, number][]): boolean => {
  const l = weg[weg.length - 1];
  return !!l && l[0] === r.zeilen - 1 && l[1] === r.spalten - 1;
};

/** Der Term des Weges als Text, z. B. „5 + 3 · 2“ */
export function termText(r: PfadRunde, weg: readonly [number, number][]): string {
  return [zahlText(r.start), ...weg.map(([z, s]) => r.felder[z][s].text)].join(" ");
}

export type Auswertung = { ok: true } | { ok: false; hinweis: string };

/** Der Weg ist am Ziel angekommen: stimmt die Zahl? Der Hinweis verrät den richtigen Weg nicht. */
export function pruefeWeg(r: PfadRunde, weg: readonly [number, number][]): Auswertung {
  const felder = felderAufWeg(r.felder, weg);
  const e = wert(r, felder);
  if (!e.ok) return { ok: false, hinweis: e.grund };
  if (e.wert === r.ziel) return { ok: true };
  const art = e.wert < r.ziel ? "zu klein" : "zu groß";
  let text = `Du kommst auf ${zahlText(e.wert)}. Das Ziel ist ${zahlText(r.ziel)}. Das ist ${art}.`;
  if (r.punktVorStrich) {
    const l = wertLinks(r.start, felder);
    if (l.ok && l.wert === r.ziel) text += " Von links nach rechts gerechnet käme das Ziel heraus. Hier gilt aber Punkt vor Strich.";
    else text += " Gerechnet ist mit Punkt vor Strich. Suche einen anderen Weg.";
  }
  return { ok: false, hinweis: text };
}

/** Wert des Weges bis zum Feld i, mit der Rechenart der Stufe (für die Anzeige), null = geht nicht auf */
export function wertBis(r: PfadRunde, weg: readonly [number, number][], i: number): number | null {
  const e = wert(r, felderAufWeg(r.felder, weg.slice(0, i)));
  return e.ok ? e.wert : null;
}

export const RECHENPFAD_ZIEL = "Finde in jeder Runde den Weg zur Zielzahl. Du darfst 3 Fehlversuche machen.";
export const RECHENPFAD_RUNDEN: Record<GegnerStufe, { runden: number; fehler: number }> = {
  1: { runden: 4, fehler: 3 },
  2: { runden: 4, fehler: 3 },
  3: { runden: 4, fehler: 3 },
};
