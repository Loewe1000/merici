// Gemeinsame Bausteine für die Sek-I-Übungen von Klasse 8 bis 10 (Bewegung, Masse und Kraft, Elektrik, Energie quantitativ).
// Die Zahlen rechnen immer die Formate (ggfra.ts, messreihe.ts, steigungFlaeche.ts, si.ts), nie der Aufruf.
// Hausbegriffe und Regeln: AUFTRAG-SEK1.md; Abschnitt 2 des Skills merici-physik-aufgaben gilt immer.
import type { BlockDef, Content, Level, NumberGap, Rng, Step } from "../types";
import { ggfra, type GgfraGroesse, type GgfraSpec } from "../physik/ggfra";
import { step as formatStep, wahl as formatWahl, zahlText, zg, type Falsch } from "../physik/formatkit";
import { gleichungMath, symbolLatex } from "../physik/formelLatex";
import { shuffled } from "./util-common";

export { shuffled, zahlText, zg, gleichungMath };
export type Gen = ReturnType<BlockDef["generate"]>;
export type Hilfsmittel = Partial<Record<Level, "none" | "wtr" | "cas">>;

/** Zufallszahl von min bis max (einschließlich), auf Vielfache von step */
export const between = (rng: Rng, min: number, max: number, step = 1): number => min + step * Math.floor(rng() * (Math.floor((max - min) / step) + 1));
export const pick = <T,>(rng: Rng, items: readonly T[]): T => items[Math.floor(rng() * items.length)]!;
export function sample<T>(rng: Rng, items: readonly T[], n: number): T[] { return shuffled(rng, items).slice(0, n); }
/** auf Dezimalstellen gerundet; bei stellen <= 0 wird auf ganze Zahl gerundet */
export const rund = (n: number, stellen = 4) => {
  if (stellen <= 0) return Math.round(n);
  const factor = 10 ** stellen;
  return Math.round(n * factor) / factor;
};
/** deutsche Zahl für den Text (im Formelsatz {,} statt , verwenden) */
export const deutsch = (n: number, stellen = 4): string => zahlText(n, stellen);

/** Block aus drei Stufen; Hilfsmittel je Stufe (ohne Eintrag: ohne Taschenrechner). */
export function block(id: string, erzeuge: (level: Level, rng: Rng) => Gen, tools?: Hilfsmittel): BlockDef {
  return {
    id, levels: [1, 2, 3],
    // die ersten Würfe eines Startwerts hängen zusammen: einige verwerfen
    generate: (level, rng) => { for (let i = 0; i < 13; i++) rng(); return erzeuge(level, rng); },
    ...(tools ? { tools } : {}),
  };
}

/** Text für $…$: mathify setzt Dezimalzahlen und Symbole, ist idempotent. */
export function mathify(text: string): string {
  return text.replace(/(^|[\s(=,>:])(-?\d+[.,]\d+)(?=[\s)\],.;:]|$)/g, (m, a: string, z: string) => (m.includes("$") ? m : `${a}$${z.replace(".", "{,}")}$`));
}

export const text = (...parts: string[]): Content[] => [{ t: "text", parts: parts.map(mathify) }];

/** Schritt; Text wird mathify'd (Formeln in $…$ bleiben unberührt) */
export const schritt = (instruction: string, content: Content[], hint: string, explanation: string, extra: Partial<Step> = {}): Step =>
  formatStep(mathify(instruction), content, mathify(hint), mathify(explanation), extra);

/** Aufgabe aus Einleitung und Schritten */
export const aufgabe = (intro: string | null, steps: Step[], context?: string): Gen =>
  ({ ...(intro ? { intro: [{ t: "text" as const, parts: [mathify(intro)] }] } : {}), steps, ...(context ? { context } : {}) });

/** Auswahl mit Grund je falscher Option (jede falsche Option nennt ihren Grund) */
export const wahl = formatWahl;

/** Formel gesetzt: fm("v = s/t", ["v", "s", "t"]) */
export const fm = (gleichung: string, symbols: readonly string[] = []) => gleichungMath(gleichung, symbols);
/** Formelzeichen gesetzt: sy("v") → $v$ */
export const sy = (symbol: string) => `$${symbolLatex(symbol)}$`;

// ---------------------------------------------------------------------------
// Rechenschema

export const G = (symbol: string, name: string, wert: number, einheit: string): GgfraGroesse => ({ symbol, name, wert, einheit });

/** Formel des Rechenschemas */
export function F(gleichung: string, rechts: string, symbols: string[], falsche: GgfraSpec["formel"]["falsche"], umgestellt?: string, hinweis?: string): GgfraSpec["formel"] {
  const gesetzt = falsche.map((f) => (typeof f === "string" ? f : { ...f, grund: mathify(f.grund) }));
  return { gleichung, links: gleichung.split("=")[0]!.trim(), rechts, symbols, falsche: gesetzt, ...(umgestellt ? { umgestellt } : {}), ...(hinweis ? { hinweis: mathify(hinweis) } : {}) };
}

export interface Rechnung {
  kontext: string;
  aufgabe: string;
  gegeben: GgfraGroesse[];
  gesucht: [symbol: string, name: string, einheit: string] | [symbol: string, name: string, einheit: string, extra: { units?: string[]; exakt?: boolean; stellen?: number }];
  formel: GgfraSpec["formel"];
  antwort: string;
  /** Einsetzen und Ausrechnen in einem Schritt (Standard: ab Stufe 2 an) */
  zusammen?: boolean;
  /** Antwortsatz-Schritt (Standard: nur Stufe 1) */
  antwortsatz?: boolean;
  /** Einheiten der Gegebenen umrechnen (Standard: an) */
  umrechnen?: boolean;
  /** Tipp für den Rechenschritt (Frage, kein Ergebnis) */
  tipp?: string;
}

export function rechne(r: Rechnung, stufe: Level, rng: Rng): Gen {
  // Nur Aufgabenfelder weitergeben (wie phy11-util und jg12-kit): ggfra liefert zusätzlich „ergebnis“, das gehört nicht in die
  // Aufgabe (ginge beim Pausen-Stand v2 → v1 verloren, snapshotCompat.test.ts)
  const a = ggfra({
    aufgabe: r.aufgabe,
    stufe,
    gegeben: r.gegeben,
    gesucht: r.gesucht.length === 4 ? { symbol: r.gesucht[0], name: r.gesucht[1], einheit: r.gesucht[2], ...r.gesucht[3] } : { symbol: r.gesucht[0], name: r.gesucht[1], einheit: r.gesucht[2] },
    formel: r.formel,
    antwort: r.antwort,
    ...(r.zusammen !== undefined ? { zusammen: r.zusammen } : {}),
    ...(r.antwortsatz !== undefined ? { antwortsatz: r.antwortsatz } : {}),
    ...(r.umrechnen !== undefined ? { umrechnen: r.umrechnen } : {}),
    ...(r.tipp ? { tipp: mathify(r.tipp) } : {}),
  }, rng);
  return { intro: a.intro, steps: a.steps, context: r.kontext };
}

// ---------------------------------------------------------------------------
// Fragen aus einem Pool

export interface Frage {
  frage: string;
  richtig: string;
  falsch: (string | Falsch)[];
  hint?: string;
  erklaerung: string;
}

/** Auswahlfrage aus einem Pool */
export function frage(pool: readonly Frage[], rng: Rng): Gen {
  const f = pick(rng, pool);
  return {
    intro: [],
    steps: [schritt(f.frage, [wahl(rng, f.richtig, f.falsch as Falsch[])], f.hint ?? "Überlege, was in dieser Situation wirklich passiert.", f.erklaerung)],
    context: `frage ${f.frage.slice(0, 60)}`,
  };
}

/** mehrere Fragen aus einem Pool als eigene Schritte */
export function fragen(pool: readonly Frage[], rng: Rng, n = 1): Gen {
  const gewaehlt = sample(rng, pool, Math.min(n, pool.length));
  return {
    intro: [],
    steps: gewaehlt.map((f) => schritt(f.frage, [wahl(rng, f.richtig, f.falsch as Falsch[])], f.hint ?? "Überlege, was in dieser Situation wirklich passiert.", f.erklaerung)),
    context: `fragen ${gewaehlt.map((f) => f.frage.slice(0, 24)).join("|")}`,
  };
}

/** Auswahlaufgabe aus einem Pool. Ab 20 Fragen eine Frage je Aufgabe (Fassung wie bisher: Frage als Einleitung, Anweisung als Schritt);
 *  kleinere Pools geben zwei Fragen je Aufgabe, damit es genug verschiedene Aufgaben gibt, ohne den Pool mit schwachen Fragen aufzufüllen. */
export function poolAufgabe(pool: readonly Frage[], rng: Rng, kontext: string, anweisung = "Wähle die richtige Antwort.", kontextLaenge = 20): Gen {
  if (pool.length >= 20) {
    const f = pick(rng, pool);
    return {
      intro: [{ t: "text", parts: [f.frage] }],
      steps: [schritt(anweisung, [wahl(rng, f.richtig, f.falsch as Falsch[])], f.hint ?? "Überlege, was in dieser Situation wirklich passiert.", f.erklaerung)],
      context: `${kontext} ${f.frage.slice(0, kontextLaenge)}`,
    };
  }
  const gewaehlt = sample(rng, pool, 2);
  return {
    intro: [],
    steps: gewaehlt.map((f) => schritt(f.frage, [wahl(rng, f.richtig, f.falsch as Falsch[])], f.hint ?? "Überlege, was in dieser Situation wirklich passiert.", f.erklaerung)),
    context: `${kontext} ${gewaehlt.map((f) => f.frage.slice(0, 24)).join("|")}`,
  };
}

/** Zahlenfeld mit Einheit als Inhalt (Antwort in der Einheit der Aufgabe); Fehlerwerte mit eigener Rückmeldung. */
export const zahlFeld = (answer: number, unit = "", extra: Partial<NumberGap> & { fehler?: { wert: number; frage: string; next?: string; short?: string; tag?: string }[]; label?: string; relTolerance?: number; units?: string[] } = {}): Content => {
  const o = { ...(extra.tolerance !== undefined ? { abs: extra.tolerance } : {}), ...(extra.relTolerance !== undefined ? { rel: extra.relTolerance } : {}), ...(extra.fehler ? { fehler: extra.fehler } : {}), ...(extra.units ? { units: extra.units } : {}) };
  const feld = groesseFeld(answer, unit, extra.label ?? "$x =$", o);
  // eigene Beschriftung („$F =$“ statt „$x =$“) ist Darstellung: der Fingerabdruck bleibt der alte
  return extra.label && extra.label !== "$x =$" ? ({ ...feld, keyAs: [groesseFeld(answer, unit, "$x =$", o)] } as Content) : feld;
};

/** Größenfeld (Zahl und Einheit, jede Einheit derselben Größe): Fehlerwerte mit eigener Rückmeldung landen im Feld fehler des Formats;
 *  Fehlerwerte gleich der Lösung werden weggelassen. abs = erlaubte Abweichung in der Einheit der Lösung (z. B. halbes Kästchen beim Ablesen). */
export function groesseFeld(answer: number, unit: string, label: string, o: { abs?: number; rel?: number; fehler?: { wert: number; frage: string; tag?: string }[]; units?: string[] } = {}): Content {
  const fehler = (o.fehler ?? []).filter((f) => Math.abs(f.wert - answer) > 1e-9 * Math.max(1, Math.abs(answer))).map((f) => ({ value: f.wert, message: f.frage, ...(f.tag ? { tag: f.tag } : {}) }));
  return { t: "groesse", draw: { gap: "groesse", answer, unit, unitMode: "any", label, ...(o.abs !== undefined ? { absTolerance: o.abs } : {}), ...(o.rel !== undefined ? { relTolerance: o.rel } : {}), ...(o.units ? { units: o.units } : {}), ...(fehler.length ? { fehler } : {}) } };
}

/** Prozentwert als Text */
export const prozent = (n: number) => `${deutsch(rund(n, 3))} %`;

/** geschütztes Leerzeichen zwischen Zahl und Einheit im Text */
export const NBSP = " ";