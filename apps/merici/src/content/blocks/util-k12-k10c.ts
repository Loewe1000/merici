// Jahrgang 12/13 · Kapitel 10 (Datei c): gemeinsame Helfer der Blöcke konfint-* und expvert-*.
// Bausteine des ganzen Kapitels: util-k12-k10.ts (nur importieren). Hier nur Eigenes für Teil C.

import type { BlockDef, Content, Mistake, Rng } from "../types";
import { choiceOpts, nf, pick, sample, selGap, shuffle, step, tableOf, text, wl, type MOpt } from "./util-k12-k8";
import type { NumberGap } from "../types";
import { binomPmf, roundDec } from "./util-k12-k9";
import { cl } from "./util-k12-k2c";
import { confApprox, confWilson, progRel, texNum, txtNum } from "./util-k12-k10";
import { choiceBalPick, fmtD, texD, type Draft } from "./util-k12-k10a";

export type { Draft };
export type StepT = ReturnType<typeof step>;

// ===========================================================================
// Zahlen

/** Wert (Anteil) als Text mit Dezimalkomma, ohne Endnullen: 0,38 */
export const pT = (v: number): string => txtNum(cl(v, 6));
/** Wert (Anteil) als TeX: 0{,}38 */
export const pX = (v: number): string => texNum(cl(v, 6));
/** z als Text und TeX */
export const zT = (z: number): string => txtNum(z);
export const zX = (z: number): string => texNum(z);
/** Niveau β in Prozent als Text/TeX: 95,4 % */
export const bT = (beta: number): string => `${txtNum(beta)} %`;
export const bX = (beta: number): string => `${texNum(beta)}\\,\\%`;
/** Prozent aus Anteil, ganze Prozent: 38 % */
export const pctI = (v: number): string => `${Math.round(v * 100)} %`;
/** auf drei Stellen gerundet, robust gegen Rundungsrand: true, wenn der Wert ≥ 0,05 Einheiten vom Rand …5 entfernt ist */
export const edge = (v: number, d: number, m = 0.06): boolean => { const s = v * 10 ** d; return Math.abs(s - Math.floor(s) - 0.5) >= m; };
/** alle Werte rundungssicher auf d Stellen */
export const edgeAll = (vs: number[], d: number): boolean => vs.every((v) => edge(v, d));
export const r3 = (v: number): number => roundDec(v, 3);
/** Raster-Wert: auf d Stellen runden (Gleitkomma-Reste entfernen) */
export const grid = (v: number, d: number): number => cl(roundDec(v, d), 9);
/** Ganze Zahl mit Leerzeichen als Tausendertrennung (Text) */
export const intT = (v: number): string => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
/** ganze Zahl als TeX mit dünnem Leerraum */
export const intX = (v: number): string => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, "\\,");

/** Zahlfeld-Tasten wie überall: Zahl mit Rundungsstelle; answer ungerundet */
export const rr = (d: number): { round: number } => ({ round: d });

/** TeX: Prognoseintervall/Konfidenzintervall als Klammer mit Rundung auf d Stellen */
export const ivTex = (lo: number, hi: number, d = 3): string => `\\bigl[${texD(lo, d)}{;}\\,${texD(hi, d)}\\bigr]`;

// ===========================================================================
// Kontexte für Anteile (Stichprobe aus einer größeren Gesamtheit); alle eigene Formulierungen

export interface KCtx {
  id: string;
  /** plausibler Bereich der relativen Häufigkeit */
  h: [number, number];
  /** Satz mit {n} und {x}: „Von {n} befragten Einwohnern nutzen {x} Leihräder.“ */
  sample: string;
  /** Hochrechnung mit {N}: „Wie viele von {N} Einwohnern nutzen vermutlich Leihräder?“ */
  hr: string;
  /** männliches Hauptwort für die gesuchte Größe: „Anteil der Leihrad-Nutzer unter allen Einwohnern der Stadt“ */
  rate: string;
  /** gezählte Objekte (Plural) für Einheiten in Rechnungen */
  unit: string;
}
export const KCTX: KCtx[] = [
  { id: "leihrad", h: [0.12, 0.5], sample: "Von {n} befragten Einwohnern nutzen {x} Leihräder.", hr: "Wie viele von {N} Einwohnern der Stadt nutzen vermutlich Leihräder?", rate: "Anteil der Leihrad-Nutzer unter allen Einwohnern der Stadt", unit: "Personen" },
  { id: "buerger", h: [0.25, 0.75], sample: "Von {n} befragten Stimmberechtigten befürworten {x} den Bürgerentscheid.", hr: "Wie viele von {N} Stimmberechtigten befürworten den Bürgerentscheid vermutlich?", rate: "Anteil der Befürworter unter allen Stimmberechtigten der Gemeinde", unit: "Personen" },
  { id: "led", h: [0.02, 0.12], sample: "Von {n} geprüften Leuchtdioden sind {x} defekt.", hr: "Wie viele von {N} gefertigten Leuchtdioden sind vermutlich defekt?", rate: "Ausschussanteil aller gefertigten Leuchtdioden", unit: "Leuchtdioden" },
  { id: "retoure", h: [0.06, 0.3], sample: "Von {n} Bestellungen werden {x} zurückgeschickt.", hr: "Wie viele von {N} Bestellungen werden vermutlich zurückgeschickt?", rate: "Retourenanteil aller Bestellungen des Versandhändlers", unit: "Bestellungen" },
  { id: "helm", h: [0.2, 0.8], sample: "Von {n} beobachteten Radfahrenden tragen {x} einen Helm.", hr: "Wie viele von {N} Radfahrenden der Stadt tragen vermutlich einen Helm?", rate: "Anteil der Helmträger unter allen Radfahrenden der Stadt", unit: "Radfahrende" },
  { id: "keim", h: [0.78, 0.97], sample: "Von {n} ausgesäten Samen keimen {x}.", hr: "Wie viele von {N} Samen der Lieferung keimen vermutlich?", rate: "Keimanteil aller Samen der Lieferung", unit: "Samen" },
  { id: "stream", h: [0.4, 0.9], sample: "Von {n} befragten Jugendlichen nutzen {x} täglich einen Streamingdienst.", hr: "Wie viele von {N} Jugendlichen der Region nutzen vermutlich täglich einen Streamingdienst?", rate: "Anteil der täglichen Streaming-Nutzer unter allen Jugendlichen der Region", unit: "Jugendliche" },
  { id: "zug", h: [0.6, 0.95], sample: "Von {n} beobachteten Zügen fahren {x} pünktlich ab.", hr: "Wie viele von {N} Zügen der Strecke fahren vermutlich pünktlich ab?", rate: "Pünktlichkeitsanteil aller Züge der Strecke", unit: "Züge" },
  { id: "bio", h: [0.15, 0.6], sample: "Von {n} befragten Kundinnen und Kunden kaufen {x} regelmäßig Bio-Produkte.", hr: "Wie viele von {N} Kundinnen und Kunden des Marktes kaufen vermutlich regelmäßig Bio-Produkte?", rate: "Anteil der Bio-Käufer unter allen Kundinnen und Kunden des Marktes", unit: "Personen" },
  { id: "fahrgast", h: [0.4, 0.9], sample: "Von {n} befragten Fahrgästen sind {x} mit dem Fahrplan zufrieden.", hr: "Wie viele von {N} Fahrgästen des Verkehrsverbunds sind vermutlich mit dem Fahrplan zufrieden?", rate: "Anteil der zufriedenen Fahrgäste unter allen Fahrgästen des Verkehrsverbunds", unit: "Personen" },
];
const fill = (t: string, v: Record<string, number>): string => t.replace(/\{(\w+)\}/g, (_, k: string) => intT(v[k]));
/** „Von 300 befragten Einwohnern nutzen 132 Leihräder.“ */
export const kSample = (c: KCtx, n: number, x: number): string => fill(c.sample, { n, x });
/** Hochrechnung: „Wie viele von 10 000 … sind vermutlich defekt?“ */
export const kHr = (c: KCtx, N: number): string => fill(c.hr, { N });
/** Rate in Worten, Akkusativ: „den Anteil …“ */
export const kRateAcc = (c: KCtx): string => `den ${c.rate}`;

// ===========================================================================
// Exakte Werte (Generator)

/** exakte Überdeckungsrate: Anteil der Stichprobenausgänge x ∈ 0…n, deren Intervall p überdeckt, gewichtet mit der Binomialverteilung */
export function coverageExact(p: number, n: number, z: number, kind: "approx" | "wilson"): number {
  let s = 0;
  for (let x = 0; x <= n; x++) {
    const h = x / n;
    const iv = kind === "approx" ? confApprox(h, n, z) : confWilson(h, n, z);
    if (iv.lo <= p && p <= iv.hi) s += binomPmf(n, p, x);
  }
  return s;
}
/** Lösung der Konfidenz-Gleichung p ± z·√(p(1 − p) : n) = h für die untere (sign +) bzw. obere (sign −) Grenze durch Bisektion (Probe) */
export function solveBound(h: number, n: number, z: number, which: "lo" | "hi"): number {
  const f = (p: number): number => (which === "lo" ? p + z * Math.sqrt((p * (1 - p)) / n) - h : p - z * Math.sqrt((p * (1 - p)) / n) - h);
  let a = which === "lo" ? 0 : h, b = which === "lo" ? h : 1;
  for (let i = 0; i < 200; i++) { const m = (a + b) / 2; if (f(m) > 0) b = m; else a = m; }
  return (a + b) / 2;
}
/** Gleitkomma-Rest-sichere ganze Zahl */
export const toInt = (v: number): number => Math.round(v);

// ===========================================================================
// Bausteine für Aufgaben

/** SEL-Tabelle: zwei Spalten, eine Auswahl-Lücke je Zeile; Fehlermeldung je Zeile und falscher Option */
export interface SelRow { label: string; ans: number; msgs?: Record<number, string> }
export function selTable(head: [string, string], opts: string[], rows: SelRow[]): Content {
  return tableOf([[head[0]], [head[1]]], rows.map((r) => [[r.label], [selGap(opts, r.ans, r.msgs ?? {})]]));
}

/** Begriffsfrage mit Optionen (Pool); jede falsche Option hat eine eigene Meldung; Optionslänge ausgeglichen */
export interface Concept { q: string; ok: string[]; bad: { t: string; msg: string }[]; ex?: string; hint?: string; why?: string; formula?: string }
export function conceptStep(rng: Rng, c: Concept, k = 3, multi = false): StepT {
  const r = choiceBalPick(rng, c.ok.map((t): MOpt => ({ text: t, ok: true })), c.bad.map((b): MOpt => ({ text: b.t, ok: false, msg: b.msg })), k, multi);
  return step(c.q, [r.content], c.hint ?? "Überlege, was bei der Stichprobe zufällig ist und was feststeht.", c.ex ?? r.ok.text, [wl("Antwort", c.why ?? r.ok.text, c.formula)]);
}

/** Zeile einer Rechnung (Fehlersuche): Text, TeX */
export interface CalcLine { tex: string; wrong: boolean }

export { choiceOpts, pick, sample, shuffle, text, wl, step, fmtD, texD };
export type { Mistake, BlockDef, Content };
export { progRel, roundDec };

/** plausible relative Häufigkeit des Kontexts auf dem Raster 0,01 */
export const ctxH = (rng: Rng, c: KCtx): number => grid(c.h[0] + Math.floor(rng() * Math.round((c.h[1] - c.h[0]) * 100 + 1)) / 100, 2);

/** Zahlfeld wie nf, aber mit Feldbreite nach der verlangten Rundung (nicht nach den vielen Stellen der ungerundeten Lösung) */
export function nfx(answer: number, o: Partial<NumberGap> = {}): NumberGap {
  const width = o.width ?? (o.round !== undefined ? Math.max(2, String(Math.floor(Math.abs(answer))).length + (o.round > 0 ? o.round + 1 : 0)) : o.accept !== undefined ? 6 : undefined);
  return nf(answer, width === undefined ? o : { ...o, width });
}

/** lange Texte als nummerierte Zeilen, dazu eine schmale Auswahl-Tabelle (passt bei 375 px) */
export function listSel(head: string, opts: string[], rows: SelRow[]): Content[] {
  return [...rows.map((r, i) => text(`(${i + 1}) ${r.label}`)), selTable(["Zeile", head], opts, rows.map((r, i) => ({ ...r, label: `(${i + 1})` })))];
}
