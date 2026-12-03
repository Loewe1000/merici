// Helfer für Klasse 6, Kapitel 4.1–4.4 (Brüche multiplizieren und dividieren).
// Brüche immer als ganzzahlige Zähler/Nenner-Paare; Ergebnisse vollständig gekürzt, > 1 als gemischte Zahl.

import type { Content, FigureItem, Inline, Mistake, MistakeDetail, Rng } from "../types";
import { F, fig, fs, gcd, mistake, ms, num, pick, poly, randInt, range, rectCells, rectStrips, reduce, circleParts } from "./util-k7a";

export type Fr = [number, number];

export const mul = (...xs: Fr[]): Fr => xs.reduce<Fr>((a, b) => [a[0] * b[0], a[1] * b[1]], [1, 1]);
export const add = (a: Fr, b: Fr): Fr => [a[0] * b[1] + b[0] * a[1], a[1] * b[1]];
export const sub = (a: Fr, b: Fr): Fr => [a[0] * b[1] - b[0] * a[1], a[1] * b[1]];
export const inv = ([n, d]: Fr): Fr => [d, n];
export const red = ([n, d]: Fr): Fr => reduce(n, d);
export const same = (a: Fr, b: Fr) => a[0] * b[1] === b[0] * a[1];
export const isInt = ([n, d]: Fr) => n % d === 0;
export const cmp = (a: Fr, b: Fr) => Math.sign(a[0] * b[1] - b[0] * a[1]);
export const mixedFr = (w: number, n: number, d: number): Fr => [w * d + n, d];
export const val = ([n, d]: Fr) => n / d;

/** Text, vollständig gekürzt: „3/4“, „1 1/2“, „2“ */
export function vt(x: Fr): string {
  const [n, d] = red(x);
  if (d === 1) return String(n);
  if (n < d) return fs(n, d);
  return ms(Math.floor(n / d), n % d, d);
}

/** Text wie gegeben (ungekürzt, unechter Bruch bleibt) */
export const ft = ([n, d]: Fr) => (d === 1 ? String(n) : fs(n, d));

/** Anzeige im Inhalt: ganze Zahl als Text, echter Bruch, unechter als gemischte Zahl (mixed = true) */
export function show(x: Fr, mixed = true): Inline {
  const [n, d] = x;
  if (n % d === 0 && mixed) return String(n / d);
  if (mixed && n > d) return F(n % d, d, Math.floor(n / d));
  return F(n, d);
}

/** typisches Fehlergebnis; rawOnly = nur die ungekürzte Form eintragen (die gekürzte wäre ein anderer Fehler), detail = next/rule … */
export interface Wrong { fr: Fr; msg: string; rawOnly?: boolean; detail?: Omit<MistakeDetail, "row" | "short"> }

export const REDUCE_MSG = "Das kannst du noch weiter kürzen.";

/**
 * Ergebnislücke (einheitliches Feld: Ganze optional, Zähler, Nenner – die Form verrät nicht, ob das Ergebnis > 1 ist).
 * Geprüft wird der Wert: ungekürzt → Anmerkung „kürze noch“, unechter Bruch → Anmerkung „als gemischte Zahl“
 * (beides kostet keinen Versuch). Ganzzahlige Ergebnisse → eine Zahlenlücke. wrong = typische Fehlergebnisse.
 * raw bleibt für die Aufrufer (ungekürztes Ergebnis), wird hier nur gekürzt.
 */
export function resGap(raw: Fr, wrong: Wrong[] = [], opts: { mixed?: boolean; unit?: string; reduce?: "remark" | "error" } = {}): Inline {
  const mixed = opts.mixed ?? true;
  const [n, d] = red(raw);
  const W = wrong.filter((w) => w.fr[1] > 0 && w.fr[0] >= 0 && !same(w.fr, [n, d]));
  if (d === 1) {
    return num(n, { unit: opts.unit, mistakes: W.filter((w) => isInt(w.fr)).map((w) => mistake(w.fr[0] / w.fr[1], w.msg)) });
  }
  const nm: Mistake[] = [];
  const dm: Mistake[] = [];
  const wm: Mistake[] = [];
  const asMixed = mixed && n > d;
  const whole = asMixed ? Math.floor(n / d) : 0;
  const r = asMixed ? n % d : n;
  for (const w of W) {
    const [p, q] = red(w.fr);
    const mk = (value: number): Mistake => ({ ...mistake(value, w.msg), ...(w.detail ?? {}) });
    if (q === 1) continue;
    if (w.rawOnly && w.fr[0] !== p) { nm.push(mk(w.fr[0])); dm.push(mk(w.fr[1])); continue; }
    // Fehlergebnis in derselben Schreibweise wie die Musterlösung
    const ww = mixed && p > q ? Math.floor(p / q) : 0;
    const pr = mixed && p > q ? p % q : p;
    if (ww !== whole && ww > 0) wm.push(mk(ww));
    if (pr !== r) nm.push(mk(pr));
    // auch als unechter Bruch eingetippt (z. B. 9/4 statt 2 1/4)
    if (mixed && p > q && p !== r) nm.push(mk(p));
    if (q !== d) dm.push(mk(q));
    if (w.fr[0] !== p) { nm.push(mk(w.fr[0])); dm.push(mk(w.fr[1])); }
  }
  if (d !== r) {
    nm.push(mistake(d, "Zähler und Nenner vertauscht? Der Zähler steht oben."));
    dm.push(mistake(r, "Zähler und Nenner vertauscht? Der Nenner steht unten."));
  }
  const reduce = opts.reduce ?? "remark";
  if (!mixed) return { frac: { num: num(n, { mistakes: nm }), den: num(d, { mistakes: dm }), reduce } };
  return {
    frac: {
      whole: num(whole, { optional: true, mistakes: wm }),
      num: num(r, { mistakes: nm }),
      den: num(d, { mistakes: dm }),
      reduce,
      mixed: "remark",
    },
  };
}

/** Ergebnislücke mit Einheit: ganze Zahl → Einheit am Feld, Bruch → Einheit dahinter */
export function resUnit(raw: Fr, unit: string, wrong: Wrong[] = []): Inline[] {
  if (isInt(raw)) return [resGap(raw, wrong, { unit })];
  return [resGap(raw, wrong), " " + unit];
}

/** Bruch mit Lücken in Zähler und Nenner, eigene Fehlerhinweise (ohne Vertauschen-Hinweis). Genau diese Form wird verlangt. */
export const fracIn = (n: number, d: number, numM: Mistake[] = [], denM: Mistake[] = []): Inline => F(num(n, { mistakes: numM }), num(d, { mistakes: denM }));

/** Bruchlücke nach dem Wert: gleichwertiger ungekürzter Bruch → Anmerkung „kürze noch“ (n/d muss gekürzt sein) */
export const fracVal = (n: number, d: number, numM: Mistake[] = [], denM: Mistake[] = []): Inline => ({ frac: { num: num(n, { mistakes: numM }), den: num(d, { mistakes: denM }), reduce: "remark" } });

/**
 * Kürzen über Kreuz (auch bei mehr als zwei Faktoren), Schritt für Schritt für den Lösungsweg.
 * Liefert die gekürzten Faktoren und Texte wie „20 und 5 mit 5“.
 */
export function crossCancel(factors: Fr[]): { after: Fr[]; notes: string[] } {
  const f = factors.map(([a, b]) => [a, b] as Fr);
  const notes: string[] = [];
  for (let i = 0; i < f.length; i++) {
    for (let j = 0; j < f.length; j++) {
      const g = gcd(f[i][0], f[j][1]);
      if (g > 1) {
        notes.push(`${f[i][0]} und ${f[j][1]} mit ${g}`);
        f[i][0] /= g;
        f[j][1] /= g;
      }
    }
  }
  return { after: f, notes };
}

/** Lösungsweg „a/b · c/d: kürze 3 und 6 mit 3 → 1/b · c/2 = …“ */
export function cancelWay(factors: Fr[], sep = " · "): string {
  const { after, notes } = crossCancel(factors);
  const res = mul(...after);
  const start = factors.map((x) => ft(x)).join(sep);
  const end = after.map((x) => ft(x)).join(" · ");
  const result = vt(res);
  if (!notes.length) return `${start} = ${ft(res)}${result !== ft(res) ? " = " + result : ""}`;
  return `${start}; kürze ${notes.join(", ")}: ${end} = ${ft(res)}${result !== ft(res) ? " = " + result : ""}`;
}

/** Kehrwert-Lücke: der Kehrwert von n/d ist d/n; eingetippt n/d = nicht getauscht */
export function kehrGap([n, d]: Fr): Inline {
  const msg = "Beim Kehrwert werden Zähler und Nenner vertauscht.";
  if (n === 1) return num(d, { mistakes: [mistake(1, msg)] });
  return fracIn(d, n, [mistake(n, msg)], [mistake(d, msg)]);
}

/** Umwandeln einer gemischten Zahl in einen unechten Bruch (Nenner vorgegeben) */
export function toImproperGap(w: number, r: number, d: number): Inline {
  return F(num(w * d + r, {
    mistakes: [
      mistake(w * r + d, "Ganze mal Nenner, dann den Zähler dazu."),
      mistake(w + r, `Ein Ganzes sind ${d}/${d}. Rechne ${w} · ${d} + ${r}.`),
      mistake(w * r, `Rechne ${w} · ${d} + ${r}.`),
      mistake(w * d, `Der Zähler ${r} fehlt noch.`),
    ],
  }), d);
}

// ---------------------------------------------------------------------------
// Rechenzeichen

export const OPS = ["+", "−", "·", ":"];

// ---------------------------------------------------------------------------
// Fehlermeldungen

export const MSG = {
  vervDen: (k: number) => `Beim Vervielfachen bleibt der Nenner gleich. Nimmst du auch den Nenner mal ${k}, erweiterst du nur – der Wert ändert sich nicht.`,
  onlyNum: "Auch die Nenner werden multipliziert: Zähler mal Zähler, Nenner mal Nenner.",
  addRule: "Beim Multiplizieren wird nichts addiert: Zähler mal Zähler, Nenner mal Nenner.",
  sameDen: "Beim Multiplizieren musst du nicht gleichnamig machen: Zähler mal Zähler, Nenner mal Nenner.",
  cross: "Nicht über Kreuz multiplizieren: Zähler mal Zähler, Nenner mal Nenner. Über Kreuz darfst du nur kürzen.",
  kehrFirst: "Du hast den ersten Bruch umgedreht. Den Kehrwert nimmt man vom zweiten Bruch, dem Divisor.",
  kehrForgot: "Du hast ohne Kehrwert multipliziert. Dividieren heißt: mit dem Kehrwert multiplizieren.",
  divDen: (k: number) => `Beim Teilen durch ${k} wird der Bruch kleiner. Teile den Zähler oder multipliziere den Nenner mit ${k}.`,
  divBoth: "Du hast Zähler und Nenner geteilt – das ist Kürzen, der Wert bleibt gleich.",
  separate: "Ganze und Bruchteile getrennt zu multiplizieren geht nicht. Wandle zuerst in unechte Brüche um.",
};

// ---------------------------------------------------------------------------
// Namen mit Pronomen

export const KIDS: { name: string; er: "er" | "sie"; sein: "sein" | "ihr" }[] = [
  { name: "Lea", er: "sie", sein: "ihr" }, { name: "Tim", er: "er", sein: "sein" }, { name: "Mia", er: "sie", sein: "ihr" },
  { name: "Ole", er: "er", sein: "sein" }, { name: "Emma", er: "sie", sein: "ihr" }, { name: "Finn", er: "er", sein: "sein" },
  { name: "Hanna", er: "sie", sein: "ihr" }, { name: "Jonas", er: "er", sein: "sein" }, { name: "Mila", er: "sie", sein: "ihr" },
  { name: "Paul", er: "er", sein: "sein" }, { name: "Ella", er: "sie", sein: "ihr" }, { name: "Noah", er: "er", sein: "sein" },
  { name: "Aylin", er: "sie", sein: "ihr" }, { name: "Karim", er: "er", sein: "sein" }, { name: "Lina", er: "sie", sein: "ihr" },
  { name: "Mats", er: "er", sein: "sein" },
];

// ---------------------------------------------------------------------------
// Einheiten

export interface UnitPair { big: string; small: string; f: number; what: string }
export const UNITS: UnitPair[] = [
  { big: "h", small: "min", f: 60, what: "Zeit" },
  { big: "kg", small: "g", f: 1000, what: "Masse" },
  { big: "km", small: "m", f: 1000, what: "Strecke" },
  { big: "l", small: "ml", f: 1000, what: "Volumen" },
  { big: "m", small: "cm", f: 100, what: "Länge" },
];

// ---------------------------------------------------------------------------
// Zeichnungen

/** k gleiche Ganze (Kreise oder Streifen) mit je m von n Teilen gefärbt (zusammenhängend, zufällige Lage) */
export function wholesFigure(rng: Rng, k: number, n: number, m: number): Content {
  const circle = n <= 10 && rng() < 0.5;
  const items: FigureItem[] = [];
  if (circle) {
    for (let i = 0; i < k; i++) {
      const off = randInt(rng, 0, n - 1);
      items.push(...circleParts(0.5 + 2.2 + i * 5, 2.7, 2.2, n, range(0, m - 1).map((j) => (j + off) % n)));
    }
    return fig(k * 5 + 0.5, 5.4, items);
  }
  const cols = k <= 3 ? 1 : 2;
  const rows = Math.ceil(k / cols);
  for (let i = 0; i < k; i++) {
    const cx = i % cols;
    const cy = Math.floor(i / cols);
    const off = randInt(rng, 0, n - m);
    items.push(...rectStrips(0.5 + cx * 9, 0.5 + cy * 3, 8, 2, n, range(off, off + m - 1)));
  }
  return fig(cols * 9, rows * 3 + 0.5, items);
}

/** ein Ganzes (Streifen oder Kreis) mit m von n Teilen gefärbt */
export function partsFigure(rng: Rng, n: number, m: number): Content {
  if (n <= 10 && rng() < 0.5) {
    const off = randInt(rng, 0, n - 1);
    return fig(6, 6, circleParts(3, 3, 2.6, n, range(0, m - 1).map((j) => (j + off) % n)));
  }
  const off = randInt(rng, 0, n - m);
  return fig(11, 3.4, rectStrips(0.5, 0.5, 10, 2.4, n, range(off, off + m - 1)));
}

/** Rechteck: cols Spalten, rows Zeilen; hell = Spalten c0..c0+c-1, dunkel = davon Zeilen r0..r0+a-1 */
export function areaModel(cols: number, rows: number, c: number, a: number, c0 = 0, r0 = 0): Content {
  const W = Math.min(10, cols * 2);
  const H = Math.round(Math.min(6, rows * 1.6) * 10) / 10;
  const cw = W / cols;
  const rh = H / rows;
  const x = 0.5;
  const y = 0.5;
  const items: FigureItem[] = [...rectCells(x, y, W, H, cols, rows, [])];
  const light: [number, number][] = [[x + c0 * cw, y], [x + (c0 + c) * cw, y], [x + (c0 + c) * cw, y + H], [x + c0 * cw, y + H]];
  const dark: [number, number][] = [[x + c0 * cw, y + r0 * rh], [x + (c0 + c) * cw, y + r0 * rh], [x + (c0 + c) * cw, y + (r0 + a) * rh], [x + c0 * cw, y + (r0 + a) * rh]];
  items.push(poly(light, true), poly(dark, true), poly(dark, true), poly(dark, true));
  return fig(W + 1, H + 1, items);
}

/** Streifen vorher (n Teile, m gefärbt) */
export function stripFigure(n: number, m: number, W = 10, H = 2.4): Content {
  return fig(W + 1, H + 1, rectStrips(0.5, 0.5, W, H, n, range(0, m - 1)));
}

/** Verfeinertes Rechteck: n Spalten, jede in k Zeilen geteilt; von den ersten m Spalten ist je die oberste Zelle gefärbt */
export function refinedFigure(n: number, k: number, m: number, W = 10, H = 2.4): Content {
  const shaded = range(0, m - 1);
  return fig(W + 1, H + 1, rectCells(0.5, 0.5, W, H, n, k, shaded));
}

/**
 * Wie refinedFigure, aber die übrigen Zellen der ersten m Spalten sind schraffiert: So bleibt der ganze Anteil m/n sichtbar,
 * voll gefärbt ist nur der Anteil eines Kindes (Rückmeldung 03.12.2026: „zu wenig Felder markiert“). Zählt für den
 * Fingerabdruck wie refinedFigure (keyAs).
 */
export function refinedShareFigure(n: number, k: number, m: number, W = 10, H = 2.4): Content {
  const items = rectCells(0.5, 0.5, W, H, n, k, range(0, m - 1)).map((item, idx) =>
    item.k === "polygon" && idx % n < m && Math.floor(idx / n) > 0 ? { ...item, hatch: true } : item);
  return { ...fig(W + 1, H + 1, items), keyAs: [refinedFigure(n, k, m, W, H)] };
}

/** k Ganze nebeneinander als Streifen mit je n Teilen; die ersten `first` Teile gefärbt */
export function rowOfWholes(k: number, n: number, first: number): Content {
  const w = Math.round(Math.min(6, 24 / k) * 10) / 10;
  const items: FigureItem[] = [];
  for (let i = 0; i < k; i++) {
    const shaded = range(0, n - 1).filter((j) => i * n + j < first);
    items.push(...rectStrips(0.5 + i * (w + 0.6), 0.5, w, 2.2, n, shaded));
  }
  return fig(Math.round((k * (w + 0.6) + 0.4) * 10) / 10, 3.2, items);
}

/** Lineal: Strecke von 0 bis L cm (1 cm = 2 Kästchen) mit cm-Strichen */
/**
 * Lineal 0 … L (2 Einheiten je cm). Mit strip: Teilstriche in 1/den, darüber die ganze Strecke (total cm) als Balken,
 * darunter ein Stück (piece cm) zum Abtragen.
 */
export function rulerFigure(L: number, strip?: { den: number; total: number; piece: number }): Content {
  const dy = strip ? 1.2 : 0;
  const items: FigureItem[] = [{ k: "segment", from: [0.5, 1.5 + dy], to: [0.5 + 2 * L, 1.5 + dy] }];
  if (strip) {
    const x = (v: number) => 0.5 + 2 * v;
    items.push({ k: "polygon", points: [[x(0), 1.2], [x(strip.total), 1.2], [x(strip.total), 2.0], [x(0), 2.0]], fill: "accent", color: "accent" });
    for (let j = 1; j < L * strip.den; j++) if (j % strip.den) items.push({ k: "segment", from: [x(j / strip.den), 1.35 + dy], to: [x(j / strip.den), 1.65 + dy], color: "muted" });
    items.push({ k: "polygon", points: [[x(0), 3.3 + dy], [x(strip.piece), 3.3 + dy], [x(strip.piece), 4.1 + dy], [x(0), 4.1 + dy]], fill: "coral", color: "coral" });
    items.push({ k: "text", at: [x(strip.piece) + 1.1, 3.7 + dy], text: "Stück" });
  }
  for (let i = 0; i <= L; i++) {
    items.push({ k: "segment", from: [0.5 + 2 * i, 1.1 + dy], to: [0.5 + 2 * i, 1.9 + dy] });
    items.push({ k: "text", at: [0.5 + 2 * i, 2.6 + dy], text: String(i) });
  }
  return fig(2 * L + 1, 3.2 + (strip ? 1.2 + 1.5 : 0), items);
}

export { pick, randInt };
