// Aufgaben-Werkstatt: Übungen als Daten (JSON) statt als Programmcode – ohne Neubau der App bearbeitbar.
// Eine Vorlage beschreibt Zufallswerte (vars, where) und die Aufgabe im gewohnten Aufgabenformat (Task/Content, siehe
// types.ts), in dem Texte und Werte Platzhalter {{ausdruck}} enthalten. Beschreibung des Formats: src/content/workshop/FORMAT.md.

import { BudgetError, evaluate, ExprError, isTruthy, mathNum, output, RESERVED_NAMES, spend, textNum, TimeBudgetError, TOO_COSTLY, withBudget, type Env, type Value } from "./expr";
import { asTex } from "./notation";
import type { Tool } from "../tools";
import { sortMatches } from "@app/src/content/check";
import type { BlockDef, Level, Rng, Task } from "@app/src/content/types";

/** Rechenschritte je Aufgabe (Ziehen der Zufallswerte + Einsetzen). Übliche Vorlagen brauchen wenige Hundert bis Tausend. */
export const TASK_BUDGET = 200_000;
/** Rechenschritte für das Ziehen der Zufallswerte (bis zu 500 Versuche) – getrennt vom Einsetzen, damit viele Fehlversuche die Aufgabe nicht „aufwendig“ machen */
export const DRAW_BUDGET = 400_000;

export const TEMPLATE_FORMAT = 1;

/** Variablen in Reihenfolge: Name → Ausdruck (spätere dürfen frühere benutzen). */
export type VarDefs = Record<string, string>;

export interface TemplateLevel {
  /** Beschreibung der Stufe für Lehrkräfte, z. B. „Zahlen bis 100“ */
  label?: string;
  /** zusätzliche oder überschreibende Variablen dieser Stufe */
  vars?: VarDefs;
  /** Bedingungen: alle müssen wahr sein, sonst werden neue Zufallswerte gezogen */
  where?: string[];
  /** eigene Aufgabe nur für diese Stufe (sonst gilt template.task) */
  task?: TaskTemplate;
}

/** Aufgabe mit Platzhaltern – Form wie Task (intro, steps), Werte dürfen „{{…}}“ sein. */
export interface TaskTemplate {
  intro?: unknown[];
  steps: unknown[];
  context?: string;
}

export interface WorkshopTemplate {
  format: typeof TEMPLATE_FORMAT;
  /** Titel als Handlung, z. B. „Brüche auf einen Nenner bringen“ */
  title: string;
  /** ein Satz: was geübt wird */
  description?: string;
  /** gemeinsame Variablen aller Stufen (die Variable level ist schon gesetzt) */
  vars?: VarDefs;
  where?: string[];
  /** Stufen "1" | "2" | "3" (lückenlos aufsteigend) */
  levels: Partial<Record<"1" | "2" | "3", TemplateLevel>>;
  /** Aufgabe für alle Stufen (eine Stufe kann eine eigene haben) */
  task?: TaskTemplate;
  /** Schreibweise der Formeln: "tex" (Standard) oder "typst" (frac(a, b), sqrt(x) – wird vor dem Erzeugen umgewandelt) */
  notation?: "tex" | "typst";
  /** Hilfsmittel je Stufe ("none" = ohne, "wtr" = Taschenrechner, "cas"); fehlt = ohne */
  tools?: Partial<Record<"1" | "2" | "3", Tool>>;
}

/** Fehler mit Ort: `path` technisch (task.steps[0].hint), die Meldung mit lesbarem Ort („Schritt 1 › Tipp“) */
export class TemplateError extends Error {
  /** zu aufwendig: neue Zufallswerte helfen nicht (kein erneuter Versuch, siehe registry.ts generateOnce) */
  costly = false;
  constructor(message: string, readonly path?: string) { super(path ? `${describePath(path)}: ${message}` : message); }
}
const costly = (message: string) => Object.assign(new TemplateError(message), { costly: true });

const FIELD_NAMES: Record<string, string> = {
  instruction: "Arbeitsauftrag", hint: "Tipp", hintRetry: "Zweiter Tipp", explanation: "Kurze Lösung", answer: "Antwort", message: "Rückmeldung", text: "Text",
  tex: "Formel", math: "Formel", value: "Fehlerwert", title: "Titel", options: "Optionen", why: "Was ist passiert", next: "So kommst du weiter",
  rule: "Regel", label: "Beschriftung", caption: "Bildunterschrift", alt: "Bildbeschreibung", unit: "Einheit", $if: "Bedingung ($if)", $each: "Wiederholung ($each)",
};
const LIST_NAMES: Record<string, string> = {
  steps: "Schritt", intro: "Situation, Teil", content: "Darstellung", parts: "Textteil", mistakes: "Typischer Fehler", worked: "Lösungsweg-Zeile",
  rows: "Zeile", head: "Kopfzeile", options: "Option", items: "Eintrag", slots: "Feld", where: "Bedingung", hintShow: "Tipp-Bild", calc: "Rechnung",
};

/** technischer Pfad → lesbarer Ort, z. B. task.steps[0].content[1].parts[2] → „Schritt 1 › Darstellung 2 › Textteil 3“ */
export function describePath(path: string): string {
  const out: string[] = [];
  const re = /([^.[\]]+)|\[(\d+)\]/g;
  const tokens: (string | number)[] = [];
  for (let m = re.exec(path); m; m = re.exec(path)) tokens.push(m[2] !== undefined ? Number(m[2]) : m[1]);
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i], next = tokens[i + 1];
    if (t === "task" || t === "do") continue;
    if (t === "levels" && typeof next === "string") { out.push(`Stufe ${next}`); i++; continue; }
    if (t === "vars" && typeof next === "string") { out.push(`Variable „${next}“`); i++; continue; }
    if (typeof t === "string" && typeof next === "number" && LIST_NAMES[t]) { out.push(`${LIST_NAMES[t]} ${next + 1}`); i++; continue; }
    if (typeof t === "number") { out.push(`Nr. ${t + 1}`); continue; }
    out.push(FIELD_NAMES[t] ?? t);
  }
  return out.join(" › ") || path;
}

export const templateLevels = (template: Pick<WorkshopTemplate, "levels">): Level[] =>
  (["1", "2", "3"] as const).filter((key) => template.levels?.[key]).map(Number) as Level[];

// Felder, deren Text TeX ist: Zahlen dort als {,}-Komma
const TEX_FIELDS = new Set(["tex", "math"]);
const WHOLE = /^\s*\{\{([^{}]+)\}\}\s*$/;
// Ausdrücke enthalten keine geschweiften Klammern: so greift in TeX „\\frac{{{a}}}{…}“ der innere Platzhalter
const PART = /\{\{([^{}]+)\}\}/g;

/** Zahlen in \text{…} mit echtem Minus (der Bindestrich „-“ sähe im Textmodus kurz aus) */
const textMinus = (formula: string) => formula.replace(/\\text\{([^{}]*)\}/g, (_m, inner: string) => `\\text{${inner.replace(/(^|[\s(])-(?=\d)/g, "$1−")}}`);

function asText(value: Value, tex: boolean): string {
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new ExprError("Ergebnis ist keine Zahl (Division durch 0?)");
    return tex ? mathNum(value) : textNum(value);
  }
  if (typeof value === "boolean") return value ? "ja" : "nein";
  if (Array.isArray(value)) return value.map((v) => asText(v, tex)).join(", ");
  return value;
}

// Textfelder (und Listen von Texten): ein einzelner Platzhalter bleibt Text, auch wenn er eine Zahl liefert
const TEXT_FIELDS = new Set(["instruction", "hint", "hintRetry", "explanation", "text", "title", "message", "why", "rule", "next", "short", "tag", "label", "caption", "alt", "groupMessage", "description", "parts", "options", "items", "left", "right", "labels", "calc", "direction", "head", "rows", "columns", "unit", "context", "dxLabel", "dyLabel", "root", "endHead", "corner", "sumLabel", "xLabel", "yLabel", "scaleLabel", "graphLabel", "boxLabel", "roundLabel", "angleLabel", "blankMessage", "hintHigh", "hintLow"]);
const CARD_LISTS = new Set(["items", "options", "left", "right", "labels", "rowHeads", "colHeads"]);
/** Felder, die nur in bestimmten Darstellungen Text sind (anderswo Zahlen oder Listen): Vierfeldertafel-Zellen und -Köpfe, Äste und Pfadenden im Baum */
function fieldKey(obj: Record<string, unknown>, k: string): string {
  if (obj.t === "fourfold" && (k === "cells" || k === "colHeads" || k === "rowHeads")) return "label";
  if ((k === "p" || k === "end") && Array.isArray(obj.label)) return "label";
  return k;
}
const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);

/** Ein Wert der Vorlage mit eingesetzten Variablen. $if / $each / $shuffle werden aufgelöst. */
export function fill(value: unknown, env: Env, rng: Rng, path = "", key = ""): unknown {
  spend();
  if (typeof value === "string") {
    const whole = WHOLE.exec(value);
    try {
      if (whole) {
        const result = evaluate(whole[1], env, rng);
        if (TEX_FIELDS.has(key)) return textMinus(asText(result, true));
        // Karten und Optionen als Zahlenliste ({{zahlen}}): jede Zahl wird als Text eingesetzt
        if (CARD_LISTS.has(key) && Array.isArray(result) && result.length && result.every((v) => typeof v === "number")) return result.map((v) => asText(v, false));
        return TEXT_FIELDS.has(key) && !Array.isArray(result) ? asText(result, false) : toJson(result);
      }
      const insert = (text: string, tex: boolean) => {
        const out = text.replace(PART, (_, src: string) => asText(evaluate(src, env, rng), tex));
        spend(Math.ceil(out.length / 20)); // erzeugter Text kostet nach Länge
        if (out.length > 20_000) throw new BudgetError("Ein Text der Aufgabe wäre länger als 20 000 Zeichen.");
        return out;
      };
      if (TEX_FIELDS.has(key)) return textMinus(insert(value, true));
      // in Texten: Platzhalter zwischen $…$ (Formel) als TeX-Zahl, außerhalb als Text
      return value.split(/(\$[^$\n]*\$)/).map((piece) => { const formula = piece.length > 1 && piece.startsWith("$") && piece.endsWith("$"); return formula ? textMinus(insert(piece, true)) : insert(piece, false); }).join("");
    } catch (error) {
      if (error instanceof BudgetError) throw error;
      throw new TemplateError((error as Error).message, path);
    }
  }
  if (Array.isArray(value)) {
    const out: unknown[] = [];
    // Schritte der Aufgabe: zu jedem erzeugten Schritt merken, welcher Schritt der Vorlage (wie im Editor nummeriert) er ist
    const track = key === "steps" && /(?:^|\.)task\.steps$/.test(path);
    const origins: number[] = [];
    value.forEach((item, i) => {
      try { fillItem(item, i); } finally { if (track) while (origins.length < out.length) origins.push(i); }
    });
    if (track) stepOrigins = origins;
    return out;
    function fillItem(item: unknown, i: number) {
      const where = `${path}[${i}]`;
      if (item && typeof item === "object" && !Array.isArray(item) && "$each" in item) {
        const spec = item as { $each: string; as?: string; do: unknown };
        for (const k of Object.keys(spec)) if (!["$each", "as", "do", "$if"].includes(k) && !k.startsWith("//")) throw new TemplateError(`Unbekanntes Feld „${k}“ bei der Wiederholung ($each)${closestKey(k, ["do", "as"]) ? ` – meintest du „${closestKey(k, ["do", "as"])}“?` : ""}`, where);
        if (spec.as !== undefined && (typeof spec.as !== "string" || !/^[\p{L}_][\p{L}\p{N}_]*$/u.test(spec.as) || (RESERVED_NAMES.has(spec.as) && spec.as !== "i"))) throw new TemplateError(`Wiederholung ($each): „${String(spec.as)}“ geht nicht als Name (schon vergeben oder ungültig)`, where);
        const condition = (spec as { $if?: unknown }).$if;
        if (!("do" in spec)) throw new TemplateError("$each braucht do (was wiederholt wird)", where);
        let items: Value;
        try { items = evaluate(spec.$each, env, rng); } catch (error) { throw new TemplateError((error as Error).message, where + ".$each"); }
        if (!Array.isArray(items)) throw new TemplateError("$each braucht eine Liste", where);
        spend(items.length * 5);
        items.forEach((entry, n) => {
          const inner = new Map(env);
          // i = Nummer ab 0 – außer das Element selbst heißt i (as: "i")
          if (spec.as !== "i") inner.set("i", n);
          inner.set(spec.as ?? "it", entry);
          // $if neben $each: gilt je Element (mit k bzw. i)
          if (condition !== undefined) {
            let keep: Value;
            try { keep = evaluate(String(condition), inner, rng); } catch (error) { throw new TemplateError((error as Error).message, where + ".$if"); }
            if (typeof keep !== "boolean") throw new TemplateError(`Die Bedingung ($if) muss wahr oder falsch ergeben, nicht „${String(keep)}“`, where + ".$if");
            noteIf(where, String(condition), keep);
            if (!keep) return;
          }
          // verschachteltes $each direkt als do: dessen Elemente einreihen
          if (spec.do && typeof spec.do === "object" && !Array.isArray(spec.do) && "$each" in spec.do) {
            out.push(...(fill([spec.do], inner, rng, `${where}.do`, key) as unknown[]));
            return;
          }
          const result = fill(spec.do, inner, rng, `${where}.do`, key);
          if (result !== SKIP) out.push(result);
        });
        return;
      }
      const result = fill(item, env, rng, where, key);
      if (result !== SKIP) out.push(result);
    }
  }
  if (value && typeof value === "object") {
    const obj = value as Record<string, unknown>;
    if ("$if" in obj) {
      let ok: Value;
      try { ok = evaluate(String(obj.$if), env, rng); } catch (error) { throw new TemplateError((error as Error).message, path + ".$if"); }
      if (typeof ok !== "boolean") throw new TemplateError(`Die Bedingung ($if) muss wahr oder falsch ergeben (z. B. p != 50), nicht „${String(ok)}“`, path + ".$if");
      noteIf(path, String(obj.$if), isTruthy(ok));
      if (!isTruthy(ok)) return SKIP;
    }
    if ("$each" in obj) throw new TemplateError("Eine Wiederholung ($each) darf nur als Listenelement stehen (z. B. in content, options, rows), nicht als Wert eines Feldes", path);
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(obj)) {
      if (k === "$if" || k === "$shuffle" || k.startsWith("//") || FORBIDDEN_KEYS.has(k)) continue;
      const result = fill(v, env, rng, path ? `${path}.${k}` : k, fieldKey(obj, k));
      if (result !== SKIP) out[k] = result;
    }
    if (obj.$shuffle === true) {
      if (!problemSink) shuffleOptions(out, rng, path);
      else try { shuffleOptions(out, rng, path); } catch (error) { if (!(error instanceof TemplateError)) throw error; noteProblem(error, path); }
    }
    return out;
  }
  return value;
}

const SKIP = Symbol("skip");

/** Schritt der Vorlage (Nummer wie im Editor, ab 0), der bei der letzten Aufgabe zu jedem erzeugten Schritt gehört */
let stepOrigins: number[] = [];
export const lastStepOrigins = (): readonly number[] => stepOrigins;
/** Zufallswerte der zuletzt erzeugten Aufgabe (für Beispielwerte in Meldungen) */
let lastEnv: Env | null = null;
export const lastDrawEnv = (): Env | null => lastEnv;

/**
 * Prüflauf: Aufbaufehler in einem Schritt (Antwort zeigt auf eine Option, die es nicht gibt …) werden gesammelt statt zu werfen,
 * damit sie die Fehler der übrigen Schritte nicht verdecken. Im Betrieb (ohne Sammler) wirft die Vorlage wie bisher.
 */
export interface StepProblem { /** Schritt der Vorlage ab 0, -1 = nicht einem Schritt zuzuordnen */ step: number; message: string }
let problemSink: StepProblem[] | null = null;
export function setProblemSink(sink: StepProblem[] | null) { problemSink = sink; }
function noteProblem(error: TemplateError, path: string) {
  const step = /(?:^|\.)task\.steps\[(\d+)\]/.exec(path)?.[1];
  problemSink?.push({ step: step === undefined ? -1 : Number(step), message: error.message });
}

/**
 * Prüflauf: Fehler beim Ziehen/Einsetzen, die die App stillschweigend mit neuen Zufallswerten wiederholt (registry.ts), zählen –
 * nach Ort (Variable bzw. Textstelle) und Meldung.
 */
export interface DrawTrace { calls: number; failures: Map<string, { name: string; message: string; count: number }> }
let drawTrace: DrawTrace | null = null;
export function setDrawTrace(trace: DrawTrace | null) { drawTrace = trace; }
function noteDrawFailure(error: unknown) {
  if (!drawTrace || !(error instanceof TemplateError) || error.costly || !error.path) return;
  const variable = /^(?:levels\.\d+\.)?vars\.(.+)$/.exec(error.path)?.[1];
  const where = variable ? `Variable „${variable}“` : describePath(error.path);
  const message = error.message.replace(/^.*?: /, (m) => (m.includes("›") || m.startsWith("Variable") ? "" : m));
  const key = `${where}\u0000${message}`;
  const entry = drawTrace.failures.get(key) ?? { name: where, message, count: 0 };
  entry.count++;
  drawTrace.failures.set(key, entry);
}

/**
 * Prüflauf (validate.ts): wie oft war jedes $if wahr bzw. falsch? Schlüssel = Ort + Bedingung. Ein $if, das in allen Proben
 * gleich ausfällt, ist vermutlich ein Denkfehler („Schritt 5 nur wenn fall == 0“, aber fall ist nie 0).
 */
export type IfTrace = Map<string, { path: string; condition: string; yes: number; no: number }>;
let ifTrace: IfTrace | null = null;
export function setIfTrace(trace: IfTrace | null) { ifTrace = trace; }
function noteIf(path: string, condition: string, value: boolean) {
  if (!ifTrace) return;
  const key = `${path}\u0000${condition}`;
  let entry = ifTrace.get(key);
  if (!entry) { entry = { path, condition, yes: 0, no: 0 }; ifTrace.set(key, entry); }
  if (value) entry.yes++; else entry.no++;
}

/**
 * "$shuffle": true an Auswahl (select-Lücke, choice), Sortieren (sort) und Zuordnen (match): Reihenfolge der Optionen bei jeder
 * Aufgabe mischen; Antworten und Fehlerhinweise (option, order, right) werden mitgeführt. So steht die richtige Option nicht
 * immer an derselben Stelle.
 */
function shuffleOptions(node: Record<string, unknown>, rng: Rng, path: string) {
  const perm = (n: number) => { const p = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } return p; };
  // p[neu] = alt; inv[alt] = neu
  const apply = <T,>(list: T[], p: number[]) => p.map((old) => list[old]);
  const inverse = (p: number[]) => { const inv: number[] = []; p.forEach((old, neu) => { inv[old] = neu; }); return inv; };
  const mistakes = (Array.isArray(node.mistakes) ? node.mistakes : []) as Record<string, unknown>[];
  const bad = choiceProblem(node);
  if (bad) throw new TemplateError(bad, path);
  if (node.t === "match" && node.layout === "nested") throw new TemplateError("Mischen (\"$shuffle\") geht nicht beim Mengendiagramm (die Reihenfolge der Bereiche ist die Verschachtelung)", path);
  if ((node.gap === "select" || node.t === "choice") && !Array.isArray(node.options)) throw new TemplateError("$shuffle: die Optionen (options) fehlen", path);
  if ((node.gap === "select" || node.t === "choice") && Array.isArray(node.options)) {
    const p = perm(node.options.length), inv = inverse(p);
    node.options = apply(node.options, p);
    if (Array.isArray(node.cards)) node.cards = apply(node.cards, p);
    if (node.gap === "select") node.answer = inv[node.answer as number];
    else node.answer = (node.answer as number[]).map((a) => inv[a]).sort((a, b) => a - b);
    for (const m of mistakes) if (typeof m.option === "number") m.option = inv[m.option];
  } else if (node.t === "sort" && Array.isArray(node.items)) {
    // nie schon fertig sortiert hinlegen (sonst gäbe es nichts zu tun)
    const answer = node.answer as number[];
    let p = perm(node.items.length);
    // „schon richtig“ wie die Prüfung entscheiden (gleichrangige Gruppen zählen als richtig, egal in welcher Reihenfolge)
    const solved = (q: number[]) => {
      const inv = inverse(q);
      const groups = Array.isArray(node.groups) ? (node.groups as number[][]).map((g) => g.map((a) => inv[a])) : undefined;
      return sortMatches({ t: "sort", items: node.items as string[], direction: "", answer: answer.map((a) => inv[a]), groups }, [...q.keys()]);
    };
    for (let tries = 0; tries < 40 && node.items.length > 1 && solved(p); tries++) p = perm(node.items.length);
    const inv = inverse(p);
    node.items = apply(node.items, p);
    node.answer = (node.answer as number[]).map((a) => inv[a]);
    if (Array.isArray(node.groups)) node.groups = (node.groups as number[][]).map((g) => g.map((a) => inv[a]));
    for (const m of mistakes) if (Array.isArray(m.order)) m.order = (m.order as number[]).map((a) => inv[a]);
  } else if (node.t === "match" && Array.isArray(node.right)) {
    const p = perm(node.right.length), inv = inverse(p);
    node.right = apply(node.right, p);
    if (Array.isArray(node.rightCards)) node.rightCards = apply(node.rightCards, p);
    node.answer = (node.answer as number[]).map((a) => inv[a]);
    for (const m of mistakes) if (typeof m.right === "number") m.right = inv[m.right];
  } else {
    throw new TemplateError("Mischen (\"$shuffle\") geht nur bei Auswahl, Ankreuzen, Sortieren und Zuordnen", path);
  }
}

const isIndex = (n: unknown, length: number): n is number => typeof n === "number" && Number.isInteger(n) && n >= 0 && n < length;
const range = (length: number) => (length === 1 ? "nur die Option 0" : `es gibt nur die Optionen 0–${length - 1}`);
/**
 * Auswahl, Ankreuzen, Sortieren, Zuordnen: Antworten und Fehlerhinweise müssen auf vorhandene Optionen zeigen. Liefert die
 * Meldung oder null. Vor dem Mischen und vor dem Aufgabenschlüssel (sonst käme „map is not a function“).
 */
export function choiceProblem(node: Record<string, unknown>): string | null {
  const kind = node.gap === "select" ? "select" : node.t === "choice" || node.t === "sort" || node.t === "match" ? (node.t as string) : null;
  if (!kind) return null;
  const listName = kind === "sort" ? "items" : kind === "match" ? "right" : "options";
  const list = node[listName];
  if (!Array.isArray(list)) return kind === "select" || kind === "choice" ? "Die Optionen (options) fehlen oder sind keine Liste" : `${listName} fehlt oder ist keine Liste`;
  const n = list.length;
  const what = kind === "select" ? "Auswahl" : kind === "choice" ? "Ankreuzen" : kind === "sort" ? "Sortieren" : "Zuordnen";
  if (node.answer === undefined) return `${what}: Die richtige Antwort (answer) fehlt – die Nummer${kind === "select" ? " der richtigen Option" : "n der richtigen Antworten"} angeben (ab 0${kind === "select" ? "" : `, z. B. [${kind === "match" ? "1, 0, 2" : "1"}]`})`;
  if (kind === "select") {
    if (!isIndex(node.answer, n)) return typeof node.answer === "number" ? `${what}: Die richtige Antwort ${node.answer} gibt es nicht – ${range(n)} (answer ist die Nummer der richtigen Option, ab 0)` : `${what}: Die richtige Antwort muss die Nummer einer Option sein (0 bis ${n - 1}), nicht ${JSON.stringify(node.answer)} (answer)`;
  } else {
    if (!Array.isArray(node.answer)) return `${what}: ${kind === "sort" ? "Die Reihenfolge" : kind === "match" ? "Die Zuordnung" : "Die richtigen Antworten"} muss eine Liste von Nummern sein (ab 0), z. B. [${kind === "match" ? "1, 0, 2" : "1"}] – nicht ${JSON.stringify(node.answer)} (answer)`;
    for (const a of node.answer) if (!isIndex(a, n)) return `${what}: Die Nummer ${JSON.stringify(a)} gibt es nicht – ${range(n)} (answer)`;
  }
  const mistakes = Array.isArray(node.mistakes) ? node.mistakes : [];
  for (const [i, m] of (mistakes as (Record<string, unknown> | null)[]).entries()) {
    if (!m || typeof m !== "object") continue;
    const at = `Typischer Fehler ${i + 1}`;
    if ((kind === "select" || kind === "choice") && m.option !== undefined && !isIndex(m.option, n)) return `${at}: es gibt keine Option ${JSON.stringify(m.option)} (erlaubt 0–${n - 1})`;
    if (kind === "match") {
      if (m.right !== undefined && !isIndex(m.right, n)) return `${at}: es gibt kein rechtes Element ${JSON.stringify(m.right)} (erlaubt 0–${n - 1})`;
      const lefts = Array.isArray(node.left) ? node.left.length : 0;
      if (m.left !== undefined && !isIndex(m.left, lefts)) return `${at}: es gibt kein linkes Element ${JSON.stringify(m.left)} (nur 0–${lefts - 1})`;
    }
    if (kind === "sort" && m.order !== undefined && (!Array.isArray(m.order) || m.order.some((a) => !isIndex(a, n)))) return `${at}: Die Reihenfolge (order) muss eine Liste mit Nummern von 0 bis ${n - 1} sein, nicht ${JSON.stringify(m.order)}`;
  }
  return null;
}

/**
 * Grundform der erzeugten Aufgabe vor allen weiteren Verarbeitungsschritten: leere Einträge (null) in Listen, Antworten und
 * Fehlerhinweise von Auswahl-Darstellungen. So entstehen verständliche Meldungen mit Ort statt JavaScript-Fehlern.
 */
const NODE_LISTS = new Set(["steps", "intro", "content", "parts", "hintShow", "show", "worked", "mistakes", "nextShow"]);
function preflight(value: unknown, path: string, key = "") {
  if (Array.isArray(value)) {
    // die Schritte tragen die Nummer aus der Vorlage (Editor), nicht die der erzeugten Aufgabe
    const numbered = key === "steps" && /(?:^|\.)task\.steps$/.test(path);
    value.forEach((item, i) => {
      const at = `${path}[${numbered ? stepOrigins[i] ?? i : i}]`;
      // nur Listen echter Knoten (in Tabellen, Beschriftungen u. Ä. ist null ein erlaubter leerer Platz)
      if ((item === null || item === undefined) && NODE_LISTS.has(key)) throw new TemplateError("Dieser Eintrag ist leer (null) – entfernen oder füllen", at);
      preflight(item, at, key);
    });
  } else if (value && typeof value === "object") {
    const obj = value as Record<string, unknown>;
    const bad = choiceProblem(obj);
    if (bad) {
      const error = new TemplateError(bad, path);
      if (!problemSink) throw error;
      noteProblem(error, path); // Prüflauf: weiter mit den übrigen Schritten
    }
    for (const [k, v] of Object.entries(obj)) preflight(v, path ? `${path}.${k}` : k, k);
  }
}

/** ganzer Platzhalter als Wert: Zahlen geglättet (sin(45)² = 0,5), Listen elementweise */
function toJson(value: Value): unknown {
  if (typeof value === "number") return output(value);
  if (Array.isArray(value)) return value.map(toJson);
  return value;
}

/**
 * Zufallswerte einer Stufe ziehen (bis zu 500 Versuche, bis alle Bedingungen gelten). Variablen der Stufe ERSETZEN eine
 * gemeinsame Variable gleichen Namens an ihrer Stelle – abhängige Variablen danach werden mit dem neuen Wert berechnet.
 */
export function drawVars(template: WorkshopTemplate, level: Level, rng: Rng): Env {
  return withBudget(DRAW_BUDGET, () => drawVarsInner(template, level, rng));
}

function drawVarsInner(template: WorkshopTemplate, level: Level, rng: Rng): Env {
  const spec = template.levels[String(level) as "1"];
  if (!spec) throw new TemplateError(`Stufe ${level} gibt es nicht`);
  const order = new Map<string, [string, string]>();
  for (const [name, src] of Object.entries(template.vars ?? {})) if (!name.startsWith("//")) order.set(name, [String(src), `vars.${name}`]);
  for (const [name, src] of Object.entries(spec.vars ?? {})) if (!name.startsWith("//")) order.set(name, [String(src), `levels.${level}.vars.${name}`]);
  const defs = [...order].map(([name, [src, path]]) => [name, src, path] as const);
  const where: [string, string, string][] = [
    ...(template.where ?? []).map((src, i) => [src, `where[${i}]`, `Bedingung ${i + 1}`] as [string, string, string]),
    ...(spec.where ?? []).map((src, i) => [src, `levels.${level}.where[${i}]`, `Bedingung ${i + 1} der Stufe ${level}`] as [string, string, string]),
  ].filter(([src]) => String(src).trim() !== ""); // eine gerade angelegte, leere Bedingung stört nicht
  const failed = new Array(where.length).fill(0);
  let rejected = 0;
  for (let attempt = 0; attempt < 500; attempt++) {
    const env: Env = new Map<string, Value>([["level", level]]);
    let ok = true;
    try {
      for (const [name, src, path] of defs) {
        if (!/^[\p{L}_][\p{L}\p{N}_]*$/u.test(name) || FORBIDDEN_KEYS.has(name)) throw new TemplateError(`Ungültiger Variablenname „${name}“`, path);
        if (RESERVED_NAMES.has(name) && name !== "i") throw new TemplateError(`„${name}“ ist schon vergeben (Konstante oder Funktion) – bitte anders nennen`, path);
        try { env.set(name, evaluate(src, env, rng)); } catch (error) { if (error instanceof BudgetError) throw error; throw new TemplateError((error as Error).message, path); }
      }
      for (const [n, [src, path]] of where.entries()) {
        let result: Value;
        try { result = evaluate(src, env, rng); } catch (error) { if (error instanceof BudgetError) throw error; throw new TemplateError((error as Error).message, path); }
        if (typeof result !== "boolean") throw new TemplateError(`Eine Bedingung muss wahr oder falsch ergeben (z. B. a > b), nicht „${String(result)}“`, path);
        if (!isTruthy(result)) { ok = false; failed[n]++; rejected++; break; }
      }
    } catch (error) {
      // Schritte aufgebraucht, nachdem schon Versuche an einer Bedingung scheiterten: unerfüllbare Bedingung (immer dieselbe Meldung,
      // unabhängig von der Rechnerlast). Eine Zeit-Notbremse bleibt eine Zeitüberschreitung.
      if (error instanceof BudgetError && !(error instanceof TimeBudgetError) && rejected > 0) break;
      throw error;
    }
    if (ok) return env;
  }
  const worst = failed.indexOf(Math.max(...failed));
  const hint = worst >= 0 ? ` Am häufigsten scheitert ${where[worst][2]} („${where[worst][0]}“).` : "";
  throw new TemplateError(`Stufe ${level}: Mit diesen Bedingungen findet die App keine passenden Zufallszahlen.${hint} Lockere die Bedingung oder erweitere die Zahlenbereiche.`);
}

/** Eine Aufgabe aus der Vorlage (ohne blockId/level/key – die setzt generateTask). */
export function instantiate(source: WorkshopTemplate, level: Level, rng: Rng): Omit<Task, "blockId" | "level" | "key"> {
  if (drawTrace) drawTrace.calls++;
  try {
    return withBudget(TASK_BUDGET, () => instantiateInner(source, level, rng));
  } catch (error) {
    noteDrawFailure(error);
    if (error instanceof TimeBudgetError) throw costly(error.message);
    if (error instanceof BudgetError) throw costly(error.message === TOO_COSTLY ? TOO_COSTLY : `${error.message} ${TOO_COSTLY}`);
    if (error instanceof RangeError) throw costly(TOO_COSTLY);
    throw error;
  }
}

function instantiateInner(source: WorkshopTemplate, level: Level, rng: Rng): Omit<Task, "blockId" | "level" | "key"> {
  let template: WorkshopTemplate;
  try { template = asTex(source); } catch (error) { throw new TemplateError((error as Error).message); }
  if (problemSink) problemSink.length = 0;
  stepOrigins = [];
  const env = withBudget(DRAW_BUDGET, () => drawVarsInner(template, level, rng));
  lastEnv = env;
  const spec = template.levels[String(level) as "1"]!;
  const task = spec.task ?? template.task;
  if (!task) throw new TemplateError(`Stufe ${level}: keine Aufgabe (task) angegeben`);
  const filled = fill(task, env, rng, spec.task ? `levels.${level}.task` : "task") as Omit<Task, "blockId" | "level" | "key">;
  if (!Array.isArray(filled.steps) || filled.steps.length === 0) throw new TemplateError("Die Aufgabe braucht mindestens einen Schritt");
  // Gesamtgröße einer Aufgabe begrenzen (eingebaute Aufgaben haben höchstens einige 10 KB)
  if (JSON.stringify(filled).length > 300_000) throw costly("Eine Aufgabe aus dieser Vorlage wäre größer als 300 KB – weniger Wiederholungen oder kürzere Texte verwenden.");
  preflight(filled, spec.task ? `levels.${level}.task` : "task");
  filled.steps.forEach((step, i) => {
    if (!step || typeof step !== "object" || !Array.isArray((step as { content?: unknown }).content)) throw new TemplateError(`Schritt ${(stepOrigins[i] ?? i) + 1}: Der Inhalt (content, eine Liste von Darstellungen) fehlt`);
  });
  if (filled.intro !== undefined && !Array.isArray(filled.intro)) throw new TemplateError("Die Situation (intro) muss eine Liste von Darstellungen sein");
  return filled;
}

/** Generator (BlockDef) zu einer Vorlage – so verhält sich eine Werkstatt-Übung wie jede eingebaute. */
export function templateBlockDef(id: string, template: WorkshopTemplate): BlockDef {
  const levels = templateLevels(template);
  const tools = template.tools ? Object.fromEntries(Object.entries(template.tools).filter(([, t]) => t === "wtr" || t === "cas").map(([l, t]) => [Number(l), t])) as Partial<Record<Level, Tool>> : undefined;
  return { id, levels, seeded: true, generate: (level, rng) => instantiate(template, level, rng), ...(tools && Object.keys(tools).length ? { tools } : {}) };
}

/** Grobe Formprüfung (vor dem Speichern): liefert Fehlermeldungen oder []. */
export function shapeErrors(raw: unknown): string[] {
  const errors: string[] = [];
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return ["Die Vorlage muss ein JSON-Objekt sein."];
  const t = raw as Partial<WorkshopTemplate>;
  if (t.format !== TEMPLATE_FORMAT) errors.push(`format muss ${TEMPLATE_FORMAT} sein.`);
  if (t.title !== undefined && t.title !== null && typeof t.title !== "string") errors.push(`Der Titel (title) muss Text sein, nicht ${JSON.stringify(t.title)?.slice(0, 20)}.`);
  else if (typeof t.title !== "string" || !t.title.replace(/[\p{Z}\p{C}\s]/gu, "")) errors.push("title (Titel) fehlt.");
  else if ([...t.title.trim()].length > 120) errors.push(`title (Titel) ist zu lang (${[...t.title.trim()].length} Zeichen, höchstens 120) – kurz als Handlung formulieren, die Beschreibung gehört nach description.`);
  if (t.description !== undefined && typeof t.description !== "string") errors.push("Die Beschreibung (description) muss Text sein.");
  if (!t.levels || typeof t.levels !== "object") errors.push("levels (Stufen) fehlt.");
  else if (Array.isArray(t.levels)) errors.push("Die Stufen (levels) müssen ein Objekt sein, z. B. {\"1\": {\"label\": \"…\"}}.");
  else {
    const keys = Object.keys(t.levels).filter((k) => !k.startsWith("//"));
    for (const [k, spec] of Object.entries(t.levels)) if (!k.startsWith("//") && ["1", "2", "3"].includes(k) && (spec === null || typeof spec !== "object" || Array.isArray(spec))) errors.push(`Stufe ${k} (levels.${k}) muss ein Objekt sein, z. B. {"label": "…"}, nicht ${JSON.stringify(spec)?.slice(0, 20)}.`);
    if (keys.some((k) => !["1", "2", "3"].includes(k))) errors.push("levels: nur die Stufen \"1\", \"2\", \"3\".");
    const levels = templateLevels(t as WorkshopTemplate);
    if (!levels.length) errors.push("Mindestens eine Stufe nötig.");
    else if (levels.some((l, i) => i > 0 && l !== levels[i - 1] + 1)) errors.push("Stufen müssen lückenlos sein (z. B. 1 und 2, nicht 1 und 3).");
    for (const l of levels) if (!t.task && !t.levels[String(l) as "1"]?.task) errors.push(`Stufe ${l}: keine Aufgabe (task).`);
  }
  for (const [where, vars] of [["vars", t.vars], ...Object.entries(t.levels ?? {}).map(([l, s]) => [`levels.${l}.vars`, s?.vars])] as [string, unknown][]) {
    if (vars === undefined) continue;
    if (!vars || typeof vars !== "object" || Array.isArray(vars)) errors.push(`Die Variablen (${where}) müssen ein Objekt Name → Ausdruck sein.`);
    else for (const [name, src] of Object.entries(vars)) if (typeof src !== "string" && !(typeof src === "number" && Number.isFinite(src))) errors.push(`Variable „${name}“ (${where}): Ausdruck als Text (oder feste Zahl) angeben, nicht ${JSON.stringify(src)?.slice(0, 20)} – Wahrheitswerte als "true"/"false" in Anführungszeichen.`);
  }
  for (const [where, list] of [["where", t.where], ...Object.entries(t.levels ?? {}).map(([l, spec]) => [`Stufe ${l}: where`, (spec as TemplateLevel | undefined)?.where])] as [string, unknown][]) {
    if (list !== undefined && (!Array.isArray(list) || list.some((c) => typeof c !== "string"))) errors.push(`Die Bedingungen (${where}) müssen eine Liste von Bedingungen in Anführungszeichen sein, z. B. ["a != b"].`);
  }
  const TOP = ["format", "title", "description", "vars", "where", "levels", "task", "notation", "tools"];
  const LEVEL = ["label", "vars", "where", "task"];
  for (const key of Object.keys(t)) if (!TOP.includes(key) && !key.startsWith("//")) errors.push(`Unbekanntes Feld „${key}“ in der Vorlage${closestKey(key, TOP) ? ` – meintest du „${closestKey(key, TOP)}“?` : ""}`);
  for (const [l, spec] of Object.entries(t.levels ?? {})) {
    if (l.startsWith("//") || !spec || typeof spec !== "object") continue;
    for (const key of Object.keys(spec)) if (!LEVEL.includes(key) && !key.startsWith("//")) errors.push(`Stufe ${l}: unbekanntes Feld „${key}“${TOP.includes(key) && key !== "levels" ? ` – ${key} gehört auf die oberste Ebene der Vorlage (neben levels), nicht in die Stufe` : closestKey(key, LEVEL) ? ` – meintest du „${closestKey(key, LEVEL)}“?` : ""}`);
    const label = (spec as TemplateLevel).label;
    // fehlendes label: nur Hinweis im Prüflauf (validate.ts) – bestehende Vorlagen bleiben speicherbar
    if (label !== undefined && label !== null && typeof label !== "string") errors.push(`Stufe ${l}: Die Beschreibung der Stufe (label) muss Text sein, nicht ${JSON.stringify(label)?.slice(0, 20)}.`);
  }
  if (t.tools !== undefined && (t.tools === null || typeof t.tools !== "object" || Array.isArray(t.tools) || Object.keys(t.tools).some((k) => !["1", "2", "3"].includes(k)) || Object.values(t.tools).some((tool) => !["none", "wtr", "cas"].includes(tool as string)))) errors.push("tools: je Stufe \"none\", \"wtr\" oder \"cas\".");
  if (t.notation !== undefined && t.notation !== "tex" && t.notation !== "typst") errors.push("notation: \"tex\" oder \"typst\".");
  // keine Schlüssel wie __proto__ (Prototyp der erzeugten Aufgabe) und keine übertiefe Verschachtelung
  const walk = (value: unknown, depth: number): string | null => {
    if (depth > 40) return "Die Vorlage ist zu tief verschachtelt (mehr als 40 Ebenen).";
    if (Array.isArray(value)) { for (const item of value) { const e = walk(item, depth + 1); if (e) return e; } return null; }
    if (value && typeof value === "object") {
      for (const [k, v] of Object.entries(value)) {
        if (FORBIDDEN_KEYS.has(k)) return `Unzulässiger Schlüssel „${k}“.`;
        const e = walk(v, depth + 1); if (e) return e;
      }
    }
    return null;
  };
  const deep = walk(raw, 0);
  if (deep) errors.push(deep);
  return errors;
}

/** ähnlichster bekannter Name (höchstens 2 Tippfehler) */
export function closestKey(name: string, known: readonly string[]): string | null {
  const dist = (a: string, b: string) => {
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[a.length][b.length];
  };
  // bei gleichem Abstand gewinnt der Name mit dem längeren gemeinsamen Anfang („val“ → „value“, nicht „tag“)
  const prefix = (k: string) => { let i = 0; while (i < name.length && i < k.length && name[i].toLowerCase() === k[i].toLowerCase()) i++; return i; };
  // Vorschlag nur bei kleinem Abstand im Verhältnis zur Länge („foo“ ist kein Tippfehler von „tools“)
  const limit = Math.min(2, Math.max(1, Math.floor(name.length / 2)));
  let best: string | null = null, bestD = limit + 1, bestP = -1;
  for (const k of known) {
    const d = dist(name.toLowerCase(), k.toLowerCase()), p = prefix(k);
    if (d < bestD || (d === bestD && p > bestP)) { best = k; bestD = d; bestP = p; }
  }
  return best;
}

/** Variablen auch als Zahl erlauben ("a": 5) – beim Laden in Text umwandeln. */
export function normalizeTemplate(raw: WorkshopTemplate): WorkshopTemplate {
  const vars = (defs?: VarDefs) => (defs ? Object.fromEntries(Object.entries(defs).map(([k, v]) => [k, String(v)])) : undefined);
  return {
    ...raw,
    ...(raw.vars ? { vars: vars(raw.vars) } : {}),
    levels: Object.fromEntries(Object.entries(raw.levels).filter(([k]) => !k.startsWith("//")).map(([k, spec]) => [k, spec ? { ...spec, ...(spec.vars ? { vars: vars(spec.vars) } : {}) } : spec])),
  };
}
