// Jahrgang 12/13 · Kapitel 9 (Datei c: 9.6 Diagramme, 9.7 Sigma-Regeln, 9.8 Simulation, Streifzug): gemeinsame Helfer.
// Bausteine des ganzen Kapitels: util-k12-k9.ts (Binomialfunktionen, Rundung, Kontexte), util-k12-k9a.ts (step usw.).
//
// §1 Sigma-Regeln und Prognoseintervall (progInt, zOf, NICE)
// §2 Situationen mit großem n (sitOf)
// §3 Säulendiagramm einer Binomialverteilung als coord mit Rechtecken (binomBars, barsCoord)
// §4 Simulation: Toleranzbänder aus Binomial-Quantilen, deterministisches Simulieren aus dem Aufgaben-Zufall
// §5 Felder und Text-Helfer (Intervall-Felder, Verträglichkeits-Auswahl, Begriffs-Auswahl)

import type { Content, Mistake, NumberGap, Rng } from "../types";
import { choiceOpts, choiceFixed, nf, pick, randInt, shuffle, text, type MOpt } from "./util-k12-k8";
import { BANNED_PCT, LIFE, binomCdf, binomPmf, binomRange, binomSigma, ceilSafe, devOf, floorSafe, roundDec, safeRound, type Ctx9 } from "./util-k12-k9";
import { dText, dTex, mis } from "./util-k12-k9a";
import { cl } from "./util-k12-k2c";

type Coord = Extract<Content, { t: "coord" }>;

// ===========================================================================
// §1 Sigma-Regeln

export interface ZRow { z: number; beta: number }
/** Faktoren z und Sicherheitswahrscheinlichkeiten β (in Prozent) der Sigma-Regeln */
export const ZROWS: ZRow[] = [{ z: 1, beta: 68.3 }, { z: 1.64, beta: 90 }, { z: 1.96, beta: 95 }, { z: 2, beta: 95.4 }, { z: 2.58, beta: 99 }, { z: 3, beta: 99.7 }];
export const zRowOfBeta = (beta: number): ZRow => ZROWS.find((r) => r.beta === beta)!;
/** z als Text mit Komma */
export const zText = (z: number): string => String(z).replace(".", ",");
/** β (Prozent) als Text: „95,4 %“ */
export const betaText = (b: number): string => `${String(b).replace(".", ",")} %`;
/** β (Prozent) als TeX */
export const betaTex = (b: number): string => `${String(b).replace(".", "{,}")}\\,\\%`;
/** Intervallform als TeX mit Faktor z: [\mu-2\sigma;\,\mu+2\sigma] */
export const zIntervalTex = (z: number): string => {
  const f = z === 1 ? "" : Number.isInteger(z) ? `${z}` : `${String(z).replace(".", "{,}")}\\cdot `;
  return `[\\mu-${f}\\sigma;\\ \\mu+${f}\\sigma]`;
};
/** Tabelle der Sigma-Regeln (z | β), als Anzeige ohne Lücken (für Tipp-Bilder) */
export function zTable(rows: ZRow[] = ZROWS): Content {
  return { t: "table", head: [["z"], ["β"]], rows: rows.map((r) => [[zText(r.z)], [betaText(r.beta)]]) };
}

export interface ProgInt { n: number; p: number; z: number; mu: number; sigma: number; loRaw: number; hiRaw: number; lo: number; hi: number }
/**
 * ganzzahliges Prognoseintervall [μ − zσ; μ + zσ]: untere Grenze aufrunden, obere abrunden.
 * Rohgrenzen näher als 0,05 an einer ganzen Zahl → null (Seed verwerfen); exakt ganze Rohgrenzen (σ ganzzahlig) sind erlaubt, wenn `exactInts`.
 */
export function progInt(n: number, p: number, z: number, exactInts = false): ProgInt | null {
  const mu = cl(n * p, 9), sigma = binomSigma(n, p);
  const loRaw = mu - z * sigma, hiRaw = mu + z * sigma;
  const exact = (v: number) => Math.abs(v - Math.round(v)) < 1e-9;
  const lo = exactInts && exact(loRaw) ? Math.round(loRaw) : ceilSafe(loRaw);
  const hi = exactInts && exact(hiRaw) ? Math.round(hiRaw) : floorSafe(hiRaw);
  if (lo === null || hi === null || lo < 0 || hi > n || lo > hi) return null;
  return { n, p, z, mu, sigma, loRaw, hiRaw, lo, hi };
}

export interface NicePair { n: number; pct: number; sigma: number }
/** (n, p in ganzen Prozent) mit ganzzahligem σ ≥ 3 und n zwischen 36 und 900 */
export const NICE: NicePair[] = (() => {
  const out: NicePair[] = [];
  for (let pct = 4; pct <= 96; pct++) for (let n = 36; n <= 900; n++) {
    const v = n * pct * (100 - pct);
    if (v % 10000 === 0) { const s = Math.sqrt(v / 10000); if (Number.isInteger(s) && s >= 3) out.push({ n, pct, sigma: s }); }
  }
  return out;
})();

// ===========================================================================
// §2 Situationen

export interface Sit {
  id: string;
  kind: "life" | "dev";
  n: number;
  p: number;
  /** p als Text: „24 %“ bzw. „1/6“ */
  pText: string;
  /** Satz(e): Situation mit Wahrscheinlichkeit und Anzahl */
  lead: string;
  /** „X ist die Anzahl der …“ */
  xDef: string;
  /** Zählgröße im Plural (für Einheiten in Lösungszeilen) */
  unit: string;
  /** Treffer als Satzglied: „genau ... “ nicht nötig; Plural-Nomen der Treffer für Texte („Sechsen“) */
  hitPl: string;
  /** Genitiv-Phrase: „die Anzahl der …“ */
  xCount: string;
}
const unitsOf = (s: string): string => s;
/** Situation zu (n, p): Kontext aus LIFE (Prozentwert passt) oder Zufallsgerät (Bruch passt); null, wenn nichts passt */
export function sitFor(rng: Rng, n: number, p: number, allowDev = true): Sit | null {
  const pct = cl(p * 100, 6);
  const lifes = LIFE.filter((c) => c.ps.includes(pct) && !BANNED_PCT.includes(pct));
  const useDev = allowDev && (lifes.length === 0 || rng() < 0.25);
  if (!useDev && lifes.length) {
    const c = pick(rng, lifes);
    return { id: c.id, kind: "life", n, p, pText: `${pct} %`, lead: `${c.rate(`${pct} %`)} Man betrachtet ${n} ${c.unit}.`, xDef: `X ist ${c.xCount}.`, unit: unitsOf(c.unit), hitPl: c.unit, xCount: c.xCount };
  }
  if (!allowDev) return null;
  try {
    const d = devOf(rng, (x) => Math.abs(x.p.n / x.p.d - p) < 1e-9);
    return { id: d.id, kind: "dev", n, p, pText: `${d.p.n}/${d.p.d}`, lead: d.setup(n), xDef: `X ist ${d.xCount}.`, unit: "Treffer", hitPl: d.hitPl, xCount: d.xCount };
  } catch {
    return null;
  }
}
/** zufällige Situation mit n aus `ns` und p aus Prozentliste `pcts` (alle LIFE-Prozentwerte, Standard) bzw. Gerätebrüchen, passend zur Bedingung `ok` */
export function sitOf(rng: Rng, ns: readonly number[], ok0: (n: number, p: number) => boolean, o: { pcts?: readonly number[]; allowDev?: boolean; sigmaFree?: boolean } = {}): Sit {
  // σ wird in Aufgaben oft auf Hundertstel verlangt: Rundungsgrenze meiden (sonst Doppelrundung 6,455 → 6,46)
  const ok = (n: number, p: number): boolean => ok0(n, p) && Math.abs(n * p * 100 - Math.round(n * p * 100)) < 1e-6 && (o.sigmaFree || safeRound(binomSigma(n, p), 2, [roundDec(binomSigma(n, p), 2)]));
  for (let t = 0; t < 4000; t++) {
    const useDev = (o.allowDev ?? true) && rng() < 0.3;
    let p: number, s: Sit | null;
    const n = pick(rng, ns);
    if (useDev) {
      const d = devOf(rng);
      p = d.p.n / d.p.d;
      if (!ok(n, p)) continue;
      s = { id: d.id, kind: "dev", n, p, pText: `${d.p.n}/${d.p.d}`, lead: d.setup(n), xDef: `X ist ${d.xCount}.`, unit: "Treffer", hitPl: d.hitPl, xCount: d.xCount };
    } else {
      const c: Ctx9 = pick(rng, LIFE);
      const pct = pick(rng, (o.pcts ? c.ps.filter((q) => o.pcts!.includes(q)) : c.ps));
      if (pct === undefined) continue;
      p = pct / 100;
      if (!ok(n, p)) continue;
      s = { id: c.id, kind: "life", n, p, pText: `${pct} %`, lead: `${c.rate(`${pct} %`)} Man betrachtet ${n} ${c.unit}.`, xDef: `X ist ${c.xCount}.`, unit: unitsOf(c.unit), hitPl: c.unit, xCount: c.xCount };
    }
    return s;
  }
  throw new Error("sitOf: keine passende Situation");
}
/** p als TeX: 0{,}24 bzw. \frac{1}{6} */
export const sitPTex = (s: Sit): string => (s.kind === "dev" ? `\\frac{${s.pText.split("/")[0]}}{${s.pText.split("/")[1]}}` : dTex(s.p));

// ===========================================================================
// §3 Säulendiagramm

export interface Bar { k: number; h: number; fill?: "accent" | "coral" | "muted" }
/** Fenster der Trefferzahlen mit P(X = k) > minP */
export function barWindow(n: number, p: number, minP = 1e-3): [number, number] {
  let k1 = 0, k2 = n;
  while (k1 < n && binomPmf(n, p, k1) <= minP) k1++;
  while (k2 > k1 && binomPmf(n, p, k2) <= minP) k2--;
  return [k1, k2];
}
export interface AxisPick { xStep: number; xMin: number; xMax: number; yStep: number; yMax: number }
/** Achsen so wählen, dass höchstens 8 Gitterzellen waagerecht (passt bei 375 px in die Karte: Zelle ≥ 26 px) und 6 senkrecht entstehen */
export function pickAxes(kLo: number, kHi: number, hMax: number, shift = 0): AxisPick {
  const lo = kLo - shift - 0.5, hi = kHi - shift + 0.5;
  let xStep = 1, xMin = 0, xMax = 0;
  for (const s of [1, 2, 5, 10, 20, 25, 50]) {
    xStep = s; xMin = Math.floor(lo / s) * s; xMax = Math.ceil(hi / s) * s;
    if ((xMax - xMin) / s <= 8) break;
  }
  let yStep = 0.05, yMax = 0.1;
  for (const s of [0.01, 0.02, 0.05, 0.1, 0.2, 0.5]) {
    yStep = s; yMax = cl(Math.ceil((hMax * 1.08) / s - 1e-9) * s, 6);
    if (Math.round(yMax / s) <= 6) break;
  }
  return { xStep, xMin, xMax, yStep, yMax };
}
export interface BarsOpt {
  axes?: AxisPick;
  /** x-Achse zeigt k − μ (shift = μ) statt k */
  shift?: number;
  mu?: number | null;
  /** theoretische Punkte (k, P) darüber */
  dots?: [number, number][];
  hideY?: boolean;
  xLabel?: string;
  yLabel?: string;
}
/** Säulendiagramm als coord: je Säule ein Rechteck [k − 0,5; k + 0,5] × [0; h] */
export function barsCoord(bars: Bar[], o: BarsOpt = {}): Coord {
  const shift = o.shift ?? 0;
  const kLo = Math.min(...bars.map((b) => b.k)), kHi = Math.max(...bars.map((b) => b.k));
  const ax = o.axes ?? pickAxes(kLo, kHi, Math.max(...bars.map((b) => b.h)), shift);
  return {
    t: "coord", xMin: ax.xMin, xMax: ax.xMax, yMin: 0, yMax: ax.yMax, xStep: ax.xStep, yStep: ax.yStep,
    xLabelEvery: ax.xStep, yLabelEvery: o.hideY ? 1e6 : ax.yStep,
    xLabel: o.xLabel ?? (shift ? "k − μ" : "Trefferzahl k"), yLabel: o.yLabel ?? (o.hideY ? "" : "P(X = k)"),
    polygons: bars.filter((b) => b.h > 1e-9).map((b) => ({
      points: [[b.k - shift - 0.5, 0], [b.k - shift + 0.5, 0], [b.k - shift + 0.5, b.h], [b.k - shift - 0.5, b.h]] as [number, number][],
      fill: b.fill ?? "muted",
    })),
    ...(o.mu !== null && o.mu !== undefined ? { vlines: [{ x: o.mu - shift, label: "μ", color: "coral" as const, solid: true }] } : {}),
    ...(o.dots?.length ? { dots: o.dots.map(([k, h]) => [k - shift, h] as [number, number]) } : {}),
  };
}
/** Säulen einer Binomialverteilung im Fenster [k1; k2] (Standard: P > 10⁻³), hl = hervorgehobene Bereiche */
export function binomHeights(n: number, p: number, win?: [number, number], hl: { from: number; to: number; color: "accent" | "coral" }[] = []): Bar[] {
  const [k1, k2] = win ?? barWindow(n, p);
  const out: Bar[] = [];
  for (let k = k1; k <= k2; k++) {
    const c = hl.find((x) => k >= x.from && k <= x.to);
    out.push({ k, h: binomPmf(n, p, k), ...(c ? { fill: c.color } : {}) });
  }
  return out;
}
/** Säulendiagramm einer Binomialverteilung */
export function binomBars(n: number, p: number, o: BarsOpt & { win?: [number, number]; hl?: { from: number; to: number; color: "accent" | "coral" }[] } = {}): Coord {
  return barsCoord(binomHeights(n, p, o.win, o.hl), o);
}
/** gemeinsame Achsen mehrerer Diagramme (gleiches Fenster, gleiche Höhe) */
export function sharedAxes(lists: Bar[][], shifts: number[] = []): AxisPick {
  const kLo = Math.min(...lists.flatMap((l, i) => l.map((b) => b.k - (shifts[i] ?? 0))));
  const kHi = Math.max(...lists.flatMap((l, i) => l.map((b) => b.k - (shifts[i] ?? 0))));
  const h = Math.max(...lists.flatMap((l) => l.map((b) => b.h)));
  return pickAxes(kLo, kHi, h, 0);
}
/** Trefferzahl mit der größten Säule (null bei Gleichstand der größten) */
export function modeOf(n: number, p: number): number | null {
  let best = 0, bk = -1, tie = false;
  for (let k = 0; k <= n; k++) {
    const h = binomPmf(n, p, k);
    if (h > best + 1e-12) { best = h; bk = k; tie = false; } else if (Math.abs(h - best) <= 1e-12) tie = true;
  }
  return tie ? null : bk;
}

// ===========================================================================
// §4 Simulation

/** Binomialverteilte Zufallszahlen aus dem Aufgaben-Zufall (Inversionsverfahren), nur zum Erzeugen von Beispielstichproben in Generatoren */
export function simBinom(rng: Rng, n: number, p: number, count: number): number[] {
  const cdf: number[] = [];
  let s = 0;
  for (let k = 0; k <= n; k++) { s += binomPmf(n, p, k); cdf.push(s); }
  return Array.from({ length: count }, () => {
    const u = rng();
    let k = 0;
    while (k < n && cdf[k] < u) k++;
    return k;
  });
}
/** Toleranzband für den Anteil in einer Stichprobe vom Umfang N (Trefferzahl ~ B(N; P)), 0,05 %- und 99,95 %-Quantil, nach außen auf Hundertstel */
export function propBand(N: number, P: number): { lo: number; hi: number } {
  let a = 0;
  while (a < N && binomCdf(N, P, a) < 0.0005) a++;
  let b = a;
  while (b < N && binomCdf(N, P, b) < 0.9995) b++;
  return { lo: Math.max(0, Math.floor((a / N) * 100 - 1e-9) / 100), hi: Math.min(1, Math.ceil((b / N) * 100 + 1e-9) / 100) };
}
/** Toleranzband für den Mittelwert von N Werten (Erwartungswert mu, Standardabweichung sd), 3,3 Standardfehler, nach außen auf Zehntel */
export function meanBand(mu: number, sd: number, N: number, z = 3.3): { lo: number; hi: number } {
  const d = (z * sd) / Math.sqrt(N);
  return { lo: Math.floor((mu - d) * 10 - 1e-9) / 10, hi: Math.ceil((mu + d) * 10 + 1e-9) / 10 };
}
/** Toleranzband für die Standardabweichung von N Werten, 3,3 Standardfehler (≈ σ/√(2N), mit Zuschlag), nach außen auf Zehntel */
export function sdBand(sd: number, N: number, z = 3.3): { lo: number; hi: number } {
  const d = (z * sd * 1.1) / Math.sqrt(2 * N);
  return { lo: Math.floor((sd - d) * 10 - 1e-9) / 10, hi: Math.ceil((sd + d) * 10 + 1e-9) / 10 };
}
/** Anteil der Werte mit |X − μ| ≤ x: exakt */
export const withinP = (n: number, p: number, x: number): number => { const mu = Math.round(n * p); return binomRange(n, p, mu - x, mu + x); };
/** kleinstes x mit exaktem Anteil ≥ β (β als Anteil), μ ganzzahlig vorausgesetzt */
export function xExact(n: number, p: number, beta: number): number {
  for (let x = 0; x <= n; x++) if (withinP(n, p, x) >= beta - 1e-12) return x;
  return n;
}
/** Band für das kleinste x aus einer Simulation mit N Werten: optimistische und pessimistische Grenze (3,3 Standardfehler) */
export function xBand(n: number, p: number, beta: number, N: number, z = 3.3): { lo: number; hi: number } {
  let lo = -1, hi = -1;
  for (let x = 0; x <= n; x++) {
    const F = withinP(n, p, x), se = Math.sqrt((F * (1 - F)) / N);
    if (lo < 0 && F + z * se >= beta) lo = x;
    if (hi < 0 && F - z * se >= beta) hi = x;
    if (lo >= 0 && hi >= 0) break;
  }
  // bei großem β ist die Verteilung des kleinsten x nach oben schief: eine Trefferzahl Reserve
  return { lo: Math.max(0, lo), hi: (hi < 0 ? n : hi) + (beta >= 0.985 ? 1 : 0) };
}
/** accept-Bedingung mit Dezimalpunkt */
export const between = (lo: number, hi: number): string => `x >= ${cl(lo)} and x <= ${cl(hi)}`;
/** Standard-Hinweis am Schritt, wenn das Band verfehlt wurde (keine Zahl) */
export const BAND_HINT = "Prüfe n, p und die Auswertung. Liegt dein Ergebnis weit weg von dem, was zu erwarten ist, hat sich meist ein Fehler im Auftrag eingeschlichen.";

// ===========================================================================
// §5 Felder und Auswahlen

/** zwei Zahlfelder „von … bis …“ für ein ganzzahliges Prognoseintervall; Fehlerwerte: abgerundete untere, aufgerundete obere Grenze, Rohwerte */
export function loHiFields(pi: ProgInt, unit: string, o: { rounding?: boolean } = {}): Content {
  const r2 = (v: number) => roundDec(v, 2);
  const lo: Mistake[] = [];
  const hi: Mistake[] = [];
  const addLo = (v: number, msg: string, why: string, next: string) => { if (v !== pi.lo && Number.isFinite(v) && !lo.some((m) => m.value === v)) lo.push(mis(v, msg, why, next)); };
  const addHi = (v: number, msg: string, why: string, next: string) => { if (v !== pi.hi && Number.isFinite(v) && !hi.some((m) => m.value === v)) hi.push(mis(v, msg, why, next)); };
  const ruleMsg = "Nur ganze Trefferzahlen im Intervall zählen: untere Grenze aufrunden, obere abrunden.";
  const rounding = o.rounding ?? true;
  if (rounding) addLo(pi.lo - 1, ruleMsg, "Die untere Grenze wurde abgerundet. Dann gehörte eine Trefferzahl zum Intervall, die darunter liegt.", "Welche ganze Zahl ist die kleinste, die noch im Intervall liegt?");
  if (rounding) addHi(pi.hi + 1, ruleMsg, "Die obere Grenze wurde aufgerundet. Dann gehörte eine Trefferzahl zum Intervall, die darüber liegt.", "Welche ganze Zahl ist die größte, die noch im Intervall liegt?");
  if (rounding) addLo(r2(pi.loRaw), "Gib ganze Trefferzahlen an: untere Grenze aufrunden.", "Die Rohgrenze ist keine Trefferzahl.", "Runde passend zur Regel.");
  if (rounding) addHi(r2(pi.hiRaw), "Gib ganze Trefferzahlen an: obere Grenze abrunden.", "Die Rohgrenze ist keine Trefferzahl.", "Runde passend zur Regel.");
  addLo(pi.mu, "Gib die untere Grenze des Intervalls an, nicht den Erwartungswert.", "μ liegt in der Mitte des Intervalls.", "Ziehe das z-fache von σ ab.");
  addHi(r2(pi.sigma), "Gib die obere Grenze des Intervalls an, nicht σ.", "σ ist die Streuung, nicht die Grenze.", "Addiere das z-fache von σ zu μ.");
  return text("Prognoseintervall: von ", nf(pi.lo, { mistakes: lo }), " bis ", nf(pi.hi, { mistakes: hi }), ` ${unit}`);
}
export const RULE_SENTENCE = "Untere Grenze aufrunden, obere abrunden, damit nur Trefferzahlen im Intervall bleiben.";

/** Verträglichkeit: Auswahl der vier Kombinationen (k im Intervall? p verträglich?); nur zwei sind in sich stimmig */
export function verdictChoice(rng: Rng, inside: boolean, intervalText: string, kText: string): Content {
  const inn = `${kText} liegt im ${intervalText}`, out = `${kText} liegt außerhalb des ${intervalText}`;
  const opts: MOpt[] = [
    { text: `${inn}; p ist verträglich.`, ok: inside },
    { text: `${inn}; p ist nicht verträglich.`, ok: false, msg: "Liegt k im Intervall, spricht das Ergebnis nicht gegen p." },
    { text: `${out}; p ist verträglich.`, ok: false, msg: "Liegt k außerhalb des Intervalls, ist p nicht verträglich." },
    { text: `${out}; p ist nicht verträglich.`, ok: !inside },
  ];
  // bei innen: richtige = Option 0; bei außen: richtige = Option 3 (Meldungen für falsch gewählte, stimmige Gegenoption)
  if (inside) opts[3].msg = "Vergleiche k noch einmal mit den Grenzen.";
  else opts[0].msg = "Vergleiche k noch einmal mit den Grenzen.";
  return choiceOpts(rng, opts);
}
export { choiceFixed, choiceOpts, dText, dTex, mis, pick, randInt, shuffle };
export type { NumberGap };

/**
 * Wählt k Distraktoren so aus dem Pool, dass die richtige Option weder die einzige längste noch die einzige kürzeste ist
 * (Länge verrät sonst die Antwort); der Pool braucht kürzere und längere falsche Optionen.
 */
export function balanceOpts(rng: Rng, ok: MOpt, bads: MOpt[], k = 3): MOpt[] {
  let last: MOpt[] = [];
  for (let t = 0; t < 400; t++) {
    const chosen = shuffle(rng, bads).slice(0, k);
    last = [ok, ...chosen];
    const l = last.map((o) => o.text.length), r = l[0];
    const mx = Math.max(...l), mn = Math.min(...l);
    const uniqMax = r === mx && l.filter((x) => x === mx).length === 1, uniqMin = r === mn && l.filter((x) => x === mn).length === 1;
    if (!uniqMax && !uniqMin) return last;
  }
  return last;
}
