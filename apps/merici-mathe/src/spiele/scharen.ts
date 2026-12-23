// Scharen-Detektiv (Q Kapitel 4): Einige Graphen einer Funktionenschar f_t sind im Bild, ihr Parameter t ist verdeckt. Das Kind
// berechnet t aus einem Punkt jeder Kurve; die gestrichelte Suchkurve zeigt, was die Eingabe ergibt. In Stufe 3 liegen die Extrempunkte aller Kurven
// auf einer Ortskurve, die das Kind wählt. Reine Logik ohne React (Oberfläche: ui/Scharen.tsx).

export type CStufe = 1 | 2 | 3;
export type Rnd = () => number;

export interface Fenster { x0: number; x1: number; y0: number; y1: number }
export interface Ortskurve { tex: string; g: (x: number) => number }
export interface Schar {
  id: string;
  /** Term mit t als TeX */
  tex: string;
  f: (t: number, x: number) => number;
  tWerte: number[];
  fenster: Fenster;
  /** Extrempunkt in Abhängigkeit von t (nur Stufe 3) */
  extrem?: { art: "Hochpunkt" | "Tiefpunkt"; punkt: (t: number) => [number, number]; ort: Ortskurve };
}

const rang = (von: number, bis: number, ohne: number[] = []) => Array.from({ length: bis - von + 1 }, (_, i) => von + i).filter((x) => !ohne.includes(x));

export const SCHAREN: Record<CStufe, Schar[]> = {
  1: [
    { id: "x2+t", tex: "f_t(x) = x^2 + t", f: (t, x) => x * x + t, tWerte: rang(-3, 3), fenster: { x0: -4, x1: 4, y0: -5, y1: 7 } },
    { id: "(x-t)2", tex: "f_t(x) = (x - t)^2", f: (t, x) => (x - t) * (x - t), tWerte: rang(-3, 3), fenster: { x0: -6, x1: 6, y0: -2, y1: 10 } },
    { id: "t*x2", tex: "f_t(x) = t \\cdot x^2", f: (t, x) => t * x * x, tWerte: [-2, -1, -0.5, 0.5, 1, 2], fenster: { x0: -4, x1: 4, y0: -6, y1: 6 } },
  ],
  2: [
    { id: "x(x-t)", tex: "f_t(x) = x \\cdot (x - t)", f: (t, x) => x * (x - t), tWerte: rang(-4, 4, [0]), fenster: { x0: -5, x1: 5, y0: -5, y1: 7 } },
    { id: "e^(tx)", tex: "f_t(x) = e^{t \\cdot x}", f: (t, x) => Math.exp(t * x), tWerte: [-2, -1, -0.5, 0.5, 1, 2], fenster: { x0: -3, x1: 3, y0: -1, y1: 7 } },
    { id: "t/x", tex: "f_t(x) = \\dfrac{t}{x}", f: (t, x) => (x === 0 ? NaN : t / x), tWerte: [-4, -2, -1, 1, 2, 4], fenster: { x0: -5, x1: 5, y0: -6, y1: 6 } },
    { id: "x3-tx", tex: "f_t(x) = x^3 - t \\cdot x", f: (t, x) => x * x * x - t * x, tWerte: [-3, -1, 1, 3, 4], fenster: { x0: -3, x1: 3, y0: -6, y1: 6 } },
  ],
  3: [
    {
      id: "-x2+2tx", tex: "f_t(x) = -x^2 + 2t \\cdot x", f: (t, x) => -x * x + 2 * t * x, tWerte: [-3, -2, -1, 1, 2, 3], fenster: { x0: -6, x1: 6, y0: -8, y1: 10 },
      extrem: { art: "Hochpunkt", punkt: (t) => [t, t * t], ort: { tex: "y = x^2", g: (x) => x * x } },
    },
    {
      id: "(x-t)2+t", tex: "f_t(x) = (x - t)^2 + t", f: (t, x) => (x - t) * (x - t) + t, tWerte: rang(-3, 3), fenster: { x0: -6, x1: 6, y0: -4, y1: 10 },
      extrem: { art: "Tiefpunkt", punkt: (t) => [t, t], ort: { tex: "y = x", g: (x) => x } },
    },
    {
      id: "tx-x2", tex: "f_t(x) = t \\cdot x - x^2", f: (t, x) => t * x - x * x, tWerte: [-4, -2, 2, 4, 6], fenster: { x0: -6, x1: 6, y0: -8, y1: 10 },
      extrem: { art: "Hochpunkt", punkt: (t) => [t / 2, (t * t) / 4], ort: { tex: "y = x^2", g: (x) => x * x } },
    },
    {
      id: "x2-2tx", tex: "f_t(x) = x^2 - 2t \\cdot x", f: (t, x) => x * x - 2 * t * x, tWerte: rang(-3, 3, [0]), fenster: { x0: -6, x1: 6, y0: -10, y1: 8 },
      extrem: { art: "Tiefpunkt", punkt: (t) => [t, -t * t], ort: { tex: "y = -x^2", g: (x) => -x * x } },
    },
    {
      id: "(x-t)2-2t", tex: "f_t(x) = (x - t)^2 - 2t", f: (t, x) => (x - t) * (x - t) - 2 * t, tWerte: rang(-3, 3, [0]), fenster: { x0: -6, x1: 6, y0: -7, y1: 9 },
      extrem: { art: "Tiefpunkt", punkt: (t) => [t, -2 * t], ort: { tex: "y = -2x", g: (x) => -2 * x } },
    },
  ],
};

export const ORT_ANDERE: Ortskurve[] = [
  { tex: "y = x", g: (x) => x },
  { tex: "y = x^2", g: (x) => x * x },
  { tex: "y = -x^2", g: (x) => -x * x },
  { tex: "y = 2x", g: (x) => 2 * x },
  { tex: "y = -2x", g: (x) => -2 * x },
  { tex: "y = -x", g: (x) => -x },
];

export interface ScharRunde {
  stufe: CStufe;
  schar: Schar;
  /** verdeckte Parameter der Zielkurven (A, B, C) */
  ziele: number[];
  /** Ortskurven zur Wahl (Stufe 3), die richtige ist `ortRichtig` */
  orte: Ortskurve[];
  ortRichtig: number;
  /** je Zielkurve ein Punkt, der t eindeutig festlegt (Stufe 1 und 2: t daraus berechnen) */
  punkte: [number, number][];
}

export const SCHAREN_STUFEN: Record<CStufe, { runden: number; fehler: number; kurven: number }> = {
  1: { runden: 3, fehler: 3, kurven: 2 },
  2: { runden: 3, fehler: 3, kurven: 3 },
  3: { runden: 3, fehler: 3, kurven: 3 },
};

export const BUCHSTABEN = ["A", "B", "C"];

const pick = <T,>(rnd: Rnd, xs: readonly T[]): T => xs[Math.floor(rnd() * xs.length)];
function mischen<T>(rnd: Rnd, xs: readonly T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export function zahlText(n: number): string {
  const s = String(Math.round(n * 100) / 100);
  return (n < 0 ? "−" : "") + s.replace("-", "").replace(".", ",");
}

/** Kurve im Fenster sichtbar (mindestens ein Fünftel der Stellen) */
export function sichtbar(s: Schar, t: number): boolean {
  const F = s.fenster;
  let n = 0;
  for (let i = 0; i <= 100; i++) {
    const y = s.f(t, F.x0 + ((F.x1 - F.x0) * i) / 100);
    if (!Number.isNaN(y) && y >= F.y0 && y <= F.y1) n++;
  }
  return n >= 20;
}

const r2 = (y: number) => Math.round(y * 100) / 100;
/** erlaubte Abweichung beim Prüfen eines gerundeten Punktes */
export const punktTol = (y: number) => 0.011 + 0.03 * Math.abs(y);
/** t passt zum Punkt (x | y), auch eine gerundete Rechnung oder eine zweite rechnerische Lösung */
export function passtPunkt(s: Schar, t: number, x: number, y: number): boolean {
  const v = s.f(t, x);
  return !Number.isNaN(v) && Math.abs(v - y) <= punktTol(y);
}
/** Ein Punkt (x | y) auf der Kurve zu t, der unter allen t-Werten der Schar nur zu diesem t passt (y auf 2 Stellen gerundet) */
export function eindeutigerPunkt(s: Schar, t: number, rnd: Rnd): [number, number] | null {
  const xs = mischen(rnd, [1, 2, -1, -2, 3, -3]);
  const F = s.fenster;
  for (const x of xs) {
    const y = s.f(t, x);
    if (Number.isNaN(y) || y < F.y0 || y > F.y1) continue;
    // nie der Scheitel selbst: dann ließe sich t ablesen statt einsetzen
    const links = s.f(t, x - 0.5), rechts = s.f(t, x + 0.5);
    if (Math.abs(links - rechts) < 1e-9 && Math.abs(links - y) > 1e-9) continue;
    const yy = r2(y);
    const glatt = Math.abs(yy - Math.round(yy)) < 1e-9;
    if (!glatt && Math.abs(yy) < 0.1) continue;
    if (s.tWerte.filter((u) => passtPunkt(s, u, x, yy)).length === 1) return [x, yy];
  }
  return null;
}

/** Alle noch offenen Kristalle, die die Kurve zu t trifft. Jedes t, dessen Kurve durch den Punkt geht, ist richtig
 *  (bei (x − t)² gibt es zwei, beide zählen). */
export function getroffene(r: ScharRunde, t: number, offen: boolean[]): number[] {
  return r.punkte.slice(0, r.ziele.length).flatMap(([x, y], i) => (offen[i] && passtPunkt(r.schar, t, x, y) ? [i] : []));
}

/** Ein weiteres t, dessen Kurve auch durch (x | y) geht (in halben Schritten gesucht); null, wenn es keins gibt */
export function zweitesT(s: Schar, t: number, x: number, y: number): number | null {
  for (let k = -24; k <= 24; k++) {
    const u = k / 2;
    if (Math.abs(u - t) > 0.3 && Math.abs(s.f(u, x) - y) < 1e-9) return u;
  }
  return null;
}

/** Stelle für den Kettenschuss: ein zweiter, verdeckter Kristall auf der Kurve zu t. Das Kind sagt seine Höhe voraus.
 *  Die Höhe hängt wirklich von t ab (sonst müsste man nichts einsetzen). */
export function kettenStelle(s: Schar, t: number, x0: number): number | null {
  const F = s.fenster;
  for (const x of [-x0, 1, 2, -1, -2, 3, -3, 0.5, -0.5]) {
    if (x === x0) continue;
    const y = s.f(t, x);
    if (Number.isNaN(y) || y < F.y0 || y > F.y1) continue;
    if (Math.abs(s.f(t + 1, x) - y) < 0.15) continue;
    return x;
  }
  return null;
}

export function scharRunde(stufe: CStufe, rnd: Rnd, ohneId?: string): ScharRunde {
  const cfg = SCHAREN_STUFEN[stufe];
  for (let v = 0; v < 500; v++) {
    const schar = pick(rnd, SCHAREN[stufe].filter((s) => s.id !== ohneId));
    const ts = mischen(rnd, schar.tWerte.filter((t) => sichtbar(schar, t))).slice(0, cfg.kurven);
    if (ts.length < cfg.kurven) continue;
    const eind = ts.map((t) => eindeutigerPunkt(schar, t, rnd));
    if (eind.some((p) => p === null)) continue;
    const pk = eind as [number, number][];
    if (!schar.extrem) return { stufe, schar, ziele: ts, orte: [], ortRichtig: -1, punkte: pk };
    const richtig = schar.extrem.ort;
    const punkte = ts.map((t) => schar.extrem!.punkt(t));
    // Ablenker: gehen in mindestens einem der Extrempunkte vorbei
    const andere = mischen(rnd, ORT_ANDERE.filter((o) => o.tex !== richtig.tex && punkte.some(([x, y]) => Math.abs(o.g(x) - y) > 1e-9))).slice(0, 3);
    if (andere.length < 3) continue;
    const orte = mischen(rnd, [richtig, ...andere]);
    return { stufe, schar, ziele: ts, orte, ortRichtig: orte.indexOf(richtig), punkte: pk };
  }
  throw new Error("Scharen-Runde nicht erzeugt");
}

export function scharRunden(stufe: CStufe, rnd: Rnd): ScharRunde[] {
  const out: ScharRunde[] = [];
  for (let i = 0; i < SCHAREN_STUFEN[stufe].runden; i++) out.push(scharRunde(stufe, rnd, out[i - 1]?.schar.id));
  return out;
}

/** Rückmeldung bei falscher Zuordnung: Wo liegt die Zielkurve gegenüber der Suchkurve (ohne t zu nennen) */
export function zuordnungHinweis(s: Schar, ziel: number, meins: number, name: string): string {
  for (const x of [0, 1, -1, 2, -2, 3, -3]) {
    const a = s.f(ziel, x), b = s.f(meins, x);
    if (Number.isNaN(a) || Number.isNaN(b)) continue;
    if (Math.abs(a - b) > 1e-9) return `Kurve ${name} liegt bei x = ${zahlText(x)} ${a > b ? "über" : "unter"} deiner gestrichelten Kurve. Verändere t in die passende Richtung.`;
  }
  return `Kurve ${name} und deine Suchkurve unterscheiden sich noch. Probiere ein anderes t.`;
}

export function ortHinweis(r: ScharRunde, gewaehlt: number): string {
  const e = r.schar.extrem!;
  const t = r.ziele.find((z) => { const [px, py] = e.punkt(z); return Math.abs(r.orte[gewaehlt].g(px) - py) > 1e-9; }) ?? r.ziele[0];
  const [x, y] = e.punkt(t);
  const g = r.orte[gewaehlt].g(x);
  return `Für t = ${zahlText(t)} liegt der ${e.art} bei (${zahlText(x)} | ${zahlText(y)}). Liegt der Punkt auf deiner Kurve (bei x = ${zahlText(x)} ist sie ${zahlText(g)})?`;
}

/** Alle Extrempunkte der gefundenen Kurven (zum Einzeichnen) */
export function extrempunkte(r: ScharRunde, ts: number[]): [number, number][] {
  return r.schar.extrem ? ts.map((t) => r.schar.extrem!.punkt(t)) : [];
}

export function punktHinweis(r: ScharRunde, i: number): string {
  const [x, y] = r.punkte[i];
  return `Setze x = ${zahlText(x)} in $f_t(x)$ ein und löse nach t auf, bis ${zahlText(y)} herauskommt.`;
}
