// Schatten-Szene (Format „schatten-szene“, Klasse 5): Geometrie, Prüfung der Lücke (gap: "schatten"), Leer- und Lösungseingabe, Text.
// Licht breitet sich geradlinig aus: Der Schatten auf dem Schirm reicht so weit wie die Randstrahlen von der Lampe an den Enden des Gegenstands
// vorbei. Je näher die Lampe am Gegenstand, desto größer der Schatten.
import type { GapInput, GapVerdict, SchattenGap, SchattenSzene } from "../types";

type SchattenInput = Extract<GapInput, { kind: "schatten" }>;
export const SCHATTEN_TOL = 0.5;

/** Höhe auf dem Schirm, die der Strahl von der Lampe (lx, ly) über den Punkt (kx, ky) trifft */
export const treffHoehe = (lx: number, ly: number, kx: number, ky: number, sx: number) => ly + ((ky - ly) * (sx - lx)) / (kx - lx);

/** Schatten [unten, oben] auf dem Schirm für eine Lampe (lampeX ersetzt das x der Lampe) */
export function schattenVon(szene: SchattenSzene, lampe = 0, lampeX?: number): [number, number] {
  const l = szene.lampen[lampe]!;
  const lx = lampeX ?? l.x, k = szene.koerper;
  const a = treffHoehe(lx, l.y, k.x, k.y0, szene.schirm), b = treffHoehe(lx, l.y, k.x, k.y1, szene.schirm);
  return [Math.min(a, b), Math.max(a, b)];
}

/** zwei Lampen: Kernschatten (von keiner Lampe beleuchtet) und Halbschatten-Bereiche (nur von einer beleuchtet) */
export function kernUndHalb(szene: SchattenSzene): { kern: [number, number] | null; halb: [number, number][] } {
  const s = szene.lampen.map((_, i) => schattenVon(szene, i));
  if (s.length < 2) return { kern: s[0] ?? null, halb: [] };
  const [a, b] = [s[0]!, s[1]!];
  const lo = Math.max(a[0], b[0]), hi = Math.min(a[1], b[1]);
  const kern: [number, number] | null = hi > lo ? [lo, hi] : null;
  const halb: [number, number][] = [];
  const teile = [a, b];
  for (const t of teile) {
    if (!kern) { halb.push(t); continue; }
    if (t[0] < kern[0]) halb.push([t[0], kern[0]]);
    if (t[1] > kern[1]) halb.push([kern[1], t[1]]);
  }
  return { kern, halb };
}

/** x der Lampe, bei dem der Schatten zielHoehe hoch ist (Höhe = h · (s − lx) / (k − lx), nach lx aufgelöst) */
export function lampeFuerHoehe(szene: SchattenSzene, zielHoehe: number): number {
  const k = szene.koerper, h = k.y1 - k.y0, s = szene.schirm;
  // H (k − lx) = h (s − lx)  →  lx = (H k − h s) / (H − h)
  return (zielHoehe * k.x - h * s) / (zielHoehe - h);
}

export const schattenLeer = (): SchattenInput => ({ kind: "schatten", marken: [], lampe: null });

export function schattenSolution(gap: SchattenGap): SchattenInput {
  const szene = gap.szene;
  if (gap.modus === "lampe") return { kind: "schatten", marken: [], lampe: lampeFuerHoehe(szene, gap.zielHoehe!) };
  const [u, o] = schattenVon(szene);
  return { kind: "schatten", marken: [o, u], lampe: null };
}

const zahl = (n: number) => String(Math.round(n * 10) / 10).replace(".", ",");

export function checkSchattenGap(gap: SchattenGap, input: SchattenInput): GapVerdict {
  const szene = gap.szene;
  const tol = gap.tol ?? SCHATTEN_TOL;
  if (gap.modus === "lampe") {
    if (input.lampe === null) return { status: "empty" };
    const [u, o] = schattenVon(szene, 0, input.lampe);
    const h = o - u, ziel = gap.zielHoehe!;
    if (Math.abs(h - ziel) <= tol) return { status: "ok" };
    // nur Ergebnis („zu klein“, „zu groß“) und eine Frage; die Richtung („näher“, „weiter weg“) ist das Lernziel der Vermutung und bleibt unausgesprochen
    const nah = Math.abs(h - ziel) <= 1;
    const frage = nah
      ? "Schon nah dran. Wie weit musst du die Lampe noch schieben, bis die Anzeige zur Aufgabe passt?"
      : h < ziel
        ? "Probiere aus: Was macht der Schatten, wenn du die Lampe ein Stück verschiebst?"
        : "Wie ändert sich die Anzeige, wenn du die Lampe in die andere Richtung ziehst?";
    return h < ziel
      ? { status: "error", message: `Der Schatten ist noch zu klein. ${frage}`, code: "schatten.zu-klein", tag: "zu klein" }
      : { status: "error", message: `Der Schatten ist noch zu groß. ${frage}`, code: "schatten.zu-gross", tag: "zu groß" };
  }
  const m = [...input.marken].sort((a, b) => a - b);
  if (m.length === 0) return { status: "empty" };
  if (m.length < 2) return { status: "remark", message: "Setze zwei Marken: wo der Schatten oben endet und wo er unten endet.", code: "schatten.unfertig", tag: "Marke fehlt" };
  const [u, o] = schattenVon(szene);
  const k = szene.koerper;
  const okU = Math.abs(m[0]! - u) <= tol, okO = Math.abs(m[1]! - o) <= tol;
  if (okU && okO) return { status: "ok" };
  // gleich hoch wie der Gegenstand: Strahlen parallel gedacht
  if (Math.abs(m[0]! - k.y0) <= tol && Math.abs(m[1]! - k.y1) <= tol) {
    return { status: "error", message: "Dein Schatten ist so groß wie der Gegenstand. Wohin laufen die Strahlen von der Lampe, wenn sie am oberen und am unteren Ende des Gegenstands vorbeigehen?", code: "schatten.gleich-gross", tag: "gleich groß" };
  }
  // nach Abstand abstufen, ohne zu sagen, in welche Richtung oder an welchem Ende die Marke danebenliegt
  const abstand = Math.max(Math.abs(m[0]! - u), Math.abs(m[1]! - o));
  const message = abstand <= 1
    ? "Schon nah dran. Wo genau trifft der Randstrahl über das obere Ende und über das untere Ende des Gegenstands den Schirm?"
    : abstand <= 2
      ? "Prüfe noch einmal, wo der Randstrahl den Schirm trifft. Lies die Höhe an der Skala am Schirm ab."
      : "Der Schatten liegt noch weit daneben. Wo kommt das Licht her, und welche Stellen auf dem Schirm erreicht es nicht, weil der Gegenstand im Weg ist?";
  return { status: "error", message, code: "schatten.lage", tag: "Lage" };
}

/** Text der Aufgabe (Lehrkraft, KI, Protokoll); mark umschließt eine Antwort */
export function schattenText(szeneOhne: SchattenSzene | undefined, gap: SchattenGap | undefined, mark: (answer: string) => string): string {
  const szene = gap?.szene ?? szeneOhne;
  if (!szene) return "Schatten-Szene";
  const k = szene.koerper;
  const lampen = szene.lampen.map((l) => `Lampe bei x = ${zahl(l.x)}, Höhe ${zahl(l.y)}`).join("; ");
  const basis = `Schatten-Szene: ${lampen}; Gegenstand bei x = ${zahl(k.x)} von Höhe ${zahl(k.y0)} bis ${zahl(k.y1)}; Schirm bei x = ${zahl(szene.schirm)}`;
  if (!gap) {
    const kh = kernUndHalb(szene);
    return `${basis}; Schatten ${kh.kern ? `von ${zahl(kh.kern[0])} bis ${zahl(kh.kern[1])}` : "ohne Kernschatten"}${kh.halb.length ? `, Halbschatten ${kh.halb.map((h) => `${zahl(h[0])} bis ${zahl(h[1])}`).join(" und ")}` : ""}`;
  }
  if (gap.modus === "lampe") return `${basis}; Lampe verschieben, bis der Schatten ${zahl(gap.zielHoehe!)} hoch ist: Lampe bei x = ${mark(zahl(lampeFuerHoehe(szene, gap.zielHoehe!)))}`;
  const [u, o] = schattenVon(szene);
  return `${basis}; Schatten auf dem Schirm von Höhe ${mark(zahl(u))} bis ${mark(zahl(o))}`;
}
