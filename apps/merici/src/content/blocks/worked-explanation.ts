/**
 * Gemeinsame Helfer für automatisch ergänzte Lösungswege.
 *
 * Grundsatz: Diese Schicht darf NIE einen fachlich falschen Satz erzeugen. Sie formuliert eine Rechnung nur dann in
 * einen Erklärsatz um, wenn das Muster eindeutig ist UND die Rechnung nachgeprüft wurde (z. B. gleiche Nenner,
 * gleicher Wert, richtige Summe). In allen anderen Fällen bleibt der Text des Generators wörtlich stehen – lieber knapp
 * als geraten. Keine Stichwort-Zuordnung über den Aufgabentext, keine Deutung von „ · “ oder „:“ ohne Prüfung.
 */
import { formatNumber } from "../check";
import type { Content, Step, WorkedLine } from "../types";

export type WorkedExplanationContext = {
  instruction: string;
  hint?: string;
  blockId?: string;
  topic?: string;
};

const compact = (value: string) => value.replace(/\s+/g, " ").trim();

export function isVagueWorkedText(text: string): boolean {
  return /\b(?:rechne mit den angaben aus der aufgabe und halte diesen zwischenschritt fest|setze die angaben in die passende rechnung ein|rechne den angesetzten schritt aus|führe den nächsten schritt der rechnung aus|setze die konkreten zahlen ein und rechne)\b/i.test(text)
    || /^rechne schritt für schritt in größere einheiten um und teile jedes mal durch die umrechnungszahl\.?$/i.test(text.trim())
    || /zeigt den rechenschritt, mit dem ich .* bestimme\.?$/i.test(text.trim());
}

/** Reine Zahl (ganz, Dezimal, Bruch, gemischte Zahl, auch negativ) → Wert; sonst undefined. */
export function plainNumber(text: string): number | undefined {
  const value = compact(text).replace(/[   ]/g, "").replace(/−|–/g, "-");
  const mixed = compact(text).replace(/−|–/g, "-").match(/^(-?)(\d+)\s+(\d+)\s*\/\s*(\d+)$/);
  if (mixed && Number(mixed[4])) {
    const abs = Number(mixed[2]) + Number(mixed[3]) / Number(mixed[4]);
    return mixed[1] ? -abs : abs;
  }
  const fraction = value.match(/^(-?\d+)\/(\d+)$/);
  if (fraction) return Number(fraction[2]) ? Number(fraction[1]) / Number(fraction[2]) : undefined;
  if (/^-?\d+(?:,\d+)?$/.test(value)) return Number(value.replace(",", "."));
  if (/^-?\d{1,3}(?:\.\d{3})+(?:,\d+)?$/.test(value)) return Number(value.replace(/\./g, "").replace(",", "."));
  return undefined;
}

const near = (a: number, b: number) => Math.abs(a - b) < 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));

function fractionAddition(chunk: string): string | undefined {
  const match = chunk.match(/^\s*(\d+)\s*\/\s*(\d+)\s*([+−-])\s*(\d+)\s*\/\s*(\d+)\s*=\s*(\d+)\s*\/\s*(\d+)\s*$/u);
  if (!match || match[2] !== match[5] || match[2] !== match[7]) return undefined;
  const [, a, denominator, sign, b, , resultNum] = match;
  const plus = sign === "+";
  if ((plus ? Number(a) + Number(b) : Number(a) - Number(b)) !== Number(resultNum)) return undefined;
  const operation = plus ? `${a} + ${b}` : `${a} − ${b}`;
  return `Beide Brüche haben den Nenner ${denominator}. Ich ${plus ? "addiere" : "subtrahiere"} nur die Zähler (${operation} = ${resultNum}); der Nenner ${denominator} bleibt gleich.`;
}

function namedFractionAddition(chunk: string): string | undefined {
  const match = chunk.match(/^\s*(\d+)\s+(Halbe|Drittel|Viertel|Fünftel|Sechstel|Siebtel|Achtel|Neuntel|Zehntel|Zwölftel)\s*\+\s*(\d+)\s+\2\s*=\s*(\d+)\s+\2\s*$/iu);
  if (!match || Number(match[1]) + Number(match[3]) !== Number(match[4])) return undefined;
  return `Beide Angaben zählen ${match[2]}. Ich zähle die Teile zusammen: ${match[1]} + ${match[3]} = ${match[4]}; die Teilgröße bleibt gleich.`;
}

function signedComparison(chunk: string): string | undefined {
  const match = chunk.match(/^\s*([−-]?\d+(?:,\d+)?)\s*(<|>)\s*([−-]?\d+(?:,\d+)?)\s*$/u);
  if (!match) return undefined;
  const [, left, sign, right] = match;
  if (!/^[−-]/.test(left) && !/^[−-]/.test(right)) return undefined;
  const a = plainNumber(left), b = plainNumber(right);
  if (a === undefined || b === undefined || (sign === "<" ? !(a < b) : !(a > b))) return undefined;
  return `Auf der Zahlengeraden liegt ${left} ${sign === "<" ? "links" : "rechts"} von ${right}; deshalb gilt ${left} ${sign} ${right}.`;
}

function equivalentFraction(chunk: string): string | undefined {
  const pair = chunk.match(/^\s*(\d+)\s*\/\s*(\d+)\s*=\s*(\d+)\s*\/\s*(\d+)\s*$/u);
  if (!pair) return undefined;
  const [leftNum, leftDen, rightNum, rightDen] = pair.slice(1).map(Number);
  if (!leftDen || !rightDen || leftNum * rightDen !== rightNum * leftDen) return undefined;
  if (rightDen > leftDen && rightDen % leftDen === 0 && rightNum === leftNum * (rightDen / leftDen)) {
    const k = rightDen / leftDen;
    return `Ich erweitere mit ${k}: Zähler und Nenner werden mit ${k} multipliziert, der Wert bleibt gleich.`;
  }
  if (leftDen > rightDen && leftDen % rightDen === 0 && leftNum === rightNum * (leftDen / rightDen)) {
    const k = leftDen / rightDen;
    return `Ich kürze mit ${k}: Zähler und Nenner werden durch ${k} geteilt, der Wert bleibt gleich.`;
  }
  return undefined;
}

const UNITS: Record<string, { dim: string; factor: number }> = {
  mm: { dim: "l", factor: 0.001 }, cm: { dim: "l", factor: 0.01 }, dm: { dim: "l", factor: 0.1 }, m: { dim: "l", factor: 1 }, km: { dim: "l", factor: 1000 },
  "mm²": { dim: "a", factor: 1e-6 }, "cm²": { dim: "a", factor: 1e-4 }, "dm²": { dim: "a", factor: 1e-2 }, "m²": { dim: "a", factor: 1 }, a: { dim: "a", factor: 100 }, ha: { dim: "a", factor: 1e4 }, "km²": { dim: "a", factor: 1e6 },
  mg: { dim: "g", factor: 1e-6 }, g: { dim: "g", factor: 1e-3 }, kg: { dim: "g", factor: 1 }, t: { dim: "g", factor: 1000 },
};

/** Umrechnungskette gleicher Größenart, z. B. „3 m = 30 dm = 300 cm“ – nur wenn alle Werte wirklich gleich groß sind. */
function unitConversionChain(chunk: string): string | undefined {
  const parts = chunk.split(/\s*=\s*/).map(compact);
  if (parts.length < 2) return undefined;
  const measures = parts.map((part) => part.match(/^([\d.,  ]+)\s*(mm²|cm²|dm²|m²|km²|ha|mm|cm|dm|km|mg|kg|g|t|a|m)$/u));
  if (measures.some((measure) => !measure)) return undefined;
  const values = (measures as RegExpMatchArray[]).map((measure) => ({ value: plainNumber(measure[1]), unit: measure[2] }));
  if (values.some((item) => item.value === undefined)) return undefined;
  const dims = new Set(values.map((item) => UNITS[item.unit].dim));
  if (dims.size !== 1) return undefined;
  const base = values.map((item) => item.value! * UNITS[item.unit].factor);
  if (base.some((value) => !near(value, base[0]))) return undefined;
  const steps: string[] = [];
  for (let index = 0; index < values.length - 1; index++) {
    const from = values[index].unit, to = values[index + 1].unit;
    const ratio = UNITS[from].factor / UNITS[to].factor;
    if (near(ratio, 1)) continue;
    const factor = ratio > 1 ? ratio : 1 / ratio;
    const rounded = Math.round(factor);
    if (!near(factor, rounded)) return undefined;
    steps.push(ratio > 1 ? `${from} → ${to}: mal ${formatNumber(rounded)}` : `${from} → ${to}: durch ${formatNumber(rounded)}`);
  }
  if (!steps.length) return undefined;
  return `Die Größe bleibt gleich, nur die Einheit ändert sich; die Maßzahl passt sich an (${steps.join("; ")}).`;
}

function rectangleRowsMeaning(chunk: string): string | undefined {
  const match = chunk.match(/^\s*(\d+)\s+Reihen\s+mit\s+je\s+(\d+)\s+Quadraten\s*$/iu);
  if (!match) return undefined;
  const [, rows, columns] = match;
  return `${rows} Reihen mit jeweils ${columns} Quadraten enthalten ${rows} · ${columns} = ${Number(rows) * Number(columns)} Einheitsquadrate.`;
}

function mixtureMeaning(chunk: string): string | undefined {
  const match = chunk.match(/^\s*([\p{L}]+)\s*:\s*([\p{L}]+)\s*=\s*(\d+)\s*:\s*(\d+)\s*$/iu);
  if (!match) return undefined;
  const parts = (count: string) => (count === "1" ? "Teil" : "Teile");
  return `Die Reihenfolge ist ${match[1]}, dann ${match[2]}: Auf ${match[3]} ${parts(match[3])} ${match[1]} kommen ${match[4]} ${parts(match[4])} ${match[2]}.`;
}

function likeTermsMeaning(chunk: string, context: WorkedExplanationContext): string | undefined {
  if (context.blockId !== "term-zusammenfassen") return undefined;
  const match = chunk.match(/^\s*((?:\d*[a-z]\s*\+\s*)+\d*[a-z])\s*=\s*(\d*)([a-z])\s*$/iu);
  if (!match) return undefined;
  const [, left, coefficient, variable] = match;
  const terms = left.split(/\s*\+\s*/);
  if (terms.some((term) => !term.endsWith(variable))) return undefined;
  const coefficients = terms.map((term) => term.slice(0, -1) || "1");
  if (coefficients.reduce((sum, c) => sum + Number(c), 0) !== Number(coefficient || "1")) return undefined;
  return `Alle Summanden enthalten dieselbe Variable ${variable}. Ich addiere ihre Koeffizienten (${coefficients.join(" + ")} = ${coefficient || "1"}); der Variablenteil ${variable} bleibt stehen.`;
}

/** Verkettete Strichrechnung reiner Zahlen von links („12 + 5 − 3 = 14“) in nachgeprüften Zwischenschritten. */
function additionChain(chunk: string): string | undefined {
  const equation = chunk.match(/^\s*([^=]+?)\s*=\s*([^=]+?)\s*$/u);
  if (!equation) return undefined;
  const parts = equation[1].split(/\s+([+−–])\s+/);
  if (parts.length < 5) return undefined;
  const first = plainNumber(parts[0]!);
  const total = plainNumber(equation[2]!);
  if (first === undefined || total === undefined || parts[0]!.includes("/")) return undefined;
  let current: number = first;
  const lines: string[] = [];
  for (let index = 1; index + 1 < parts.length; index += 2) {
    const operand = plainNumber(parts[index + 1]!);
    if (operand === undefined || parts[index + 1]!.includes("/")) return undefined;
    const next: number = Math.round((parts[index] === "+" ? current + operand : current - operand) * 1e9) / 1e9;
    lines.push(`${formatNumber(current)} ${parts[index] === "+" ? "+" : "−"} ${formatNumber(operand)} = ${formatNumber(next)}`);
    current = next;
  }
  if (!near(current, total)) return undefined;
  return `Ich rechne Schritt für Schritt von links: ${lines.join("; ")}.`;
}

/**
 * Erklärsatz zu einer Rechnung. Nur nachgeprüfte, eindeutige Muster werden umformuliert; sonst bleibt die Rechnung
 * wörtlich stehen (sie steht dann in Text und Rechnungsspalte – doppelt, aber nie falsch).
 */
export function explainWorkedChunk(chunk: string, context: WorkedExplanationContext): string {
  const value = compact(chunk);
  if (!value) return context.hint?.trim() || "";
  return fractionAddition(value)
    ?? namedFractionAddition(value)
    ?? equivalentFraction(value)
    ?? unitConversionChain(value)
    ?? signedComparison(value)
    ?? rectangleRowsMeaning(value)
    ?? mixtureMeaning(value)
    ?? likeTermsMeaning(value, context)
    ?? additionChain(value)
    ?? value;
}

// ---------------------------------------------------------------------------
// Wörtlicher Lösungsweg aus der Kurz-Erklärung des Generators

const TIME_UNITS: Record<string, number> = { s: 1, min: 60, h: 3600, d: 86400 };
const VOLUME_UNITS: Record<string, number> = { ml: 0.001, cl: 0.01, l: 1, hl: 100 };


function baseOf(unit: string): { dim: string; factor: number } | undefined {
  if (UNITS[unit]) return UNITS[unit];
  if (TIME_UNITS[unit]) return { dim: "time", factor: TIME_UNITS[unit] };
  if (VOLUME_UNITS[unit]) return { dim: "vol", factor: VOLUME_UNITS[unit] };
  return undefined;
}


const EXTRA_UNITS: Record<string, number> = { ct: 0.01, "€": 1 };

/**
 * Wert einer Rechenseite („8 kg : 4“, „2 1/2“, „(3 + 4) · 2 cm“) – Einheiten werden in eine Grundeinheit umgerechnet,
 * unbekannte Wörter nach einer Zahl zählen als Einheit ohne Umrechnung. percent: „%“ als Hundertstel lesen.
 * undefined, wenn die Seite keine reine Rechnung ist (Variablen, Perioden, Pfeile, Text).
 */
function evaluateSide(side: string, percent: boolean): number | undefined {
  const text = compact(side).replace(/[\u202f\u00a0\u2009]/g, " ").replace(/\.$/, "");
  if (!text || /[→⇒…̅]/u.test(text)) return undefined;
  const tokens: (number | string)[] = [];
  let rest = text;
  while (rest.length) {
    rest = rest.replace(/^\s+/, "");
    if (!rest) break;
    const mixed = rest.match(/^(\d+) (\d+)\/(\d+)(?![\d,])/);
    const num = mixed ? undefined : rest.match(/^(\d{1,3}(?: \d{3})+(?:,\d+)?|\d+(?:,\d+)?)/);
    if (mixed || num) {
      let value = mixed ? Number(mixed[1]) + Number(mixed[2]) / Number(mixed[3]) : Number(num![1].replace(/ /g, "").replace(",", "."));
      rest = rest.slice((mixed ?? num)![0].length);
      const unit = rest.match(/^\s*(%|°|€|[\p{L}]+[²³]?)/u);
      if (unit) {
        const name = unit[1]!;
        if (name === "%") value = percent ? value / 100 : value;
        else if (name !== "°") {
          const base = baseOf(name)?.factor ?? EXTRA_UNITS[name];
          if (base !== undefined) value *= base;
          else if (!/^[\p{L}]{2,}$/u.test(name)) return undefined;
        }
        rest = rest.slice(unit[0].length);
      }
      tokens.push(value);
      continue;
    }
    const op = rest.match(/^([·×*:÷\/+−–\-()])/);
    if (!op) return undefined;
    const ch = op[1]!;
    tokens.push(ch === "·" || ch === "×" ? "*" : ch === ":" || ch === "÷" ? "/" : ch === "−" || ch === "–" ? "-" : ch);
    rest = rest.slice(1);
  }
  let at = 0;
  const primary = (): number | undefined => {
    const token = tokens[at++];
    if (typeof token === "number") return token;
    if (token === "-") { const v = primary(); return v === undefined ? undefined : -v; }
    if (token === "(") { const v = sum(); return tokens[at++] === ")" ? v : undefined; }
    return undefined;
  };
  const product = (): number | undefined => {
    let left = primary();
    while (left !== undefined && (tokens[at] === "*" || tokens[at] === "/")) {
      const op = tokens[at++]; const right = primary();
      if (right === undefined || (op === "/" && right === 0)) return undefined;
      left = op === "*" ? left * right : left / right;
    }
    return left;
  };
  const sum = (): number | undefined => {
    let left = product();
    while (left !== undefined && (tokens[at] === "+" || tokens[at] === "-")) {
      const op = tokens[at++]; const right = product();
      if (right === undefined) return undefined;
      left = op === "+" ? left + right : left - right;
    }
    return left;
  };
  if (!tokens.length) return undefined;
  const value = sum();
  return value !== undefined && at === tokens.length && Number.isFinite(value) ? value : undefined;
}

/** Label vor einer Rechnung („Mathe: “, „zu Hause: “, „1: “, „10 bis 19: “) – Doppelpunkt direkt nach dem Wort. */
const LABEL = /^([^\s:=·;][^:=·;]{0,30}?[^\s:=·;]|[^\s:=·;]):\s+/u;

/**
 * Ist das Stück eine vollständige, nachgerechnete Gleichung (optional mit Label davor)? Jede Seite muss eine reine
 * Rechnung sein, benachbarte Seiten müssen denselben Wert haben („≈“: bis auf Rundung). „8 kg, · 5 = 40 kg“ rechnet
 * mit dem Ergebnis davor weiter.
 */
export function verifiedEquation(piece: string): boolean {
  const body = compact(piece).replace(LABEL, "");
  const segments = body.split(/,\s+(?=[·:+−×\/])/u);
  let previous: string | undefined;
  for (const segment of segments) {
    const sides = segment.split(/\s*([=≈])\s*/);
    if (sides.length < 3) return false;
    if (previous !== undefined) sides[0] = `${previous} ${sides[0]}`;
    const ok = [false, true].some((percent) => {
      for (let index = 0; index + 2 < sides.length; index += 2) {
        const a = evaluateSide(sides[index]!, percent), b = evaluateSide(sides[index + 2]!, percent);
        if (a === undefined || b === undefined) return false;
        const rough = sides[index + 1] === "≈";
        if (rough ? Math.abs(a - b) > 0.05 * Math.max(Math.abs(b), 1e-9) : !near(a, b)) return false;
      }
      return true;
    });
    if (!ok) return false;
    previous = sides[sides.length - 1];
  }
  return true;
}

/**
 * Teilt an einem Trenner (Malpunkt oder Komma), aber nur so, dass jede entstehende Zeile eine vollständige,
 * nachgerechnete Gleichung ist; Trenner innerhalb einer Rechnung („Mathe: 11 · 10° = 110°“) bleiben stehen.
 * Geht das nicht vollständig auf, bleibt der Text wörtlich (ein Stück).
 */
function groupVerified(part: string, separator: RegExp, joiner: string): string[] {
  const pieces = splitTopLevel(part, separator).map(compact).filter(Boolean);
  if (pieces.length < 2) return [part];
  const groups: string[] = [];
  let start = 0;
  while (start < pieces.length) {
    let end = start;
    let found = -1;
    for (; end < pieces.length; end++) if (verifiedEquation(pieces.slice(start, end + 1).join(joiner))) { found = end; break; }
    if (found < 0) return [part];
    groups.push(pieces.slice(start, found + 1).join(joiner));
    start = found + 1;
  }
  return groups;
}

/** Trennt an einem Muster, aber nur außerhalb von Klammern. */
function splitTopLevel(text: string, separator: RegExp): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === "(") depth++;
    else if (ch === ")") depth = Math.max(0, depth - 1);
    else if (depth === 0) {
      separator.lastIndex = i;
      const match = separator.exec(text);
      if (match && match.index === i && match[0].length) {
        parts.push(text.slice(start, i));
        start = i + match[0].length;
        i = start - 1;
      }
    }
  }
  parts.push(text.slice(start));
  return parts;
}

/**
 * Zerlegt die Kurz-Erklärung in Zeilen: an „;“ (außerhalb von Klammern), Zeilenumbrüchen und „ | Label:“-Trennern.
 * Kleingeschriebene Fortsetzungen werden nicht abgetrennt.
 */
export function explanationLines(explanation: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < explanation.length; i++) {
    const ch = explanation[i];
    if (ch === "(") depth++;
    else if (ch === ")") depth = Math.max(0, depth - 1);
    else if ((ch === ";" && depth === 0 && (explanation[i + 1] === " " || explanation[i + 1] === "\n")) || ch === "\n") {
      const part = compact(explanation.slice(start, i));
      if (part) parts.push(part);
      start = i + 1;
    }
  }
  const last = compact(explanation.slice(start));
  if (last) parts.push(last);
  return parts
    .flatMap((part) => part.split(/\s+\|\s+(?=[\p{L}][\p{L}\d\s-]{0,20}:\s)/u).map(compact).filter(Boolean));
}

const isCalculation = (text: string) => /\d/.test(text) && /[=≈<>≤≥]/.test(text) && !/[\p{L}]{4,}\s+[\p{L}]{4,}/u.test(text);

/**
 * Lösungsweg wörtlich aus explanation: je Teil eine Zeile mit neutralem Titel („Rechnung“ / „Überlegung“).
 * Mindestens zwei Zeilen – fehlt eine, steht der Tipp (sonst der Auftrag) als erste Zeile davor.
 */
export function literalWorkedLines(explanation: string, instruction: string, hint: string): WorkedLine[] {
  const lines: WorkedLine[] = explanationLines(explanation).map((part) => ({
    title: isCalculation(part) ? "Rechnung" : "Überlegung",
    text: part,
  }));
  if (lines.length < 2) {
    const tip = compact(hint);
    const first = tip && !isVagueWorkedText(tip) && tip !== lines[0]?.text
      ? { title: "Vorgehen", text: tip }
      : { title: "Aufgabe", text: compact(instruction) };
    lines.unshift(first);
  }
  if (lines.length < 2) lines.push({ title: "Aufgabe", text: compact(instruction) || "Lies die Aufgabe genau." });
  return lines;
}

/**
 * Sichtbarer Aufgabentext (Auftrag, Texte, Tabellen, Optionen, feste Bruchzahlen) OHNE Lückenlösungen, Fehlerkarten und
 * Lösungswege. Eine Zahl, die hier schon steht, verrät in einer Rückmeldung nichts.
 */
export function visibleText(value: unknown): string {
  const out: string[] = [];
  const walk = (node: unknown, inFrac = false): void => {
    if (typeof node === "string") { out.push(node); return; }
    if (typeof node === "number") { if (inFrac) out.push(String(node)); return; }
    if (Array.isArray(node)) { node.forEach((item) => walk(item, inFrac)); return; }
    if (!node || typeof node !== "object") return;
    const obj = node as Record<string, unknown>;
    if (typeof obj.gap === "string") {
      if (Array.isArray(obj.options)) walk(obj.options);
      return;
    }
    for (const [key, child] of Object.entries(obj)) {
      if (key === "answer" || key === "mistakes" || key === "worked" || key === "accept" || key === "explanation" || key === "hint") continue;
      walk(child, inFrac || key === "frac");
    }
  };
  walk(value);
  return out.join(" ");
}

/**
 * Stellen, an denen die Kurz-Erklärung zwei Rechnungen mit einem Trenn-„ · “ verbindet, als kurzer Text
 * („2 kg · 10 min“). Steht so eine Stelle in einer Rechnung des Lösungswegs, wurde über die Trennung hinweg gelesen.
 */
export function separatorJunctions(explanation: string): string[] {
  const junctions: string[] = [];
  for (const part of explanation.split(/;\s|\n/)) {
    const groups = groupVerified(compact(part), /(?<!,)\s+·\s+/y, " · ");
    for (let index = 0; index < groups.length - 1; index++) {
      const last = groups[index]!.split(" ").slice(-1)[0];
      const first = groups[index + 1]!.split(" ")[0];
      junctions.push(`${last} · ${first}`);
    }
  }
  return junctions;
}

/**
 * Nennt der Text die Zahl als ERGEBNIS („= 48“, „ist 48“, „richtig wäre 48“, „also 48“)? Nur dann verrät eine
 * Rückmeldung die Lösung; als Rechenanweisung („mal 100“, „nicht in 10“) oder Aufgabenangabe verrät sie nichts.
 */
export function statesNumber(text: string, value: number): boolean {
  if (!Number.isFinite(value)) return false;
  const clean = text.replace(/[\u202f\u00a0\u2009]/g, " ");
  const variants = [...new Set([formatNumber(value), String(value), String(value).replace(".", ",")].map((item) => item.replace(/[\u202f\u00a0\u2009]/g, " ")))];
  for (const variant of variants) {
    const escaped = variant.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, "[ ]?");
    const re = new RegExp(`(^|[^\\d,])${escaped}(?![\\d]|,\\d)`, "g");
    for (let match = re.exec(clean); match; match = re.exec(clean)) {
      const before = clean.slice(Math.max(0, match.index + match[1]!.length - 24), match.index + match[1]!.length);
      if (/(?:[=≈]|\b(?:ist|sind|beträgt|betragen|ergibt|ergeben|also|lautet|lauten|heißt|richtig(?:\s+wäre|\s+ist)?|genau|Ergebnis|Lösung)\b:?)\s*$/iu.test(before)) return true;
    }
  }
  return false;
}

/** Platzhalter „keine eindeutige Lösungsweg-Zeile“ für MistakeDetail.row – placeNeutralRows löst ihn auf. */
export const NO_ROW = -1;

/**
 * Fehlerkarten ohne eindeutige Lösungsweg-Zeile (NO_ROW) zeigen auf die neutrale Zeile „Vorgehen“/„Aufgabe“. Fehlt sie,
 * wird der Tipp als erste Zeile ergänzt und alle übrigen Zeilenverweise rücken eins weiter.
 */
export function placeNeutralRows(worked: WorkedLine[], content: Content[], step: Step): { worked: WorkedLine[]; content: Content[] } {
  const all: Record<string, unknown>[] = [];
  const collect = (node: unknown): void => {
    if (Array.isArray(node)) { node.forEach(collect); return; }
    if (!node || typeof node !== "object") return;
    const obj = node as Record<string, unknown>;
    if (Array.isArray(obj.mistakes)) for (const mistake of obj.mistakes) if (mistake && typeof mistake === "object") all.push(mistake as Record<string, unknown>);
    for (const [key, child] of Object.entries(obj)) if (key !== "mistakes") collect(child);
  };
  collect(content);
  if (!all.some((mistake) => mistake.row === NO_ROW)) return { worked, content };
  let neutral = worked.findIndex((line) => line.title === "Vorgehen" || line.title === "Aufgabe");
  let lines = worked;
  if (neutral < 0) {
    const tip = step.hint.trim();
    lines = [tip ? { title: "Vorgehen", text: tip } : { title: "Aufgabe", text: step.instruction.trim() }, ...worked];
    for (const mistake of all) if (typeof mistake.row === "number" && mistake.row !== NO_ROW) mistake.row = mistake.row + 1;
    neutral = 0;
  }
  for (const mistake of all) if (mistake.row === NO_ROW) mistake.row = neutral;
  return { worked: lines, content };
}

