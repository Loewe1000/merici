// Bruch-Labyrinth (Klasse 6, Kapitel 4): Die Figur geht von der Startzahl durch ein Feld-Gitter zum Ziel. Jedes Feld rechnet mit
// der aktuellen Zahl (mal 1/2, geteilt durch 0,1, mal 1,5 …). Der Weg muss genau die Zielzahl treffen. Das Kind rechnet im Kopf,
// die App zeigt die Zahl erst, wenn der Weg abgegeben wird. Exakt gerechnet mit Brüchen (keine Gleitkommazahlen).
// Stufe 1: 3×3, Stammbrüche und Zehnerpotenzen, nur nach rechts und unten. Stufe 2: 4×4 mit Dezimalzahlen und Brüchen.
// Stufe 3: 4×4, auch nach links und oben (kein Feld doppelt), Drittel und Viertel. Der gesuchte Weg hat höchstens 8 Schritte.
import { ganz, waehle, zahlText, type Rnd, type Stufe } from "./hilfen-k6";

export interface Rat { n: number; d: number }
export interface Op { art: "mal" | "durch"; w: Rat; text: string }
export interface LabyrinthRunde {
  groesse: number;
  /** auch nach links und oben gehen */
  frei: boolean;
  start: Rat;
  ziel: Rat;
  /** Felder zeilenweise; Start (Index 0) und Ziel (letzter Index) haben keine Rechnung */
  felder: (Op | null)[];
  /** alle Wege (Feldnummern von Start bis Ziel), die genau die Zielzahl treffen */
  loesungen: number[][];
}

const ggt = (a: number, b: number): number => (b === 0 ? a : ggt(b, a % b));
export const rat = (n: number, d = 1): Rat => { const g = ggt(Math.abs(n), Math.abs(d)) || 1; return { n: n / g, d: d / g }; };
const gleich = (a: Rat, b: Rat) => a.n === b.n && a.d === b.d;
export const anwenden = (q: Rat, op: Op): Rat => op.art === "mal" ? rat(q.n * op.w.n, q.d * op.w.d) : rat(q.n * op.w.d, q.d * op.w.n);

/** Rechenfeld: Text so, wie er auf dem Feld steht („· 1/2“, „: 0,1“) */
const mal = (w: Rat, text: string): Op => ({ art: "mal", w, text: `· ${text}` });
const durch = (w: Rat, text: string): Op => ({ art: "durch", w, text: `: ${text}` });

const POOL: Record<Stufe, Op[]> = {
  1: [mal(rat(1, 2), "1/2"), mal(rat(1, 4), "1/4"), durch(rat(1, 2), "1/2"), durch(rat(1, 4), "1/4"), mal(rat(10), "10"), durch(rat(10), "10"), mal(rat(1, 10), "0,1"), durch(rat(1, 10), "0,1"), mal(rat(2), "2"), mal(rat(3), "3")],
  2: [mal(rat(3, 2), "1,5"), mal(rat(1, 2), "0,5"), durch(rat(1, 2), "0,5"), durch(rat(1, 4), "0,25"), mal(rat(1, 4), "1/4"), durch(rat(1, 5), "1/5"), mal(rat(3, 4), "3/4"), mal(rat(1, 10), "0,1"), durch(rat(1, 10), "0,1"), mal(rat(2), "2"), durch(rat(3, 2), "1,5")],
  3: [mal(rat(2, 3), "2/3"), durch(rat(3, 4), "3/4"), durch(rat(3, 2), "1,5"), mal(rat(3, 4), "0,75"), durch(rat(2, 3), "2/3"), mal(rat(5, 4), "1,25"), durch(rat(1, 4), "0,25"), mal(rat(1, 3), "1/3"), durch(rat(1, 3), "1/3"), mal(rat(3, 2), "1,5"), mal(rat(1, 10), "0,1"), durch(rat(1, 10), "0,1")],
};
const STARTS: Record<Stufe, number[]> = { 1: [8, 12, 16, 20, 24, 40], 2: [8, 12, 16, 20, 24, 36], 3: [12, 24, 36, 48] };
const GROESSE: Record<Stufe, number> = { 1: 3, 2: 4, 3: 4 };
/** längster gesuchter Weg in Schritten (Stufe 3 mit allen Richtungen ließe sonst 12 Rechnungen zu) */
export const MAX_SCHRITTE = 8;

/** Zahl so zeigen, wie ein Kind sie schreibt: Dezimalzahl, wenn sie abbricht (höchstens 3 Stellen), sonst Bruch */
export function ratText(q: Rat): string {
  let d = q.d;
  for (const p of [2, 5]) while (d % p === 0) d /= p;
  if (d === 1) {
    if (q.d === 1) return zahlText(q.n);
    return zahlText(q.n / q.d);
  }
  const w = Math.floor(q.n / q.d), r = q.n - w * q.d;
  // gemischte Zahl nur mit kleinem Nenner, sonst unechter Bruch
  return w > 0 && q.d <= 4 ? `${w} ${r}/${q.d}` : `${q.n}/${q.d}`;
}
/** Zahl, die ein Kind im Kopf rechnen mag: kleine Nenner (Stufe 1 und 2: halbe, viertel, fünftel, zehntel), Brüche nicht riesig */
const NENNER: Record<Stufe, number[]> = { 1: [1, 2, 4, 10], 2: [1, 2, 4, 5, 10], 3: [1, 2, 3, 4, 5, 6, 8, 10, 12] };
const schoen = (q: Rat, stufe: Stufe) => q.n > 0 && q.n <= 2000 && NENNER[stufe].includes(q.d) && (q.d === 1 || q.n / q.d <= 100);

/** Nachbarfelder eines Feldes (in der Stufe 1 und 2 nur rechts und unten) */
export function nachbarn(i: number, n: number, frei: boolean): number[] {
  const r = Math.floor(i / n), c = i % n, aus: number[] = [];
  if (c + 1 < n) aus.push(i + 1);
  if (r + 1 < n) aus.push(i + n);
  if (frei) { if (c > 0) aus.push(i - 1); if (r > 0) aus.push(i - n); }
  return aus;
}

/** alle Wege vom Start zum Ziel (einfache Wege ohne Feld doppelt) */
export function alleWege(n: number, frei: boolean): number[][] {
  const ziel = n * n - 1, aus: number[][] = [];
  const geh = (weg: number[]) => {
    const i = weg[weg.length - 1];
    if (i === ziel) { aus.push([...weg]); return; }
    for (const j of nachbarn(i, n, frei)) if (!weg.includes(j)) { weg.push(j); geh(weg); weg.pop(); }
  };
  geh([0]);
  return aus;
}

/** Zahl am Ende eines Weges und die Zahlen unterwegs (nach jedem Feld) */
export function wegZahlen(r: Pick<LabyrinthRunde, "start" | "felder">, weg: number[]): Rat[] {
  const folge = [r.start];
  for (const i of weg) { const op = r.felder[i]; if (op) folge.push(anwenden(folge[folge.length - 1], op)); }
  return folge;
}
export const wegWert = (r: Pick<LabyrinthRunde, "start" | "felder">, weg: number[]): Rat => { const f = wegZahlen(r, weg); return f[f.length - 1]; };

export function labyrinthRunde(stufe: Stufe, rnd: Rnd): LabyrinthRunde {
  const n = GROESSE[stufe], frei = stufe === 3, ziel = n * n - 1;
  const wege = alleWege(n, frei);
  const kurze = wege.filter((w) => w.length - 1 <= MAX_SCHRITTE);
  for (let versuch = 0; versuch < 4000; versuch++) {
    const felder: (Op | null)[] = Array.from({ length: n * n }, (_, i) => (i === 0 || i === ziel ? null : waehle(rnd, POOL[stufe])));
    const start = rat(waehle(rnd, STARTS[stufe]));
    const werte = wege.map((w) => wegWert({ start, felder }, w));
    const w0 = kurze[ganz(rnd, 0, kurze.length - 1)];
    const z = werte[wege.indexOf(w0)];
    // der Weg soll etwas tun: Ziel verschieden vom Start, schöne Zahl, unterwegs keine unschönen Zahlen
    if (gleich(z, start) || !schoen(z, stufe)) continue;
    if (!wegZahlen({ start, felder }, w0).every((q) => schoen(q, stufe))) continue;
    const treffer = wege.filter((_, k) => gleich(werte[k], z));
    if (stufe === 3 ? treffer.length > 2 : treffer.length !== 1) continue;
    // die Wege sollen verschiedene Ergebnisse haben, sonst ist es egal, wohin man geht
    if (new Set(werte.map((q) => `${q.n}/${q.d}`)).size < Math.min(6, wege.length)) continue;
    return { groesse: n, frei, start, ziel: z, felder, loesungen: treffer };
  }
  throw new Error("Kein Labyrinth gefunden");
}

/** Rückmeldung, wenn der Weg an der falschen Zahl endet: eigene Kette, Richtung, kein Hinweis auf den richtigen Weg */
export function labyrinthRueckmeldung(r: LabyrinthRunde, weg: number[]): string {
  const folge = wegZahlen(r, weg);
  const ende = folge[folge.length - 1];
  const kette = folge.map(ratText).join(" → ");
  const zuGross = ende.n * r.ziel.d > r.ziel.n * ende.d;
  const kleiner = !zuGross && weg.some((i) => { const op = r.felder[i]; return op && op.art === "durch" && op.w.n < op.w.d; });
  let text = `Auf deinem Weg entstehen die Zahlen ${kette}. Er endet bei ${ratText(ende)}, gesucht ist ${ratText(r.ziel)}. Das ist zu ${zuGross ? "groß" : "klein"}.`;
  if (kleiner) text += " Denke daran: Teilen durch eine Zahl kleiner als 1 macht größer.";
  return text;
}
