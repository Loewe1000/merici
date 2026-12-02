// Stil- und Plausibilitätsregeln für Generatoren (vom Selbsttest je erzeugter Aufgabe aufgerufen):
// Warnungen für TeX-Rohtext außerhalb $…$, „−6²“, Bindestrich statt Minus, richtige Option immer an derselben Stelle,
// Richtig-Quote in Fehler-Blöcken, Antwort = gegebene Zahl. Fehler: ein Fehlerwert, der als richtig gilt.

import { checkGap, collectGaps, formatInput } from "@app/src/content/check";
import type { Content, Inline, MistakeDetail, Task } from "@app/src/content/types";
import { toolFor } from "./tools";
import { figureLint } from "../ui/content/figureLayout";
import { sketchLint } from "../ui/content/sketchLayout";

type Report = (where: string, message: string) => void;

/** Text ohne $…$-Formeln */
const outsideMath = (text: string) => text.replace(/\$[^$\n]*\$/g, " ");

/** alle Texte aus Inline-Listen (nur Zeichenketten) */
const inlineTexts = (parts: readonly Inline[] | undefined) => (parts ?? []).flatMap((part) => (typeof part === "string" ? [part] : typeof part === "object" && "bold" in part ? [part.bold] : []));

function contentTexts(content: readonly Content[] | undefined): string[] {
  const out: string[] = [];
  for (const node of content ?? []) {
    if (node.t === "text") out.push(...inlineTexts(node.parts));
    if (node.t === "table") { node.head?.forEach((cell) => out.push(...inlineTexts(cell))); node.rows.forEach((row) => row.forEach((cell) => out.push(...inlineTexts(cell)))); }
  }
  return out;
}

/** Texte, die das Kind liest (ohne Formeln): Anweisung, Tipps, Lösungsweg, Rückmeldungen */
function readTexts(task: Task): { field: string; text: string }[] {
  const out: { field: string; text: string }[] = [];
  const add = (field: string, text: string | undefined) => { if (text) out.push({ field, text }); };
  for (const text of contentTexts(task.intro)) add("Einleitung", text);
  task.steps.forEach((step, s) => {
    add(`Schritt ${s + 1} Anweisung`, step.instruction);
    add(`Schritt ${s + 1} Tipp`, step.hint);
    add(`Schritt ${s + 1} Zweiter Tipp`, step.hintRetry);
    add(`Schritt ${s + 1} Erklärung`, step.explanation);
    for (const text of contentTexts(step.content)) add(`Schritt ${s + 1} Text`, text);
    for (const line of step.worked ?? []) { add(`Schritt ${s + 1} Lösungsweg`, line.text); add(`Schritt ${s + 1} Lösungsweg`, line.title); for (const calc of line.calc ?? []) add(`Schritt ${s + 1} Lösungsweg`, calc); }
    for (const gap of collectGaps(step)) {
      for (const mistake of ((gap as { mistakes?: ({ message?: string } & MistakeDetail)[] }).mistakes ?? [])) {
        for (const text of [mistake.message, mistake.why, mistake.next, mistake.short, mistake.rule, mistake.tag]) add(`Schritt ${s + 1} Fehlerhinweis`, text);
      }
    }
  });
  return out;
}

/** „−6²“: negative Zahl direkt vor einer Hochzahl, ohne Klammer (nicht bei „3 − 6²“) */
function negativeSquare(text: string): boolean {
  for (const match of text.matchAll(/[−-]\d+(?:,\d+)?[²³⁴]/g)) {
    const before = text.slice(0, match.index).trimEnd();
    const prev = before.slice(-1);
    if (!prev || /[(=:;,[{]/.test(prev)) return true;
  }
  return false;
}

/** Bindestrich statt Minuszeichen vor einer Zahl („x = -3“, „5 - 2“) */
const hyphenMinus = (text: string) => /(^|[\s(=])-\d|\d\s-\s\d/.test(text);

/** Regeln je Aufgabe; warn = Hinweis (ein Mal je Block und Regel), fail = Fehler */
type FigureNode = Extract<Content, { t: "figure" }>;
type SketchNode = Extract<Content, { t: "sketch" }>;
/** alle Zeichnungen einer Aufgabe (figure oder sketch); card = in Bildkarten (Auswahl 240 px, Zuordnen 150 px) */
function nodesIn<N extends { t: string }>(task: Task, type: N["t"]): { node: N; card: number }[] {
  const out: { node: N; card: number }[] = [];
  const seen = new Set<object>();
  const walk = (value: unknown, card: number) => {
    if (!value || typeof value !== "object" || seen.has(value)) return;
    seen.add(value);
    if (Array.isArray(value)) { value.forEach((item) => walk(item, card)); return; }
    const node = value as { t?: string; cards?: unknown; rightCards?: unknown };
    if (node.t === type) { out.push({ node: node as unknown as N, card }); return; }
    for (const [key, child] of Object.entries(node)) if (key !== "keyAs") walk(child, key === "cards" ? 240 : key === "rightCards" ? 150 : card);
  };
  walk(task.intro, 0);
  task.steps.forEach((step) => walk(step.content, 0));
  return out;
}
const figuresIn = (task: Task) => nodesIn<FigureNode>(task, "figure");

/** Sachskizzen (t:"sketch"): ungültige Daten, Beschriftung überdeckt/auf Linie/abgeschnitten bei 560 und 340 px (in Bildkarten: Kartenbreite) */
export function lintSketches(blockId: string, task: Task, warn: Report) {
  for (const { node, card } of nodesIn<SketchNode>(task, "sketch")) {
    for (const width of card ? [card] : [560, 340]) for (const issue of sketchLint(node, width, !!card)) warn(blockId, `Skizze: ${issue}${card ? " (Bildkarte)" : ""} (${width} px)`);
  }
}

/** Figuren-Regeln (Beschriftung überdeckt/auf Linie/abgeschnitten, Schrägbild entartet) bei 560 und 340 px */
export function lintFigures(blockId: string, task: Task, warn: Report) {
  for (const { node, card } of figuresIn(task)) {
    // nicht interaktive Figuren werden als Ganzes skaliert: 340 px sieht aus wie 560 px (nur einmal prüfen)
    const interactive = !!node.angle || !!node.tool || !!node.compass?.length || !!node.place?.length;
    const widths = card ? [card] : interactive ? [560, 340] : [560];
    for (const width of widths) for (const issue of figureLint(node, width, !!card)) {
      const [rule, detail] = issue.split(": ");
      warn(blockId, `Figur: ${rule}${card ? " (Bildkarte)" : ""} (${width} px${detail ? ", " + detail : ""})`);
    }
  }
}

/** Verneinungen („ohne Taschenrechner“, „ohne Hilfsmittel“) herausnehmen, bevor nach Rechner-Hinweisen gesucht wird */
const withoutNegation = (text: string) => text.replace(/ohne\s+(?:(?:den|dem|einen|deinen)\s+)?(?:Taschen)?[Rr]echner(?:s)?|ohne\s+TR\b|ohne\s+Hilfsmittel/g, " ");
/** Aufforderung/Erlaubnis, ein Gerät zu benutzen (nicht bloß „der Taschenrechner zeigt …“) */
const USES_CALCULATOR = /Taschenrechner\s+(?:erlaubt|benutzen|nutzen)|(?:Du\s+darfst|Nutze|Benutze|Probiere|Berechne|Bestimme|Rechne|Löse|Tippe)[^.]{0,60}(?:mit|auf|in)\s+(?:dem|deinem|einem|deinen)\s+(?:Taschen)?[Rr]echner|(?:Nutze|Benutze)\s+(?:deinen|den)\s+Taschenrechner|mit\s+deinem\s+Rechner/;
const USES_CAS = /(?:Bestimme|Erzeuge|Simuliere|Führe|Berechne|Löse|Lass|Nutze|Zeichne|Plotte)[^.]{0,60}(?:mit|in)\s+GeoGebra|in\s+GeoGebra\s+eine|GeoGebra\s+oder\s+einer\s+Tabellenkalkulation|Rechner\s+oder\s+in\s+GeoGebra|mit\s+GeoGebra\s+oder\s+von\s+Hand|GeoGebra\s+\(Tabelle\)/;

/**
 * Hilfsmittel-Regeln (src/content/tools-table.ts): Fordert der Aufgabentext Taschenrechner bzw. GeoGebra/Regression, muss die Übung auf dieser
 * Stufe WTR bzw. CAS sein (Fehler). Hinweis (warn): „ohne Hilfsmittel“, aber ein nicht glattes Ergebnis wird auf Stellen gerundet (nur mit Rechner machbar).
 */
/** toolOf: Hilfsmittel je Stufe von außen (Werkstatt-Vorlage im Prüflauf, noch nicht eingehängt); sonst toolFor */
export function lintTools(blockId: string, task: Task, warn: Report, fail: Report, toolOf?: (level: Task["level"]) => ReturnType<typeof toolFor>) {
  const tool = toolOf ? toolOf(task.level) : toolFor(blockId, task.level);
  const texts = readTexts(task).filter((item) => !/Lösungsweg|Fehlerhinweis|Erklärung|Tipp/.test(item.field)).map((item) => withoutNegation(item.text));
  const text = texts.join(" \n ");
  if (tool !== "cas" && USES_CAS.test(text)) fail(`${blockId} L${task.level}`, "Aufgabentext verlangt GeoGebra/Tabellenkalkulation, Übung ist nicht als CAS eingestuft (src/content/tools-table.ts)");
  else if (tool === "none" && USES_CALCULATOR.test(text)) fail(`${blockId} L${task.level}`, "Aufgabentext verlangt/erlaubt den Taschenrechner, Übung ist „ohne Hilfsmittel“ (src/content/tools-table.ts: wtr eintragen)");
  if (tool === "none") {
    for (const step of task.steps) for (const gap of collectGaps(step)) {
      if (!("gap" in gap) || gap.gap !== "number" || typeof gap.round !== "number") continue;
      if (Math.abs(gap.answer * 1e4 - Math.round(gap.answer * 1e4)) > 1e-6 * Math.max(1, Math.abs(gap.answer * 1e4))) {
        warn(blockId, `Hilfsmittel „ohne“, aber ein nicht glattes Ergebnis (${gap.answer}) wird gerundet – nur mit Rechner machbar (Stufe ${task.level})`);
        return;
      }
    }
  }
}

export function lintTask(blockId: string, where: string, task: Task, warn: Report, fail: Report, toolOf?: (level: Task["level"]) => ReturnType<typeof toolFor>) {
  lintFigures(blockId, task, warn);
  lintSketches(blockId, task, warn);
  lintTools(blockId, task, warn, fail, toolOf);
  for (const { field, text } of readTexts(task)) {
    const plain = outsideMath(text);
    if (/\\[a-zA-Z]+|\\[;,!]/.test(plain)) warn(blockId, `TeX-Rohtext außerhalb $…$ (${field}): „${text.slice(0, 60)}“`);
    if (negativeSquare(plain)) warn(blockId, `„−6²“ ohne Klammer (${field}): „${text.slice(0, 60)}“`);
    if (hyphenMinus(plain)) warn(blockId, `Bindestrich statt Minus (${field}): „${text.slice(0, 60)}“`);
  }
  // Fehlerwerte, die als richtig gelten, sind ein Fehler (die gezielte Meldung käme nie)
  task.steps.forEach((step, s) => {
    for (const gap of collectGaps(step)) {
      if (!("gap" in gap) || gap.gap !== "number" || !gap.mistakes?.length || gap.blank || gap.free) continue;
      for (const mistake of gap.mistakes) {
        if (mistake.remark) continue;
        if (checkGap(gap, { kind: "number", text: formatInput(mistake.value) }).status === "ok") fail(`${where} Schritt ${s + 1}`, `Fehlerwert ${mistake.value} gilt als richtig`);
      }
    }
  });
  collectStats(blockId, task);
  lintUnits(blockId, task);
}

// ---------------------------------------------------------------------------
// Statistik über viele Seeds

interface Stats {
  positions: Map<string, number[]>; fehler: { right: number; total: number }; given: { hit: number; total: number };
  /** Schrittzahl je Stufe und Antwort von Schritt 1 (ohne showIf-Aufgaben), dazu alle Schrittzahlen */
  steps: Map<string, Map<string, number>>; stepCounts: Set<string>; conditional: boolean;
}
const stats = new Map<string, Stats>();

function collectStats(blockId: string, task: Task) {
  const entry = stats.get(blockId) ?? { positions: new Map(), fehler: { right: 0, total: 0 }, given: { hit: 0, total: 0 }, steps: new Map(), stepCounts: new Set(), conditional: false };
  stats.set(blockId, entry);
  // Schrittzahl: bei bedingten Schritten (showIf) zeigt der Player keine Gesamtzahl; sonst darf sie nicht vom Urteil abhängen
  if (task.steps.some((step) => step.showIf)) entry.conditional = true;
  else {
    entry.stepCounts.add(`${task.level}:${task.steps.length}`);
    const signature = JSON.stringify(collectGaps(task.steps[0]).map((gap) => {
      if ("gap" in gap) return gap.gap === "select" ? gap.options[gap.answer] : "answer" in gap ? gap.answer : null;
      if (gap.t === "choice") return gap.answer.map((i) => gap.options[i]).sort();
      return null;
    }));
    const key = `${task.level}|${signature}`;
    const counts = entry.steps.get(key) ?? new Map<string, number>();
    counts.set(String(task.steps.length), (counts.get(String(task.steps.length)) ?? 0) + 1);
    entry.steps.set(key, counts);
  }
  task.steps.forEach((step, s) => {
    step.content.forEach((node, n) => {
      if (node.t !== "choice" || node.multiple || node.answer.length !== 1 || node.cards) return;
      const key = `${task.level}:${s}:${n}:${node.options.length}`;
      entry.positions.set(key, [...(entry.positions.get(key) ?? []), node.answer[0]]);
    });
  });
  // Fehler-Blöcke: Anteil „stimmt/richtig“ bei der ersten Auswahl
  if (/fehler/.test(blockId)) {
    const choice = task.steps[0]?.content.find((node): node is Extract<Content, { t: "choice" }> => node.t === "choice");
    const rightIndex = choice?.options.findIndex((option) => /^(stimmt|richtig|korrekt|ja)\b/i.test(option.trim())) ?? -1;
    if (choice && rightIndex >= 0) { entry.fehler.total++; if (choice.answer.includes(rightIndex)) entry.fehler.right++; }
  }
  // Antwort = eine Zahl, die schon in der Aufgabe steht (einzige Zahlenlücke des Schritts).
  // Zahlen in den Darstellungen (content) sind oft die gegebene Form der Lösung (Intervall, Tabelle, Figur) und zählen nicht als Verrat.
  task.steps.forEach((step) => {
    const gaps = collectGaps(step).filter((gap) => "gap" in gap && gap.gap === "number" && !gap.blank && !gap.free);
    if (gaps.length !== 1) return;
    const answer = formatInput((gaps[0] as { answer: number }).answer);
    const given = [step.instruction, ...contentTexts(task.intro)].join(" ");
    entry.given.total++;
    if (new RegExp(`(^|[^\\d,])${answer.replace(/[.,]/g, (ch) => "\\" + ch)}(?![\\d,]*\\d)`).test(given)) entry.given.hit++;
  });
}

/** Zusammenfassung je Block (Hinweise), am Ende des Selbsttests */
export function lintSummary(warn: (text: string) => void) {
  for (const [blockId, entry] of stats) {
    for (const [key, list] of entry.positions) {
      if (list.length < 20) continue;
      const counts = new Map<number, number>();
      for (const index of list) counts.set(index, (counts.get(index) ?? 0) + 1);
      const [best, n] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
      if (n / list.length > 0.8) warn(`${blockId}: richtige Auswahl-Option in ${Math.round((100 * n) / list.length)} % der Aufgaben an Position ${best + 1} (Stufe/Schritt/Knoten ${key})`);
    }
    if (entry.fehler.total >= 20) {
      const rate = entry.fehler.right / entry.fehler.total;
      if (rate < 0.3 || rate > 0.55) warn(`${blockId}: Richtig-Quote im Fehler-Block ${Math.round(rate * 100)} % (Soll 30–55 %)`);
    }
    // Schrittzahl variiert ohne showIf: verrät sie die Antwort von Schritt 1 („Schritt 1 von 2“ vs. „von 1“)?
    // nur innerhalb einer Stufe zählt (Stufe 1 kürzer als Stufe 3 ist unkritisch)
    const perLevel = new Map<string, Set<string>>();
    for (const item of entry.stepCounts) { const [level, count] = item.split(":"); perLevel.set(level, (perLevel.get(level) ?? new Set()).add(count)); }
    const varying = [...perLevel.entries()].filter(([, counts]) => counts.size > 1);
    if (varying.length) {
      const byLevel = new Map<string, { answers: number; tasks: number; pure: boolean; counts: Set<string> }>();
      for (const [key, counts] of entry.steps) {
        const level = key.split("|")[0];
        const item = byLevel.get(level) ?? { answers: 0, tasks: 0, pure: true, counts: new Set<string>() };
        item.answers++;
        item.tasks += [...counts.values()].reduce((a, b) => a + b, 0);
        if (counts.size > 1) item.pure = false;
        for (const c of counts.keys()) item.counts.add(c);
        byLevel.set(level, item);
      }
      const leaking = [...byLevel.entries()].filter(([, item]) => item.counts.size > 1 && item.pure && item.answers <= 6 && item.tasks >= 12).map(([level]) => level);
      if (leaking.length) warn(`${blockId}: Schrittzahl verrät die Antwort von Schritt 1 (Stufe ${leaking.join(", ")}) – Korrekturschritt mit showIf statt eigener Schrittliste`);
      else warn(`${blockId}: Schrittzahl variiert innerhalb einer Stufe ohne showIf (${varying.map(([level, counts]) => `Stufe ${level}: ${[...counts].sort().join("/")}`).join("; ")})`);
    }
    if (entry.given.total >= 20 && entry.given.hit / entry.given.total > 0.5) warn(`${blockId}: Antwort steht in ${Math.round((100 * entry.given.hit) / entry.given.total)} % der Aufgaben schon als Zahl in der Aufgabe`);
  }
}

// ---------------------------------------------------------------------------
// Einheiten in Rechenzeilen (Lehrer-Regel: Einheit in jedem Glied, richtige Hochzahl) – vorerst nur Hinweis mit Zählung.
//   U1: Rechenzeile mit „=“, nur das Ergebnis trägt eine Einheit, davor reine Zahlen mit Rechenzeichen („12 · 5 : 2 = 30 dm²“)
//   U2: falsche Hochzahl – Länge · Länge = Länge, Fläche (A, O, M, G) ohne ², Volumen (V) ohne ³
// Abhilfe: calcLine/qty aus src/content/units.ts.

const U_SP = "[ \\u00A0\\u202F]";
const U_LEN = "mm|cm|dm|km|m";
const U_ANY = `(?:${U_LEN}|ha|a|d|mg|kg|g|t|mℓ|ml|cl|dl|hl|ℓ|l|s|min|h|€|ct)`;
const U_UNIT_RE = new RegExp(`\\d${U_SP}${U_ANY}(?:[²³])?(?![\\p{L}\\d])`, "u");
const U_LENPOW_RE = new RegExp(`\\d${U_SP}(${U_LEN})([²³])?(?![\\p{L}\\d])`, "u");
const U_LENGTHS_RE = new RegExp(`\\d${U_SP}(?:${U_LEN})(?![\\p{L}\\d²³])`, "gu");
/** Maßstabsfaktor „5 m/cm“ (Verhältnis zweier Längeneinheiten, kein Länge-mal-Länge) */
const U_RATIO_RE = new RegExp(`\\d+(?:[.,]\\d+)?${U_SP}*(?:${U_LEN})${U_SP}*\\/${U_SP}*(?:${U_LEN})`, "gu");
/** Abschnitte einer Zeile: „…, also …“, „…; …“, „… → …“ */
const U_SPLIT = /;\s+|,\s+(?=\p{L}[\p{L}\d_()′]*\s*[=≈])|\s+→\s+|,\s+aber\s+|,\s+also\s+|\s+und\s+(?=\p{L}[\p{L}\d_()′]*\s*[=≈])|\.\s+/u;
const numbersIn = (text: string) => (text.match(/\d+(?:[.,]\d+)?/g) ?? []).length;
const hasOperator = (text: string) => /[+−·:×*\/]/.test(text);

/** Befunde einer Rechenzeile (leer = in Ordnung) */
export function unitIssues(line: string): ("U1" | "U2")[] {
  const out = new Set<"U1" | "U2">();
  // bewusst falsche Zeile (Fehler-Aufgaben): „… = 216 m² – falsch“ wird nicht geprüft
  if (/\s[–-]\s*falsch\s*$/.test(line)) return [];
  const plain = line.replace(/\*\*/g, "").replace(/\$[^$\n]*\$/g, " x ");
  for (const segment of plain.split(U_SPLIT)) {
    const sides = segment.split(/=|≈/);
    if (sides.length < 2) continue;
    const last = sides[sides.length - 1];
    if (!U_UNIT_RE.test(last)) continue;
    // U1: Rechnung ohne jede Einheit vor einem Ergebnis mit Einheit (Prozent/Grad/Maßstab ausgenommen)
    for (const side of sides.slice(0, -1)) {
      if (numbersIn(side) >= 2 && hasOperator(side) && !U_UNIT_RE.test(side) && !/%|°|\d\/\d/.test(side)) out.add("U1");
    }
    // U2 (Buchstaben-Regel nur außerhalb von Verhältnis-/Prozentrechnungen, dort sind G und V keine Flächen-/Volumengrößen)
    const lp = last.match(U_LENPOW_RE);
    if (!lp) continue;
    const pow = lp[2] === "²" ? 2 : lp[2] === "³" ? 3 : 1;
    const first = sides[0].trim();
    const ratio = /[:%]/.test(segment);
    if (!ratio && /^(?:A(?:_\{?\w+\}?|\([^)]*\))?|O|M|G)$/.test(first) && pow !== 2) out.add("U2");
    if (!ratio && /^V(?:\([^)]*\))?$/.test(first) && pow !== 3) out.add("U2");
    for (const side of sides.slice(0, -1)) {
      const lengths = side.replace(U_RATIO_RE, " ").match(U_LENGTHS_RE)?.length ?? 0;
      if (lengths >= 2 && /·|×|\*/.test(side) && !/[+−:]/.test(side) && pow === 1) out.add("U2");
    }
  }
  return [...out];
}

const unitStats = new Map<"U1" | "U2", Map<string, { tasks: number; example: string }>>([["U1", new Map()], ["U2", new Map()]]);

/** Einheiten-Regeln für eine Aufgabe (Lösungsweg-Texte und -Rechenzeilen); zählt je Block die Aufgaben mit Befund */
export function lintUnits(blockId: string, task: Task) {
  const found = new Map<"U1" | "U2", string>();
  for (const step of task.steps) for (const line of step.worked ?? []) for (const calc of [line.text, ...(line.calc ?? [])]) {
    for (const rule of unitIssues(calc)) if (!found.has(rule)) found.set(rule, calc);
  }
  for (const [rule, example] of found) {
    const perBlock = unitStats.get(rule)!;
    const entry = perBlock.get(blockId) ?? { tasks: 0, example };
    entry.tasks++;
    perBlock.set(blockId, entry);
  }
}

/** Zusammenfassung „Einheiten-Hinweise“ (verbose: jede Übung mit Beispiel, sonst die zehn häufigsten) */
export function unitLintSummary(verbose: boolean): string[] {
  const lines: string[] = [];
  for (const [rule, perBlock] of unitStats) {
    const total = [...perBlock.values()].reduce((sum, entry) => sum + entry.tasks, 0);
    const label = rule === "U1" ? "U1 Einheit nur am Ergebnis" : "U2 falsche Hochzahl";
    lines.push(`${label}: ${total} Aufgaben in ${perBlock.size} Übungen`);
    const sorted = [...perBlock.entries()].sort((a, b) => b[1].tasks - a[1].tasks);
    for (const [blockId, entry] of verbose ? sorted : sorted.slice(0, 10)) lines.push(`    ${blockId}: ${entry.tasks}× – z. B. „${entry.example}“`);
  }
  return lines;
}

/** Einheiten-Statistik für den parallelen Selbsttest: Kindprozess → Hauptprozess (Blöcke sind je Prozess verschieden, daher einfaches Zusammenführen) */
export function exportUnitStats(): [string, [string, { tasks: number; example: string }][]][] {
  return [...unitStats.entries()].map(([rule, perBlock]) => [rule, [...perBlock.entries()]]);
}
export function importUnitStats(data: ReturnType<typeof exportUnitStats>) {
  for (const [rule, entries] of data) {
    const perBlock = unitStats.get(rule as "U1" | "U2")!;
    for (const [blockId, entry] of entries) {
      const old = perBlock.get(blockId);
      perBlock.set(blockId, old ? { tasks: old.tasks + entry.tasks, example: old.example } : entry);
    }
  }
}
