// Kurve ziehen für ganzrationale Funktionen (coord.draw, kind "poly", Klasse 11): Das Kind setzt/zieht n Anfasser, die Kurve ist
// das Polynom vom Grad n − 1 durch alle Punkte (Lagrange). Geprüft wird die Kurve gegen die Zielfunktion im Fenster.
// Keine Koordinaten, Parameter oder Gleichungen in der Anzeige (Regel der Lehrkraft).
import { compileFn, type Fn } from "./fn";
import type { CurveGap, GapInput, GapVerdict, Pt } from "@app/src/content/types";

export type PolyGap = Extract<CurveGap, { kind: "poly" }>;
export const isPolyGap = (gap: CurveGap): gap is PolyGap => gap.kind === "poly";

/** Anzahl der Anfasser (2–6, Standard 4; mit xs: genau so viele wie Einträge) */
export const polyHandleCount = (gap: PolyGap) => Math.max(2, Math.min(gap.linear ? 8 : 6, gap.xs?.length ?? gap.handles ?? 4));

/** Namen der Anfasser: A, B, C, … */
export const polyNames = (gap: PolyGap): string[] => {
  const n = polyHandleCount(gap);
  // Streckenzug: je Abschnitt zwei Anfasser (A₁, A₂, B₁, B₂ …) bzw. Punkte P₁, P₂ … an den Abschnittsgrenzen
  if (gap.linear === "abschnitte") return Array.from({ length: n }, (_, i) => `${String.fromCharCode(65 + Math.floor(i / 2))}${i % 2 ? "₂" : "₁"}`);
  if (gap.linear) return Array.from({ length: n }, (_, i) => `P${"₀₁₂₃₄₅₆₇₈₉"[i + 1]}`);
  return Array.from({ length: n }, (_, i) => String.fromCharCode(65 + i));
};

/** Zielfunktion */
export function polyTarget(gap: PolyGap): Fn {
  if ("pts" in gap.answer) return streckenzug(gap.answer.pts, gap.linear === "abschnitte") ?? (() => NaN);
  if ("coef" in gap.answer) {
    const coef = gap.answer.coef;
    return (x) => coef.reduceRight((acc, c) => acc * x + c, 0);
  }
  return compileFn(gap.answer.fn) ?? (() => NaN);
}

/**
 * Streckenzug durch die Punkte (nach x sortiert): verbunden = ein Zug durch alle Punkte, abschnitte = Punkte 2k und 2k + 1 bilden je eine
 * Strecke (dazwischen Sprünge; an einer Sprungstelle gilt der Wert des neuen Abschnitts). null = zwei Punkte mit gleichem x in derselben Strecke
 */
export function streckenzug(points: readonly Pt[], abschnitte: boolean): Fn | null {
  const pieces: [Pt, Pt][] = [];
  if (abschnitte) { for (let i = 0; i + 1 < points.length; i += 2) pieces.push([points[i], points[i + 1]]); }
  else { const sorted = [...points].sort((a, b) => a[0] - b[0]); for (let i = 0; i + 1 < sorted.length; i++) pieces.push([sorted[i], sorted[i + 1]]); }
  if (pieces.some(([a, b]) => Math.abs(a[0] - b[0]) < 1e-9 && Math.abs(a[1] - b[1]) > 1e-9)) return null;
  return (x) => {
    // letzter Abschnitt, der x enthält (bei Sprüngen der neue)
    for (let i = pieces.length - 1; i >= 0; i--) {
      const [a, b] = pieces[i];
      if (x >= a[0] - 1e-9 && x <= b[0] + 1e-9) return b[0] === a[0] ? a[1] : a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
    }
    return NaN;
  };
}

/** Lagrange-Polynom durch die Punkte (x-Werte verschieden); null = zwei Punkte mit gleichem x */
export function interpolate(points: readonly Pt[]): Fn | null {
  for (let i = 0; i < points.length; i++) for (let j = i + 1; j < points.length; j++) if (Math.abs(points[i][0] - points[j][0]) < 1e-9) return null;
  return (x) => {
    let sum = 0;
    for (let i = 0; i < points.length; i++) {
      let term = points[i][1];
      for (let j = 0; j < points.length; j++) if (j !== i) term *= (x - points[j][0]) / (points[i][0] - points[j][0]);
      sum += term;
    }
    return sum;
  };
}

/** Anfasser der Musterlösung: gegebene points, sonst Rasterpunkte der Zielfunktion (feste Stellen xs zuerst, dann ganzzahlige x nahe 0) */
export function polySolution(gap: PolyGap, window: readonly [number, number, number, number], grid: readonly [number, number]): Pt[] {
  const n = polyHandleCount(gap);
  if (gap.points?.length) return gap.points.map(([x, y]) => [x, y] as Pt);
  const f = polyTarget(gap);
  const [x0, x1, y0, y1] = window;
  const [sx, sy] = grid;
  const clean = (v: number) => Number(v.toPrecision(12));
  const onGrid = (y: number) => Number.isFinite(y) && y >= y0 - 1e-9 && y <= y1 + 1e-9 && Math.abs(y / sy - Math.round(y / sy)) < 1e-6;
  const used = new Set<number>();
  const result: (Pt | null)[] = Array.from({ length: n }, () => null);
  gap.xs?.forEach((x, h) => { if (x !== null && x !== undefined) { result[h] = [x, clean(f(x))]; used.add(x); } });
  const candidates: number[] = [];
  for (let x = Math.ceil(x0 / sx) * sx; x <= x1 + 1e-9; x += sx) { const cx = clean(x); if (onGrid(f(cx)) && !used.has(cx)) candidates.push(cx); }
  candidates.sort((a, b) => Math.abs(a) - Math.abs(b) || a - b);
  let c = 0;
  for (let h = 0; h < n; h++) if (!result[h]) { const x = candidates[c++]; result[h] = x === undefined ? [0, 0] : [x, clean(f(x))]; }
  return result as Pt[];
}

const sign = (v: number, eps = 1e-9) => (Math.abs(v) <= eps ? 0 : v > 0 ? 1 : -1);

/** Anzahl Vorzeichenwechsel einer Folge (Nullen übersprungen) */
function changes(values: readonly number[], eps: number): number {
  let count = 0, last = 0;
  for (const v of values) { const s = sign(v, eps); if (s !== 0) { if (last !== 0 && s !== last) count++; last = s; } }
  return count;
}

/** Art eines Abschnitts von (x₁ | y₁) bis (x₂ | y₂) */
const artVon = (dy: number, tol: number): "waagerecht" | "steigend" | "fallend" => (Math.abs(dy) <= tol + 1e-9 ? "waagerecht" : dy > 0 ? "steigend" : "fallend");

/** Streckenzug (linear): Abschnitte mit Name und Rückmeldung; geprüft wird Abschnitt für Abschnitt, gemeldet der erste falsche */
function checkStreckenzug(gap: PolyGap, input: Extract<GapInput, { kind: "curve" }>, n: number): GapVerdict {
  const want = gap.answer as { pts: Pt[] };
  const tol = gap.tolerance ?? 1e-6;
  const abschnitte = gap.linear === "abschnitte";
  const own = input.points.slice(0, n);
  const xs = gap.xs ?? [];
  const wrongOrder = own.some((p, i) => xs[i] !== null && xs[i] !== undefined && Math.abs(p[0] - xs[i]!) > 1e-9);
  if (wrongOrder) return { status: "error", message: "Ein Punkt liegt an der falschen Stelle der Zeitachse.", code: "verlauf.stelle", tag: "Stelle" };
  const sections: [number, number][] = abschnitte ? Array.from({ length: Math.floor(n / 2) }, (_, k) => [2 * k, 2 * k + 1] as [number, number]) : Array.from({ length: n - 1 }, (_, k) => [k, k + 1] as [number, number]);
  for (let k = 0; k < sections.length; k++) {
    const [a, b] = sections[k];
    const name = gap.abschnitte?.[k]?.name ?? `Abschnitt ${String.fromCharCode(65 + k)}`;
    const dyOwn = own[b][1] - own[a][1], dyWant = want.pts[b][1] - want.pts[a][1];
    const sameShape = artVon(dyOwn, tol) === artVon(dyWant, tol);
    const shapeOk = sameShape && (artVon(dyWant, tol) !== "waagerecht" ? Math.abs(dyOwn - dyWant) <= tol + 1e-9 : true);
    const levelOk = Math.abs(own[a][1] - want.pts[a][1]) <= tol + 1e-9 && Math.abs(own[b][1] - want.pts[b][1]) <= tol + 1e-9;
    if (shapeOk && levelOk) continue;
    const eigene = gap.abschnitte?.[k]?.falsch;
    const art = artVon(dyWant, tol);
    const soll = art === "waagerecht" ? "waagerecht" : art === "steigend" ? "steigend" : "fallend";
    if (!sameShape) return { status: "error", message: `${name}: ${eigene ?? `Hier verläuft der Graph ${soll}.`}`, code: "verlauf.art", tag: `${name}: Art` };
    if (shapeOk && !levelOk) return { status: "error", message: `${name}: Die Art des Verlaufs stimmt (${soll}), aber die Höhe noch nicht.`, code: "verlauf.hoehe", tag: `${name}: Höhe`, next: "Vergleiche die Werte im ersten Diagramm Kästchen für Kästchen." };
    return { status: "error", message: `${name}: Der Graph ist ${soll}, aber nicht so steil oder nicht in der richtigen Höhe.`, code: "verlauf.steilheit", tag: `${name}: Steilheit` };
  }
  return { status: "ok" };
}

export function checkPoly(gap: PolyGap, input: GapInput, window: readonly [number, number, number, number]): GapVerdict {
  if (input.kind !== "curve") return { status: "error" };
  const n = polyHandleCount(gap);
  if (input.points.length === 0) return { status: "empty" };
  if (input.points.length < n) return { status: "remark", message: input.points.length === n - 1 ? "Setz noch den letzten Punkt." : `Setz noch alle ${n} Punkte.` };
  if (gap.linear && "pts" in gap.answer) return checkStreckenzug(gap, input, n);
  const own = interpolate(input.points.slice(0, n));
  if (!own) return { status: "error", message: "Zwei Punkte liegen senkrecht übereinander – dann ist es kein Graph einer Funktion.", code: "graph.ungueltig" };
  const want0 = polyTarget(gap);
  const [x0, x1, y0, y1] = window;
  const span = y1 - y0;
  const tol = gap.tolerance ?? span * 1e-6;
  const xs = Array.from({ length: 81 }, (_, i) => x0 + ((x1 - x0) * i) / 80);
  const used = xs.filter((x) => { const y = want0(x); return Number.isFinite(y) && Math.abs(y) <= 3 * Math.max(Math.abs(y0), Math.abs(y1), span); });
  const probe = used.length >= 2 ? used : xs;
  // bis auf Verschiebung in y (Graph einer Stammfunktion F): Lösung um die mittlere Abweichung verschoben
  const meanDiff = (sgn: number) => probe.reduce((sum, x) => sum + own(x) - sgn * want0(x), 0) / probe.length;
  const shift = gap.upToShift ? meanDiff(1) : 0;
  const want: Fn = shift ? (x) => want0(x) + shift : want0;
  if (probe.every((x) => Math.abs(own(x) - want(x)) <= tol + 1e-9)) return { status: "ok" };

  const error = (message: string, code: string, tag: string, next?: string): GapVerdict => ({ status: "error", message, code, tag, ...(next ? { next } : {}) });
  // an der x-Achse gespiegelt
  const flip = gap.upToShift ? meanDiff(-1) : 0;
  if (probe.every((x) => Math.abs(own(x) + want0(x) - flip) <= Math.max(tol, span * 1e-4) + 1e-9)) return error("Der Graph ist an der x-Achse gespiegelt: Wo er steigen soll, fällt er.", "poly.gespiegelt", "gespiegelt", "Schau, wohin der Graph rechts außen läuft.");
  // Globalverhalten: Vorzeichen weit außen (Polynom)
  const far = 1000 * Math.max(1, Math.abs(x0), Math.abs(x1));
  const ends = [-far, far].map((x) => [own(x), want(x)]);
  if (ends.every(([, w]) => Number.isFinite(w) && w !== 0) && ends.some(([o, w]) => sign(o) !== sign(w))) {
    return error("Schau, wohin der Graph links außen und rechts außen läuft: Das stimmt noch nicht.", "poly.globalverhalten", "Globalverhalten", "Ein Graph mit geradem Grad läuft an beiden Enden in dieselbe Richtung, bei ungeradem Grad in entgegengesetzte.");
  }
  // Nullstellen im Fenster: Anzahl und Lage
  const fine = Array.from({ length: 401 }, (_, i) => x0 + ((x1 - x0) * i) / 400);
  const zeros = (f: Fn) => { const out: number[] = []; for (let i = 0; i + 1 < fine.length; i++) { const a = f(fine[i]), b = f(fine[i + 1]); if (Number.isFinite(a) && Number.isFinite(b) && a !== 0 && a * b <= 0) out.push(fine[i] + ((fine[i + 1] - fine[i]) * Math.abs(a)) / (Math.abs(a) + Math.abs(b))); } return out; };
  const zo = zeros(own), zw = zeros(want);
  if (zo.length !== zw.length) return error("Die Anzahl der Schnittpunkte mit der x-Achse stimmt noch nicht.", "poly.nullstellen-anzahl", "Nullstellen", "Zähle, wie oft der gesuchte Graph die x-Achse schneidet oder berührt.");
  const step = (x1 - x0) / 40;
  if (zo.some((z, i) => Math.abs(z - zw[i]) > step)) return error("Mindestens eine Nullstelle liegt noch an der falschen Stelle.", "poly.nullstelle", "Nullstelle");
  // Hoch- und Tiefpunkte im Fenster
  const turns = (f: Fn) => changes(fine.slice(1).map((x, i) => f(x) - f(fine[i])), 1e-9 * Math.max(1, span));
  if (turns(own) !== turns(want)) return error("Die Anzahl der Hoch- und Tiefpunkte stimmt noch nicht.", "poly.extrempunkte", "Extrempunkte", "Wo wechselt der gesuchte Graph von steigend zu fallend oder umgekehrt?");
  return error("Der Verlauf stimmt noch nicht genau: Prüfe die Höhe der Punkte.", "poly.falsch", "Verlauf");
}
